# Client Portal Template

This template helps service businesses give clients a simple portal to view retainers, time tracking, invoices, and tasks.

This README is written for founders and non-technical operators.

## Start Here (Founder Flow)

Estimated time: 30 to 60 minutes with AI support.

### 1. Copy the Airtable base

Use this link to copy the starter Airtable base:

- `https://airtable.com/app4fY1buwGdB2JEh/shr8E3pWkXRJVgtwh`

Steps:

1. Open the link.
2. Click `Copy base` (or `Use template`, depending on Airtable UI).
3. Choose your Airtable workspace.
4. Rename the new base (example: `Acme Client Portal Data`).
5. Open the copied base and confirm these tabs exist: `Companies`, `Contacts`, `Retainers`, `Time Tracking`, `Retainer Invoices`, `Tasks`.

### 2. Add your own sample records

Add at least:

1. One company in `Companies`.
2. One contact in `Contacts` with your real email in `Email`.
3. Link that contact to the company in `Company name`.
4. One retainer in `Retainers` linked to the same company.

### 3. Set up authentication (Clerk)

1. Create a Clerk account and app at `https://clerk.com`.
2. Enable email sign-in.
3. Keep your Clerk keys ready (you will paste them into environment variables).

### 4. Ask AI to complete technical setup

If you are not technical, use AI as your setup copilot. You can use ChatGPT, Claude, Cursor, or Codex.

Copy this prompt and replace placeholders:

```text
I am setting up a Next.js client portal template and I am non-technical.
Please guide me one step at a time and wait for my confirmation after each step.

Goal:
- Run this project locally
- Connect it to my copied Airtable base
- Connect Clerk login
- Deploy to Vercel

Project repo:
- git@github.com:vertiqal-solutions/client-portal-template.git

My values to use:
- AIRTABLE_API_KEY: <paste>
- AIRTABLE_BASE_ID: <paste>
- NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: <paste>
- CLERK_SECRET_KEY: <paste>
- SUPERADMIN_EMAILS: <optional comma-separated emails>

Please include exact clicks and exact terminal commands.
Assume I have never done this before.
```

## Environment Variables

Copy the example file:

```bash
cp .env.example .env.local
```

Then fill in:

- `AIRTABLE_API_KEY`
- `AIRTABLE_BASE_ID`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL` (default: `/sign-in`)
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL` (default: `/sign-up`)
- `SUPERADMIN_EMAILS` (optional)

## Where to find Airtable values

### Airtable API key

1. In Airtable, open developer settings for personal access tokens.
2. Create a token with access to your copied base.
3. Copy the token into `AIRTABLE_API_KEY`.

### Airtable base ID

1. Open your copied Airtable base in the browser.
2. In the URL, copy the value that starts with `app`.
3. Paste it into `AIRTABLE_BASE_ID`.

## Local Run (Optional)

If you or your developer want to test locally:

```bash
git clone git@github.com:vertiqal-solutions/client-portal-template.git
cd client-portal-template
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

## Deploy to Vercel

1. Push this project to your GitHub account/org.
2. In Vercel, import the repo.
3. Add all environment variables from `.env.local`.
4. Deploy.

## How Access Works

- A user signs in with email.
- The app looks for that email in Airtable `Contacts.Email`.
- If found, the user only sees records for their linked company.
- Emails in `SUPERADMIN_EMAILS` can view all companies.

## Extend the Template

If you want to customize this for your business, use this AI prompt:

```text
You are helping me customize a client portal template.
I am non-technical. Ask clarifying questions first, then implement changes in small steps.
For each change, explain:
1) what will change,
2) where it changes,
3) what I need to verify.

Current goals:
- Update branding (name/logo/colors)
- Add or remove dashboard sections
- Add custom fields from Airtable
- Keep existing login and permissions working
```

## Airtable Notes (Important)

- This app uses specific Airtable table IDs in `lib/airtable.ts` (`TABLES`).
- If you connect a different base, update those table IDs.
- If you rename Airtable fields, update `FIELDS` in `lib/airtable.ts`.

## Troubleshooting

### "No contact found for email"

- Confirm the signed-in email exists in `Contacts.Email`.
- Confirm that contact is linked in `Company name`.

### Airtable errors

- Confirm API key has access to the copied base.
- Confirm `AIRTABLE_BASE_ID` is correct.
- Confirm table IDs/field names in `lib/airtable.ts` match your base.
