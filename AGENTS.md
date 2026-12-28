<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Phone app
- The native app lives in `expo/` (Expo Router, NativeWind) beside the TanStack Start web app and shares its Lovable Cloud backend and accounts. Why: one set of data and logins for web and phone.
- Phone screens read and write data only through the generated `expo/lib/api.gen.ts`; each operation is declared under `src/routes/api/public/` with schemas in `src/lib/api-schemas/`. Why: installed builds depend on those schemas, so they change additively.
- Logic the web's server functions and the phone's routes both need lives in `src/lib/*.server.ts` helpers that each side calls. Why: one rule set for both apps.
- Phone screens take sign-in from `expo/lib/session.ts` only. Why: one place to bind the account provider.
