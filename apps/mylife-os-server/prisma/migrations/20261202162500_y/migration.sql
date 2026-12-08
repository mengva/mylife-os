/*
  Warnings:

  - The primary key for the `activities` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `category_id` column on the `activities` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `activity_categories` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `audit_logs` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `user_id` column on the `audit_logs` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `auth_accounts` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `category_budgets` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `daily_journals` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `daily_moods` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `debt_payments` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `debts` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `device_verifications` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `finance_accounts` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `finance_categories` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `goal_progress_logs` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `goals` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `habit_logs` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `habits` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `journal_songs` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `learning_records` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `listening_histories` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `monthly_budgets` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `playlist_items` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `playlists` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `recurring_expense_logs` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `transaction_id` column on the `recurring_expense_logs` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `recurring_expenses` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `category_id` column on the `recurring_expenses` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `account_id` column on the `recurring_expenses` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `savings_contributions` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `savings_goals` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `song_audios` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `version_id` column on the `song_audios` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `song_versions` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `songs` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `transactions` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `category_id` column on the `transactions` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `transfers` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `user_credentials` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `user_devices` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `user_profiles` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `user_settings` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `users` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `verifications` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - Changed the type of `id` on the `activities` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `activities` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `activity_categories` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `activity_categories` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `audit_logs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `auth_accounts` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `auth_accounts` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `category_budgets` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `monthly_budget_id` on the `category_budgets` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `category_id` on the `category_budgets` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `daily_journals` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `daily_journals` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `daily_moods` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `daily_moods` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `debt_payments` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `debt_id` on the `debt_payments` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `account_id` on the `debt_payments` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `transaction_id` on the `debt_payments` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `debts` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `debts` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `device_verifications` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `device_verifications` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `finance_accounts` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `finance_accounts` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `finance_categories` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `finance_categories` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `goal_progress_logs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `goal_id` on the `goal_progress_logs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `goals` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `goals` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `habit_logs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `habit_id` on the `habit_logs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `habits` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `habits` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `journal_id` on the `journal_songs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `song_id` on the `journal_songs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `learning_records` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `learning_records` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `listening_histories` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `listening_histories` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `song_id` on the `listening_histories` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `monthly_budgets` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `monthly_budgets` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `playlist_items` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `playlist_id` on the `playlist_items` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `audio_id` on the `playlist_items` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `playlists` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `playlists` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `recurring_expense_logs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `recurring_expense_id` on the `recurring_expense_logs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `recurring_expenses` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `recurring_expenses` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `savings_contributions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `savings_goal_id` on the `savings_contributions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `savings_goals` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `savings_goals` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `song_audios` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `song_audios` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `song_id` on the `song_audios` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `song_versions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `song_id` on the `song_versions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `songs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `songs` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `transactions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `transactions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `account_id` on the `transactions` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `transfers` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `transfers` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `from_account_id` on the `transfers` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `to_account_id` on the `transfers` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `user_credentials` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `user_credentials` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `user_devices` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `user_devices` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `user_profiles` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `user_profiles` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `user_settings` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `user_id` on the `user_settings` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `users` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `id` on the `verifications` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- DropForeignKey
ALTER TABLE "activities" DROP CONSTRAINT "activities_category_id_fkey";

-- DropForeignKey
ALTER TABLE "activities" DROP CONSTRAINT "activities_user_id_fkey";

-- DropForeignKey
ALTER TABLE "activity_categories" DROP CONSTRAINT "activity_categories_user_id_fkey";

-- DropForeignKey
ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_user_id_fkey";

-- DropForeignKey
ALTER TABLE "auth_accounts" DROP CONSTRAINT "auth_accounts_user_id_fkey";

-- DropForeignKey
ALTER TABLE "category_budgets" DROP CONSTRAINT "category_budgets_category_id_fkey";

-- DropForeignKey
ALTER TABLE "category_budgets" DROP CONSTRAINT "category_budgets_monthly_budget_id_fkey";

-- DropForeignKey
ALTER TABLE "daily_journals" DROP CONSTRAINT "daily_journals_user_id_fkey";

-- DropForeignKey
ALTER TABLE "daily_moods" DROP CONSTRAINT "daily_moods_user_id_fkey";

-- DropForeignKey
ALTER TABLE "debt_payments" DROP CONSTRAINT "debt_payments_account_id_fkey";

-- DropForeignKey
ALTER TABLE "debt_payments" DROP CONSTRAINT "debt_payments_debt_id_fkey";

-- DropForeignKey
ALTER TABLE "debt_payments" DROP CONSTRAINT "debt_payments_transaction_id_fkey";

-- DropForeignKey
ALTER TABLE "debts" DROP CONSTRAINT "debts_user_id_fkey";

-- DropForeignKey
ALTER TABLE "device_verifications" DROP CONSTRAINT "device_verifications_user_id_fkey";

-- DropForeignKey
ALTER TABLE "finance_accounts" DROP CONSTRAINT "finance_accounts_user_id_fkey";

-- DropForeignKey
ALTER TABLE "finance_categories" DROP CONSTRAINT "finance_categories_user_id_fkey";

-- DropForeignKey
ALTER TABLE "goal_progress_logs" DROP CONSTRAINT "goal_progress_logs_goal_id_fkey";

-- DropForeignKey
ALTER TABLE "goals" DROP CONSTRAINT "goals_user_id_fkey";

-- DropForeignKey
ALTER TABLE "habit_logs" DROP CONSTRAINT "habit_logs_habit_id_fkey";

-- DropForeignKey
ALTER TABLE "habits" DROP CONSTRAINT "habits_user_id_fkey";

-- DropForeignKey
ALTER TABLE "journal_songs" DROP CONSTRAINT "journal_songs_journal_id_fkey";

-- DropForeignKey
ALTER TABLE "journal_songs" DROP CONSTRAINT "journal_songs_song_id_fkey";

-- DropForeignKey
ALTER TABLE "learning_records" DROP CONSTRAINT "learning_records_user_id_fkey";

-- DropForeignKey
ALTER TABLE "listening_histories" DROP CONSTRAINT "listening_histories_song_id_fkey";

-- DropForeignKey
ALTER TABLE "listening_histories" DROP CONSTRAINT "listening_histories_user_id_fkey";

-- DropForeignKey
ALTER TABLE "monthly_budgets" DROP CONSTRAINT "monthly_budgets_user_id_fkey";

-- DropForeignKey
ALTER TABLE "playlist_items" DROP CONSTRAINT "playlist_items_audio_id_fkey";

-- DropForeignKey
ALTER TABLE "playlist_items" DROP CONSTRAINT "playlist_items_playlist_id_fkey";

-- DropForeignKey
ALTER TABLE "playlists" DROP CONSTRAINT "playlists_user_id_fkey";

-- DropForeignKey
ALTER TABLE "recurring_expense_logs" DROP CONSTRAINT "recurring_expense_logs_recurring_expense_id_fkey";

-- DropForeignKey
ALTER TABLE "recurring_expense_logs" DROP CONSTRAINT "recurring_expense_logs_transaction_id_fkey";

-- DropForeignKey
ALTER TABLE "recurring_expenses" DROP CONSTRAINT "recurring_expenses_account_id_fkey";

-- DropForeignKey
ALTER TABLE "recurring_expenses" DROP CONSTRAINT "recurring_expenses_category_id_fkey";

-- DropForeignKey
ALTER TABLE "recurring_expenses" DROP CONSTRAINT "recurring_expenses_user_id_fkey";

-- DropForeignKey
ALTER TABLE "savings_contributions" DROP CONSTRAINT "savings_contributions_savings_goal_id_fkey";

-- DropForeignKey
ALTER TABLE "savings_goals" DROP CONSTRAINT "savings_goals_user_id_fkey";

-- DropForeignKey
ALTER TABLE "song_audios" DROP CONSTRAINT "song_audios_song_id_fkey";

-- DropForeignKey
ALTER TABLE "song_audios" DROP CONSTRAINT "song_audios_user_id_fkey";

-- DropForeignKey
ALTER TABLE "song_audios" DROP CONSTRAINT "song_audios_version_id_fkey";

-- DropForeignKey
ALTER TABLE "song_versions" DROP CONSTRAINT "song_versions_song_id_fkey";

-- DropForeignKey
ALTER TABLE "songs" DROP CONSTRAINT "songs_user_id_fkey";

-- DropForeignKey
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_account_id_fkey";

-- DropForeignKey
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_category_id_fkey";

-- DropForeignKey
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_user_id_fkey";

-- DropForeignKey
ALTER TABLE "transfers" DROP CONSTRAINT "transfers_from_account_id_fkey";

-- DropForeignKey
ALTER TABLE "transfers" DROP CONSTRAINT "transfers_to_account_id_fkey";

-- DropForeignKey
ALTER TABLE "transfers" DROP CONSTRAINT "transfers_user_id_fkey";

-- DropForeignKey
ALTER TABLE "user_credentials" DROP CONSTRAINT "user_credentials_user_id_fkey";

-- DropForeignKey
ALTER TABLE "user_devices" DROP CONSTRAINT "user_devices_user_id_fkey";

-- DropForeignKey
ALTER TABLE "user_profiles" DROP CONSTRAINT "user_profiles_user_id_fkey";

-- DropForeignKey
ALTER TABLE "user_settings" DROP CONSTRAINT "user_settings_user_id_fkey";

-- AlterTable
ALTER TABLE "activities" DROP CONSTRAINT "activities_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
DROP COLUMN "category_id",
ADD COLUMN     "category_id" UUID,
ADD CONSTRAINT "activities_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "activity_categories" DROP CONSTRAINT "activity_categories_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "activity_categories_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID,
ALTER COLUMN "entity_id" SET DATA TYPE TEXT,
ADD CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "auth_accounts" DROP CONSTRAINT "auth_accounts_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "auth_accounts_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "category_budgets" DROP CONSTRAINT "category_budgets_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "monthly_budget_id",
ADD COLUMN     "monthly_budget_id" UUID NOT NULL,
DROP COLUMN "category_id",
ADD COLUMN     "category_id" UUID NOT NULL,
ADD CONSTRAINT "category_budgets_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "daily_journals" DROP CONSTRAINT "daily_journals_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "daily_journals_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "daily_moods" DROP CONSTRAINT "daily_moods_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "daily_moods_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "debt_payments" DROP CONSTRAINT "debt_payments_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "debt_id",
ADD COLUMN     "debt_id" UUID NOT NULL,
DROP COLUMN "account_id",
ADD COLUMN     "account_id" UUID NOT NULL,
DROP COLUMN "transaction_id",
ADD COLUMN     "transaction_id" UUID NOT NULL,
ADD CONSTRAINT "debt_payments_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "debts" DROP CONSTRAINT "debts_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "debts_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "device_verifications" DROP CONSTRAINT "device_verifications_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "device_verifications_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "finance_accounts" DROP CONSTRAINT "finance_accounts_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "finance_accounts_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "finance_categories" DROP CONSTRAINT "finance_categories_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "finance_categories_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "goal_progress_logs" DROP CONSTRAINT "goal_progress_logs_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "goal_id",
ADD COLUMN     "goal_id" UUID NOT NULL,
ADD CONSTRAINT "goal_progress_logs_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "goals" DROP CONSTRAINT "goals_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "goals_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "habit_logs" DROP CONSTRAINT "habit_logs_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "habit_id",
ADD COLUMN     "habit_id" UUID NOT NULL,
ADD CONSTRAINT "habit_logs_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "habits" DROP CONSTRAINT "habits_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "habits_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "journal_songs" DROP CONSTRAINT "journal_songs_pkey",
DROP COLUMN "journal_id",
ADD COLUMN     "journal_id" UUID NOT NULL,
DROP COLUMN "song_id",
ADD COLUMN     "song_id" UUID NOT NULL,
ADD CONSTRAINT "journal_songs_pkey" PRIMARY KEY ("journal_id", "song_id");

-- AlterTable
ALTER TABLE "learning_records" DROP CONSTRAINT "learning_records_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "learning_records_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "listening_histories" DROP CONSTRAINT "listening_histories_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
DROP COLUMN "song_id",
ADD COLUMN     "song_id" UUID NOT NULL,
ADD CONSTRAINT "listening_histories_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "monthly_budgets" DROP CONSTRAINT "monthly_budgets_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "monthly_budgets_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "playlist_items" DROP CONSTRAINT "playlist_items_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "playlist_id",
ADD COLUMN     "playlist_id" UUID NOT NULL,
DROP COLUMN "audio_id",
ADD COLUMN     "audio_id" UUID NOT NULL,
ADD CONSTRAINT "playlist_items_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "playlists" DROP CONSTRAINT "playlists_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "playlists_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "recurring_expense_logs" DROP CONSTRAINT "recurring_expense_logs_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "recurring_expense_id",
ADD COLUMN     "recurring_expense_id" UUID NOT NULL,
DROP COLUMN "transaction_id",
ADD COLUMN     "transaction_id" UUID,
ADD CONSTRAINT "recurring_expense_logs_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "recurring_expenses" DROP CONSTRAINT "recurring_expenses_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
DROP COLUMN "category_id",
ADD COLUMN     "category_id" UUID,
DROP COLUMN "account_id",
ADD COLUMN     "account_id" UUID,
ADD CONSTRAINT "recurring_expenses_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "savings_contributions" DROP CONSTRAINT "savings_contributions_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "savings_goal_id",
ADD COLUMN     "savings_goal_id" UUID NOT NULL,
ADD CONSTRAINT "savings_contributions_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "savings_goals" DROP CONSTRAINT "savings_goals_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "savings_goals_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "song_audios" DROP CONSTRAINT "song_audios_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
DROP COLUMN "song_id",
ADD COLUMN     "song_id" UUID NOT NULL,
DROP COLUMN "version_id",
ADD COLUMN     "version_id" UUID,
ADD CONSTRAINT "song_audios_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "song_versions" DROP CONSTRAINT "song_versions_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "song_id",
ADD COLUMN     "song_id" UUID NOT NULL,
ADD CONSTRAINT "song_versions_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "songs" DROP CONSTRAINT "songs_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "songs_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "transactions" DROP CONSTRAINT "transactions_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
DROP COLUMN "account_id",
ADD COLUMN     "account_id" UUID NOT NULL,
DROP COLUMN "category_id",
ADD COLUMN     "category_id" UUID,
ADD CONSTRAINT "transactions_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "transfers" DROP CONSTRAINT "transfers_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
DROP COLUMN "from_account_id",
ADD COLUMN     "from_account_id" UUID NOT NULL,
DROP COLUMN "to_account_id",
ADD COLUMN     "to_account_id" UUID NOT NULL,
ADD CONSTRAINT "transfers_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "user_credentials" DROP CONSTRAINT "user_credentials_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "user_credentials_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "user_devices" DROP CONSTRAINT "user_devices_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "user_devices_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "user_profiles" DROP CONSTRAINT "user_profiles_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "user_settings" DROP CONSTRAINT "user_settings_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
DROP COLUMN "user_id",
ADD COLUMN     "user_id" UUID NOT NULL,
ADD CONSTRAINT "user_settings_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "users" DROP CONSTRAINT "users_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
ADD CONSTRAINT "users_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "verifications" DROP CONSTRAINT "verifications_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" UUID NOT NULL,
ADD CONSTRAINT "verifications_pkey" PRIMARY KEY ("id");

-- CreateIndex
CREATE INDEX "activities_user_id_start_at_idx" ON "activities"("user_id", "start_at");

-- CreateIndex
CREATE INDEX "activities_category_id_idx" ON "activities"("category_id");

-- CreateIndex
CREATE INDEX "activity_categories_user_id_is_active_idx" ON "activity_categories"("user_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "activity_categories_user_id_name_key" ON "activity_categories"("user_id", "name");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_created_at_idx" ON "audit_logs"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_action_created_at_idx" ON "audit_logs"("user_id", "action", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_entity_created_at_idx" ON "audit_logs"("user_id", "entity", "created_at");

-- CreateIndex
CREATE INDEX "auth_accounts_user_id_idx" ON "auth_accounts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "category_budgets_monthly_budget_id_category_id_key" ON "category_budgets"("monthly_budget_id", "category_id");

-- CreateIndex
CREATE UNIQUE INDEX "daily_journals_user_id_date_key" ON "daily_journals"("user_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_moods_user_id_date_key" ON "daily_moods"("user_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "debt_payments_transaction_id_key" ON "debt_payments"("transaction_id");

-- CreateIndex
CREATE INDEX "debt_payments_debt_id_paid_at_idx" ON "debt_payments"("debt_id", "paid_at");

-- CreateIndex
CREATE INDEX "debts_user_id_status_idx" ON "debts"("user_id", "status");

-- CreateIndex
CREATE INDEX "device_verifications_user_id_device_fingerprint_idx" ON "device_verifications"("user_id", "device_fingerprint");

-- CreateIndex
CREATE INDEX "finance_accounts_user_id_is_active_idx" ON "finance_accounts"("user_id", "is_active");

-- CreateIndex
CREATE INDEX "finance_categories_user_id_type_idx" ON "finance_categories"("user_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "finance_categories_user_id_name_type_key" ON "finance_categories"("user_id", "name", "type");

-- CreateIndex
CREATE INDEX "goal_progress_logs_goal_id_created_at_idx" ON "goal_progress_logs"("goal_id", "created_at");

-- CreateIndex
CREATE INDEX "goals_user_id_status_idx" ON "goals"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "habit_logs_habit_id_date_key" ON "habit_logs"("habit_id", "date");

-- CreateIndex
CREATE INDEX "habits_user_id_is_active_idx" ON "habits"("user_id", "is_active");

-- CreateIndex
CREATE INDEX "journal_songs_song_id_idx" ON "journal_songs"("song_id");

-- CreateIndex
CREATE INDEX "learning_records_user_id_learned_at_idx" ON "learning_records"("user_id", "learned_at");

-- CreateIndex
CREATE INDEX "listening_histories_user_id_started_at_idx" ON "listening_histories"("user_id", "started_at");

-- CreateIndex
CREATE INDEX "listening_histories_song_id_started_at_idx" ON "listening_histories"("song_id", "started_at");

-- CreateIndex
CREATE INDEX "monthly_budgets_user_id_year_idx" ON "monthly_budgets"("user_id", "year");

-- CreateIndex
CREATE UNIQUE INDEX "monthly_budgets_user_id_month_year_key" ON "monthly_budgets"("user_id", "month", "year");

-- CreateIndex
CREATE INDEX "playlist_items_playlist_id_position_idx" ON "playlist_items"("playlist_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "playlist_items_playlist_id_audio_id_key" ON "playlist_items"("playlist_id", "audio_id");

-- CreateIndex
CREATE UNIQUE INDEX "playlists_user_id_name_key" ON "playlists"("user_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "recurring_expense_logs_transaction_id_key" ON "recurring_expense_logs"("transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "recurring_expense_logs_recurring_expense_id_due_at_key" ON "recurring_expense_logs"("recurring_expense_id", "due_at");

-- CreateIndex
CREATE INDEX "recurring_expenses_user_id_is_active_next_due_at_idx" ON "recurring_expenses"("user_id", "is_active", "next_due_at");

-- CreateIndex
CREATE INDEX "savings_contributions_savings_goal_id_contributed_at_idx" ON "savings_contributions"("savings_goal_id", "contributed_at");

-- CreateIndex
CREATE INDEX "savings_goals_user_id_is_completed_idx" ON "savings_goals"("user_id", "is_completed");

-- CreateIndex
CREATE INDEX "song_audios_song_id_idx" ON "song_audios"("song_id");

-- CreateIndex
CREATE INDEX "song_audios_user_id_created_at_idx" ON "song_audios"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "song_versions_song_id_version_number_key" ON "song_versions"("song_id", "version_number");

-- CreateIndex
CREATE INDEX "songs_user_id_status_idx" ON "songs"("user_id", "status");

-- CreateIndex
CREATE INDEX "songs_user_id_updated_at_idx" ON "songs"("user_id", "updated_at");

-- CreateIndex
CREATE INDEX "transactions_user_id_transaction_at_idx" ON "transactions"("user_id", "transaction_at");

-- CreateIndex
CREATE INDEX "transactions_account_id_transaction_at_idx" ON "transactions"("account_id", "transaction_at");

-- CreateIndex
CREATE INDEX "transactions_category_id_idx" ON "transactions"("category_id");

-- CreateIndex
CREATE INDEX "transfers_user_id_transferred_at_idx" ON "transfers"("user_id", "transferred_at");

-- CreateIndex
CREATE INDEX "transfers_from_account_id_idx" ON "transfers"("from_account_id");

-- CreateIndex
CREATE INDEX "transfers_to_account_id_idx" ON "transfers"("to_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_credentials_user_id_key" ON "user_credentials"("user_id");

-- CreateIndex
CREATE INDEX "user_devices_user_id_idx" ON "user_devices"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_devices_user_id_device_fingerprint_key" ON "user_devices"("user_id", "device_fingerprint");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_user_id_key" ON "user_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_settings_user_id_key" ON "user_settings"("user_id");

-- AddForeignKey
ALTER TABLE "user_devices" ADD CONSTRAINT "user_devices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_credentials" ADD CONSTRAINT "user_credentials_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device_verifications" ADD CONSTRAINT "device_verifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_accounts" ADD CONSTRAINT "auth_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_categories" ADD CONSTRAINT "activity_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "activity_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_journals" ADD CONSTRAINT "daily_journals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_moods" ADD CONSTRAINT "daily_moods_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goal_progress_logs" ADD CONSTRAINT "goal_progress_logs_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "habits" ADD CONSTRAINT "habits_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "habit_logs" ADD CONSTRAINT "habit_logs_habit_id_fkey" FOREIGN KEY ("habit_id") REFERENCES "habits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_records" ADD CONSTRAINT "learning_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "songs" ADD CONSTRAINT "songs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "song_versions" ADD CONSTRAINT "song_versions_song_id_fkey" FOREIGN KEY ("song_id") REFERENCES "songs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "song_audios" ADD CONSTRAINT "song_audios_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "song_audios" ADD CONSTRAINT "song_audios_song_id_fkey" FOREIGN KEY ("song_id") REFERENCES "songs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "song_audios" ADD CONSTRAINT "song_audios_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "song_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playlists" ADD CONSTRAINT "playlists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playlist_items" ADD CONSTRAINT "playlist_items_playlist_id_fkey" FOREIGN KEY ("playlist_id") REFERENCES "playlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playlist_items" ADD CONSTRAINT "playlist_items_audio_id_fkey" FOREIGN KEY ("audio_id") REFERENCES "song_audios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_songs" ADD CONSTRAINT "journal_songs_journal_id_fkey" FOREIGN KEY ("journal_id") REFERENCES "daily_journals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_songs" ADD CONSTRAINT "journal_songs_song_id_fkey" FOREIGN KEY ("song_id") REFERENCES "songs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listening_histories" ADD CONSTRAINT "listening_histories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listening_histories" ADD CONSTRAINT "listening_histories_song_id_fkey" FOREIGN KEY ("song_id") REFERENCES "songs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_accounts" ADD CONSTRAINT "finance_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "finance_categories" ADD CONSTRAINT "finance_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "monthly_budgets" ADD CONSTRAINT "monthly_budgets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "category_budgets" ADD CONSTRAINT "category_budgets_monthly_budget_id_fkey" FOREIGN KEY ("monthly_budget_id") REFERENCES "monthly_budgets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "category_budgets" ADD CONSTRAINT "category_budgets_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "finance_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "finance_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "finance_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_from_account_id_fkey" FOREIGN KEY ("from_account_id") REFERENCES "finance_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_to_account_id_fkey" FOREIGN KEY ("to_account_id") REFERENCES "finance_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_expenses" ADD CONSTRAINT "recurring_expenses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_expenses" ADD CONSTRAINT "recurring_expenses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "finance_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_expenses" ADD CONSTRAINT "recurring_expenses_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "finance_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_expense_logs" ADD CONSTRAINT "recurring_expense_logs_recurring_expense_id_fkey" FOREIGN KEY ("recurring_expense_id") REFERENCES "recurring_expenses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recurring_expense_logs" ADD CONSTRAINT "recurring_expense_logs_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "savings_goals" ADD CONSTRAINT "savings_goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "savings_contributions" ADD CONSTRAINT "savings_contributions_savings_goal_id_fkey" FOREIGN KEY ("savings_goal_id") REFERENCES "savings_goals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debts" ADD CONSTRAINT "debts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_payments" ADD CONSTRAINT "debt_payments_debt_id_fkey" FOREIGN KEY ("debt_id") REFERENCES "debts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_payments" ADD CONSTRAINT "debt_payments_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "finance_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debt_payments" ADD CONSTRAINT "debt_payments_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
