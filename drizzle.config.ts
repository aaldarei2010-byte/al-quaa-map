import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./server/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ||
      "postgresql://qura:qura_secret@localhost:5432/qura_recruit",
  },
});
