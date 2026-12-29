// Sign-in for the phone, on the same accounts as the web app. Screens import from here only.
import { supabase } from "../integrations/supabase/client";
import { signIn as passwordSignIn, signOut as endSession, useSession as useAccountSession } from "./supabase-auth";

/** The account was created but its email must be confirmed before the first sign-in. */
export class ConfirmEmailError extends Error {
  constructor() {
    super("Confirm your email to finish creating the account");
    this.name = "ConfirmEmailError";
  }
}

export function useSession(): { userId: string | null; email: string | null; loading: boolean } {
  const { session, loading } = useAccountSession();
  return { userId: session?.user.id ?? null, email: session?.user.email ?? null, loading };
}

export async function signIn(email: string, password: string): Promise<void> {
  await passwordSignIn(email, password);
}

// Sends the name the same way the web app does, so the profile is created with it.
export async function signUp(email: string, password: string, fullName: string): Promise<void> {
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
  if (error) throw error;
  if (!data.session) throw new ConfirmEmailError();
}

export async function signOut(): Promise<void> {
  await endSession();
}
