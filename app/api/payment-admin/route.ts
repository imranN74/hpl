import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import { getCurrentAccount } from "@/lib/auth";

/* -------------------- */
/* Validation Schema */
/* -------------------- */
const paymentAdminSchema = z.object({
  qrImageUrl: z.string().url(),
  upiId: z.string().min(3),
  name: z.string().min(2),
  phone: z.string().min(10),
});

/* -------------------- */
/* GET: Latest Payment Admin */
/* -------------------- */
export async function GET() {
  try {
    const paymentAdmin = await prisma.paymentAdmin.findFirst({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        qrImageUrl: true,
        upiId: true,
        name: true,
        phone: true,
      },
    });

    if (!paymentAdmin) {
      return NextResponse.json(
        { message: "Payment admin not configured" },
        { status: 404 }
      );
    }

    return NextResponse.json(paymentAdmin, { status: 200 });
  } catch (error) {
    console.error("GET PAYMENT ADMIN ERROR:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}

/* -------------------- */
/* POST: Create Payment Admin */
/* -------------------- */
export async function POST(req: Request) {
  try {
    const account = await getCurrentAccount(req);

    if (
      !account.isLoggedIn ||
      account.accountType !== "USER" ||
      account.user.role !== "ADMIN"
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const data = paymentAdminSchema.parse(body);

    const paymentAdmin = await prisma.paymentAdmin.create({
      data: {
        qrImageUrl: data.qrImageUrl,
        upiId: data.upiId,
        name: data.name,
        phone: data.phone,
      },
    });

    return NextResponse.json(
      {
        success: true,
        paymentAdmin,
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json({ error: error.errors }, { status: 400 });
    }

    console.error(error);
    return NextResponse.json(
      {
        error: "Failed to create payment admin",
        details: error?.message ?? String(error),
      },
      { status: 500 }
    );
  }
}
