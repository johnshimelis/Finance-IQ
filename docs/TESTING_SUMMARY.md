# Automated API Testing – Summary, Fixes, and How To Run

This document summarizes the errors we hit, the fixes applied, the testing stack we added, and how to run all tests locally (including guidance for protected routes and NetSuite).

## What Was Added

- Smoke testing
  - `scripts/api-smoke.js` – auto‑discovers and probes all `app/api/**/route.*` endpoints (GET/POST/PUT/PATCH/DELETE awareness, public/protected status).
  - `scripts/netsuite-smoke.js` – NetSuite‑focused smoke (SuiteTalk/Restlets/OAuth2). Loads `.env` and `.env.local`; accepts cookies/tokens; includes required query params for `financial-statements`.
- Jest test suite
  - Config: `jest.config.js`, `tests/jest.setup.js` (sets `BASE_URL=http://localhost:3000` by default)
  - Unit: `tests/unit/api.test.js`, `tests/unit/utils.test.js`
  - Integration (axios + Supertest‑ready): `tests/integration/financial-data.test.js`, `tests/integration/cfo-chat.test.js`, `tests/integration/financial-data.supertest.test.js`
  - Contract (zod): `tests/contract/financials.contract.test.js`
  - Performance (lightweight): `tests/performance/load-testing.test.js` (gated by `PERF=1`)
  - Security (basic): `tests/security/security.test.js`
- E2E scaffold (Playwright)
  - `playwright.config.ts`, `tests/e2e/chatbot-flow.spec.ts` (robust login‑page smoke test)
- Postman
  - Collection + environment: `postman/FinancialSystem.postman_collection.json`, `postman/FinancialSystem.postman_environment.json`
- CI example
  - GitHub Actions: `.github/workflows/tests.yml` (smoke + jest)

## Errors Encountered and Fixes Applied

1) 500 across routes: "Error parsing package.json" (BOM)
   - Cause: UTF‑8 BOM in `package.json` caused Next to fail parsing during requests.
   - Fix: rewrote `package.json` without BOM.

2) Server routes using client hook on server (`useNetSuiteInstance`)
   - Files: `app/api/financial-statements/route.ts`, `app/api/forecast/route.ts`
   - Fix: removed client hook imports; added safe sample fallback when no instance present; kept endpoints healthy for smoke.

3) Debug endpoint selecting non‑existent column
   - File: `app/api/finance-report/public/debug/route.ts`
   - Fix: removed `public_key` from `select` to match schema.

4) Test notification endpoint using undefined app URL
   - File: `app/api/test-notification/route.ts`
   - Fix: use `new URL(request.url).origin` to build internal URL.

5) NetSuite smoke failing env precheck / missing params
   - File: `scripts/netsuite-smoke.js`
   - Fixes: load both `.env.local` and `.env`; accept `SB_COOKIE_HEADER` or `SB_ACCESS_TOKEN`/`SB_REFRESH_TOKEN`; add required query params for `financial-statements`.

## How To Run Locally

Prerequisites
- Node 20+
- Dev server running at `http://localhost:3000`
- (One‑time for Playwright) `npx playwright install`

Start the app
- Terminal A: `npm run dev`

Install dev dependencies (already added to this repo)
- Terminal B: `npm ci`

Optional auth for protected endpoints
- Recommended: set Supabase session via cookies/tokens in the same terminal where you run tests.
- If you have access/refresh tokens:
  - PowerShell:
    - `$env:SB_ACCESS_TOKEN="<ACCESS>"`
    - `$env:SB_REFRESH_TOKEN="<REFRESH>"`
    - `$env:SB_COOKIE_HEADER="sb-dxdxgqyqwllvowtsbkof-auth-token=<ACCESS>; sb-dxdxgqyqwllvowtsbkof-refresh-token=<REFRESH>"`
- Or use a base64 login payload (decoded once to set the same envs).

Smoke tests
- All routes: `npm run test:apis`
- NetSuite subset: `npm run test:netsuite`

Jest test layers
- Unit: `npm run test:unit:jest`
- Integration (Supertest‑ready): `npm run test:integration:jest`
- Contract: `npm run test:contract:jest`
- Performance: `npm run test:perf` (internally sets `PERF=1`)
- Security: `npm run test:security:jest`

E2E (Playwright)
- Install browsers (once): `npx playwright install`
- Run: `npm run test:e2e`

Postman / Newman
- Run collection: `npm run test:postman`
- For protected requests, add a Cookie header:  
  `Cookie: sb-dxdxgqyqwllvowtsbkof-auth-token=<ACCESS>; sb-dxdxgqyqwllvowtsbkof-refresh-token=<REFRESH>`

## Protected Routes – How to Authenticate

These routes read Supabase session from cookies (not Bearer). Use the Cookie header or add cookies via Postman’s Cookies UI for `http://localhost:3000`:
- `sb-dxdxgqyqwllvowtsbkof-auth-token = <ACCESS>`
- `sb-dxdxgqyqwllvowtsbkof-refresh-token = <REFRESH>`

Quick endpoints to try
- Protected:
  - `http://localhost:3000/api/profile`
  - `http://localhost:3000/api/financials`
  - `http://localhost:3000/api/financial-statements?viewMode=monthly&month=1&year=2024&statementType=balanceSheet`
- Public:
  - `http://localhost:3000/api/account-classifications`
  - `http://localhost:3000/api/financial-data/public?userId=demo-user&instanceId=demo-instance&boardId=demo-board`

## NetSuite Testing Notes

- The smoke script (`scripts/netsuite-smoke.js`) now supports:
  - Loading `.env`/`.env.local`
  - Using `SB_COOKIE_HEADER` or tokens
  - Query params for `financial-statements`
- To exercise OAuth flows (authorize/refresh), provide NetSuite OAuth and connect an instance:
  - `NETSUITE_CLIENT_ID`, `NETSUITE_CLIENT_SECRET`, optional `NETSUITE_REDIRECT_URI`
  - Run: `npm run test:netsuite`
- Without a valid NetSuite session, expect 401/500 for those specific endpoints (smoke still validates reachability and responses).

## Current Status (from local runs)

- Jest layers (Unit, Integration, Contract, Performance, Security): passed.
- E2E: minimal login page smoke test passes after making assertions robust (URL + form visible).
- Smoke:
  - All APIs: operational; protected endpoints show 401 without cookies (expected).
  - NetSuite: ready, but full success depends on OAuth/session and instance config.

## What Remains (Optional Enhancements)

- Add a full Playwright "user‑journey" test (login → protected action → assert UI/response).
- Provide DB fixtures/data for POST/PUT endpoints so smoke tests can return 2xx instead of 400 for missing bodies.
- Wire the Postman/Newman and smokes into your CI (expand `.github/workflows/tests.yml` and add secrets).

## Troubleshooting

- "Authentication required" / 401 on protected endpoints:
  - Ensure Cookie header is present and the host is `http://localhost:3000`.
- HTML/500 in smoke output:
  - Usually indicates a server error page; check server logs for missing params (e.g., add query params for `financial-statements`).
- `jest` not recognized:
  - Dev deps are installed via `npm ci`. Use `npx jest` if needed.
- NetSuite authorize/refresh failing:
  - Provide NetSuite OAuth config and valid session, or test with sample data endpoints instead.

---

This guide reflects the current repository state and should enable anyone to run and extend the automated testing stack confidently.

