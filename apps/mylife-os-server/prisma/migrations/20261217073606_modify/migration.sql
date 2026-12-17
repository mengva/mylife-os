/*
  Warnings:

  - You are about to drop the column `ethnicGroup` on the `users` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "users" DROP COLUMN "ethnicGroup",
ADD COLUMN     "ethnic_group" TEXT;
