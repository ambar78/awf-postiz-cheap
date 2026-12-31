import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { BillingService } from "@/lib/services/billing";

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.id.startsWith("demo-user-")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const result = await BillingService.verifyRazorpayPayment(session.user.id, await req.json());
    return NextResponse.json(result);
  } catch (error) {
    console.error("[RAZORPAY_VERIFY]", error);
    return NextResponse.json({ error: error.message || "Payment verification failed" }, { status: 400 });
  }
}
