-- CreateTable
CREATE TABLE "payment_admin" (
    "id" TEXT NOT NULL,
    "qrImageUrl" TEXT NOT NULL,
    "upiId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_admin_pkey" PRIMARY KEY ("id")
);
