import { APIError, type CollectionConfig } from "payload";

import { staffOnly } from "@/access/roles";
import { EXCHANGE_ASSETS } from "@/lib/exchange/assets";
import { adjustBalance, db, InsufficientFunds } from "@/lib/exchange/ledger";

const FINAL = new Set(["completed", "rejected", "cancelled"]);

type Tx = {
  id: number;
  type: "deposit" | "withdrawal" | "adjustment";
  status: "pending" | "completed" | "rejected" | "cancelled";
  customer: number | { id: number };
  asset: string;
  amount: number;
};

const customerId = (doc: Tx) => (typeof doc.customer === "object" ? doc.customer.id : doc.customer);

/**
 * Deposits, withdrawals and staff adjustments. Moving money follows the status:
 *  - deposit:    credited when it becomes Completed (staff confirm the funds arrived)
 *  - withdrawal: debited when the member files it (held), refunded if Rejected or Cancelled
 *  - adjustment: applied once when created as Completed (amount may be negative)
 * Finished records can't change status again, and amounts can't be edited after creation.
 */
export const Transactions: CollectionConfig = {
  slug: "transactions",
  labels: { singular: "Transaction", plural: "Transactions" },
  admin: {
    group: "Exchange",
    useAsTitle: "reference",
    defaultColumns: ["reference", "customer", "type", "asset", "amount", "status", "createdAt"],
    listSearchableFields: ["reference", "txHash", "address"],
    description:
      "Review pending deposits and withdrawals here. Completing a deposit credits the member; rejecting a withdrawal refunds it.",
  },
  access: {
    read: staffOnly,
    create: staffOnly,
    update: staffOnly,
    delete: () => false,
  },
  hooks: {
    beforeChange: [
      ({ data, operation, originalDoc, req }) => {
        if (operation === "create") {
          if (data.type === "withdrawal" && !req.context?.fromLedger) {
            throw new APIError("Withdrawals are filed by members from their wallet.", 400);
          }
          if (data.type === "adjustment") data.status = "completed";
          if (data.type !== "adjustment" && !(Number(data.amount) > 0)) throw new APIError("Amount must be positive.", 400);
          if (!data.reference) data.reference = `TX-${Date.now().toString(36).toUpperCase()}`;
          return data;
        }
        const prev = originalDoc as Tx;
        // Money fields are fixed once the record exists.
        for (const key of ["type", "customer", "asset", "amount", "fee", "network", "address"] as const) {
          if (key in data) data[key] = (originalDoc as Record<string, unknown>)[key];
        }
        if (FINAL.has(prev.status) && data.status && data.status !== prev.status) {
          throw new APIError(`This ${prev.type} is already ${prev.status} and can't change.`, 400);
        }
        if (prev.status !== data.status && data.status && data.status !== "pending") {
          data.reviewedAt = new Date().toISOString();
          if (req.user && req.user.collection === "users") data.reviewedBy = req.user.id;
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        if (req.context?.fromLedger) return doc;
        const tx = doc as Tx;
        const id = customerId(tx);
        const ledger = db(req.payload);
        try {
          if (operation === "create") {
            if (tx.type === "adjustment") await adjustBalance(ledger, id, tx.asset, Number(tx.amount));
            else if (tx.type === "deposit" && tx.status === "completed") await adjustBalance(ledger, id, tx.asset, Number(tx.amount));
            return doc;
          }
          const was = (previousDoc as Tx | undefined)?.status;
          if (was === tx.status) return doc;
          if (tx.type === "deposit" && tx.status === "completed") await adjustBalance(ledger, id, tx.asset, Number(tx.amount));
          if (tx.type === "withdrawal" && (tx.status === "rejected" || tx.status === "cancelled") && was === "pending") {
            await adjustBalance(ledger, id, tx.asset, Number(tx.amount));
          }
        } catch (error) {
          if (error instanceof InsufficientFunds) throw new APIError("The member's balance is too low for this adjustment.", 400);
          throw error;
        }
        return doc;
      },
    ],
  },
  fields: [
    { name: "reference", type: "text", index: true, admin: { readOnly: true } },
    {
      type: "row",
      fields: [
        { name: "customer", type: "relationship", relationTo: "customers", required: true, index: true, label: "Member" },
        {
          name: "type",
          type: "select",
          required: true,
          defaultValue: "deposit",
          options: [
            { label: "Deposit", value: "deposit" },
            { label: "Withdrawal", value: "withdrawal" },
            { label: "Adjustment", value: "adjustment" },
          ],
        },
      ],
    },
    {
      type: "row",
      fields: [
        {
          name: "asset",
          type: "select",
          required: true,
          options: EXCHANGE_ASSETS.map((a) => ({ label: `${a.symbol} · ${a.name}`, value: a.id })),
        },
        {
          name: "amount",
          type: "number",
          required: true,
          admin: { description: "For withdrawals this includes the network fee. Adjustments may be negative." },
        },
        { name: "fee", type: "number", defaultValue: 0, admin: { description: "Network fee kept from a withdrawal." } },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "network", type: "text" },
        { name: "address", type: "text", label: "Destination address" },
      ],
    },
    { name: "txHash", type: "text", label: "Transaction hash", admin: { description: "Blockchain transaction id." } },
    { name: "note", type: "textarea", admin: { description: "Shown to the member (for example, why a request was rejected)." } },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "pending",
      index: true,
      options: [
        { label: "Pending", value: "pending" },
        { label: "Completed", value: "completed" },
        { label: "Rejected", value: "rejected" },
        { label: "Cancelled", value: "cancelled" },
      ],
      admin: { position: "sidebar" },
    },
    { name: "reviewedAt", type: "date", admin: { position: "sidebar", readOnly: true, date: { pickerAppearance: "dayAndTime" } } },
    { name: "reviewedBy", type: "relationship", relationTo: "users", admin: { position: "sidebar", readOnly: true } },
  ],
};

