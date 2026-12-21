# Email and password authentication

## Existing users

If you are signed in, open **Settings → Account → Set or change password** before signing out. Enter a new password twice and save. This updates the current Auth user. No new account, profile migration or progress copy is needed. Keep this session open while testing sign-in on another device.

If you previously used email codes and are signed out, use **Forgot password?** with your existing email. Use the recovery link to choose a password. Return to the installed app and sign in with your email and password. If the project cannot send mail to your address, keep any active session and set a password there.

## Supabase dashboard

1. Keep the existing project, auth users, database, VITE_SUPABASE_URL and publishable key. No database or RLS migration is required.
2. In Authentication → Sign In / Providers, keep Email enabled, allow registration and keep **Confirm email enabled**. The app requires eight characters for new passwords. Supabase can enforce a stronger policy. Existing passwords are accepted at sign-in without a new minimum.
3. In Authentication → Email Templates, use the built-in **Confirm signup** and **Reset password** templates. If the previous code-only template was applied, restore the default confirmation link containing `{{ .ConfirmationURL }}`. Remove any previously installed code-only override for Magic Link if it is no longer needed. This app no longer requests magic links. Local configuration uses the default templates. Editing local files does not modify hosted settings.
4. In Authentication → URL Configuration, set Site URL to the deployed HTTPS origin and allow the exact root callback URL including the trailing slash. Add the localhost root for development if needed. Confirmation and recovery emails use the current origin's root. The Supabase SDK processes the email link on that page.
5. Leave custom SMTP off. [Supabase's built-in mailer](https://supabase.com/docs/guides/auth/auth-smtp) restricts delivery to project team addresses and enforces low rate limits. **With this setup, arbitrary public addresses cannot reliably register or recover accounts.** Password sign-in for an existing confirmed account requires no mail delivery. Do not grant unrelated users project access to work around email restrictions.

## Installed PWA behavior

Normal sign-in calls signInWithPassword inside the installed app. There is no navigation, email handoff or redirect during this step. The Supabase client stores the session in the current app context. Confirmation and recovery are separate email actions. Their links can open Safari. After confirming or saving a new password, reopen Fretwise from the Home Screen and sign in there. A separate Safari session is not needed for subsequent password sign-ins.

Recovery links invoke the SDK's PASSWORD_RECOVERY event. The app opens Settings for the authenticated recovery user. Check the email shown before saving. For invalid or expired links request a fresh recovery email. For a recently created unconfirmed account, try signing in and select **Resend confirmation** if prompted.

## Verification

Run npm test with blank VITE variables. tests/password.test.ts runs the Supabase JS client against simulated HTTP responses. The suite covers registration, confirmation resend, unsuccessful and successful password login, persisted account password setup, sign-out and sign-in with preserved progress, reset requests, recovery sessions and expired links.

For a live check, use a test project and eligible email addresses. Confirm registration remains gated before clicking the confirmation link. Test existing signed-in account migration, then direct sign-in from the iPhone Home Screen with Safari closed. Quit and reopen the PWA, verify identity and history, and sync a new exercise to a second device. Follow a fresh reset link, change the password and verify the old password fails and the new one succeeds. Check expired-link handling and rate limits. Never record actual passwords or callback credentials in test logs.

Reference: [Supabase password authentication](https://supabase.com/docs/guides/auth/passwords).
