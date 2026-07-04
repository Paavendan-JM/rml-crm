# Project Setup Guide

This document provides a high-level overview of the Route Mobile Token CRM project, details the folder structures, maps interactions between components, and explains the API routing layout.

## Project Overview

Route Mobile Token CRM is a full-stack web application designed to replace a manual Google Sheet used to track 400+ client brands and their Route Mobile WhatsApp API JSON Web Tokens (JWT). The application:
- Auto-calculates JWT token health based on current dates.
- Restricts edit/creation actions using role-based JWT authentication.
- Automatically audits all administrative mutations in an Activity Log.
- Presents a modern, clean dashboard containing token counts, expiring indicators, quick search, and audit lists.

## Folder Structure

The project is split into a separate frontend (`client/`) and backend (`server/`) to allow decoupled local development, easy API proxy testing, and seamless individual deployment to target environments (Vercel and Render).

```
rml-crm/
├── client/                     # Frontend React (Vite)
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── assets/             # Brand logos & icons (unused/placeholder)
│   │   ├── components/         # Reusable widgets (ProtectedRoute, BrandModal)
│   │   ├── contexts/           # React Context (AuthContext)
│   │   ├── layouts/            # Page structures (DashboardLayout)
│   │   ├── pages/              # Views (Login, Dashboard, Brands, BrandDetails)
│   │   ├── services/           # External service clients (api.js - Axios config)
│   │   ├── styles/             # Modular CSS styling (index.css)
│   │   ├── utils/              # Client-side helper scripts
│   │   ├── App.jsx             # Main Router configuration
│   │   └── main.jsx            # React root component & themes configuration
│   ├── index.html              # Main HTML template loading Inter fonts
│   └── vite.config.js          # Vite build and proxy settings
│
├── server/                     # Backend Node.js API (Express)
│   ├── config/                 # DB & environment integrations (db.js)
│   ├── controllers/            # Controller layer (business rules)
│   ├── middleware/             # Request interceptors (auth check)
│   ├── models/                 # Database Schema definitions (Mongoose)
│   ├── routes/                 # Endpoint paths registry
│   ├── scripts/                # Database seeding script (seed.js)
│   ├── utils/                  # Backend utilities (status calculation logic)
│   ├── validators/             # Request parameters checkers
│   └── server.js               # Express application wrapper & database loader
│
├── docs/                       # Project Documentation Folder
│   ├── 01_PROJECT_SETUP.md
│   ├── 02_DATABASE_SETUP.md
│   ├── 03_AUTH_SETUP.md
│   ├── 04_RUN_PROJECT.md
│   ├── 05_PROJECT_ARCHITECTURE.md
│   └── 06_FUTURE_PHASES.md
│
├── package.json                # Root package configurations (multi-folder runner)
└── env.example                 # Example template for .env configurations
```

## How the Components Work

### Frontend (React + Vite)
1. **Entry Point**: The application mounts at `/src/main.jsx`. It injects global CSS (`index.css`), initializes a TanStack `QueryClient` for asynchronous data handling, compiles a Material UI custom theme (defining primary `#1976D2`, success `#2E7D32`, warning `#ED6C02`, danger `#D32F2F` colors), and launches the `AuthProvider` wrapper around `/src/App.jsx`.
2. **Routing Lifecycle**: `App.jsx` registers routing paths. Path `/login` is open to everyone, while other paths (`/`, `/brands`, `/brands/:id`) are wrapped in `ProtectedRoute` and `DashboardLayout`.
3. **API Integration**: All backend communications pass through the custom Axios client in `src/services/api.js`. It reads base URLs from environment configs and hooks interceptors to:
   - Read token from `localStorage` on requests, injecting a `Authorization: Bearer <token>` header.
   - Listen for `401 Unauthorized` responses on errors, automatically wiping stored sessions and redirecting to the login screen.
4. **Data Management**: TanStack Query handles server caching and state synchronization. It triggers requests during page mounts and handles loaders, mutation refreshes, and cache invalidation.

### Backend (Node.js + Express)
1. **Entry Point**: `server/server.js` initiates the execution cycle. It imports dependencies, configures CORS, registers URL-encoded/JSON body parsers, registers path routers, connects to MongoDB Atlas, and runs an auto-seeding routine to guarantee the default administrator is created on start if the database is clean.
2. **MVC Dataflow**: 
   - Requests arrive at the port.
   - Routes redirect path requests to specific controller functions.
   - Protected endpoints route through `protect` (verifies JWT signature) and `authorize('admin')` (validates authorization levels).
   - Validation middleware parses incoming bodies, returning `400 Bad Request` if field rules are violated.
   - Controller handles business rules, queries models, records actions in the `activities` collection, and sends standardized JSON responses.

## REST API Endpoint Documentation

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/login` | Public | Authenticates credentials and returns a JWT token. |
| **POST** | `/api/auth/logout` | Protected | Cleans token session contexts. |
| **GET** | `/api/dashboard` | Protected | Aggregates and returns counts of brand statuses, recent activity lists, recently modified brands, and expiring tokens list. |
| **GET** | `/api/brands` | Protected | Returns a page of client brands. Supports `search`, `status` filtering, `sortBy`, `sortOrder`, `page`, and `limit` parameters. |
| **POST** | `/api/brands` | Admin Only | Creates a brand profile. Validates fields and generates a CREATE activity log. |
| **GET** | `/api/brands/:id` | Protected | Returns all details for a single client brand. Syncs token status dynamically on load. |
| **PUT** | `/api/brands/:id` | Admin Only | Modifies a brand profile. Logs differences in the EDIT activity log. |
| **DELETE**| `/api/brands/:id` | Admin Only | Deletes a brand profile. Logs a DELETE activity entry. |
| **GET** | `/api/activities` | Protected | Returns paginated activity log records. Supports filtering by `brandId`. |
