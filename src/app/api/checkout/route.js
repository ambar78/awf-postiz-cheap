import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { BillingService } from "@/lib/services/billing";

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.id.startsWith("demo-user-")) {
      return NextResponse.json({ error: "Please sign in with an account linked to the database to purchase credits." }, { status: 401 });
    }
    const { planId } = await req.json();
    const order = await BillingService.createRazorpayOrder(session.user.id, planId);
    return NextResponse.json({ order, keyId: process.env.RAZORPAY_KEY_ID });
  } catch (error) {
    console.error("[RAZORPAY_ORDER]", error);
    return NextResponse.json({ error: error.message || "Unable to create payment order" }, { status: 400 });
  }
}
