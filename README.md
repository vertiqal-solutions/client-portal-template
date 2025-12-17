# Vertiqal Client Portal

A read-only Next.js 15 portal where retainer clients can view their retainer summary, time tracking entries, and invoice history.

## 🚀 Features

- **Authentication**: Secure email-based authentication with Clerk (magic links)
- **Super Admin Access**: Special admin users (theunis@vertiqal.co.za) can view all data across all companies
- **Dashboard**: Overview of retainer status, hours usage, and outstanding invoices
- **Time Tracking**: View all time entries with month-based filtering
- **Invoices**: Complete invoice history with detailed breakdowns
- **Dark Mode**: Modern dark theme with emerald accents
- **Mobile Responsive**: Fully responsive design for all screen sizes
- **Type Safe**: Full TypeScript coverage with Airtable schema types

## 🏗️ Tech Stack

- **Framework**: Next.js 15 (App Router, Turbopack)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui (Radix UI primitives)
- **Authentication**: Clerk
- **Database**: Airtable
- **Icons**: Lucide React
- **Date Handling**: date-fns
- **Deployment**: Vercel-ready

## 📋 Prerequisites

- Node.js 20+ (or compatible version)
- pnpm (recommended) or npm
- Airtable account with API access
- Clerk account for authentication

## 🛠️ Setup Instructions

### 1. Clone and Install

```bash
cd vertiqal-client-portal
pnpm install
```

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```env
# Airtable
AIRTABLE_API_KEY=your_airtable_api_key
AIRTABLE_BASE_ID=appGwtXmoG0Lm6gtW

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```

### 3. Clerk Setup

1. Create a Clerk application at [clerk.com](https://clerk.com)
2. Enable **Email** as an authentication method
3. Configure magic link authentication (passwordless)
4. Copy your publishable and secret keys to `.env.local`

### 4. Airtable Setup

1. Ensure your Airtable base has the following tables:
   - Companies
   - Contacts (with email field for auth lookup)
   - Retainers
   - Time Tracking
   - Retainer Invoices

2. Generate a Personal Access Token with read access to your base
3. Add the token to `.env.local`

### 5. Run Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to view the portal.

## 📁 Project Structure

```
├── app/
│   ├── (auth)/              # Authentication pages
│   │   ├── sign-in/
│   │   └── sign-up/
│   ├── (dashboard)/         # Protected dashboard routes
│   │   ├── invoices/
│   │   │   ├── [id]/       # Invoice detail
│   │   │   └── page.tsx    # Invoice list
│   │   ├── time-tracking/
│   │   │   ├── month-filter.tsx
│   │   │   └── page.tsx
│   │   ├── layout.tsx      # Dashboard layout with sidebar
│   │   └── page.tsx        # Dashboard home
│   ├── layout.tsx          # Root layout with Clerk provider
│   └── globals.css         # Global styles with dark theme
├── components/
│   ├── ui/                 # shadcn/ui components
│   ├── sidebar.tsx         # Main navigation sidebar
│   ├── page-header.tsx     # Page header component
│   ├── stat-card.tsx       # Dashboard metric cards
│   └── status-badge.tsx    # Invoice status badges
├── lib/
│   ├── airtable.ts         # Airtable client & queries
│   ├── auth.ts             # Company access utilities
│   └── utils.ts            # Helper functions (cn)
├── types/
│   └── airtable.ts         # TypeScript types for Airtable schema
└── middleware.ts           # Clerk authentication middleware
```

## 🔒 Security

- All Airtable API calls are server-side only (never exposed to client)
- Company access verification on every request
- No direct record ID access without company validation
- Clerk middleware protects all dashboard routes
- Super admin access controlled by email whitelist in code

## 👨‍💼 Super Admin Features

Super admin users (defined in `lib/auth.ts`) have special privileges:

- **Access all data**: View retainers, time entries, and invoices across all companies
- **No company filtering**: Bypass company-based access restrictions
- **Visual indicator**: Purple "Super Admin" badge shown in sidebar
- **Same interface**: Uses the same portal interface with enhanced access

To add more super admins, update the `SUPERADMIN_EMAILS` array in:
- `lib/auth.ts` (server-side checks)
- `components/sidebar.tsx` (client-side badge display)

## 🎨 Customization

### Colors

The dark theme uses CSS variables defined in `app/globals.css`. Key colors:

- Background: Near black (`oklch(0.145 0 0)`)
- Foreground: Off white (`oklch(0.985 0 0)`)
- Primary: Light gray for contrast
- Sidebar: Slightly lighter black with purple accents

### Components

All UI components are from shadcn/ui and can be customized:

```bash
# Add more components as needed
pnpm dlx shadcn@latest add [component-name]
```

## 📦 Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

The project is optimized for Vercel with:
- Edge middleware for authentication
- Server Components for data fetching
- Automatic static optimization where possible

## 🔄 Data Flow

```
User Sign In
    ↓
Email looked up in Contacts table
    ↓
Company ID retrieved
    ↓
All queries filtered by Company ID
    ↓
Data displayed in portal
```

## 📝 Development Notes

- Uses Next.js 15 with Turbopack for fast dev builds
- Tailwind CSS v4 with new `@theme` syntax
- All pages use React Server Components by default
- Client components marked with 'use client' directive

## 🐛 Troubleshooting

### "No contact found for email"

Ensure the user's email exists in the Contacts table and is linked to a Company.

### Airtable API errors

Check that:
- API key has correct permissions
- Base ID is correct
- Table and field IDs match your schema

### Clerk authentication issues

Verify:
- Environment variables are set correctly
- Clerk application is configured for email authentication
- Sign-in/sign-up URLs match your routes

## 📄 License

Private - Vertiqal Consulting

## 🤝 Support

For issues or questions, contact your Vertiqal administrator.
