import type { CollectionConfig } from "payload";

import { staffOnly } from "@/access/roles";
import { EXCHANGE_ASSETS } from "@/lib/exchange/assets";

/** Filled market orders. Written only by the trade API; read-only in the panel. */
export const Trades: CollectionConfig = {
  slug: "trades",
  labels: { singular: "Trade", plural: "Trades" },
  admin: {
    group: "Exchange",
    useAsTitle: "reference",
    defaultColumns: ["reference", "customer", "side", "asset", "baseAmount", "price", "quoteAmount", "createdAt"],
    listSearchableFields: ["reference"],
  },
  access: {
    read: staffOnly,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: "reference", type: "text", index: true },
    { name: "customer", type: "relationship", relationTo: "customers", required: true, index: true, label: "Member" },
    {
      type: "row",
      fields: [
        {
          name: "side",
          type: "select",
          required: true,
          options: [
            { label: "Buy", value: "buy" },
            { label: "Sell", value: "sell" },
          ],
        },
        {
          name: "asset",
          type: "select",
          required: true,
          options: EXCHANGE_ASSETS.map((a) => ({ label: `${a.symbol} · ${a.name}`, value: a.id })),
        },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "baseAmount", type: "number", required: true, label: "Amount" },
        { name: "price", type: "number", required: true, label: "Price (USDT)" },
        { name: "quoteAmount", type: "number", required: true, label: "Total (USDT)" },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "fee", type: "number", required: true },
        { name: "feeAsset", type: "text" },
      ],
    },
  ],
};
