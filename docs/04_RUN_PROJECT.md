# Running the Project locally

This document provides a step-by-step guide to installing dependencies, configuring settings, seeding database records, launching servers, and troubleshooting common issues.

## Required Environment Variables

Ensure you create the configuration files before booting the development servers.

### 1. Backend Config (`server/.env`)
Create a file named `.env` inside the `server/` directory:
```env
PORT=5001
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/rml_crm?retryWrites=true&w=majority
JWT_SECRET=super_secret_jwt_key_change_in_production_1234567890
JWT_EXPIRES_IN=24h
NODE_ENV=development
ADMIN_USERNAME=admin
ADMIN_PASSWORD=AdminPass123!
```

### 2. Frontend Config (`client/.env`)
Create a file named `.env` inside the `client/` directory:
```env
VITE_API_URL=http://localhost:5001/api
```

---

## Step-by-Step Run Instructions

### Step 1: Install Dependencies
From the root project directory, run the install script:
```bash
npm run install:all
```
This runs `npm install` in the root workspace, in `server/`, and in `client/` consecutively.

### Step 2: Seed the Database (Optional but Recommended)
Populate your MongoDB Atlas cluster with administrative users and sample client brands:
```bash
npm run seed
```
This runs the standalone seeding script `server/scripts/seed.js`. It will output confirmation logs when complete.

### Step 3: Run the Development Servers
Launch both the Express backend API server and the React Vite development server concurrently:
```bash
npm run dev
```
- **Backend API**: Starts on port `5001` (with `nodemon` watch monitoring).
- **Frontend App**: Starts on port `3000` (mapped via Vite).
- Navigate your browser to `http://localhost:3000` to view the application.

---

## Test Accounts

If you seeded the database in Step 2, you can log in immediately using these pre-configured user credentials:

| Username | Password | Role | Description |
| :--- | :--- | :--- | :--- |
| **admin** | `AdminPass123!` | admin | Full access (Can Add, Edit, Delete, View brands). |
| **viewer** | `ViewerPass123!` | viewer | Read-only access (Can search and view brand profiles, dashboard data. Write buttons are hidden or locked). |

---

## Common Issues & Troubleshooting

### 1. Database Connection Timeout
- **Symptom**: Server console hangs on startup and logs `MongoDB Connection Error: connection timed out` or `MongooseServerSelectionError`.
- **Solution**: 
  - Ensure your MongoDB Atlas user credentials match your database user.
  - Verify that your local machine's IP address is added to the IP Access List in Atlas Network Security, or set it to `0.0.0.0/0` (Access from anywhere) for development.

### 2. API Proxy Failures (CORS / Connection Refused)
- **Symptom**: Console logs `Error connecting to backend API: connection refused` or dashboard fails to load and returns network errors.
- **Solution**:
  - Ensure the backend server is running on port `5001`.
  - If your backend is bound to a different port, update the `PORT` variable in `server/.env` and adjust the proxy settings in `client/vite.config.js`.

### 3. Missing Node Modules
- **Symptom**: Errors stating `Error: Cannot find module 'xxx'` when trying to boot development servers.
- **Solution**:
  - Delete `node_modules` folders in `client/`, `server/`, and root directories.
  - Re-run `npm run install:all` to fetch package modules from scratch.
