import type { Access, FieldAccess } from "payload";

export type StaffRole = "admin" | "manager";

type UserWithRole = { id: string | number; role?: StaffRole | null; collection?: string };

export const isAdmin = (user?: UserWithRole | null) => user?.role === "admin";
export const isStaff = (user?: UserWithRole | null) => user?.role === "admin" || user?.role === "manager";

/** Admins and managers: day-to-day user management. */
export const staffOnly: Access = ({ req: { user } }) => isStaff(user as UserWithRole | null);
/** Admins only: deleting records and managing staff roles. */
export const adminOnly: Access = ({ req: { user } }) => isAdmin(user as UserWithRole | null);
export const adminFieldAccess: FieldAccess = ({ req: { user } }) => isAdmin(user as UserWithRole | null);
