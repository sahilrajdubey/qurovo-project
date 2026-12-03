# Qurovo Project

A Next.js authentication and user-management application for the ABC Healthcare interface.

[![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-149eca?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss)](https://tailwindcss.com/)

**Repository:** [github.com/sahilrajdubey/qurovo-project](https://github.com/sahilrajdubey/qurovo-project)

**License:** No license file is present in this repository.

## Overview

The application provides an account registration and sign-in portal, a server-rendered protected dashboard, and a user list with account deletion. It is built with the Next.js App Router. The browser communicates with API route handlers for account actions; server-side modules validate input, hash passwords, manage sessions, and persist user and session records in local JSON files.

This storage approach keeps the project self-contained for local development and small single-instance deployments. It is not a shared database: file writes are serialized only within one running Node.js process.

## Contents

- [Features](#features)
- [Technology](#technology)
- [Architecture](#architecture)
- [Application workflows](#application-workflows)
- [Project structure](#project-structure)
- [Setup](#setup)
- [Environment variables](#environment-variables)
- [API reference](#api-reference)
- [Data and persistence](#data-and-persistence)
- [Security](#security)
- [Validation and errors](#validation-and-errors)
- [User interface](#user-interface)
- [Scripts](#scripts)
- [Limitations and future work](#limitations-and-future-work)
- [Contributing](#contributing)

## Features

### Accounts and sessions

- Register with an email address and password confirmation.
- Sign in with an existing account; passwords are stored as bcrypt hashes.
- Issue a signed, seven-day session cookie and verify it against server-side session records.
- Sign out, delete accounts, and invalidate sessions associated with a deleted account.
- Serve a dashboard only after the server verifies the current session.

### User management

- Display registered users and account creation dates without returning password hashes.
- Refresh the user list and remove an account after an in-app confirmation.
- Show an explanatory password-recovery dialog. Password reset is not implemented.

### Persistence

- Store account records in `data/users.json` and session records in `data/sessions.json`.
- Serialize in-process updates and use temporary files followed by rename when writing JSON.

## Technology

| Area | Technology | Use |
| --- | --- | --- |
| Application | Next.js 16.5, React 19.3 | App Router pages, server rendering, and API route handlers |
| Language | TypeScript 5 | Strictly typed application code |
| UI and styling | Tailwind CSS 4, `@tailwindcss/turbopack`, Lucide React, `next/image`, `next/font` | Responsive styling, icons, image optimization, and Geist fonts |
| Input validation | Zod 4 | Runtime validation and normalization of API payloads |
| Passwords | `bcryptjs` | Password hashing and verification, using 12 salt rounds |
| Sessions | Node.js `crypto` | UUIDs, random secret generation, HMAC-SHA256 signatures, and timing-safe signature comparison |
| Storage | Node.js `fs/promises` | Local JSON persistence and atomic file replacement |
| Quality tools | ESLint 10, `eslint-config-next`, TypeScript | Linting and compile-time checks |

## Architecture

Pages and API handlers run in the Next.js server application. The browser renders the client-side portal and dashboard components, submits JSON requests to route handlers, and receives JSON responses and session cookies. Server-rendered pages use the same authentication and user modules as the API.

```mermaid
flowchart LR
    Visitor[Visitor] --> Browser[Browser]
    Browser -->|Page requests| Pages[Next.js App Router pages]
    Browser -->|JSON requests and cookie| Routes[Next.js API route handlers]
    Pages --> Auth[Authentication module]
    Routes --> Validation[Zod validation]
    Routes --> Auth
    Routes --> Users[User services]
    Auth --> Users
    Auth --> SessionStore[JSON session store]
    Users --> UserStore[JSON user store]
    SessionStore --> Files[(Local data files)]
    UserStore --> Files
    Pages -->|HTML response| Browser
    Routes -->|JSON response and Set-Cookie| Browser
```

The `app/` directory contains pages and route handlers. `components/` contains the interactive client interfaces, while `lib/` owns validation, authentication, user operations, and JSON persistence. There is no separate database service, middleware layer, or server-action layer.

## Application workflows

### Registration and sign-in

Registration and sign-in both begin with client-side form feedback and are validated again by the API. Registration hashes the password before saving the account; successful registration and sign-in both create a session and set the same cookie.

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant API as Auth route handler
    participant Validation as Zod schemas
    participant Service as Auth and user modules
    participant Files as Local JSON files

    User->>Browser: Submit registration or sign-in form
    Browser->>API: POST /api/auth/signup or /api/auth/login
    API->>Validation: Validate and normalize payload
    alt Registration
        API->>Service: Create account
        Service->>Service: Hash password with bcrypt
        Service->>Files: Save user record
    else Sign-in
        API->>Service: Verify email and password
        Service->>Files: Read user record
        Service->>Service: Compare password with bcrypt hash
    end
    Service->>Files: Save session record
    Service->>Service: Sign session token with HMAC-SHA256
    API-->>Browser: User-safe response and HttpOnly cookie
    Browser->>API: Request protected dashboard with cookie
    API->>Files: Verify token, session, and user
    API-->>Browser: Render dashboard or redirect to sign-in
```

### Protected dashboard, logout, and deletion

1. The dashboard server component calls `getSessionUser()`. Missing, invalid, expired, or revoked sessions redirect to `/`.
2. The dashboard loads safe user records and passes them to the client component. The list endpoint requires a valid session as well.
3. Logout removes the current session record, clears the cookie, and returns the browser to the sign-in page.
4. Account deletion requires a confirmation in the UI and an authenticated `DELETE` request. The server removes the record and invalidates that user's sessions. Deleting the signed-in account also clears its cookie and redirects to sign-in.

## Project structure

```text
qurovo-project/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/route.ts
│   │   │   ├── logout/route.ts
│   │   │   ├── me/route.ts
│   │   │   └── signup/route.ts
│   │   └── users/
│   │       ├── [id]/route.ts
│   │       └── route.ts
│   ├── dashboard/page.tsx
│   ├── favicon.ico
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── AuthPortal.tsx
│   └── DashboardClient.tsx
├── lib/
│   ├── api-utils.ts
│   ├── auth.ts
│   ├── json-store.ts
│   ├── users.ts
│   └── validation.ts
├── public/
│   ├── images/healthcare-hero.jpg
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package-lock.json
├── package.json
└── tsconfig.json
```

| Path | Responsibility |
| --- | --- |
| `app/page.tsx` | Checks for an existing session, redirects signed-in users, and renders the authentication portal |
| `app/dashboard/page.tsx` | Checks the session on the server and loads the initial dashboard user list |
| `app/api/` | HTTP endpoints for authentication and user-management operations |
| `components/AuthPortal.tsx` | Login and registration forms, client-side validation feedback, and password-recovery information |
| `components/DashboardClient.tsx` | User list, refresh and logout controls, and account-deletion confirmation |
| `lib/auth.ts` | Session token signing and verification, cookie operations, and session invalidation |
| `lib/users.ts` | User lookups, bcrypt operations, safe-user mapping, registration, and deletion |
| `lib/validation.ts` | Shared Zod schemas for signup, login, and user IDs |
| `lib/json-store.ts` | Per-file in-process write serialization and atomic JSON writes |
| `lib/api-utils.ts` | JSON request parsing and consistent Zod validation responses |
| `next.config.ts` | Turbopack CSS loader configuration and the `agentFeedback` experiment |
| `eslint.config.mjs` | Next.js Core Web Vitals and TypeScript ESLint configuration |

The JSON store creates the `data/` directory and its files on first use. `data/users.json`, `data/sessions.json`, and `data/.auth-secret` are local runtime data and are ignored by Git; they are not part of the checked-in directory tree above.

## Setup

### Prerequisites

- Node.js **20.9.0 or newer** (the installed Next.js package declares `>=20.9.0`).
- npm.

### Install and run

```bash
git clone https://github.com/sahilrajdubey/qurovo-project.git
cd qurovo-project
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The JSON store creates its data file and parent directory when they are missing. If `data/users.json` already exists from a previous run, it contains local account data; do not share or commit it. Do not put account records or secrets in `public/`.

### Build and serve

```bash
npm run build
npm run start
```

`npm run start` serves the production build; run `npm run build` first.

## Environment variables

| Variable | Purpose | Required |
| --- | --- | --- |
| `AUTH_SECRET` | HMAC key used to sign and verify session tokens. Values of at least 16 characters are used; if unset or shorter, the application reads or generates `data/.auth-secret`. | No |

For deployments, configure a stable, randomly generated secret of at least 32 characters so sessions remain verifiable across restarts. The application reads no other environment variables. There is no `.env.example` file.

## API reference

All endpoints are implemented as Next.js App Router route handlers. JSON endpoints return JSON responses. Endpoints marked **Yes** require the `abc_session` cookie created by successful signup or login.

| Method | Endpoint | Purpose | Authentication |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | Create an account and sign in | No |
| `POST` | `/api/auth/login` | Verify credentials and sign in | No |
| `POST` | `/api/auth/logout` | Revoke the current session and clear its cookie | No; a missing cookie is accepted |
| `GET` | `/api/auth/me` | Return the current authenticated user | Yes |
| `GET` | `/api/users` | List users using safe fields | Yes |
| `DELETE` | `/api/users/[id]` | Delete a user and revoke their sessions | Yes |

### `POST /api/auth/signup`

Request body:

```json
{
  "email": "person@example.com",
  "password": "example-password-1",
  "confirmPassword": "example-password-1"
}
```

On success, returns `201` with a safe user object and sets the session cookie:

```json
{
  "user": {
    "id": "<uuid>",
    "email": "person@example.com",
    "createdAt": "<ISO-8601 timestamp>"
  }
}
```

Duplicate email addresses return `409`; malformed or invalid input returns `400`.

### `POST /api/auth/login`

Request body:

```json
{
  "email": "person@example.com",
  "password": "example-password-1"
}
```

On success, returns `200` with the same safe user response as signup and sets the session cookie. Invalid credentials return `401` with a generic message; malformed or invalid input returns `400`.

### `POST /api/auth/logout`

No request body is required. Returns `200` with `{ "success": true }` after invalidating the session and clearing the cookie. A failure returns `500`.

### `GET /api/auth/me`

Returns `200` with the same safe user response shown for signup. Without a valid session, returns `401`.

### `GET /api/users`

Returns `200` with `{ "users": [...], "currentUserId": "..." }`. Each user contains only `id`, `email`, and `createdAt`. Without a valid session, returns `401`.

### `DELETE /api/users/[id]`

The user ID is supplied as the path parameter; no JSON body is needed. A successful response contains `deleted: true`, a `deletedSelf` boolean, and the deleted safe user object. `deletedSelf` is `true` when the current user's own account was removed. The endpoint returns `401` for an unauthenticated request, `400` for an empty ID, and `404` when no matching user exists.

### Validation and server errors

Invalid JSON and schema failures return `400`; schema failures include an `error` message and a `fieldErrors` object. Unexpected endpoint failures return `500` with a route-specific generic message; caught server errors are logged with `console.error`. No endpoint-specific rate limits are implemented.

## Data and persistence

The application uses JSON files rather than a database. `lib/users.ts` and `lib/auth.ts` perform user and session operations through `createJsonStore()` in `lib/json-store.ts`.

```mermaid
erDiagram
    USER_RECORD {
        string id
        string email
        string passwordHash
        string createdAt
    }
    SESSION_RECORD {
        string id
        string userId
        string createdAt
        string expiresAt
    }
    USER_RECORD ||--o{ SESSION_RECORD : "userId"
```

These are JSON record shapes, not relational database tables. User IDs and session IDs are UUIDs. Email addresses are trimmed and lowercased before storage; passwords are stored only as bcrypt hashes. Session records refer to users through `userId` and expire after seven days. The API and server-rendered pages map stored users to a safe shape that omits `passwordHash`.

The JSON store creates missing files with their configured default values. Updates are serialized per store instance in one process and written to a unique temporary file before `rename`. This reduces the chance of partial files, but does not coordinate writes across multiple Node.js processes or application instances.

## Security

### Implemented

- Passwords are hashed with `bcryptjs` using 12 salt rounds and checked with bcrypt comparison.
- Session tokens contain a session ID, user ID, and expiry; the encoded payload is signed with HMAC-SHA256 and signatures are compared with `timingSafeEqual`.
- A token is accepted only when its signature and expiry are valid and a matching unexpired server-side session and user still exist.
- The `abc_session` cookie is `HttpOnly`, `SameSite=Lax`, path `/`, and expires with the seven-day session. Its `Secure` attribute is set when HTTPS is inferred from request headers.
- API inputs are validated server-side with Zod; password hashes are omitted from safe-user responses.
- Generated session and secret files are excluded by `.gitignore`.

### Operational considerations

- `data/users.json` is local storage and is ignored by Git. It can contain email addresses and password hashes; keep it private.
- The application has no roles: any authenticated user can list and delete any account, including their own.
- JSON locking is process-local. Multiple server processes, ephemeral filesystems, or serverless instances do not provide reliable shared persistence or session state. Use a shared database and session store before deploying in those environments.
- There is no password-reset flow, email verification, explicit CSRF token, or rate limiting. These are not implemented and should be considered before production use.
- If the signing-secret file is lost or replaced, existing cookies will no longer verify. Configure a stable `AUTH_SECRET` for deployments.

## Validation and errors

The browser performs immediate form validation for usability, while API handlers independently validate all submitted input:

- Email: trimmed, valid email format, at most 254 characters, normalized to lowercase.
- Signup password: 8–128 characters, with at least one letter and one number; confirmation must match.
- Login password: required and at most 128 characters.
- User ID for deletion: non-empty after trimming.

Malformed JSON and schema errors return `400`. Signup reports duplicate email with `409`; failed login returns `401` without distinguishing an unknown email from a wrong password. Protected API routes return `401`, and deletion of a missing account returns `404`. Unexpected errors in route handlers are logged server-side and returned as generic `500` responses. The protected dashboard redirects unauthenticated visitors to `/`.

## User interface

`AuthPortal` and `DashboardClient` are client components for interactive form and dashboard behavior. The home and dashboard pages are server components: they check the session on the server and provide initial data to the client UI.

The authentication screen uses a responsive split layout with a local hero image, a login/signup switch, password visibility controls, inline errors, and a password-recovery information dialog. The dashboard adapts its user list between a table and mobile cards, with confirmation before deletion. Styling uses Tailwind CSS utility classes and the global Tailwind import; the application loads Geist fonts through `next/font`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

No test script or test files are currently present.

## Limitations and future work

The current implementation is a self-contained, file-backed application. Before treating it as a production account system, consider replacing local JSON storage with a durable shared database, adding role-based authorization for account administration, and implementing rate limiting, email verification, password recovery, and explicit CSRF protections. These are potential improvements, not existing capabilities.

## Contributing

Contributions can be proposed through GitHub pull requests:

1. Fork the repository and create a branch for your change.
2. Install dependencies with `npm ci`.
3. Make and verify your changes with `npm run lint` and, where relevant, `npm run build`.
4. Open a pull request describing the change and any operational impact.

No separate contribution guide or license file is present.
