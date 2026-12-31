import crypto from "crypto";
import config from "../config";
import { prisma } from "../prisma";

function signatureMatches(expected, received) {
  if (!received || !/^[a-f0-9]{64}$/i.test(received)) return false;
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(received, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const BillingService = {
  getPlan(planId) {
    const plan = config.razorpay.plans[planId];
    if (!plan) throw new Error("Invalid credit package");
    return plan;
  },

  async createRazorpayOrder(userId, planId) {
    const plan = this.getPlan(planId);
    if (!config.razorpay.keyId || !config.razorpay.keySecret) {
      throw new Error("Razorpay is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Vercel.");
    }
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(config.razorpay.keyId + ":" + config.razorpay.keySecret).toString("base64"),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: plan.amount, currency: "INR", receipt: "credits_" + crypto.randomUUID(),
        notes: { userId, planId, credits: String(plan.credits) },
      }),
    });
    const order = await response.json();
    if (!response.ok) throw new Error(order.error?.description || "Could not create Razorpay order");
    await prisma.payment.create({
      data: { userId, planId, credits: plan.credits, amountPaise: plan.amount, method: "RAZORPAY", status: "PENDING", razorpayOrderId: order.id },
    });
    return order;
  },

  async verifyRazorpayPayment(userId, { razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
    const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: razorpay_order_id } });
    if (!payment || payment.userId !== userId) throw new Error("Payment order not found");
    const expected = crypto.createHmac("sha256", config.razorpay.keySecret)
      .update(razorpay_order_id + "|" + razorpay_payment_id).digest("hex");
    if (!signatureMatches(expected, razorpay_signature)) throw new Error("Invalid payment signature");
    await this.markPaid(razorpay_order_id, razorpay_payment_id);
    return { success: true, credits: payment.credits };
  },

  async markPaid(orderId, paymentId) {
    return prisma.$transaction(async (tx) => {
      const result = await tx.payment.updateMany({
        where: { razorpayOrderId: orderId, status: "PENDING" },
        data: { status: "PAID", razorpayPaymentId: paymentId },
      });
      if (result.count === 1) {
        const payment = await tx.payment.findUnique({ where: { razorpayOrderId: orderId } });
        await tx.user.update({ where: { id: payment.userId }, data: { credits: { increment: payment.credits } } });
      }
      return { success: true, alreadyProcessed: result.count === 0 };
    });
  },

  async handleWebhook(body, signature) {
    if (!config.razorpay.webhookSecret) throw new Error("Razorpay webhook secret is not configured");
    const expected = crypto.createHmac("sha256", config.razorpay.webhookSecret).update(body).digest("hex");
    if (!signatureMatches(expected, signature)) throw new Error("Invalid Razorpay webhook signature");
    const event = JSON.parse(body);
    if (event.event === "payment.captured") {
      const entity = event.payload?.payment?.entity;
      if (entity?.order_id && entity?.id) await this.markPaid(entity.order_id, entity.id);
    }
    return { received: true };
  },

  async createManualUpiRequest(userId, planId, utr) {
    const plan = this.getPlan(planId);
    const cleanUtr = String(utr || "").trim();
    if (cleanUtr.length < 8 || cleanUtr.length > 40) throw new Error("Enter a valid UPI transaction reference / UTR");
    return prisma.payment.create({
      data: { userId, planId, credits: plan.credits, amountPaise: plan.amount, method: "UPI_MANUAL", status: "PENDING", utr: cleanUtr },
      select: { id: true, status: true, credits: true },
    });
  },
};
