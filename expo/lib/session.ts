// Sign-in for the phone, on the same accounts as the web app. Screens import from here only.
// The phone's account connection is not installed yet, so every call reports that plainly.

export const SIGN_IN_READY: boolean = false;

export class SignInUnavailableError extends Error {
  constructor() {
    super("Sign-in is not connected yet");
    this.name = "SignInUnavailableError";
  }
}

export function useSession(): { userId: string | null; email: string | null; loading: boolean } {
  return { userId: null, email: null, loading: false };
}

export async function signIn(_email: string, _password: string): Promise<void> {
  throw new SignInUnavailableError();
}

export async function signUp(_email: string, _password: string, _fullName: string): Promise<void> {
  throw new SignInUnavailableError();
}

export async function signOut(): Promise<void> {}
