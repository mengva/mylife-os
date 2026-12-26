-- Rules (CHECK) that stop impossible values, for every way of writing to the database, and indexes
-- for the foreign keys that had none.
-- The API already refuses these values, so nothing changes for users. Existing rows are checked while
-- a rule is added: one bad row stops the migration and nothing is changed. Before running it:
--   1. back up the database
--   2. bun run db:check-rules     (read-only: counts the rows that break a rule)
-- Prisma does not show CHECK rules in schema.prisma; they live only here. Keep one rule per line, as
-- "ADD CONSTRAINT ... CHECK (...)": db:check-rules reads them from this folder.

-- 1. Finance: amounts
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_amount_check" CHECK ("amount" > 0);
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_total_bill_amount_check" CHECK ("total_bill_amount" >= "amount");
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_amount_check" CHECK ("amount" > 0);
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_to_amount_check" CHECK ("to_amount" > 0);
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_exchange_rate_check" CHECK ("exchange_rate" > 0);
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_different_accounts_check" CHECK ("from_account_id" <> "to_account_id");
ALTER TABLE "recurring_expenses" ADD CONSTRAINT "recurring_expenses_amount_check" CHECK ("amount" > 0);
ALTER TABLE "recurring_expenses" ADD CONSTRAINT "recurring_expenses_dates_check" CHECK ("end_date" >= "start_date");
ALTER TABLE "savings_goals" ADD CONSTRAINT "savings_goals_target_amount_check" CHECK ("target_amount" > 0);
-- A withdrawal is negative.
ALTER TABLE "savings_contributions" ADD CONSTRAINT "savings_contributions_amount_check" CHECK ("amount" <> 0);
ALTER TABLE "debts" ADD CONSTRAINT "debts_principal_amount_check" CHECK ("principal_amount" > 0);
ALTER TABLE "debt_payments" ADD CONSTRAINT "debt_payments_amount_check" CHECK ("amount" > 0);

-- 2. Finance: budgets
ALTER TABLE "monthly_budgets" ADD CONSTRAINT "monthly_budgets_month_check" CHECK ("month" BETWEEN 1 AND 12);
ALTER TABLE "monthly_budgets" ADD CONSTRAINT "monthly_budgets_year_check" CHECK ("year" BETWEEN 2000 AND 2100);
ALTER TABLE "monthly_budgets" ADD CONSTRAINT "monthly_budgets_planned_income_amount_check" CHECK ("planned_income_amount" >= 0);
ALTER TABLE "monthly_budgets" ADD CONSTRAINT "monthly_budgets_ratios_check" CHECK ("needs_ratio" >= 0 AND "wants_ratio" >= 0 AND "savings_ratio" >= 0 AND "needs_ratio" + "wants_ratio" + "savings_ratio" = 100);
ALTER TABLE "category_budgets" ADD CONSTRAINT "category_budgets_planned_amount_check" CHECK ("planned_amount" >= 0);

-- 3. Daily life and personal growth
ALTER TABLE "activities" ADD CONSTRAINT "activities_times_check" CHECK ("end_at" >= "start_at");
ALTER TABLE "goals" ADD CONSTRAINT "goals_progress_check" CHECK ("progress" BETWEEN 0 AND 100);
ALTER TABLE "goals" ADD CONSTRAINT "goals_dates_check" CHECK ("target_date" >= "start_date");
ALTER TABLE "goal_progress_logs" ADD CONSTRAINT "goal_progress_logs_progress_check" CHECK ("previous_progress" BETWEEN 0 AND 100 AND "progress" BETWEEN 0 AND 100);
ALTER TABLE "habits" ADD CONSTRAINT "habits_target_count_check" CHECK ("target_count" BETWEEN 1 AND 7);
ALTER TABLE "habits" ADD CONSTRAINT "habits_dates_check" CHECK ("end_date" >= "start_date");
ALTER TABLE "habit_logs" ADD CONSTRAINT "habit_logs_count_check" CHECK ("count" >= 0);
ALTER TABLE "learning_records" ADD CONSTRAINT "learning_records_duration_minutes_check" CHECK ("duration_minutes" BETWEEN 1 AND 1440);

-- 4. Music and files
ALTER TABLE "song_versions" ADD CONSTRAINT "song_versions_version_number_check" CHECK ("version_number" >= 1);
ALTER TABLE "playlist_items" ADD CONSTRAINT "playlist_items_position_check" CHECK ("position" >= 0);
ALTER TABLE "listening_histories" ADD CONSTRAINT "listening_histories_seconds_check" CHECK ("last_position" >= 0 AND "duration" >= 0);
ALTER TABLE "listening_histories" ADD CONSTRAINT "listening_histories_completion_rate_check" CHECK ("completion_rate" BETWEEN 0 AND 100);
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_size_check" CHECK ("size_bytes" >= 0 AND ("duration_seconds" IS NULL OR "duration_seconds" >= 0));

-- 5. Friends
ALTER TABLE "friendships" ADD CONSTRAINT "friendships_two_users_check" CHECK ("user_a_id" <> "user_b_id");
ALTER TABLE "user_blocks" ADD CONSTRAINT "user_blocks_two_users_check" CHECK ("blocker_id" <> "blocked_id");

-- 6. Each of these indexes was the first part of another index of its table (or the same as its unique one)
-- DropIndex
DROP INDEX "device_verifications_challenge_id_idx";
-- DropIndex
DROP INDEX "user_devices_user_id_idx";
-- DropIndex
DROP INDEX "user_sessions_device_id_idx";

-- 7. Foreign keys that had no index: deleting the row they point to had to read the whole table
-- CreateIndex
CREATE INDEX "song_audios_version_id_idx" ON "song_audios"("version_id");
-- CreateIndex
CREATE INDEX "playlist_items_audio_id_idx" ON "playlist_items"("audio_id");
-- CreateIndex
CREATE INDEX "category_budgets_category_id_idx" ON "category_budgets"("category_id");
-- CreateIndex
CREATE INDEX "recurring_expenses_category_id_idx" ON "recurring_expenses"("category_id");
-- CreateIndex
CREATE INDEX "recurring_expenses_account_id_idx" ON "recurring_expenses"("account_id");
-- CreateIndex
CREATE INDEX "savings_goals_account_id_idx" ON "savings_goals"("account_id");
-- CreateIndex
CREATE INDEX "debt_payments_account_id_idx" ON "debt_payments"("account_id");
-- CreateIndex
CREATE INDEX "friendships_requested_by_id_idx" ON "friendships"("requested_by_id");
-- CreateIndex
CREATE INDEX "conversations_created_by_id_idx" ON "conversations"("created_by_id");
-- CreateIndex
CREATE INDEX "messages_reply_to_id_idx" ON "messages"("reply_to_id");
-- CreateIndex
CREATE INDEX "message_reactions_user_id_idx" ON "message_reactions"("user_id");
