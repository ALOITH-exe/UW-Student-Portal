# UW Student Portal – (Access Control)

## Introduction
Server-side RBAC implementation for a synthetic Student Portal, plus a
deliberately vulnerable reference implementation used only for demonstration.

## RBAC model

| Action                 | Student | Teacher | Admin |
|------------------------|:-------:|:-------:|:-----:|
| View own result        | ✅      | ✅      | ✅    |
| View any result        | ❌      | ✅      | ✅    |
| Update own profile     | ✅      | ✅      | ✅    |
| View admin panel       | ❌      | ❌      | ✅    |
| Delete / manage users  | ❌      | ❌      | ✅    |
| Download report files  | ❌      | ✅      | ✅    |

See `docs/rbac-diagram.png` for the draw.io export.

## Vulnerabilities and CWE mapping

| ID | Weakness | CWE |
|----|----------|-----|
| V1 | Missing authentication | CWE-306 |
| V2 | IDOR / ownership failure | CWE-639 |
| V3 | Missing function-level check | CWE-862 |
| V4 | Client-trusted role | CWE-807 |
| V5 | Mass assignment | CWE-915 |
| V6 | Path traversal | CWE-22 |
| V7 | Missing authorization on destructive action | CWE-862 |

## Fixes
- `authenticate` middleware validates the Bearer token on every protected route.
- `authorize(permission)` enforces default-deny RBAC.
- `authorizeOwnerOr(permission)` adds per-record ownership checks.
- Profile updates use an allow-list (`name` only) — no mass assignment.
- Report downloads use `path.basename` + resolved-path boundary check.
- The role is always read from the server-side user record.

## Test results
`npm test` → **22 passed, 22 total** (18 secure, 4 vulnerable exploits confirmed).

## Tools
Node.js 20, Express 4, Jest 29, Supertest 7, ESLint + eslint-plugin-security.

## Limitations (must be documented)
- Hard-coded demo tokens — no password hashing, no login flow.
- Tokens never expire and are not signed (no JWT).
- No HTTPS (run locally only).
- No rate limiting, no lockout, no audit logging.
- In-memory data — resets on restart.
- Real deployment requires a database, a real auth server (e.g. OAuth2/OIDC),
  server-issued signed sessions (HttpOnly cookies or JWT), and TLS.
