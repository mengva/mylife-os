-- CreateTable
CREATE TABLE "device_verifications" (
    "id" TEXT NOT NULL,
    "challenge_id" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "device_fingerprint" TEXT NOT NULL,
    "user_agent" TEXT,
    "otp_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 5,
    "last_sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified_at" TIMESTAMP(3),
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "device_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "device_verifications_challenge_id_key" ON "device_verifications"("challenge_id");

-- CreateIndex
CREATE INDEX "device_verifications_user_id_device_fingerprint_idx" ON "device_verifications"("user_id", "device_fingerprint");

-- CreateIndex
CREATE INDEX "device_verifications_challenge_id_idx" ON "device_verifications"("challenge_id");

-- AddForeignKey
ALTER TABLE "device_verifications" ADD CONSTRAINT "device_verifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
