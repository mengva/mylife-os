-- "Remember me": whether the session is long-lived (30 days idle / 90 days max) or
-- short-lived (12 hours idle, browser-session cookie). Existing sessions stay long-lived.
ALTER TABLE "user_sessions" ADD COLUMN "is_persistent" BOOLEAN NOT NULL DEFAULT true;
