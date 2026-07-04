# Database Setup Guide

This document provides a step-by-step walkthrough to set up a MongoDB Atlas cluster, configure access parameters, extract the connection string, configure backend environment variables, and understand how database collections are initialized.

## Step 1: Create a MongoDB Atlas Account
1. Visit the [MongoDB Atlas website](https://www.mongodb.com/cloud/atlas/register).
2. Sign up using your work email or register using your Google account.
3. Complete the brief onboarding questionnaire.

## Step 2: Deploy a Free Tier Cluster
1. In the Atlas console, click the **Create** button to deploy a new database cluster.
2. Select the **M0 (Free)** tier options. This is a shared cluster option perfectly suited for Phase 1 development and small workloads (supporting up to 512MB storage at no cost).
3. Choose your preferred cloud provider (e.g., AWS, Google Cloud, or Azure) and select a region closest to your server deployment (e.g., US East, Frankfurt, or Singapore).
4. Leave other settings at default and click **Create Deployment**.

## Step 3: Configure Database Users and IP Access
Atlas requires configuring security credentials before client applications can connect:

### 1. Create a Database User
- During cluster deployment, you will be prompted to create a database user.
- Choose a secure username (e.g., `rml_admin`).
- Generate a strong password. **Important**: Save this password securely, as you will need it for your connection string configuration!
- Ensure the user is assigned the **Read and Write to any Database** role.
- Click **Create Database User**.

### 2. Configure IP Access Whitelist
- To allow server access, you must authorize connections:
  - If deploying to a hosting provider (like Render/Vercel) where static IPs are not assigned, add **`0.0.0.0/0`** (Allow access from anywhere).
  - Click **Add IP Address**, select **Allow Access from Anywhere**, and click **Add Entry**.
  - For local development with strict restrictions, select **Add Current IP Address** to whitelist only your local system.

## Step 4: Extract the Connection String
1. Once the cluster is provisioned, navigate to the **Database** overview page.
2. Click the **Connect** button next to your cluster.
3. Select **Drivers** (under "Connect your application").
4. Copy the connection string template. It will resemble:
   ```
   mongodb+srv://<db_username>:<db_password>@<cluster_name>.xxxxxx.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
   ```

## Step 5: Configure the Backend Environment Variables
1. Open `/server/.env` (or copy from `/env.example` to create it).
2. Paste the copied string as the `MONGODB_URI` value.
3. Replace `<db_username>` with your database user name.
4. Replace `<db_password>` with your database user password. **Note**: If your password contains special characters (like `@`, `:`, `/`, or `+`), you must URL-encode them.
5. Append a database name to the URI path before the query parameters (e.g. `...mongodb.net/rml_crm?retryWrites...`) to explicitly name your collection workspace.

Example configuration in `server/.env`:
```env
PORT=5001
MONGODB_URI=mongodb+srv://rml_admin:SecurePass123!@rml-cluster.abcde.mongodb.net/rml_crm?retryWrites=true&w=majority
JWT_SECRET=super_secret_jwt_key_change_in_production_1234567890
JWT_EXPIRES_IN=24h
NODE_ENV=development
ADMIN_USERNAME=admin
ADMIN_PASSWORD=AdminPass123!
```

## How Collections are Created

Mongoose automatically handles collection and schema creation on demand. You do not need to create tables or columns manually in MongoDB.

1. **User Schema Initialization**: When `server/server.js` starts, it connects to the database via `server/config/db.js` using Mongoose.
2. **Collection Creation**: Mongoose looks at the models registered:
   - `User` maps to collection `users`
   - `Brand` maps to collection `brands`
   - `Activity` maps to collection `activities`
3. **Database Collections Setup**: If the collections do not exist in the designated database (`rml_crm`), MongoDB creates them implicitly the moment the first document is inserted.
4. **Schema Enforcement**: Mongoose enforces the data schema rules (e.g. validating string lengths, date formats, unique indexes) on the server side before writes are permitted.
5. **Seeding Check**: Immediately after connection, `server.js` triggers `seedAdminUser()`. It counts records in `users`. If 0, it inserts the default admin account, generating the collections in Atlas immediately.
