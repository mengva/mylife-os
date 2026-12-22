/*
  Warnings:

  - A unique constraint covering the columns `[transaction_id]` on the table `savings_contributions` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "transactions_type_transaction_at_idx";

-- AlterTable
ALTER TABLE "debts" ADD COLUMN     "contact_id" UUID;

-- AlterTable
ALTER TABLE "savings_contributions" ADD COLUMN     "account_id" UUID,
ADD COLUMN     "transaction_id" UUID;

-- AlterTable
ALTER TABLE "savings_goals" ADD COLUMN     "account_id" UUID;

-- AlterTable
ALTER TABLE "transfers" ADD COLUMN     "exchange_rate" DECIMAL(20,8),
ADD COLUMN     "to_amount" BIGINT;

-- CreateTable
CREATE TABLE "contacts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "nickname" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "avatar" TEXT,
    "note" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaction_attachments" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "file_name" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transaction_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contacts_user_id_is_active_idx" ON "contacts"("user_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "contacts_user_id_name_key" ON "contacts"("user_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "transaction_attachments_storage_key_key" ON "transaction_attachments"("storage_key");

-- CreateIndex
CREATE INDEX "transaction_attachments_transaction_id_idx" ON "transaction_attachments"("transaction_id");

-- CreateIndex
CREATE INDEX "transaction_attachments_user_id_created_at_idx" ON "transaction_attachments"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "debts_contact_id_idx" ON "debts"("contact_id");

-- CreateIndex
CREATE UNIQUE INDEX "savings_contributions_transaction_id_key" ON "savings_contributions"("transaction_id");

-- CreateIndex
CREATE INDEX "savings_contributions_account_id_idx" ON "savings_contributions"("account_id");

-- CreateIndex
CREATE INDEX "transactions_user_id_type_transaction_at_idx" ON "transactions"("user_id", "type", "transaction_at");

-- AddForeignKey
ALTER TABLE "savings_goals" ADD CONSTRAINT "savings_goals_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "finance_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "savings_contributions" ADD CONSTRAINT "savings_contributions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "finance_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "savings_contributions" ADD CONSTRAINT "savings_contributions_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debts" ADD CONSTRAINT "debts_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_attachments" ADD CONSTRAINT "transaction_attachments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_attachments" ADD CONSTRAINT "transaction_attachments_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
