-- Replace enum "Role" (SUPER_ADMIN, ADMIN, EDITOR, VIEWER) with "user_role" (SUPER_ADMIN, ADMIN, USER).
-- Existing EDITOR and VIEWER users become USER; SUPER_ADMIN and ADMIN keep their role.

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'USER');

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "user_role" USING (
  CASE "role"::text
    WHEN 'SUPER_ADMIN' THEN 'SUPER_ADMIN'
    WHEN 'ADMIN' THEN 'ADMIN'
    ELSE 'USER'
  END
)::"user_role";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'USER';

-- DropEnum
DROP TYPE "Role";
