# Email codes for the installed Fretwise PWA

## Hosted Supabase setup

Use the **existing** Supabase project and its existing URL and publishable key. Account IDs and learning events stay in place. No database migration or user recreation is required.

1. In Authentication → Sign In / Providers, enable Email, allow new users to sign up and enable Confirm email. Keep the existing project and site URL. Set the email OTP length to six digits. The app accepts 6–10 digits, including leading zeroes. Choose an expiry appropriate for your users. The local example uses 3,600 seconds. The app waits 60 seconds before offering resend. Supabase still enforces its own expiry and rate limits.
2. Open [Authentication → Email Templates](https://supabase.com/dashboard/project/_/auth/templates). Replace the **entire body** of each template below and save each one. The subjects can be copied from this table.

| Dashboard template | Subject | Body |
| --- | --- | --- |
| Magic link or OTP | Your Fretwise sign-in code | [magic_link.html](supabase/templates/magic_link.html) |
| Confirm sign up | Confirm your Fretwise account | [confirmation.html](supabase/templates/confirmation.html) |

Both must display `{{ .Token }}` as text. Remove any button or link using `{{ .ConfirmationURL }}`. Leave password reset, invitations and email change templates alone. Verify the sender can deliver to both test addresses. Configure custom SMTP for general public delivery if necessary. See [Supabase passwordless email](https://supabase.com/docs/guides/auth/auth-email-passwordless) and [email templates](https://supabase.com/docs/guides/auth/auth-email-templates).

3. Coordinate the hosted template change with the new frontend deployment. These templates apply to every client of this Supabase project. Uploading the web app, running database migrations or changing local templates alone does not publish hosted Auth settings. Reopen the installed app and confirm Settings shows **Send sign-in code**. The separately generated guest HTML has no cloud sign-in.

## Local development

For a fresh local project, merge these keys into the existing auth.email object in supabase/config.jsonc, preserving other settings. Restart the local stack and inspect the local email inbox. See [local template configuration](https://supabase.com/docs/guides/local-development/customizing-email-templates).

```json
{
  "enabled": true,
  "enable_confirmations": true,
  "otp_length": 6,
  "template": {
    "magic_link": {
      "subject": "Your Fretwise sign-in code",
      "content_path": "./supabase/templates/magic_link.html"
    },
    "confirmation": {
      "subject": "Confirm your Fretwise account",
      "content_path": "./supabase/templates/confirmation.html"
    }
  }
}
```

## Acceptance checks

Run npm test with blank VITE variables. tests/otp.test.ts uses the installed Supabase JS SDK with simulated Auth and PostgREST responses. It checks both templates, request bodies, pending state, resend, rejected codes, session storage, account-specific progress and unchanged location. It does not send mail or run a Supabase server.

Repeat these checks on the HTTPS build installed from Safari. Start from the Home Screen, not a browser tab.

- **New user** — Use an unused test address. Request a code and verify the confirmation email contains digits. Enter them in the PWA with the numeric keyboard, Paste or the iOS AutoFill suggestion if available. Verify the account appears, progress starts empty and a new exercise syncs. Quit and reopen the PWA to check session persistence.
- **Returning user** — Sign out. Use an existing test account with known history. Verify the sign-in email has a code. Enter it in the installed app and check the same account ID, lesson progress and saved setups. Sync a new attempt to a second device.
- **Recovery** — Enter an incorrect code, try an expired code and request a replacement after the cooldown. Confirm the latest code works. Test switching email, backgrounding the PWA while reading mail and retrying after network loss. No sign-in step should open a URL or require a Safari session. The input requests iOS AutoFill, but manual entry must work even when no suggestion appears.
