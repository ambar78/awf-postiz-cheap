"use client";

import { useSession } from "next-auth/react";
import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { FaCheck, FaInfoCircle } from "react-icons/fa";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";

const PLANS = [
  { id: "basic", name: "Basic Pack", price: "₹499", credits: 100, description: "Perfect for testing custom prompts and exploring styles." },
  { id: "standard", name: "Standard Pack", price: "₹999", credits: 250, description: "Ideal for regular creators wanting high resolution outputs." },
  { id: "pro", name: "Professional Pack", price: "₹1,999", credits: 600, description: "Designed for power users demanding batch exports and high speed.", popular: true },
  { id: "business", name: "Business Pack", price: "₹4,999", credits: 2000, description: "Maximum value pack for agency workflows and large volume generations." }
];

export default function Pricing() {
  const { status } = useSession();
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [manualPlan, setManualPlan] = useState(null);
  const [utr, setUtr] = useState("");

  const handleCheckout = async (planId) => {
    if (status !== "authenticated") { toast.error("Please sign in before purchasing credits."); return; }
    setLoadingPlan(planId);
    try {
      const { data } = await axios.post("/api/checkout", { planId });
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = resolve;
          script.onerror = () => reject(new Error("Could not load Razorpay checkout"));
          document.body.appendChild(script);
        });
      }
      const checkout = new window.Razorpay({
        key: data.keyId, order_id: data.order.id, amount: data.order.amount,
        currency: data.order.currency, name: "AI Social Media Scheduler",
        description: "Credit package purchase",
        prefill: {}, theme: { color: "#612bd3" },
        handler: async (response) => {
          try {
            await axios.post("/api/checkout/verify", response);
            toast.success("Payment verified. Credits have been added.");
            window.location.reload();
          } catch (error) { toast.error(error.response?.data?.error || "Payment verification failed. Contact support with your payment ID."); }
        },
      });
      checkout.on("payment.failed", (event) => toast.error(event.error?.description || "Payment failed"));
      checkout.open();
    } catch (error) {
      toast.error(error.response?.data?.error || error.message || "Unable to start Razorpay checkout");
    } finally { setLoadingPlan(null); }
  };

  const submitManualUpi = async () => {
    if (!utr.trim()) { toast.error("Enter the UPI transaction reference / UTR."); return; }
    try {
      const { data } = await axios.post("/api/checkout/upi", { planId: manualPlan, utr });
      toast.success(data.message);
      setManualPlan(null); setUtr("");
    } catch (error) { toast.error(error.response?.data?.error || "Could not submit transfer"); }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8 flex flex-col gap-8 items-center select-none text-slate-900 dark:text-white transition-colors duration-200">
      <Toaster position="top-right" />
      <div className="w-full flex flex-col gap-8 items-center">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#612bd3]/10 border border-[#612bd3]/20 rounded-full mb-1">
            <FaInfoCircle className="text-[#612bd3] dark:text-[#8c66ff] text-xs" />
            <span className="text-[10px] font-black text-[#612bd3] dark:text-[#8c66ff] uppercase tracking-widest">Pricing Plans · INR</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight uppercase">Buy Credit Packs</h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-lg leading-relaxed">Pay securely with Razorpay (UPI, cards and supported methods), or transfer directly to our UPI ID and submit the UTR for manual confirmation.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-5xl">
          {PLANS.map((plan) => (
            <div key={plan.id} className={`relative bg-white dark:bg-[#1a1919] border rounded-xl p-6 flex flex-col justify-between gap-6 transition-all hover:shadow-xl ${plan.popular ? "border-[#612bd3] shadow-lg" : "border-zinc-200 dark:border-[#252525]"}`}>
              {plan.popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#612bd3] text-white text-[9px] font-black uppercase px-3 py-1 rounded-full">Most Popular</span>}
              <div className="space-y-4">
                <div><h3 className="text-sm font-extrabold uppercase">{plan.name}</h3><p className="text-2xl font-black">{plan.price}</p></div>
                <div className="text-xs bg-[#612bd3]/10 border border-[#612bd3]/20 p-3 rounded-lg text-center font-extrabold text-[#612bd3]">{plan.credits} Art Credits</div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 min-h-[3rem]">{plan.description}</p>
                <ul className="space-y-2 border-t pt-4 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  <li className="flex items-center gap-2"><FaCheck />Dynamic aspect ratios</li>
                  <li className="flex items-center gap-2"><FaCheck />HD image downloads</li>
                  <li className="flex items-center gap-2"><FaCheck />No subscription required</li>
                </ul>
              </div>
              <div className="space-y-2">
                <button onClick={() => handleCheckout(plan.id)} disabled={loadingPlan !== null} className="w-full py-3 rounded-xl text-xs font-bold bg-[#612bd3] hover:bg-[#7237e8] text-white disabled:opacity-50">{loadingPlan === plan.id ? "Opening..." : "Pay with Razorpay"}</button>
                <button onClick={() => { setManualPlan(plan.id); setUtr(""); }} className="w-full py-2 rounded-xl text-xs font-bold border border-zinc-300 dark:border-zinc-700">Pay directly by UPI</button>
              </div>
            </div>
          ))}
        </div>
        {manualPlan && <div className="w-full max-w-lg rounded-xl border border-zinc-200 dark:border-zinc-700 p-5 space-y-3">
          <h2 className="font-bold">Direct UPI transfer · {PLANS.find(p => p.id === manualPlan)?.price}</h2>
          <p className="text-sm">Send the exact amount to this UPI ID:</p>
          <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 p-3"><strong className="break-all">{process.env.NEXT_PUBLIC_UPI_ID || "tahseenamar85@oksbi"}</strong><button onClick={() => { navigator.clipboard?.writeText(process.env.NEXT_PUBLIC_UPI_ID || "tahseenamar85@oksbi"); toast.success("UPI ID copied"); }} className="text-sm underline">Copy</button></div>
          <label className="block text-sm font-semibold" htmlFor="upi-utr">UPI transaction reference / UTR</label>
          <input id="upi-utr" value={utr} onChange={e => setUtr(e.target.value)} className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent p-3 text-sm" placeholder="Enter transaction UTR" />
          <p className="text-xs text-zinc-500">Credits are not added automatically for direct transfers. Your payment must be checked and approved by the site administrator.</p>
          <div className="flex gap-2"><button onClick={submitManualUpi} className="rounded-lg bg-[#612bd3] px-4 py-2 text-sm text-white">Submit for verification</button><button onClick={() => setManualPlan(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button></div>
        </div>}
      </div>
    </div>
  );
}
