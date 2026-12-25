-- Accounts: which bank or e-wallet an account belongs to, and its account number.
-- Only adds empty columns; existing accounts are kept as they are.
-- AlterTable
ALTER TABLE "finance_accounts" ADD COLUMN     "account_number" TEXT,
ADD COLUMN     "channel_code" TEXT,
ADD COLUMN     "channel_name" TEXT;

