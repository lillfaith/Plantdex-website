# Auth email upgrade (TEST pass 1): email delivery and sign-in

Scope: Supabase Auth stays, user ids stay (collections, Garden progress and profiles are untouched). This pass covers WHICH ACTIONS SEND EMAIL, HOW THEY ARE SENT, and making everyday sign-in email-free. Production and the submitted App Store build are not touched. Sign in with Apple is a separate pass.

## 1. What the flow does today (traced from the code)

| Action | Code | Sends email? | Where the link lands |
| --- | --- | --- | --- |
| Sign up | `AuthProvider.signUp` -> `supabase.auth.signUp` with `emailRedirectTo` = `/account/` | Only when the project's **Confirm email** is ON | Web: the site's own `/account/` (supabase-js reads the token in the URL fragment, the player is signed in). iOS app: `https://plantdex.online/account/` (see finding 3) |
| Verify | the link in that email (`/auth/v1/verify` -> redirect) | n/a | as above. The email is confirmed by Supabase BEFORE it redirects, so confirmation succeeds even if the landing page cannot finish |
| Resend | `AuthProvider.resendConfirmation` -> `supabase.auth.resend({type:'signup'})` | Yes (a second confirmation email) | as above |
| Sign in | `AuthProvider.signIn` -> `signInWithPassword` | **No.** Never an OTP or magic link (pinned by `auth-email-limits.test.ts`) | n/a |
| Reset password | `AuthProvider.requestPasswordReset` -> `resetPasswordForEmail`, redirect `/account/reset/` | Yes | Web: `/account/reset/` (fragment -> recovery session -> set new password). iOS app: `https://plantdex.online/account/reset/` |
| Session | `supabase-client.ts` | n/a | stored in localStorage on the device, refreshed automatically, read back at launch (`getSession`) |

### What TEST is actually set to (read from the public `/auth/v1/settings`, no credentials needed)
- `mailer_autoconfirm: true` -> **Confirm email is OFF on TEST right now.** It was switched off for the live E2E suite (`docs/release/v1-test-deployment.md`, step F0) and not switched back. Consequence: **sign-up on TEST sends no email today.** The only mail TEST can send is password reset (and a resend, which would fail because nothing is unconfirmed). This is why the verify-by-email path has never been exercised on TEST.
- Email sign-up and sign-in are enabled; phone, Apple and every other provider are off. Sign-up is open.
- Not readable without a dashboard login or a Management API token (I have neither): the Site URL, the redirect allow-list, the SMTP settings, the "Rate limit for sending emails" value and the Auth logs. Owner steps for those are in sections 2 and 5.

### Findings
1. **No cooldown or double-send guard.** The "Resend the link" button, the reset form and the sign-up form could be tapped repeatedly (the sign-up form only disabled itself after a re-render, so a fast double tap could send twice). Supabase allows one email per address per 60 seconds and a project-wide hourly cap, so repeats were refused with a raw error string. **Fixed** (section 3).
2. **Rate-limit errors were shown raw.** "For security purposes, you can only request this once every 60 seconds" / "email rate limit exceeded" reached the player verbatim. **Fixed**: they are recognised and worded as "wait", with the reminder that a verified player can simply sign in with their password.
3. **TEST iPhone builds send their email links to the PRODUCTION site.** Native builds use `https://plantdex.online` as the link origin (a link to `capacitor://localhost` cannot open from Mail). A TEST build's token belongs to the TEST project; the production site talks to the production project and cannot exchange it. Sign-up confirmation still completes (Supabase confirms before redirecting), but a **password-reset link cannot complete in-app on a TEST build**. Added `NEXT_PUBLIC_EMAIL_LINK_ORIGIN` (a bare https origin) so a TEST build can point at a TEST website, but there is no TEST website yet. See "Decisions needed".
4. **The built-in Supabase SMTP is not a delivery path.** Its documented limit is 2 emails per hour for the whole project, and it is best-effort test infrastructure; third-party guides report it only delivers to project team members. That explains "I never got the email" on any real inbox.
5. **`npm run verify:supabase` needs Confirm email OFF.** Turning it ON for this work breaks that live suite (it signs up disposable accounts and signs them in at once). Order of operations in section 4.

### Bounce warning versus rate limit (they are different problems)
- **Rate limit** = Supabase refusing a request. The client sees HTTP **429**, code `over_email_send_rate_limit`, message "email rate limit exceeded" (project-wide hourly cap) or "you can only request this once every 60 seconds" (per address). Nothing was sent. Waiting fixes it.
- **Bounce warning** = Supabase's built-in SMTP emailing the project owner that too many messages to its default provider bounced (addresses that do not exist, e.g. `testing@test.com`). Mail WAS accepted and then failed downstream. Waiting does not fix it; it threatens the sender. **Do not send test mail to made-up addresses**; use Mailpit locally and a real inbox on the phone. (The wording and thresholds of that warning are Supabase's and were not in the documentation I could reach; read the actual email in the owner's inbox.)
- In the dashboard, **Logs -> Auth**: a 429 line with `over_email_send_rate_limit` is a rate limit; a line showing the mailer failing or an SMTP error is a delivery problem. Search the log for each action (`/signup`, `/resend`, `/recover`) to see which of them actually sent mail. I could not read those logs (no token), so **this check is pending** with the owner.

## 2. Resend as TEST's custom SMTP (needs the owner: dashboards and DNS)

I have no Resend, Supabase-dashboard or DNS access, so these are the exact things to enter. Keep the API key out of chat, the repo and the app: it goes only into the Supabase dashboard's SMTP password field.

**Limits to plan around**
- Resend free plan: **100 emails/day and 3,000/month** (sent plus received), up to **3 verified domains**; over the limit sending stops, there is no overage bill. (resend.com/docs/knowledge-base/account-quotas-and-limits)
- Supabase: the built-in provider is **2 emails/hour**. After you switch to custom SMTP the **"Rate limit for sending emails"** (Authentication -> Rate Limits) defaults to **30/hour** and is adjustable. Set it to a figure that keeps TEST well under Resend's 100/day (30/hour is fine; Resend's daily cap is the real ceiling). (supabase.com/docs/guides/auth/rate-limits)

**Steps**
1. Resend -> Domains -> Add domain. Use a sending subdomain so the root domain's mail is untouched, for example `mail.plantdex.online` (TEST and production can share the verified domain; give TEST its own sender name below).
2. Resend shows the DNS records to create. Enter them exactly as shown at the DNS host of `plantdex.online` (values come from Resend; I cannot know them). Expect, on the sending subdomain: one **MX** (bounce/feedback handling), one **TXT SPF** (`v=spf1 include:... ~all`), one **TXT DKIM** at `resend._domainkey.<subdomain>`; and add a **TXT DMARC** at `_dmarc.<domain>` (start with `v=DMARC1; p=none; rua=mailto:<an inbox you read>`). Do not remove an existing SPF record at the root: it is a different host name than the sending subdomain.
3. Wait until Resend shows the domain as **Verified**.
4. Resend -> API Keys -> create a key with **Sending access** limited to that domain, named for TEST. Copy it once.
5. Supabase TEST (`vgjehmwcpavflbfhbbrp`) -> Authentication -> Emails -> **SMTP Settings** -> enable custom SMTP:
   - Sender email: `no-reply@mail.plantdex.online`; sender name: `PlantDex (TEST)`
   - Host: `smtp.resend.com`; Port: `465` (implicit TLS; 587 STARTTLS also works)
   - Username: `resend`; Password: the API key from step 4
   - Minimum interval between emails: `60` seconds
6. Authentication -> Rate Limits -> "Rate limit for sending emails": `30`.
7. Authentication -> Emails -> Templates: leave the default wording for now; they use `{{ .ConfirmationURL }}`.
8. Authentication -> URL Configuration: the redirect allow-list must contain `capacitor://localhost/**` (done), and the TEST web origin once it exists with `/account/**` and `/account/reset/**`.

## 3. What changed in the app

- **Sign-in is email-free.** Verified players use email + password; nothing in sign-in sends email. The session is stored on the device (`persistSession`), refreshed automatically (`autoRefreshToken`) and read back at launch, now spelled out in `supabase-client.ts` rather than left to library defaults. Browser check on the TEST backend with the test account: sign in -> a brand-new browser context with the stored state is still signed in with no password and no email request -> sign out -> sign in again: **no request to any email endpoint** (`signup`, `recover`, `resend`, `otp`); only `token`.
- **Confirmation stays ON by design.** Nothing in the app changes it; it is a dashboard switch (section 4).
- **One minute cooldown per address and kind** (`src/lib/auth-email-limits.ts`). Sign-up and resend share the confirmation cooldown; password reset has its own. Remembered on the device as a hash of the address plus a timestamp (never the address), so a reload does not reset it. Checked before any request, with a synchronous in-flight guard. Visible as "Resend available in 42s" (sign-up notice and the sign-in "Resend the link") and "Send again in 42s" (reset). Browser check: a double tap sends one recovery request; the button then shows a disabled countdown; the countdown survives a reload and still only one request was made. (The recovery endpoint was stubbed so no real email left the machine.)
- **Rate-limit refusals** are reworded as a wait (never an account failure).
- `NEXT_PUBLIC_EMAIL_LINK_ORIGIN` for TEST builds (finding 3). Unset behaves as before.

## 4. Order of operations for the owner on TEST

1. Create the Resend domain and DNS records, wait for Verified (section 2, steps 1-3).
2. Create the sending-only API key and enter the SMTP settings in the TEST dashboard (steps 4-6). Send **one** test: Authentication -> Users -> invite yourself, or trigger a password reset for your own real address, and confirm it arrives from `no-reply@mail.plantdex.online`.
3. Turn **Confirm email ON** on TEST (Authentication -> Sign In / Providers -> Email). Read `mailer_autoconfirm` back from `/auth/v1/settings`: it must be `false`.
4. Be aware: `npm run verify:supabase` will fail on sign-up while Confirm email is ON. Run that suite first, or flip the switch off for the run and back on (the documented F0 procedure).
5. Run the device test (section 5).

## 5. Verification

### Local, repeatable, with Mailpit (needs Docker; could not run in this environment, which has none)
```
brew install supabase/tap/supabase       # or: npm i -g supabase
mkdir ~/plantdex-auth-local && cd ~/plantdex-auth-local && supabase init
# edit supabase/config.toml:
#   [auth]                  site_url = "http://localhost:3000"
#                           additional_redirect_urls = ["http://localhost:3000/**", "capacitor://localhost/**"]
#   [auth.email]            enable_confirmations = true
#   [auth.rate_limit]       email_sent = 30
supabase start                            # Mailpit: http://127.0.0.1:54324 ; prints the anon key
cd <the repo>
LOCAL_SUPABASE_ANON_KEY=<anon key> npm run verify:auth-local
```
`e2e-local/auth-email.local.test.ts` refuses any non-loopback URL. It checks: sign-up sends exactly one email; a resend inside a minute is refused; sign-in before confirming sends nothing; the inbox link confirms; sign in, out and in again sends **no** new email; reset sends one email and a repeat is refused; the recovery link sets a new password. The test is written but has **not been run**: its failure without a local stack, and its refusal of the TEST URL, were checked.

### Physical iPhone, real inbox (pending: needs the owner's phone and inbox)
After sections 2 and 4: fresh install of the TEST build, then
1. Sign up with a real address you can read -> exactly **one** email arrives from `PlantDex (TEST)`.
2. Tap the link -> note where it lands (expected: Safari on `plantdex.online`, saying the account is confirmed or showing the account page; the email IS confirmed either way). Return to the app.
3. Sign in with the password -> signed in, **no new email**.
4. Force-quit and reopen -> still signed in.
5. Sign out, sign in again -> **no new email**.
6. Forgot password -> one email; tap "Send again" is disabled with a countdown. Tap the link and note where it lands. **Expected to fail to complete in-app on a TEST build** until a TEST web origin or a deep link exists (finding 3).
Record, for each step: the time, which screen, and whether an email arrived (check the Auth logs for that minute).

## Email links that open the app (built, behind `NEXT_PUBLIC_EMAIL_LINK_SCHEME`, ON in the TEST package only)
Chosen to avoid needing a TEST website: a custom URL scheme. Supabase verifies the link, then redirects to `plantdex://auth/account/` (confirmation) or `plantdex://auth/account/reset/` (reset), with the token in the fragment. iOS opens PlantDex (it asks once, "Open in PlantDex?"), `AuthLinkHandler` maps the URL to the app's own `/account/` or `/account/reset/` page and navigates there, and supabase-js reads the token as on the web. Only those two paths are accepted (`auth-deep-link.ts`, unit-tested); the token is never stored or logged. Pieces: `@capacitor/app` 8.1.2, the `plantdex` scheme in `Info.plist`, `src/lib/native-wrapper/native-auth-link.ts`, `AuthLinkHandler` in the layout, `emailLinkOrigin()` returning `plantdex://auth` when the flag is on. With the flag off (every other build, including production) nothing changes.
- **Checked here:** the TEST bundle's sign-up request carries `redirect_to=plantdex://auth/account/`; the sign-up notice then reads "Tap the link in the email. It opens PlantDex..." and shows the resend countdown.
- **Not checked (needs the phone):** that iOS opens the app from the link, that a cold start and a running app both handle it, and that the reset page then accepts the token.
- **Dashboard (owner):** add `plantdex://**` to TEST's Authentication -> URL Configuration -> Redirect URLs. Without it Supabase ignores the redirect and falls back to the Site URL.
- Universal links (an `apple-app-site-association` file on plantdex.online) remain the production-grade answer and a separate pass.

## Still open (owner)
- **Confirm email vs the live E2E suite** (finding 5): keep flipping the switch around the run, or give the suite a way to create confirmed users.
