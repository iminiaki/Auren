import type { CollectionConfig } from "payload";

import { adminFieldAccess, adminOnly, isAdmin, isStaff } from "@/access/roles";

type Staff = { id: number; role?: "admin" | "manager" | null } | null;

/**
 * Staff who sign in to /admin. Site members live in `customers` and can never open the panel.
 * The first account (created from /admin while this table is empty) becomes an admin.
 */
export const Users: CollectionConfig = {
  slug: "users",
  labels: { singular: "Staff member", plural: "Staff" },
  admin: {
    useAsTitle: "email",
    defaultColumns: ["name", "email", "role", "updatedAt"],
    group: "System",
    description: "People who can sign in to this panel. Admins can manage staff; managers can manage members.",
  },
  auth: {
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
  },
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation === "create" && !req.user) data.role = "admin";
        return data;
      },
    ],
  },
  access: {
    admin: ({ req: { user } }) => isStaff(user as Staff),
    create: async ({ req }) => {
      if (isAdmin(req.user as Staff)) return true;
      if (req.user) return false;
      const existing = await req.payload.count({ collection: "users", overrideAccess: true });
      return existing.totalDocs === 0;
    },
    delete: adminOnly,
    read: ({ req: { user } }) => (isStaff(user as Staff) ? true : user ? { id: { equals: user.id } } : false),
    update: ({ req: { user } }) => (isAdmin(user as Staff) ? true : user ? { id: { equals: user.id } } : false),
  },
  fields: [
    { name: "name", type: "text", required: true },
    {
      name: "role",
      type: "select",
      required: true,
      defaultValue: "manager",
      options: [
        { label: "Admin", value: "admin" },
        { label: "Manager", value: "manager" },
      ],
      access: { create: adminFieldAccess, update: adminFieldAccess },
      admin: {
        position: "sidebar",
        description:
          "Admin = everything, including staff and deleting members. Manager = view, edit and block members. The first account is always an admin.",
      },
    },
  ],
};
