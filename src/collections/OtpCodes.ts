import type { CollectionConfig } from "payload";

import { adminOnly, staffOnly } from "@/access/roles";

/**
 * One-time SMS codes. Only a hash of the code is stored. A verified code can be exchanged once
 * for a short-lived ticket (also hashed) to finish sign-up or attach a phone to an account.
 */
export const OtpCodes: CollectionConfig = {
  slug: "otp-codes",
  labels: { singular: "One-time code", plural: "One-time codes" },
  admin: { hidden: true, useAsTitle: "phone" },
  access: {
    read: staffOnly,
    create: () => false,
    update: () => false,
    delete: adminOnly,
  },
  fields: [
    { name: "phone", type: "text", required: true, index: true },
    { name: "codeHash", type: "text", required: true },
    { name: "expiresAt", type: "date", required: true },
    { name: "attempts", type: "number", defaultValue: 0 },
    { name: "verifiedAt", type: "date" },
    { name: "ticketHash", type: "text", index: true },
    { name: "ticketUsedAt", type: "date" },
    { name: "gateway", type: "text" },
    { name: "ip", type: "text" },
  ],
};
