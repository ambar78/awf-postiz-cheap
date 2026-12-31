const config = {
  appName: "Free Ai Social Media Scheduler",
  auth: {
    google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET },
    secret: process.env.NEXTAUTH_SECRET,
    url: process.env.NEXTAUTH_URL || "http://localhost:3000",
    webhook_url: process.env.WEBHOOK_URL || process.env.NEXTAUTH_URL || "http://localhost:3000",
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
    upiId: process.env.NEXT_PUBLIC_UPI_ID || "tahseenamar85@oksbi",
    plans: {
      basic: { id: "basic", name: "Basic Pack", credits: 100, amount: 49900 },
      standard: { id: "standard", name: "Standard Pack", credits: 250, amount: 99900 },
      pro: { id: "pro", name: "Professional Pack", credits: 600, amount: 199900 },
      business: { id: "business", name: "Business Pack", credits: 2000, amount: 499900 },
    },
  },
  ai: { apiKey: process.env.MUAPIAPP_API_KEY, generationCost: 1 },
};
export default config;
