import type { CollectionConfig } from "payload";

import { staffOnly } from "@/access/roles";
import { EXCHANGE_ASSETS } from "@/lib/exchange/assets";

/**
 * One row per member and asset. Read-only in the panel: balances only change through the ledger
 * (deposits, withdrawals, trades and staff adjustments), so every change has a record behind it.
 */
export const Balances: CollectionConfig = {
  slug: "balances",
  labels: { singular: "Balance", plural: "Balances" },
  admin: {
    group: "Exchange",
    useAsTitle: "asset",
    defaultColumns: ["customer", "asset", "amount", "updatedAt"],
    description: "Member balances. To change one, add an Adjustment in Transactions.",
  },
  access: {
    read: staffOnly,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  indexes: [{ fields: ["customer", "asset"], unique: true }],
  fields: [
    { name: "customer", type: "relationship", relationTo: "customers", required: true, index: true, label: "Member" },
    {
      name: "asset",
      type: "select",
      required: true,
      options: EXCHANGE_ASSETS.map((a) => ({ label: `${a.symbol} · ${a.name}`, value: a.id })),
    },
    { name: "amount", type: "number", required: true, defaultValue: 0, min: 0 },
  ],
};
