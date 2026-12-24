-- Password reset (gap #1)
ALTER TABLE "User" ADD COLUMN "passwordResetTokenHash" TEXT;
ALTER TABLE "User" ADD COLUMN "passwordResetExpiresAt" TIMESTAMP(3);

-- Booking amount charged / advance received (gap #2)
ALTER TABLE "Booking" ADD COLUMN "amountChargedPaise" INTEGER;
ALTER TABLE "Booking" ADD COLUMN "advanceReceivedPaise" INTEGER;

-- Agency QR code URL for invoices (gap #5)
ALTER TABLE "Business" ADD COLUMN "qrCodeUrl" TEXT;
