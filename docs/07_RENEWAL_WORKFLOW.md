# Token Renewal Workflow Documentation

This document describes the design, architecture, database schemas, API routes, and operational business rules of the **Token Renewal Workflow CRM** (Phase 3). It also highlights the integration architecture hooks prepared for future automation features.

---

## 1. Workflow Architecture & Transitions

The token renewal process is implemented as a strict, trackable state machine. 

### State Machine Flow

```mermaid
graph TD
    Healthy[Healthy] -->|Request Action| Requested[Renewal Requested]
    Requested -->|Mail Sent| Waiting[Waiting for RML]
    Waiting -->|Token Received| Received[Token Received]
    Requested -->|Token Received| Received
    Received -->|Staged| Pending[Pending Approval]
    Pending -->|Admin Approval| Approved[Approved]
    Approved -->|Apply & Commit| Completed[Completed]
    
    %% Cancellation paths
    Healthy -->|Cancel Action| Cancelled[Cancelled]
    Requested -->|Cancel Action| Cancelled
    Waiting -->|Cancel Action| Cancelled
    Received -->|Cancel Action| Cancelled
    Pending -->|Cancel Action| Cancelled
    Approved -->|Cancel Action| Cancelled
```

### Legal Transitions Matrix

Transitions must satisfy the following checks:
- **Terminal States**: Outgoing transitions from `Completed` or `Cancelled` are strictly prohibited.
- **Cancel Path**: Any active workflow status can transition directly to `Cancelled`.
- **Receive Check**: Transitions to `Token Received` / `Pending Approval` can only happen after a request is initiated (meaning current state must be `Healthy`, `Renewal Requested`, or `Waiting for RML`).
- **Approval Check**: Transition to `Approved` can only occur from `Token Received` or `Pending Approval` (ensuring credentials are staged before they can be authorized).
- **Completion Check**: Transition to `Completed` can only occur from `Approved` (ensuring tokens are authorized before committing).

---

## 2. Database Design

### Renewals Schema (`renewals` collection)
Defined in [Renewal.js](file:///Users/paav/Projects/rml-crm/server/models/Renewal.js):

| Field | Type | Description |
|---|---|---|
| `_id` | ObjectId | MongoDB unique identifier |
| `brandId` | ObjectId | Reference to `brands` collection |
| `renewalId` | String | Format `REN-XXXXXX` (Auto-generated hex hash, indexed, unique) |
| `requestedBy` | String | Username who initiated the request |
| `requestedDate` | Date | Date when request was recorded |
| `requestMethod` | String | `MANUAL`, `GMAIL`, or `SYSTEM` |
| `requestEmailSubject`| String | Subject of the email sent to Route Mobile support |
| `requestEmailBody` | String | Message body containing the copy-paste request template |
| `mailSent` | Boolean | Flag indicating if email request has been sent |
| `mailSentDate` | Date | Date when email was marked sent |
| `responseReceived` | Boolean | Flag indicating if new credentials have been staged |
| `responseReceivedDate` | Date| Date when credentials were staged |
| `currentPrimaryToken` | String | Snapshot of the primary token when workflow started |
| `currentSecondaryToken`| String | Snapshot of the secondary token when workflow started |
| `newPrimaryToken` | String | Staged renewed primary token |
| `newSecondaryToken` | String | Staged renewed secondary token |
| `currentPrimaryExpiry` | Date | Snapshot of the primary token expiry |
| `currentSecondaryExpiry`| Date | Snapshot of the secondary token expiry |
| `newPrimaryExpiry` | Date | Staged primary token expiry |
| `newSecondaryExpiry` | Date | Staged secondary token expiry |
| `status` | String | Enum status |
| `remarks` | String | Tracking remarks, tickets, or cancel reasons |
| `approvedBy` | String | Administrator who authorized the staged credentials |
| `approvedDate` | Date | Date of approval |
| `completedDate` | Date | Date when changes were committed and workflow ended |

### Pre-Save Validation Hooks
- **ID Generation**: On save validation, if no `renewalId` exists, a cryptographically random, user-friendly ID is automatically generated in format `REN-[6 Hex Chars]` (e.g. `REN-A3D9BF`).
- **Brand Lock**: When a renewal document is created, the parent Brand document's `latestRenewal` field is immediately updated to point to it, ensuring historical logs are preserved.

### Indexes
Indexes are added for performance:
```javascript
RenewalSchema.index({ brandId: 1 });
RenewalSchema.index({ status: 1 });
RenewalSchema.index({ requestedDate: -1 });
RenewalSchema.index({ completedDate: -1 });
```

---

## 3. REST API Endpoints

All endpoints are mounted on `/api/renewals` and protected by JWT bearer authentication:

### Core CRUD APIs
- **`GET /api/renewals`**: Retrieves a paginated list of all renewals.
  - *Query Params*: `search` (Search Brand name, Renewal ID, Username), `status`, `dateFilter` (`current_month` or `previous_month`), `page` (default 1), `limit` (default 10), `sortBy`, `sortOrder`.
- **`GET /api/renewals/:id`**: Retrieves details of a specific renewal populating the Brand profile.
- **`POST /api/renewals`**: Initiates a new renewal workflow. Snapshots the Brand's current credentials, locks the brand, and saves.
- **`PATCH /api/renewals/:id`**: Allows updating general text fields like `remarks` or executing a completion/cancellation status update.
- **`DELETE /api/renewals/:id`**: Removes the workflow record (Admin only) and logs an audit.

### State Transition Actions
- **`POST /api/renewals/:id/request`**: Triggers request initiation. Saves email template metadata and transitions state to `Waiting for RML` (if `mailSent = true`).
- **`POST /api/renewals/:id/receive`**: Staged newly received primary/secondary token credentials and transitions state to `Pending Approval`.
- **`POST /api/renewals/:id/approve`**: Authorizes the staged credentials and transitions state to `Approved`.
- **`POST /api/renewals/:id/complete`**: Marks the workflow as completed, copies the staged tokens (`newPrimaryToken`, etc.) back to the parent `Brand` client, and triggers Brand status recalculation.
- **`POST /api/renewals/:id/cancel`**: Aborts the workflow, releases the active lock on the Brand, and saves remarks.

---

## 4. Key Business Rules

1. **One Active Renewal Per Brand**: To prevent conflicting workflow states, the system rejects starting a new renewal if there is an active workflow document (`status` is not `Completed` and not `Cancelled`) for the same `brandId`.
2. **Snapshot Integrity**: Once a workflow begins, the current Brand tokens are snapshotted in `currentPrimaryToken` / `currentSecondaryToken`. This ensures the credentials historical record is preserved.
3. **No Direct Brand Modification**: During the active stages of the workflow, the original Brand credentials are **never overwritten**. They are only replaced at the final `complete` transition step.
4. **Audit Activity Log**: Every single workflow action (`CREATE`, `RENEWAL_REQUESTED`, `MAIL_SENT`, `RESPONSE_RECEIVED`, `APPROVED`, `COMPLETED`, `CANCELLED`, `DELETE`) creates an entry in the system audit `Activity` collection, which is visible in real-time on the main Dashboard.

---

## 5. Future Integrations Architecture Hooks

Each renewal document already contains fields specifically allocated for upcoming automation phases (without modifying the core schema later):

### Phase 4: Email Generator & Gmail Integration
- **`gmailThreadId` (String)**: Storing the unique Google mail thread ID allows the application to group and thread follow-up responses and communications directly on the detail page.
- **`gmailMessageId` (String)**: Links the specific draft message representing the renewal request.

### Phase 5: AI Email Parser
- **`aiParsed` (Boolean)**: Identifies if the staged credentials were automatically extracted from an incoming email by the AI engine.
- **`aiConfidence` (Number)**: Holds the prediction accuracy metric from the parser model, allowing auto-approval if confidence exceeds a threshold.

### Phase 6: Scheduler & Notifications
- **`nextScheduleCheck` (Date)**: Used by cron scheduler tasks to evaluate if a renewal request has stalled (e.g. state is `Waiting for RML` and more than 3 days have elapsed), flagging it for auto-reminder alerts.
- **`notificationSent` (Boolean)**: Tracks if Slack/Email/Telegram alerts were sent out to notification channels.
- **`webhookStatus` (String)**: Tracks notifications sent to client systems.
