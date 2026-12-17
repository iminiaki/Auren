import type { CollectionConfig } from "payload";

import { staffOnly } from "@/access/roles";

/**
 * Server-side member sessions. Only a SHA-256 hash of the cookie token is stored.
 * Ending a session is a soft delete (trash + `endedReason`), so staff keep a sign-in history
 * while ended sessions can never be used again.
 */
export const CustomerSessions: CollectionConfig = {
  slug: "customer-sessions",
  labels: { singular: "Session", plural: "Sessions" },
  trash: true,
  admin: {
    group: "Members",
    useAsTitle: "customer",
    defaultColumns: ["customer", "method", "createdAt", "expiresAt", "ip", "endedReason"],
    description: "Active sign-ins. Ended sessions (sign-out, password change, block, expiry) are in the trash.",
  },
  access: {
    read: staffOnly,
    create: () => false,
    update: () => false,
    delete: staffOnly,
  },
  fields: [
    { name: "tokenHash", type: "text", required: true, unique: true, index: true, admin: { hidden: true } },
    { name: "customer", type: "relationship", relationTo: "customers", required: true, index: true, label: "Member" },
    {
      name: "method",
      type: "select",
      label: "Signed in with",
      options: [
        { label: "Password", value: "password" },
        { label: "One-time code", value: "otp" },
        { label: "Sign-up", value: "signup" },
      ],
    },
    {
      name: "expiresAt",
      type: "date",
      required: true,
      index: true,
      label: "Expires",
      admin: { date: { pickerAppearance: "dayAndTime" } },
    },
    {
      name: "endedReason",
      type: "select",
      label: "Ended because",
      options: [
        { label: "Signed out", value: "logout" },
        { label: "Password changed", value: "password_change" },
        { label: "Member blocked", value: "blocked" },
        { label: "Expired", value: "expired" },
        { label: "Ended by staff", value: "staff" },
      ],
    },
    { name: "userAgent", type: "text", label: "Device" },
    { name: "ip", type: "text", label: "IP" },
  ],
};
