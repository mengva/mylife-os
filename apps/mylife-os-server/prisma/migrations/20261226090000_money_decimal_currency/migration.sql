-- Finance: amounts with 2 decimals, and a currency for debts, savings goals, monthly budgets and
-- recurring expenses.
-- Amounts keep their value (100 becomes 100.00). Existing rows get LAK, the currency they were shown in.
-- Budgets become unique per month AND currency. Each ALTER rewrites its table, so back up first.
-- The server and web app of this release must be deployed together with it.

-- DropIndex
DROP INDEX "monthly_budgets_user_id_month_year_key";

-- AlterTable
ALTER TABLE "finance_accounts" ALTER COLUMN "opening_balance" SET DEFAULT 0,
ALTER COLUMN "opening_balance" SET DATA TYPE DECIMAL(18,2);

-- AlterTable
ALTER TABLE "monthly_budgets" ADD COLUMN     "currency_code" TEXT NOT NULL DEFAULT 'LAK',
ALTER COLUMN "planned_income_amount" SET DEFAULT 0,
ALTER COLUMN "planned_income_amount" SET DATA TYPE DECIMAL(18,2);

-- AlterTable
ALTER TABLE "category_budgets" ALTER COLUMN "planned_amount" SET DATA TYPE DECIMAL(18,2);

-- AlterTable
ALTER TABLE "transactions" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(18,2),
ALTER COLUMN "total_bill_amount" SET DATA TYPE DECIMAL(18,2);

-- AlterTable
ALTER TABLE "transfers" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(18,2),
ALTER COLUMN "to_amount" SET DATA TYPE DECIMAL(18,2);

-- AlterTable
ALTER TABLE "recurring_expenses" ADD COLUMN     "currency_code" TEXT NOT NULL DEFAULT 'LAK',
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(18,2);

-- AlterTable
ALTER TABLE "savings_goals" ADD COLUMN     "currency_code" TEXT NOT NULL DEFAULT 'LAK',
ALTER COLUMN "target_amount" SET DATA TYPE DECIMAL(18,2);

-- AlterTable
ALTER TABLE "savings_contributions" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(18,2);

-- AlterTable
ALTER TABLE "debts" ADD COLUMN     "currency_code" TEXT NOT NULL DEFAULT 'LAK',
ALTER COLUMN "principal_amount" SET DATA TYPE DECIMAL(18,2);

-- AlterTable
ALTER TABLE "debt_payments" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(18,2);

-- CreateIndex
CREATE UNIQUE INDEX "monthly_budgets_user_id_month_year_currency_code_key" ON "monthly_budgets"("user_id", "month", "year", "currency_code");

