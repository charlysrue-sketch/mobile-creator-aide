import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const PREMIUM_PRICE_ID = "price_1U3mFTPIQfefEmfcow1qaqKk";
export const PREMIUM_PRODUCT_ID = "prod_V3u3ZVR3egXLr6";

function form(params: Record<string, string>) {
  return new URLSearchParams(params).toString();
}

async function stripeRequest<T>(
  path: string,
  init?: { method?: string; body?: string },
): Promise<T> {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Stripe-Version": "2025-08-27.basil",
    },
    ...(init?.body ? { body: init.body } : {}),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`[stripe] ${path} failed [${res.status}]: ${text}`);
    throw new Error(`Stripe request failed [${res.status}]: ${text}`);
  }
  return JSON.parse(text) as T;
}

function getOrigin() {
  const request = getRequest();
  const origin = request?.headers.get("origin");
  if (origin) return origin;
  if (request?.url) return new URL(request.url).origin;
  return "http://localhost:8080";
}

async function findCustomerId(email: string): Promise<string | null> {
  const list = await stripeRequest<{ data: { id: string }[] }>(
    `customers?email=${encodeURIComponent(email)}&limit=1`,
  );
  return list.data[0]?.id ?? null;
}

function emailFromClaims(claims: Record<string, unknown>): string {
  const email = claims["email"];
  if (typeof email !== "string" || !email) {
    throw new Error("No email available for this account");
  }
  return email;
}

export const checkSubscription = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = emailFromClaims(context.claims as Record<string, unknown>);
    const customerId = await findCustomerId(email);
    if (!customerId) return { subscribed: false, subscription_end: null as string | null };

    const subs = await stripeRequest<{
      data: { current_period_end: number; items: { data: { price: { id: string } }[] } }[];
    }>(`subscriptions?customer=${customerId}&status=active&limit=1`);

    const sub = subs.data[0];
    if (!sub) return { subscribed: false, subscription_end: null as string | null };

    return {
      subscribed: true,
      subscription_end: new Date(sub.current_period_end * 1000).toISOString(),
    };
  });

export const createCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = emailFromClaims(context.claims as Record<string, unknown>);
    const customerId = await findCustomerId(email);
    const origin = getOrigin();

    const params: Record<string, string> = {
      mode: "subscription",
      "line_items[0][price]": PREMIUM_PRICE_ID,
      "line_items[0][quantity]": "1",
      success_url: `${origin}/subscription?success=1`,
      cancel_url: `${origin}/subscription?canceled=1`,
    };
    if (customerId) params["customer"] = customerId;
    else params["customer_email"] = email;

    const session = await stripeRequest<{ url: string }>("checkout/sessions", {
      method: "POST",
      body: form(params),
    });
    return { url: session.url };
  });

export const createPortalSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = emailFromClaims(context.claims as Record<string, unknown>);
    const customerId = await findCustomerId(email);
    if (!customerId) throw new Error("No Stripe customer found for this account");

    const session = await stripeRequest<{ url: string }>("billing_portal/sessions", {
      method: "POST",
      body: form({ customer: customerId, return_url: `${getOrigin()}/subscription` }),
    });
    return { url: session.url };
  });

export const ADMIN_EMAIL = "charlys_rue@hotmail.com";

export const getReportsAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = emailFromClaims(context.claims as Record<string, unknown>);
    if (email.toLowerCase() === ADMIN_EMAIL) {
      return { allowed: true, isAdmin: true, subscribed: false };
    }
    const customerId = await findCustomerId(email);
    if (!customerId) return { allowed: false, isAdmin: false, subscribed: false };
    const subs = await stripeRequest<{ data: { id: string }[] }>(
      `subscriptions?customer=${customerId}&status=active&limit=1`,
    );
    const subscribed = subs.data.length > 0;
    return { allowed: subscribed, isAdmin: false, subscribed };
  });

export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { cancelSubscription: boolean }) => ({
    cancelSubscription: Boolean(input?.cancelSubscription),
  }))
  .handler(async ({ data, context }) => {
    const userId = context.userId;
    const email = emailFromClaims(context.claims as Record<string, unknown>);

    if (data.cancelSubscription) {
      const customerId = await findCustomerId(email);
      if (customerId) {
        const subs = await stripeRequest<{ data: { id: string }[] }>(
          `subscriptions?customer=${customerId}&status=active&limit=100`,
        );
        for (const sub of subs.data) {
          await stripeRequest(`subscriptions/${sub.id}`, { method: "DELETE" });
        }
      }
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    await supabaseAdmin.from("transactions").delete().eq("user_id", userId);
    await supabaseAdmin.from("monthly_budgets").delete().eq("user_id", userId);
    await supabaseAdmin.from("monthly_snapshots").delete().eq("user_id", userId);
    await supabaseAdmin.from("transaction_drafts").delete().eq("user_id", userId);
    await supabaseAdmin.from("analytics_events").delete().eq("user_id", userId);
    await supabaseAdmin.from("user_roles").delete().eq("user_id", userId);
    await supabaseAdmin.from("profiles").delete().eq("id", userId);

    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) throw new Error(error.message);

    return { ok: true };
  });
