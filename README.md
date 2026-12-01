# Fintrack (MONOLEDGER)

A modern expense, budget, subscription, and approval management system for personal, freelance, and organization use cases.

Fintrack is built with **Next.js 16**, **React 19**, **TypeScript**, and **Tailwind CSS**. It uses SQLite by default for zero-config local development and PostgreSQL/Azure PostgreSQL for production deployments.

![License](https://img.shields.io/badge/license-ISC-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5+-3178C6)

## Features

- Personal, freelance, and organization workspace modes
- Expense tracking with categories, statuses, receipts, and notes
- Monthly budgets and category spending summaries
- Subscription tracking and renewal schedules
- Workspace currency conversion for saved expenses, subscriptions, budgets,
  and client rates
- Client and project billing information for freelance work
- Role-based team management for organizations
- Manager approval workflow and policy checks
- Responsive monochrome OLED-focused interface
- Email/password authentication
- Local SQLite database and PostgreSQL/Azure PostgreSQL support
- Azure Blob Storage-ready receipt vault configuration

## Workspace Modes

### Personal Wallet

Track monthly spending, household budgets, health expenses, subscriptions, and renewals.

### Freelance Studio

Manage clients, projects, billable expenses, tax-deductible totals, and professional financial summaries.

### Acme Organization

Use departments, team roles, and an approval workflow for organization-level spending.

Supported roles:

- **Admin** — full workspace administration
- **Manager** — approval and operational management
- **Member** — expense entry and team participation

## Currency Conversion

Changing a workspace's base currency converts its saved expenses, subscriptions,
category budgets, and client hourly rates atomically. Conversions use the latest
published rates from [Exchange Rate API](https://www.exchangerate-api.com), which
updates daily. If a valid rate cannot be retrieved, the currency change is not
applied.

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- PostgreSQL / Azure PostgreSQL
- SQLite through Node.js `node:sqlite`
- Lucide React icons
- Azure Blob Storage configuration

## Getting Started

### Prerequisites

- Node.js 22 or newer
- npm
- PostgreSQL only if not using the default SQLite database

### Installation

```bash
npm install
```

### Environment Configuration

Copy the example environment file:

```bash
cp .env.example .env.local
```

The default configuration uses a local SQLite database:

```env
DATABASE_URL="file:./data/monoledger.db"
AUTH_SECRET="monoledger-dev-secret-change-in-production"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

For PostgreSQL or Azure PostgreSQL:

```env
DATABASE_URL="postgresql://user:password@host:5432/monoledger?sslmode=require"
```

Google sign-in is currently unavailable. Use email and password to register or
sign in.

### Run Locally

```bash
npm run dev
```

Open http://localhost:3000.

### Demo Account

```text
Email: elena@monoledger.io
Password: monoledger123
```

## Available Scripts

```bash
npm run dev       # Start the development server
npm run build     # Create a production build
npm run start     # Start the production server
npm run typecheck # Run TypeScript checks
```

## Project Structure

```text
src/
├── app/
│   ├── api/              # Authentication and application API routes
│   ├── approvals/        # Approval workflow page
│   ├── budgets/          # Budget management page
│   ├── clients/          # Client management page
│   ├── dashboard/        # Main dashboard
│   ├── expenses/         # Expense management
│   ├── login/            # Sign-in page
│   ├── register/         # Account registration page
│   ├── settings/         # Workspace settings
│   ├── subscriptions/    # Subscription tracking
│   └── team/             # Team management
├── components/           # Shared React components
└── lib/                  # Database, repository, seed, and utility modules
db/
└── schema.sql            # PostgreSQL database schema
data/                    # Local SQLite database storage
```

## Database

The application creates its database tables automatically. SQLite is used when `DATABASE_URL` uses `file:` or is unset.

The standalone PostgreSQL schema includes:

- Users
- Workspaces
- Workspace members
- Categories
- Clients
- Expenses
- Subscriptions

## Deployment

Fintrack can be deployed on Vercel or Azure App Service. For production:

1. Configure `DATABASE_URL` with a PostgreSQL connection string.
2. Set a strong `AUTH_SECRET`.
3. Configure `NEXT_PUBLIC_APP_URL` to the deployed URL.
4. Configure Azure Blob Storage variables for receipt uploads.

## Azure Storage

```env
STORAGE_CONNECTION_STRING="your-azure-storage-connection-string"
AZURE_STORAGE_CONTAINER="monoledger-receipts"
```

## Contributing

Contributions are welcome. Please open an issue before submitting a significant feature or architectural change.

## License

ISC
