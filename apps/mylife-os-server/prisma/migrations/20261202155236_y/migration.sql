-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'EDITOR', 'VIEWER');

-- CreateEnum
CREATE TYPE "action_type" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'PATCH');

-- CreateEnum
CREATE TYPE "audit_action" AS ENUM ('CREATE', 'UPDATE', 'DELETE');

-- CreateEnum
CREATE TYPE "budget_bucket" AS ENUM ('NEEDS', 'WANTS', 'SAVINGS');

-- CreateEnum
CREATE TYPE "transaction_type" AS ENUM ('INCOME', 'EXPENSE');

-- CreateEnum
CREATE TYPE "category_type" AS ENUM ('INCOME', 'EXPENSE');

-- CreateEnum
CREATE TYPE "recurrence_interval" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "account_type" AS ENUM ('CASH', 'BANK', 'E_WALLET', 'SAVINGS', 'OTHER');

-- CreateEnum
CREATE TYPE "goal_status" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "habit_frequency" AS ENUM ('DAILY', 'WEEKLY', 'CUSTOM');

-- CreateEnum
CREATE TYPE "mood_type" AS ENUM ('LAUGH_TEARS', 'ROLLING_LAUGH', 'GRINNING_SQUINT', 'VERY_HAPPY', 'BEAMING', 'WINK', 'SWEAT_SMILE', 'ZANY_SILLY', 'WINK_TONGUE', 'TONGUE_OUT', 'CLOWN', 'MONKEY_SEE_NO_EVIL', 'MONKEY_HEAR_NO_EVIL', 'MONKEY_SPEAK_NO_EVIL', 'GHOST', 'ALIEN', 'ROBOT', 'POOP', 'MELTING_FACE', 'SALUTING_FACE', 'RED_HEART', 'TWO_HEARTS', 'SPARKLING_HEART', 'GROWING_HEART', 'BEATING_HEART', 'REVOLVING_HEARTS', 'HEART_ARROW', 'HEART_GIFT', 'HEART_EYES_FACE', 'SMILING_HEARTS', 'FACE_BLOWING_KISS', 'HEART_CAT', 'HEART_HANDS', 'LOVE_LETTER', 'ROSE', 'TULIP', 'BOUQUET', 'STAR_STRUCK', 'FIRE', 'HIGH_VOLTAGE', 'SPARKLES_HYPE', 'COLLISION_IDEA', 'EXPLODING_HEAD', 'BRAIN', 'COOL_SUNGLASSES', 'PARTING_FACE', 'PARTY_POPPER', 'ROCKET', 'TROPHY', 'FLEXED_BICEPS', 'OK_HAND', 'RAISING_HANDS', 'NEUTRAL', 'EXPRESSIONLESS', 'EYE_ROLL', 'SMIRKING', 'UNAMUSED', 'WOOZY_CONFUSED', 'CONFUSED_FACE', 'DIAGONAL_MOUTH', 'THINKING', 'SHUSHING', 'SLEEPING', 'YAWNING', 'SLEEPY_FACE', 'TIRED_FACE', 'PERSEVERING', 'CONFOUNDED', 'FEARFUL', 'ANXIOUS_SWEAT', 'SCREAMING_FEAR', 'PENSIVE_SAD', 'DISAPPOINTED', 'WORRIED', 'CRYING', 'LOUDLY_CRYING', 'ENRAGED', 'SYMBOLS_MOUTH_ANGRY', 'HUFFING_ANGRY', 'BROKEN_HEART', 'SKULL_DEAD', 'HEADSTONE', 'CLOUD_RAIN_SAD', 'THUNDER_RAIN_SAD', 'MUSICAL_NOTE', 'MUSICAL_NOTES', 'MUSICAL_SCORE', 'MUSICAL_KEYBOARD', 'GUITAR', 'DRUM', 'SAXOPHONE', 'TRUMPET', 'VIOLIN', 'ACCORDION', 'MICROPHONE', 'HEADPHONE', 'RADIO', 'STUDIO_MICROPHONE', 'LEVEL_SLIDER', 'CONTROL_KNOBS', 'DVD', 'OPTICAL_DISC', 'VIDEOCASSETTE', 'SPEAKER_HIGH_VOLUME', 'SPEAKER_LOW_VOLUME', 'LOUDSPEAKER', 'MEGAHONE', 'MIRROR_BALL', 'CRESCENT_MOON', 'STAR', 'SPARKLES_MUSIC', 'DIZZY_STAR', 'NIGHT_WITH_STARS', 'MILKY_WAY', 'CANDLE', 'WINE_GLASS', 'HOT_BEVERAGE', 'CLOUD_RAIN_MUSIC', 'LAPTOP', 'DESKTOP_COMPUTER', 'KEYBOARD', 'COMPUTER_MOUSE', 'MOBILE_PHONE', 'WATCH', 'HAMMER_AND_WRENCH', 'WRENCH', 'GEAR', 'NUT_AND_BOLT', 'ALEMBIC_LAB', 'DNA', 'ANTENNA_BARS', 'ELECTRIC_PLUG', 'FLOPPY_DISK', 'CD_STORAGE', 'OPEN_FILE_FOLDER', 'FILE_FOLDER', 'MEMO', 'PUSHPIN', 'ROUND_PUSHPIN', 'COMPASS', 'WORLD_MAP', 'BAR_CHART', 'CHART_INCREASING', 'CHART_DECREASING', 'CHECK_MARK_BUTTON', 'CROSS_MARK', 'WARNING', 'STOP_SIGN', 'COUNTERCLOCKWISE_ARROWS', 'HOURGLASS_FLOWING', 'STOPWATCH', 'CHERRY_BLOSSOM', 'HIBISCUS', 'SUNFLOWER', 'BLOSSOM', 'TULIP_FLOWER', 'SEEDLING', 'HERB', 'FOUR_LEAF_CLOVER', 'EVERGREEN_TREE', 'DECIDUOUS_TREE', 'PALM_TREE', 'CACTUS', 'SHEAF_OF_RICE', 'FALLEN_LEAF', 'MAPLE_LEAF', 'MUSHROOM', 'WATER_WAVE', 'MOUNTAIN_SNOW', 'SUNRISE_OVER_MOUNTAIN', 'SUNRISE', 'SUN', 'SUN_BEHIND_SMALL_CLOUD', 'SUN_BEHIND_CLOUD', 'RAINBOW', 'MOTORCYCLE', 'AUTOMOBILE', 'TAXI', 'BUS', 'AIRPLANE', 'LOCOMOTIVE', 'BICYCLE', 'FUEL_PUMP', 'HOUSE', 'HOUSE_WITH_GARDEN', 'OFFICE_BUILDING', 'SCHOOL', 'CAMPING', 'BEACH_WITH_UMBRELLA', 'MOUNTAIN', 'JAPANESE_CASTLE', 'SHINTO_SHRINE', 'STATUE_OF_LIBERTY', 'STEAMING_BOWL', 'POT_OF_FOOD', 'CURRY_RICE', 'COOKED_RICE', 'RICE_BALL', 'SUSHI', 'FRIED_SHRIMP', 'DUMPLING', 'ODEN', 'HAMBURGER', 'PIZZA', 'FRENCH_FRIES', 'POULTRY_LEG', 'MEAT_ON_BONE', 'EGG', 'PANCAKES', 'CROISSANT', 'BREAD', 'GREEN_SALAD', 'SHAVED_ICE', 'SOFT_ICE_CREAM', 'SHORTCAKE', 'DOUGHNUT', 'COOKIE', 'CHOCOLATE_BAR', 'CANDY', 'BUBBLE_TEA', 'COFFEE_CUP', 'TEACUP_WITHOUT_HANDLE', 'CUP_WITH_STRAW', 'BEER_MUG', 'CLINKING_BEER_MUGS', 'CLINKING_GLASSES', 'THUMBS_UP', 'THUMBS_DOWN', 'CLAPPING_HANDS', 'RAISED_HANDS_GESTURE', 'HANDSHAKE', 'FOLDED_HANDS', 'CROSSED_FINGERS', 'VICTORY_HAND', 'LOVE_YOU_GESTURE', 'SIGN_OF_THE_HORNS', 'WAVING_HAND', 'HAND_WITH_FINGERS_SPLAYED', 'RAISED_HAND', 'VULCAN_SALUTE', 'BACKHAND_INDEX_POINTING_RIGHT', 'BACKHAND_INDEX_POINTING_LEFT', 'BACKHAND_INDEX_POINTING_UP', 'BACKHAND_INDEX_POINTING_DOWN', 'INDEX_POINTING_UP', 'LIGHT_BULB', 'KEY', 'LOCKED', 'UNLOCKED', 'BELL', 'BELL_WITH_SLASH', 'PIN_MARK', 'DIRECT_HIT', 'PUZZLE_PIECE', 'GAME_DIE', 'CHESS_PAWN', 'HOURGLASS_NOT_DONE', 'HOURGLASS_DONE', 'CALENDAR', 'SPIRAL_CALENDAR');

-- CreateEnum
CREATE TYPE "song_status" AS ENUM ('IDEA', 'WRITING', 'RECORDING', 'FINISHED');

-- CreateEnum
CREATE TYPE "song_language" AS ENUM ('LO', 'EN', 'TH', 'HMN', 'OTHER');

-- CreateEnum
CREATE TYPE "listening_status" AS ENUM ('PLAYING', 'PAUSED', 'COMPLETED', 'SKIPPED', 'STOPPED');

-- CreateEnum
CREATE TYPE "audio_kind" AS ENUM ('DEMO', 'RECORDING', 'MASTER', 'INSTRUMENTAL');

-- CreateEnum
CREATE TYPE "debt_direction" AS ENUM ('MONEY_I_OWE', 'MONEY_OWED_TO_ME');

-- CreateEnum
CREATE TYPE "debt_status" AS ENUM ('ACTIVE', 'PAID', 'CANCELLED');

-- CreateEnum
CREATE TYPE "document_status" AS ENUM ('PENDING_ISSUANCE', 'ISSUED', 'EXPIRED');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "english_first_name" TEXT,
    "english_last_name" TEXT,
    "nationality" TEXT,
    "ethnicGroup" TEXT,
    "religion" TEXT,
    "role" "Role" NOT NULL DEFAULT 'VIEWER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP,
    "country_name" TEXT,
    "province_name" TEXT,
    "district_name" TEXT,
    "village_name" TEXT,
    "userAgent" TEXT,
    "ipAddress" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_credentials" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "password" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "date_of_birth" DATE,
    "gender" TEXT,
    "bio" TEXT,
    "avatar" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_settings" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "currency_code" TEXT NOT NULL DEFAULT 'LAK',
    "locale" TEXT NOT NULL DEFAULT 'lo',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Vientiane',
    "date_format" TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
    "theme" TEXT NOT NULL DEFAULT 'SYSTEM',
    "week_starts_on" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_accounts" (
    "id" SERIAL NOT NULL,
    "account_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "id_token" TEXT,
    "access_token_expires_at" TIMESTAMP(3),
    "refresh_token_expires_at" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "auth_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verifications" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "action" "audit_action" NOT NULL,
    "entity" TEXT NOT NULL,
    "entity_id" INTEGER NOT NULL,
    "old_data" JSONB,
    "new_data" JSONB,
    "changed_fields" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "description" TEXT,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_categories" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "icon" TEXT,
    "color" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "activity_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activities" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "category_id" INTEGER,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "start_at" TIMESTAMP(3) NOT NULL,
    "end_at" TIMESTAMP(3),
    "is_all_day" BOOLEAN NOT NULL DEFAULT false,
    "color" TEXT,
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_journals" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "title" TEXT,
    "content" TEXT NOT NULL,
    "highlights" TEXT,
    "gratitude" TEXT,
    "lessons" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_journals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_moods" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "mood" "mood_type" NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_moods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goals" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "goal_status" NOT NULL DEFAULT 'NOT_STARTED',
    "start_date" DATE,
    "target_date" DATE,
    "completed_at" TIMESTAMP(3),
    "progress" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goal_progress_logs" (
    "id" SERIAL NOT NULL,
    "goal_id" INTEGER NOT NULL,
    "previous_progress" INTEGER NOT NULL,
    "progress" INTEGER NOT NULL,
    "status" "goal_status",
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goal_progress_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "habits" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "frequency" "habit_frequency" NOT NULL DEFAULT 'DAILY',
    "target_count" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "habits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "habit_logs" (
    "id" SERIAL NOT NULL,
    "habit_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT true,
    "count" INTEGER NOT NULL DEFAULT 1,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "habit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_records" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "topic" TEXT,
    "description" TEXT,
    "resource_url" TEXT,
    "learned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "duration_minutes" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "songs" (
    "id" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "language" "song_language" NOT NULL DEFAULT 'LO',
    "status" "song_status" NOT NULL DEFAULT 'IDEA',
    "genre" TEXT,
    "mood" "mood_type",
    "bpm" INTEGER,
    "music_key" TEXT,
    "description" TEXT,
    "cover_url" TEXT,
    "is_favorite" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "songs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "song_versions" (
    "id" TEXT NOT NULL,
    "song_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "lyrics" TEXT NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "song_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "song_audios" (
    "id" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "song_id" TEXT NOT NULL,
    "version_id" TEXT,
    "kind" "audio_kind" NOT NULL DEFAULT 'DEMO',
    "title" TEXT,
    "file_name" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "duration_seconds" INTEGER,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "song_audios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playlists" (
    "id" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "playlists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playlist_items" (
    "id" TEXT NOT NULL,
    "playlist_id" TEXT NOT NULL,
    "audio_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "playlist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_songs" (
    "journal_id" INTEGER NOT NULL,
    "song_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journal_songs_pkey" PRIMARY KEY ("journal_id","song_id")
);

-- CreateTable
CREATE TABLE "listening_histories" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "song_id" TEXT NOT NULL,
    "status" "listening_status" NOT NULL DEFAULT 'PLAYING',
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMP(3),
    "last_position" INTEGER NOT NULL DEFAULT 0,
    "duration" INTEGER NOT NULL DEFAULT 0,
    "completion_rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "source" TEXT,
    "source_id" TEXT,
    "device" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "listening_histories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance_accounts" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "type" "account_type" NOT NULL DEFAULT 'CASH',
    "currency_code" TEXT NOT NULL DEFAULT 'LAK',
    "opening_balance" BIGINT NOT NULL DEFAULT 0,
    "note" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "finance_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "finance_categories" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "type" "category_type" NOT NULL,
    "bucket" "budget_bucket",
    "icon" TEXT,
    "color" TEXT,
    "is_shared" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "finance_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "monthly_budgets" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "planned_income_amount" BIGINT NOT NULL DEFAULT 0,
    "needs_ratio" INTEGER NOT NULL DEFAULT 40,
    "wants_ratio" INTEGER NOT NULL DEFAULT 30,
    "savings_ratio" INTEGER NOT NULL DEFAULT 30,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "monthly_budgets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "category_budgets" (
    "id" SERIAL NOT NULL,
    "monthly_budget_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "planned_amount" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "category_budgets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "account_id" INTEGER NOT NULL,
    "category_id" INTEGER,
    "type" "transaction_type" NOT NULL,
    "bucket" "budget_bucket",
    "amount" BIGINT NOT NULL,
    "note" TEXT,
    "total_bill_amount" BIGINT,
    "shared_with" TEXT,
    "is_settled" BOOLEAN NOT NULL DEFAULT true,
    "transaction_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transfers" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "from_account_id" INTEGER NOT NULL,
    "to_account_id" INTEGER NOT NULL,
    "amount" BIGINT NOT NULL,
    "note" TEXT,
    "transferred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recurring_expenses" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "type" "transaction_type" NOT NULL DEFAULT 'EXPENSE',
    "amount" BIGINT NOT NULL,
    "bucket" "budget_bucket" NOT NULL DEFAULT 'NEEDS',
    "category_id" INTEGER,
    "account_id" INTEGER,
    "interval" "recurrence_interval" NOT NULL DEFAULT 'MONTHLY',
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "next_due_at" TIMESTAMP(3) NOT NULL,
    "last_generated_at" TIMESTAMP(3),
    "shared_with" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recurring_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recurring_expense_logs" (
    "id" SERIAL NOT NULL,
    "recurring_expense_id" INTEGER NOT NULL,
    "transaction_id" INTEGER,
    "due_at" TIMESTAMP(3) NOT NULL,
    "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recurring_expense_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "savings_goals" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "target_amount" BIGINT NOT NULL,
    "target_date" DATE,
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "savings_goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "savings_contributions" (
    "id" SERIAL NOT NULL,
    "savings_goal_id" INTEGER NOT NULL,
    "amount" BIGINT NOT NULL,
    "note" TEXT,
    "contributed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "savings_contributions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debts" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "direction" "debt_direction" NOT NULL,
    "person_name" TEXT NOT NULL,
    "title" TEXT,
    "description" TEXT,
    "principal_amount" BIGINT NOT NULL,
    "due_date" DATE,
    "status" "debt_status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "debts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debt_payments" (
    "id" SERIAL NOT NULL,
    "debt_id" INTEGER NOT NULL,
    "account_id" INTEGER NOT NULL,
    "transaction_id" INTEGER NOT NULL,
    "amount" BIGINT NOT NULL,
    "paid_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "debt_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "user_credentials_user_id_key" ON "user_credentials"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_user_id_key" ON "user_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_settings_user_id_key" ON "user_settings"("user_id");

-- CreateIndex
CREATE INDEX "auth_accounts_user_id_idx" ON "auth_accounts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "auth_accounts_provider_id_account_id_key" ON "auth_accounts"("provider_id", "account_id");

-- CreateIndex
CREATE INDEX "verifications_identifier_idx" ON "verifications"("identifier");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_created_at_idx" ON "audit_logs"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_action_created_at_idx" ON "audit_logs"("user_id", "action", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_entity_created_at_idx" ON "audit_logs"("user_id", "entity", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_entity_id_idx" ON "audit_logs"("entity", "entity_id");

-- CreateIndex
CREATE INDEX "activity_categories_user_id_is_active_idx" ON "activity_categories"("user_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "activity_categories_user_id_name_key" ON "activity_categories"("user_id", "name");

-- CreateIndex
CREATE INDEX "activities_user_id_start_at_idx" ON "activities"("user_id", "start_at");

-- CreateIndex
CREATE INDEX "activities_category_id_idx" ON "activities"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "daily_journals_user_id_date_key" ON "daily_journals"("user_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_moods_user_id_date_key" ON "daily_moods"("user_id", "date");

-- CreateIndex
CREATE INDEX "goals_user_id_status_idx" ON "goals"("user_id", "status");

-- CreateIndex
CREATE INDEX "goal_progress_logs_goal_id_created_at_idx" ON "goal_progress_logs"("goal_id", "created_at");

-- CreateIndex
CREATE INDEX "habits_user_id_is_active_idx" ON "habits"("user_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "habit_logs_habit_id_date_key" ON "habit_logs"("habit_id", "date");

-- CreateIndex
CREATE INDEX "learning_records_user_id_learned_at_idx" ON "learning_records"("user_id", "learned_at");

-- CreateIndex
CREATE INDEX "songs_user_id_status_idx" ON "songs"("user_id", "status");

-- CreateIndex
CREATE INDEX "songs_user_id_updated_at_idx" ON "songs"("user_id", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "song_versions_song_id_version_number_key" ON "song_versions"("song_id", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "song_audios_storage_key_key" ON "song_audios"("storage_key");

-- CreateIndex
CREATE INDEX "song_audios_song_id_idx" ON "song_audios"("song_id");

-- CreateIndex
CREATE INDEX "song_audios_user_id_created_at_idx" ON "song_audios"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "playlists_user_id_name_key" ON "playlists"("user_id", "name");

-- CreateIndex
CREATE INDEX "playlist_items_playlist_id_position_idx" ON "playlist_items"("playlist_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "playlist_items_playlist_id_audio_id_key" ON "playlist_items"("playlist_id", "audio_id");

-- CreateIndex
CREATE INDEX "journal_songs_song_id_idx" ON "journal_songs"("song_id");

-- CreateIndex
CREATE INDEX "listening_histories_user_id_started_at_idx" ON "listening_histories"("user_id", "started_at");

-- CreateIndex
CREATE INDEX "listening_histories_song_id_started_at_idx" ON "listening_histories"("song_id", "started_at");

-- CreateIndex
CREATE INDEX "listening_histories_status_idx" ON "listening_histories"("status");

-- CreateIndex
CREATE INDEX "finance_accounts_user_id_is_active_idx" ON "finance_accounts"("user_id", "is_active");

-- CreateIndex
CREATE INDEX "finance_categories_user_id_type_idx" ON "finance_categories"("user_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "finance_categories_user_id_name_type_key" ON "finance_categories"("user_id", "name", "type");

-- CreateIndex
CREATE INDEX "monthly_budgets_user_id_year_idx" ON "monthly_budgets"("user_id", "year");

-- CreateIndex
CREATE UNIQUE INDEX "monthly_budgets_user_id_month_year_key" ON "monthly_budgets"("user_id", "month", "year");

-- CreateIndex
CREATE UNIQUE INDEX "category_budgets_monthly_budget_id_category_id_key" ON "category_budgets"("monthly_budget_id", "category_id");

-- CreateIndex
CREATE INDEX "transactions_user_id_transaction_at_idx" ON "transactions"("user_id", "transaction_at");

-- CreateIndex
CREATE INDEX "transactions_account_id_transaction_at_idx" ON "transactions"("account_id", "transaction_at");

-- CreateIndex
CREATE INDEX "transactions_category_id_idx" ON "transactions"("category_id");

-- CreateIndex
CREATE INDEX "transactions_type_transaction_at_idx" ON "transactions"("type", "transaction_at");

-- CreateIndex
CREATE INDEX "transfers_user_id_transferred_at_idx" ON "transfers"("user_id", "transferred_at");

-- CreateIndex
CREATE INDEX "transfers_from_account_id_idx" ON "transfers"("from_account_id");

-- CreateIndex
CREATE INDEX "transfers_to_account_id_idx" ON "transfers"("to_account_id");

-- CreateIndex
CREATE INDEX "recurring_expenses_user_id_is_active_next_due_at_idx" ON "recurring_expenses"("user_id", "is_active", "next_due_at");

-- CreateIndex
CREATE UNIQUE INDEX "recurring_expense_logs_transaction_id_key" ON "recurring_expense_logs"("transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "recurring_expense_logs_recurring_expense_id_due_at_key" ON "recurring_expense_logs"("recurring_expense_id", "due_at");

-- CreateIndex
CREATE INDEX "savings_goals_user_id_is_completed_idx" ON "savings_goals"("user_id", "is_completed");

-- CreateIndex
CREATE INDEX "savings_contributions_savings_goal_id_contributed_at_idx" ON "savings_contributions"("savings_goal_id", "contributed_at");

-- CreateIndex
CREATE INDEX "debts_user_id_status_idx" ON "debts"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "debt_payments_transaction_id_key" ON "debt_payments"("transaction_id");

-- CreateIndex
CREATE INDEX "debt_payments_debt_id_paid_at_idx" ON "debt_payments"("debt_id", "paid_at");

-- AddForeignKey
ALTER TABLE "user_credentials" ADD CONSTRAINT "user_credentials_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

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
