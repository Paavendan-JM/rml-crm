# Project Architecture Guide

This document describes the complete architecture of the Route Mobile Token CRM, detailing the separation of concerns, the request-response lifecycle, and folder design choices.

## High-Level System Architecture

The application is built on a decoupled full-stack design consisting of a React Single Page Application (SPA), a stateless REST API backend, and a document-based database layer.

```
┌────────────────────────────────────────────────────────┐
│                        FRONTEND                        │
│                React SPA (Client Workspace)            │
│  ┌─────────────────┐ ┌───────────────┐ ┌────────────┐  │
│  │   Components    │ │  Auth Context │ │ Axios API  │  │
│  │  & Page Views   │ │   & Session   │ │ Interceptors│ │
│  └────────┬────────┘ └───────┬───────┘ └─────┬──────┘  │
└───────────┼──────────────────┼───────────────┼────────┘
            │                  │               │
            │                  ▼               ▼
            │            HTTPS Requests  (Bearer token)
            ▼                  │               │
┌───────────┼──────────────────┼───────────────┼────────┐
│           │                  ▼               │        │
│           │            JWT Auth Guard        │        │
│           ▼                  │               ▼        │
│    Routes Mapping  ──────────┼────────> Controllers   │
│                              │               │        │
│                              ▼               ▼        │
│                          Mongoose  <───> Models       │
│                            Query                      │
│                                                       │
│                        BACKEND                        │
│              Node.js + Express (Server)               │
└──────────────────────────────┬────────────────────────┘
                               │
                               ▼
┌────────────────────────────────────────────────────────┐
│                        DATABASE                        │
│                      MongoDB Atlas                     │
└────────────────────────────────────────────────────────┘
```

---

## Component Architecture

### 1. Frontend Layer (client/)
Built using React and Vite:
- **State Management**: Rather than loading a heavy library like Redux, state is handled locally or via React Contexts (`AuthContext` for credentials). 
- **Server State Syncing**: TanStack React Query manages API queries. It handles query caching, retries, and manual caching invalidation, providing instant page feedback without page reloads.
- **Styling Paradigm**: Uses Material UI components with custom palettes (`#1976D2` primary, `#F5F7FA` background). Visual boundaries use rounded shapes and soft shadows for a modern, responsive SaaS appearance.

### 2. Backend Layer (server/)
Built with Node.js and Express:
- **MVC Architecture**: The directory structure enforces a Model-View-Controller design pattern:
  - **Models**: Defines database document schema models and Mongoose pre-save middlewares.
  - **Controllers**: Implements the business logic rules, coordinates database writes, and handles server payloads.
  - **Routes**: Decouples endpoints mapping from controllers.
- **Request Validation**: Validation logic is separated from routes and controllers. `express-validator` checks incoming body parameters and rejects bad schemas before hit database queries.
- **Security Checkpoints**: Middleware guards route paths to verify signatures (`auth.js` validation) and authorize request levels.

### 3. Database Layer (MongoDB Atlas)
A document-based database:
- **Documents Schemas**: Data is saved as flexible JSON-like documents.
- **Mongoose ORM**: Map queries to models. Connects via connection pools.
- **Dynamic Status Calculations**: Token health relies on time. Thus, the database status field is recalculated and updated dynamically on retrieve queries, guaranteeing query operations (sorting, filtering, aggregations) always return precise real-time statuses.

---

## Detailed Request Lifecycle

Here is the trace of a request made to retrieve brand details:

1. **User Action**: The administrator clicks a brand item on `/brands`.
2. **React Routing**: React Router shifts paths to `/brands/:id`. The `BrandDetails` view mounts.
3. **Data Hook Query**: TanStack Query triggers a request hook targeting `/api/brands/:id`.
4. **Axios Interception**: Axios fetches the stored JWT string from `localStorage` and appends header `Authorization: Bearer <JWT_Token>`. It transmits the HTTPS request.
5. **Vite Proxy Router**: Vite intercepts the local dev port query `/api` and forwards it to port `5001`.
6. **Express Middleware Routing**:
   - The server catches the request at `server.js` and matches route `/api/brands/:id` in `routes/brandRoutes.js`.
   - It routes request parameters to JWT middleware `protect`.
   - `protect` verifies the signature. If authentic, it decodes payload user metadata, appends it as `req.user`, and calls `next()`.
7. **Controller Processing**:
   - The route handler sends requests to `getBrandById` in `controllers/brandController.js`.
   - The controller queries Mongoose: `Brand.findById(id)`.
   - On retrieval, it calculates token health based on current date. If different than stored database `status`, it commits `brand.save()` to self-heal.
   - It responds with a JSON response containing brand properties.
8. **Client Rendering**:
   - The Axios client resolves the promise.
   - TanStack Query caches the response payload and updates its loading state.
   - The React page re-renders, displaying brand configurations, copyable JWT tokens, and countdown indicators.

---

## Folder Responsibilities

To keep code clean and maintain separation of concerns, the workspace directories are structured as follows:

| Directory | Responsibility |
| :--- | :--- |
| **`client/components`** | Contains small, reusable visual modules (e.g. form modals, route guards). |
| **`client/pages`** | Primary route views (Login panels, Dashboard views, Brand lists, Profile displays). |
| **`client/services`** | Configures external network client definitions (Axios parameters). |
| **`client/contexts`** | Manages application-wide contexts (User sessions, token contexts). |
| **`server/config`** | Centralizes external driver connection integrations (DB links). |
| **`server/controllers`** | Business logic layer handling request inputs and database writes. |
| **`server/models`** | Enforces database formats and Mongoose pre-save actions. |
| **`server/middleware`** | Security filters checking tokens, permissions, or global errors. |
| **`server/validators`** | Schema filters verifying JSON body layouts prior to query runs. |

## Future Scalability and Extensibility

The architecture has been designed to scale out easily in future phases:
- **Decoupled API Routing**: New endpoints (e.g. notifications scheduler endpoints, email draft hooks) can be registered in new files inside `server/routes/` and registered in `server.js` without modifying existing brand controllers.
- **Service Layer Abstraction**: The controllers are clean because they call simple models. When automated email notifications or Gmail parsing logic is added, a new `/server/services/` layer can be created to centralize external API utilities (e.g. nodemailer, gmail API wrapper), keeping controllers thin.
- **Asynchronous Processing Ready**: The activity logging mechanism logs audit rows inside the database. In subsequent phases, event listeners can tap into model pre-save hooks to fire asynchronous notifications (Webhooks, Slack alerts) on mutations without interrupting HTTP cycles.
