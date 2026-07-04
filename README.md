# Route Mobile Token CRM (rml-crm)

An internal CRM designed for managing Route Mobile (RML) JWT Tokens for WhatsApp API clients. This application replaces the manual Google Sheet currently tracking 400+ client brands and their RML tokens.

The application has been engineered with a robust MVC structure on the backend and a modern React client using Material UI, fully ready for future additions (like automated email notifications, cron tasks, and AI integrations).

## Project Structure

```
rml-crm/
├── client/                 # Frontend React application (Vite)
├── server/                 # Backend Node.js / Express API
├── docs/                   # Detailed documentation guides
│   ├── 01_PROJECT_SETUP.md
│   ├── 02_DATABASE_SETUP.md
│   ├── 03_AUTH_SETUP.md
│   ├── 04_RUN_PROJECT.md
│   ├── 05_PROJECT_ARCHITECTURE.md
│   └── 06_FUTURE_PHASES.md
├── package.json            # Root configuration for workspace runner
└── env.example             # Template for environment variables
```

## Quick Start

### 1. Prerequisites
- Node.js (v16+)
- MongoDB Atlas cluster (or local MongoDB database)

### 2. Environment Configuration
Create environment files for both components:
- Create `server/.env` matching backend variables in `env.example`.
- Create `client/.env` matching frontend variables in `env.example`.

### 3. Installation
Install dependencies for root, client, and server workspaces in one command:
```bash
npm run install:all
```

### 4. Running the Project
Start both development servers (Backend on Port `5001` and Frontend on Port `5173` or similar via Vite) concurrently:
```bash
npm run dev
```

### 5. Seeding Data (Optional)
Seed the database with mock brand data and the initial administrator account:
```bash
npm run seed
```

## Documentation
For deep dives into project setup, architecture, database schemas, and future phases, please refer to the files in the `/docs` directory.
