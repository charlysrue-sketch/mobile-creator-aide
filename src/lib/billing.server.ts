// Stripe and account helpers shared by the web's server functions and the phone app's API routes.

export const ADMIN_EMAIL = "charlys_rue@hotmail.com";

export async function stripeRequest<T>(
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

export async function findCustomerId(email: string): Promise<string | null> {
  const list = await stripeRequest<{ data: { id: string }[] }>(
    `customers?email=${encodeURIComponent(email)}&limit=1`,
  );
  return list.data[0]?.id ?? null;
}

// Reports and the AI assistant: the admin account, or an active Premium subscription.
export async function getReportsAccessFor(email: string) {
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
}

export async function deleteUserAccount(
  userId: string,
  email: string,
  cancelSubscription: boolean,
): Promise<void> {
  if (cancelSubscription) {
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
}
