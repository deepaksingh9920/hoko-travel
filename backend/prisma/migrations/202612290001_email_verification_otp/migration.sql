-- Email verification 8-digit OTP alongside link verification
ALTER TABLE "User" ADD COLUMN "emailVerificationOtpHash" TEXT;
ALTER TABLE "User" ADD COLUMN "emailVerificationOtpAttempts" INTEGER NOT NULL DEFAULT 0;
