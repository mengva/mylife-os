-- DropIndex
DROP INDEX "user_devices_user_id_device_fingerprint_key";

-- CreateIndex
CREATE INDEX "user_devices_user_id_device_fingerprint_idx" ON "user_devices"("user_id", "device_fingerprint");

-- CreateIndex
CREATE INDEX "user_devices_user_id_is_trusted_revoked_at_idx" ON "user_devices"("user_id", "is_trusted", "revoked_at");

-- CreateIndex
CREATE INDEX "user_sessions_device_id_revoked_at_idx" ON "user_sessions"("device_id", "revoked_at");
