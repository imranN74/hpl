-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('UNPAID', 'PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "Player" ADD COLUMN "payment" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Player" ADD COLUMN "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNPAID';
ALTER TABLE "Player" ADD COLUMN "paymentScreenshot" TEXT;
ALTER TABLE "Player" ADD COLUMN "paymentRejectionReason" TEXT;
