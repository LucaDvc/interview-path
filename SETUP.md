# Setup

Three one-time steps: hosting, sync (Supabase) and Google Calendar. The app works without the last two; it then keeps progress on one device and offers only the calendar file.

The examples use GitHub Pages at `https://lucadvc.github.io/interview-path/`. Replace it with your own address if you host elsewhere.

## 1. Hosting on GitHub Pages

1. Push this repository to GitHub.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` runs the tests, builds the app and publishes it.

The page itself is public to anyone with the link. Your progress and notes are not: they live in your Supabase project, behind your sign-in.

## 2. Sync with Supabase (about 10 minutes)

1. Create a free project at [supabase.com](https://supabase.com).
2. **SQL Editor:** paste and run [`supabase/schema.sql`](supabase/schema.sql). It creates the `progress` table, lets signed-in users reach it, and limits each user to their own rows.
3. **Authentication → URL Configuration:** set **Site URL** to `https://lucadvc.github.io/interview-path/`, and add it plus `http://localhost:5173/` under **Redirect URLs**.
4. Optional, for typing a code instead of opening the link: **Authentication → Emails → Magic Link** template, add `Your code: {{ .Token }}`.
5. **Project Settings → API:** copy the **Project URL** and the **publishable** (or `anon`) key. Both are meant for browsers; the table's row-level security is what protects the data.
6. In GitHub: **Settings → Secrets and variables → Actions → Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
7. Run the deploy (step 4.1 below). Only then does **Settings → Sync** in the app show the email box: before the two variables are built in, it says sync is not set up. Sign in there once.
8. Then, in Supabase: **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**, so nobody else can create an account in your project. Do it after your own first sign-in, because that sign-in is what creates your account.

Supabase's built-in email sends only a few emails an hour. Each device needs one sign-in email, once; if you see "email rate limit exceeded", wait an hour and try again.

## 3. Google Calendar (about 10 minutes)

1. Open [console.cloud.google.com](https://console.cloud.google.com) and create a project, for example "Interview path".
2. **APIs & Services → Library:** enable **Google Calendar API**.
3. **Google Auth Platform** (or **OAuth consent screen**): app name "Interview path", your email as support and developer contact, audience **External**.
4. **Audience → Test users:** add your Google account. The app can stay in testing mode; only test users can use it.
5. **Data access:** add the scope `https://www.googleapis.com/auth/calendar.app.created`. It only lets the app manage calendars it created itself, not your other calendars.
6. **Clients → Create client → Web application.** Under **Authorized JavaScript origins**, add `https://lucadvc.github.io` and `http://localhost:5173`. Copy the **Client ID**.
7. In GitHub, add the variable `VITE_GOOGLE_CLIENT_ID`.

If Google refuses the scope, change `SCOPE` in `src/lib/gcal.ts` to `https://www.googleapis.com/auth/calendar` and add that scope in step 5 instead.

## 4. Publish and install

1. **Actions → Deploy to GitHub Pages → Run workflow**, so the new variables are built in.
2. On your Android phone, open the address in Chrome, tap the menu and choose **Install app** (or **Add to home screen**).
3. In the app: **Settings → Sync**, sign in with your email, and open the link from the email on the same phone, in Chrome.
4. **Settings → Reminders → Connect Google Calendar**, once from any device. A separate "Interview path" calendar appears in Google Calendar with every session and a notification before each. Press it again after changing days or times.
5. On each computer, open the same address and sign in the same way.

## Local development

```bash
cp .env.example .env.local   # fill in the three values
npm run dev                  # http://localhost:5173/
```
