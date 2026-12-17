
import { defineConfig, env } from "prisma/config";
import { config } from "dotenv";
import { resolve } from "node:path";

// Always load .env from this prisma.config.ts directory
config({
  path: resolve(__dirname, ".env"),
});

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DATABASE_URL"),
  },
});
