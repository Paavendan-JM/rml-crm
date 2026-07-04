# Authentication Setup Guide

This document describes the design and implementation details of the stateless authentication system in the Route Mobile Token CRM, explaining password hashing, JWT creation, route guarding, and token session storage.

## Authentication Overview

The system uses standard stateless JWT (JSON Web Token) authentication to verify identities. This decouples the client from storing state on the server, permitting secure API interactions and future microservice expansions.

```
Login Page (Credentials) ──> POST /api/auth/login ──> Verifies hash ──> Generates JWT
                                                                            │
   Protected Views  <──  Axios Bearer Token Header  <──  Saved in client  <──┘
```

## Security Stack Components

### 1. Password Hashing (bcryptjs)
Passwords must never be stored in plain text. The application uses `bcryptjs` to hash passwords:
- **Salt Generation**: A random value called a "salt" is generated with a cost factor of `10` rounds.
- **One-Way Hash**: The user's plaintext password is combined with the salt and processed. This creates a secure, unique, fixed-length signature.
- **Verification**: On login, `bcrypt.compare()` hashes the input password using the stored salt and compares the resulting hashes.
- **Implementation**: Handled automatically on Mongoose level using a pre-save hook in `server/models/User.js`.

### 2. JSON Web Token (JWT)
Once authenticated, the backend issues a signed cryptographic token containing:
- **Payload**:
  - `id`: The unique MongoDB ObjectId of the user.
  - `username`: User account name.
  - `role`: Authorization role (`admin` or `viewer`).
- **Signature**: Signed with a server-configured secret key (`JWT_SECRET`) using the standard HMAC SHA256 algorithm.
- **Expiration**: Standard lifetime set to `24h` (configured via `JWT_EXPIRES_IN`).

## Authentication Flow

### Phase A: Signing In
1. User enters username and password in `/login`.
2. Client sends a POST request to `/api/auth/login`.
3. The server locates the user document, performs `comparePassword()`, and returns user properties and the signed JWT string.
4. Client-side receives the response and saves the token (`rml_token`) and user object (`rml_user`) in `localStorage`.
5. AuthContext updates state parameters, and the user is redirected to the dashboard.

### Phase B: Authenticated Requests
1. The client Axios client (`services/api.js`) automatically appends an interceptor to outgoing queries.
2. If `rml_token` is present, it injects the header:
   ```http
   Authorization: Bearer <JWT_Token>
   ```
3. The server's validation middleware (`middleware/auth.js`) intercepts the request:
   - Verifies signature authenticity against the local secret key.
   - Inspects expiration status.
   - Extracts payload parameters and attaches them to the request context object as `req.user`.
4. If valid, the request proceeds to the controller. If invalid or expired, the server responds with `401 Unauthorized`.

### Phase C: Logout
1. Clicking the log out button triggers the `logout` routine in `AuthContext.jsx`.
2. It hits `/api/auth/logout` (to allow backend logging if needed).
3. The client wipes `rml_token` and `rml_user` from `localStorage` and resets context variables.
4. The router automatically redirects the user to the `/login` view.

## Authorization and Protected Routes

### Frontend Router Protection
The app uses the wrapper `ProtectedRoute` (`components/ProtectedRoute.jsx`) in `App.jsx`:
- Checks if the user is authenticated.
- If not, redirects to `/login`, preserving the attempted path location.
- Can check authorization roles (e.g. restricting write operations).

### Backend Route Protection
Backend routers protect endpoints using Express middleware:
- **`protect`**: Applied to all `/api/brands`, `/api/dashboard`, and `/api/activities` routes to verify JWT token presence.
- **`authorize('admin')`**: Restricts sensitive CRUD requests (POST, PUT, DELETE) to administrative roles only. Viewers are blocked at the router level with a `403 Forbidden` response.

## Security Considerations for Production

1. **Change JWT Secret**: Ensure the `JWT_SECRET` in your server `.env` is a long, randomly generated string. Never check `.env` into git.
2. **Configure HTTPS**: Ensure your deployment environments (Render and Vercel) enforce SSL/TLS encryption. JWT tokens are vulnerable to sniffing if sent over plain HTTP.
3. **Storage Security**: LocalStorage is vulnerable to Cross-Site Scripting (XSS) attacks. For heightened production environments, consider migrating token handling to HTTP-only, secure, same-site Cookies.
