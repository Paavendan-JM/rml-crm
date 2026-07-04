# Future Phases Roadmap

This document outlines the scaling roadmap and explains how the Phase 1 architecture supports subsequent features without needing database schema migrations or core architectural re-writes.

---

## Phase 2: Dashboard Improvements

### Objective
Provide advanced visual analytics, search filtering, and charts.

### Architecture Support
- **Mongoose Data Aggregation**: The dashboard endpoint `/api/dashboard` already leverages aggregate counters. 
- **Implementation Path**:
  - We can write new MongoDB pipeline aggregates inside `server/controllers/dashboardController.js` to return:
    - Month-on-month renewal rates.
    - Expiry distribution charts grouped by month.
  - On the React frontend, libraries like `recharts` or Chart.js can read this data and display responsive bar/pie charts inside the existing Grid layout in `src/pages/Dashboard.jsx`.

---

## Phase 3: Renewal Workflow

### Objective
Track the manual states of token renewals (e.g., Requested, Pending Approval, Issued).

### Architecture Support
- **Flexible Mongoose Schema**: The `Brand` model can accommodate new status values or workflow fields.
- **Implementation Path**:
  - Add a `renewalStatus` enum field to `Brand.js` (default: `'Idle'`).
  - Introduce custom action routes (e.g. `/api/brands/:id/request-renewal`) to update this state.
  - The `Activity` logging system already tracks `brandId` and descriptions, which will automatically record the audit steps of the renewal workflow.

---

## Phase 4: Email Generator

### Objective
Draft standardized email templates requesting Route Mobile token renewals for clients.

### Architecture Support
- **Model Isolation**: Brand metadata is stored in clear fields (e.g., client name, RML username).
- **Implementation Path**:
  - Create a template parsing module in `server/utils/emailTemplate.js`.
  - Introduce a controller `/api/brands/:id/generate-email` that extracts client properties and interpolates them into a standardized HTML/Plaintext template.
  - The frontend `BrandDetails.jsx` can fetch this template text and present it in a dialog with a one-click "Copy Email Draft" or "Send to Gmail" button.

---

## Phase 5: Scheduler

### Objective
Automatically scan expiration dates daily and fire alerts to administrators.

### Architecture Support
- **Decoupled Server Logic**: The status utility helper `server/utils/statusCalc.js` is standalone.
- **Implementation Path**:
  - Install scheduler libraries like `node-cron` or set up external task schedulers.
  - Create a cron job file `server/services/cronService.js` that triggers daily at 08:00 AM.
  - The task scans database records using a simple query:
    ```javascript
    const expiringBrands = await Brand.find({ status: { $in: ['Expired', 'Expiring Soon'] } });
    ```
  - It triggers email notifications or Slack webhooks for each item returned.

---

## Phase 6: Gmail Integration

### Objective
Connect the system directly to a corporate Google Workspace account to send renewal drafts automatically.

### Architecture Support
- **Third-Party API Integration Ready**: The backend runs inside Node.js, which has full support for Google APIs SDKs.
- **Implementation Path**:
  - Configure Google OAuth credentials in `server/.env`.
  - Create `server/services/googleAuth.js` to manage tokens and authenticate access.
  - Integrate with the Google APIs Gmail library. When an administrator clicks "Draft in Gmail" in the UI:
    - The server sends a request to the Gmail API drafts endpoint using the stored OAuth credentials.
    - It creates the draft, pre-populating client email, subject lines, and body text.

---

## Phase 7: AI-Powered Email Parsing

### Objective
Read incoming emails, extract raw Route Mobile JWT codes, and automatically update the CRM without human manual copy-pasting.

### Architecture Support
- **REST CRUD API Endpoints**: The backend has standard, protected REST endpoints. The AI parser can hit the exact same `/api/brands/:id` PUT endpoint used by human administrators!
- **Implementation Path**:
  - **Webhook Trigger**: Configure a webhook listener on incoming mail boxes (or poll Gmail threads via Cron).
  - **Extraction Layer**: Send raw email bodies to an AI LLM parser service (e.g., using Gemini API). The prompt requests JSON data back:
    ```json
    {
      "clientId": "NIKE-IN-WA-01",
      "primaryToken": "eyJhbGciOi...",
      "primaryExpiry": "2026-08-15"
    }
    ```
  - **Update Execution**: The parsing script verifies JWT token validity, locates the client by `clientId`, and performs an HTTP PUT request to update the tokens.
  - **Audit Tracking**: Set the activity log performer as `performedBy: 'Gemini AI Agent'`, creating a transparent log: *"Updated brand 'Nike India'. Changes: primaryToken updated automatically by Gemini AI Agent."*
