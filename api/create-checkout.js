import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Quikcare now has ONE plan: "pro".
// Uses the STRIPE_PRICE_ID env var if set on Vercel, otherwise the existing £99 price.
const PLAN = "pro";
const PRICE_ID = process.env.STRIPE_PRICE_ID || "price_1TLfXXRjwUXgt5tuQcHs8U6T";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { email } = req.body || {};
  const plan = PLAN;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      customer_email: email || undefined,
      line_items: [
        {
          price: PRICE_ID,
          quantity: 1,
        },
      ],
      metadata: {
        plan,
      },
      success_url: `https://quikcare.co.uk/agency/register?session_id={CHECKOUT_SESSION_ID}&plan=${plan}`,
      cancel_url: `https://quikcare.co.uk/#pricing`,
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return res.status(500).json({ error: "Failed to create checkout session" });
  }
}
