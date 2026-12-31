import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { BillingService } from "@/lib/services/billing";

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.id.startsWith("demo-user-")) return NextResponse.json({ error: "Please sign in to submit a payment reference." }, { status: 401 });
    const { planId, utr } = await req.json();
    const payment = await BillingService.createManualUpiRequest(session.user.id, planId, utr);
    return NextResponse.json({ success: true, payment, message: "UPI transfer submitted for manual verification. Credits will be added after the payment is confirmed." });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Could not submit UPI transfer" }, { status: 400 });
  }
}
