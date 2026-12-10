/*
  Warnings:

  - The primary key for the `user_credentials` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `user_credentials` table. All the data in the column will be lost.
  - You are about to drop the column `user_id` on the `user_credentials` table. All the data in the column will be lost.
  - The required column `userId` was added to the `user_credentials` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- DropForeignKey
ALTER TABLE "user_credentials" DROP CONSTRAINT "user_credentials_user_id_fkey";

-- DropIndex
DROP INDEX "user_credentials_user_id_key";

-- DropIndex
DROP INDEX "users_email_idx";

-- AlterTable
ALTER TABLE "user_credentials" DROP CONSTRAINT "user_credentials_pkey",
DROP COLUMN "id",
DROP COLUMN "user_id",
ADD COLUMN     "userId" UUID NOT NULL,
ADD CONSTRAINT "user_credentials_pkey" PRIMARY KEY ("userId");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- AddForeignKey
ALTER TABLE "user_credentials" ADD CONSTRAINT "user_credentials_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
