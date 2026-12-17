import { APIError, type CollectionConfig } from "payload";

import { adminOnly, staffOnly } from "@/access/roles";
import { normalizeCustomerEmail } from "@/lib/customer-identity";
import { VERIFICATION_LEVELS } from "@/lib/exchange/assets";

/**
 * Auren members (people who sign in on the site). Kept apart from `users` (staff) so members can never
 * reach /admin. Sessions, passwords and one-time codes are handled by `src/lib/customer-auth.ts`,
 * not by Payload's built-in auth.
 */
export const Customers: CollectionConfig = {
  slug: "customers",
  labels: { singular: "Member", plural: "Members" },
  admin: {
    useAsTitle: "fullName",
    defaultColumns: ["fullName", "email", "phone", "status", "lastLoginAt", "createdAt"],
    listSearchableFields: ["fullName", "email", "phone"],
    group: "Members",
    description: "Everyone with an Auren account. Block a member to sign them out everywhere and stop new sign-ins.",
  },
  access: {
    read: staffOnly,
    create: staffOnly,
    update: staffOnly,
    delete: adminOnly,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data) return data;
        if (typeof data.email === "string") data.email = normalizeCustomerEmail(data.email);
        if (typeof data.phone === "string") data.phone = data.phone.trim() || null;
        const first = typeof data.firstName === "string" ? data.firstName.trim() : "";
        const last = typeof data.lastName === "string" ? data.lastName.trim() : "";
        if ("firstName" in data || "lastName" in data) {
          data.fullName = [first, last].filter(Boolean).join(" ") || data.email || "";
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (doc.status === "blocked" && previousDoc?.status !== "blocked") {
          // Blocking ends every open session now; they stay in the trash as sign-in history.
          await req.payload.update({
            collection: "customer-sessions",
            where: { customer: { equals: doc.id } },
            data: { deletedAt: new Date().toISOString(), endedReason: "blocked" },
            overrideAccess: true,
            req,
          });
        }
        return doc;
      },
    ],
    beforeDelete: [
      // Sessions must go first: their required `customer` link would otherwise block the delete.
      async ({ id, req }) => {
        // Financial history must stay: members with any wallet activity are blocked, not deleted.
        const where = { customer: { equals: id } };
        const [balances, transactions, trades] = await Promise.all([
          req.payload.count({ collection: "balances", where, overrideAccess: true, req }),
          req.payload.count({ collection: "transactions", where, overrideAccess: true, req }),
          req.payload.count({ collection: "trades", where, overrideAccess: true, req }),
        ]);
        if (balances.totalDocs + transactions.totalDocs + trades.totalDocs > 0) {
          throw new APIError("This member has wallet history, so they can't be deleted. Block them instead.", 400);
        }
        await req.payload.delete({
          collection: "customer-sessions",
          where: { customer: { equals: id } },
          trash: true,
          overrideAccess: true,
          req,
        });
      },
    ],
  },
  fields: [
    {
      type: "row",
      fields: [
        { name: "firstName", type: "text", label: "First name" },
        { name: "lastName", type: "text", label: "Last name" },
      ],
    },
    { name: "fullName", type: "text", index: true, label: "Name", admin: { hidden: true } },
    {
      type: "row",
      fields: [
        { name: "email", type: "email", required: true, unique: true, index: true },
        {
          name: "phone",
          type: "text",
          unique: true,
          index: true,
          label: "Mobile",
          admin: { description: "Verified by SMS code. Used to sign in with a one-time code." },
        },
      ],
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "active",
      options: [
        { label: "Active", value: "active" },
        { label: "Blocked", value: "blocked" },
      ],
      admin: {
        position: "sidebar",
        description: "Blocked members cannot sign in; their open sessions end immediately.",
      },
    },
    {
      name: "emailVerified",
      type: "checkbox",
      defaultValue: false,
      label: "Email verified",
      admin: { position: "sidebar" },
    },
    {
      name: "verificationLevel",
      type: "select",
      required: true,
      defaultValue: "0",
      label: "Verification",
      options: VERIFICATION_LEVELS.map((l) => ({ label: `${l.label} (level ${l.value})`, value: l.value })),
      admin: {
        position: "sidebar",
        description: "Sets the daily withdrawal limit. Level 0 can deposit and trade but not withdraw.",
      },
    },
    {
      name: "lastLoginAt",
      type: "date",
      label: "Last sign-in",
      admin: { position: "sidebar", readOnly: true, date: { pickerAppearance: "dayAndTime" } },
    },
    {
      name: "balances",
      type: "join",
      collection: "balances",
      on: "customer",
      label: "Balances",
      admin: { defaultColumns: ["asset", "amount", "updatedAt"] },
    },
    {
      name: "transactions",
      type: "join",
      collection: "transactions",
      on: "customer",
      label: "Deposits & withdrawals",
      defaultLimit: 10,
      defaultSort: "-createdAt",
      admin: { defaultColumns: ["reference", "type", "asset", "amount", "status", "createdAt"] },
    },
    {
      name: "trades",
      type: "join",
      collection: "trades",
      on: "customer",
      label: "Trades",
      defaultLimit: 10,
      defaultSort: "-createdAt",
      admin: { defaultColumns: ["reference", "side", "asset", "baseAmount", "price", "createdAt"] },
    },
    {
      name: "watchlist",
      type: "json",
      admin: { readOnly: true, description: "CoinGecko ids the member starred." },
    },
    {
      name: "settings",
      type: "json",
      label: "Preferences",
      admin: { readOnly: true },
    },
    {
      name: "sessions",
      type: "join",
      collection: "customer-sessions",
      on: "customer",
      label: "Active sessions",
      defaultLimit: 10,
      defaultSort: "-createdAt",
      admin: {
        description: "Ended sessions (sign-out, password change, block, expiry) are kept in Sessions → Trash.",
        defaultColumns: ["method", "createdAt", "expiresAt", "ip", "userAgent"],
      },
    },
    // Secrets: hidden in the panel and never readable through the REST/GraphQL APIs.
    {
      name: "passwordHash",
      type: "text",
      access: { read: () => false, update: () => false, create: () => false },
      admin: { hidden: true },
    },
    { name: "failedLogins", type: "number", defaultValue: 0, admin: { hidden: true } },
    { name: "lockedUntil", type: "date", admin: { hidden: true } },
  ],
};
