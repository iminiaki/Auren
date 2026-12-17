import { postgresAdapter } from "@payloadcms/db-postgres";
import { migrations } from "./migrations";
import path from "path";
import { buildConfig } from "payload";
import { fileURLToPath } from "url";

import { Balances } from "./collections/Balances";
import { CustomerSessions } from "./collections/CustomerSessions";
import { Customers } from "./collections/Customers";
import { OtpCodes } from "./collections/OtpCodes";
import { Trades } from "./collections/Trades";
import { Transactions } from "./collections/Transactions";
import { Users } from "./collections/Users";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: {
      titleSuffix: " · Auren Admin",
      icons: [{ rel: "icon", type: "image/svg+xml", url: "/auren-logo.svg" }],
    },
    components: {
      graphics: {
        Logo: "@/components/admin/AdminLogo#AdminLogo",
        Icon: "@/components/admin/AdminLogo#AdminIcon",
      },
      beforeDashboard: ["@/components/admin/MembersSnapshot#MembersSnapshot"],
    },
  },
  collections: [Customers, CustomerSessions, Transactions, Balances, Trades, Users, OtpCodes],
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || "" },
    // Development syncs the schema automatically; production (Railway) applies these on startup.
    // After changing a collection, run `npx payload migrate:create <name>` before deploying.
    prodMigrations: migrations,
  }),
  graphQL: { disable: true },
});
