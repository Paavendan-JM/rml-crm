# Email Center & Manual Token Operations

This module provides the Route Mobile CRM operations team with a manual, button-driven workspace to manage email requests and coordinate batch operations without direct automated Gmail integrations yet.

---

## 1. Configuration System

Settings are centralized in the database to prevent hardcoding. Defaults are initially loaded from static config modules but are completely editable via the Admin UI.

### Configuration Properties

- **FROM_EMAIL**: The sender address representing the operations desk.
- **TO_EMAIL**: The Route Mobile target email address (e.g. `rml.tokens@routemobile.com`).
- **CC_EMAIL / BCC_EMAIL**: Copy addresses for backup logs and auditing.
- **CHECKING_EMAIL**: Callback support email (defaults to `paavendan@businessonbot.com`).
- **COMPANY_NAME**: Sender company identifier.
- **REQUEST_PREFIX**: Subject prefix or ticket prefix.
- **SUBJECT_PREFIX**: Global prefix appended to subject lines.
- **DEFAULT_SIGNATURE**: Signature block injected at the bottom of templates.

---

## 2. Reusable Templates & Variables

The template engine compiles dynamic strings using double-curly-braces placeholders.

### Supported Placeholders

- `{{brandName}}`: Replaced with the brand name (e.g. `Acme Corp`).
- `{{rmlUsername}}`: Replaced with the Route Mobile username (e.g. `acme_user`).
- `{{currentDate}}`: Replaced with the date of compilation (`YYYY-MM-DD`).
- `{{currentExpiry}}`: Replaced with the worst-case expiry summary from primary/secondary tokens.
- `{{requestedBy}}`: Replaced with the logged-in user who compiled the draft.
- `{{company}}`: Replaced with the configured `companyName`.
- `{{supportEmail}}`: Replaced with the configured `checkingEmail` callback.
- `{{defaultSignature}}`: Replaced with the configured `defaultSignature` block.

---

## 3. Email Generation Workflow

1. **Initiate Preview**: Clicking the **Generate Token Request** button on any brand detail page or selecting a brand in the **Email Center** launches the visual Email Preview Dialog.
2. **Review & Adjust**: In the preview window, users can toggle between the **Plain Text Editor** (to tweak text) and the **Visual Preview** (which highlights resolved variables).
3. **Copy or Dispatch**: 
   - **Copy Subject / Copy Body**: Copies raw values to the system clipboard.
   - **Open Email Client**: Invocates a local `mailto:` handler to pre-fill To, CC, BCC, Subject, and Body in the user's default email agent (e.g. Outlook, Apple Mail).
   - **Mark as Sent**: Updates the linked renewal workflow status to `Waiting for RML`, sets the dispatch timestamp, stores the final email body, and updates the history log.

---

## 4. Manual Operations Panel

The **Operations Page** allows administrators to trigger bulk lifecycle tasks manually.

- **Check Expiring Tokens**: Queries all active brand clients with a token expiry within the next 7 days. Returns a table showing days remaining and provides row actions to either `Create Renewal` (initiates workflow) or `Ignore` (excludes the brand from future alerts).
- **Generate Renewal Queue**: Scans all soon-to-expire or expired brands that do not have active renewal workflows, and spawns a renewal record for them.
- **Generate Emails**: Compiles renewal email drafts in bulk for all active renewal records missing drafts.
- **Sync Status**: Refreshes and synchronizes all brand statuses in the database based on real-time token dates.
- **Refresh Stats**: Re-calculates status metrics displayed on the dashboard.

---

## 5. Future Gmail Integration Roadmap

To upgrade this manual email system to a fully automated background service in Phase 5:
1. **OAuth Consent**: Configure Google API client credentials in `server/config/emailConfig.js`.
2. **Gmail API Client**: Swap the placeholder service `sendEmailPlaceholder` in `server/services/emailService.js` with a Google API connection.
3. **Automatic Delivery**: Replace the `mailto:` client button with direct REST calls to the Google API endpoint, enabling automatic background deliveries while retaining the exact same database logging and state transition flows.
