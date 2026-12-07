# Copilot agent instructions for PI Market Cong Dong

## 1. Project purpose and source of truth

- This is a Vietnamese community commerce platform built for a Cloudflare/Vinext runtime. It combines marketplace, seller, community, support, and AI Hub features.
- Treat repository documentation as the architecture source of truth:
  - `README.md`
  - `README_CONG_NGHE_CHUAN.md`
  - `docs/YEUPI_ARCHITECTURE_v1.3.md`
  - `docs/YEUPI_ARCHITECTURE_v1.2.md`
- The architecture documents are plans and acceptance records. Do not describe planned features, migrations, integrations, deployments, or providers as implemented unless the code and a runtime check prove that status.
- Keep implementation, documentation, and release claims aligned. Update directly relevant documentation when behavior or architecture changes.

## 2. Technology and repository layout

- Use TypeScript and React with the existing Vinext/Next.js-compatible structure.
- Use Vite, Cloudflare Workers, Cloudflare D1, D1 migrations, and npm.
- Use aliases consistently: imports from `@/*` map to the repository root.
- The main areas are:
  - `app/`: routes, pages, layouts, and API route handlers.
  - `components/`: reusable React components.
  - `lib/`: shared server and domain logic, especially authentication and AI.
  - `functions/`: Cloudflare function-style handlers.
  - `migrations/`: ordered Cloudflare D1 SQLite migrations.
  - `src/lib/`: lightweight shared TypeScript modules.
  - `docs/`: architecture and implementation documents.
- Do not introduce a different framework, database, package manager, or hosting platform unless the user explicitly approves that change.

## 3. Coding conventions

- Preserve strict TypeScript. Prefer typed interfaces and guards over `any` or unsafe casts.
- Follow the surrounding 4-space indentation and semicolon style in TypeScript files.
- Keep route handlers small and explicit:
  - validate and normalize input before database or external-service calls;
  - use typed D1 result interfaces;
  - use parameter binding for every user-derived SQL value;
  - return `Response.json(...)` with `Cache-Control: no-store` for sensitive responses;
  - use consistent JSON fields such as `success`, `message`, and `code`;
  - return appropriate 400/401/403/404/409/429/500/503 responses.
- Prefer `crypto.randomUUID()`, Web Crypto APIs, and Cloudflare-compatible APIs. Do not add Node-only runtime assumptions to server routes unless the existing runtime explicitly supports them.
- Use `console.error` for server-side failures and avoid logging secrets, tokens, password hashes, OTP codes, raw authorization headers, or private data.
- Do not silently swallow failures. Preserve a safe fallback only when the surrounding code explicitly does so for non-critical operations.

## 4. Security and authorization

- Authentication and authorization are server-side responsibilities. UI visibility is never authorization.
- Preserve tenant isolation:
  - sellers may access only their own shop, products, orders, and payment data;
  - support and admin roles may access only explicitly granted scopes;
  - super-admin provisioning and privilege escalation must remain restricted.
- Never expose or accept role changes as user-controlled request fields.
- Check session validity, account status, email verification, and role/permission server-side before protected operations.
- Store only password and token hashes. Password reset and verification codes must remain short-lived and hashed.
- Preserve HttpOnly, Secure, SameSite session cookies and hashed session tokens.
- Apply input limits, rate limits, and audit logging to authentication and sensitive operations.
- Approval-gated actions must have audit records and may not execute solely from AI output.

## 5. Cloudflare and D1 rules

- Cloudflare D1 is the active database target. Supabase SQL and backups are historical/reference material, not the active runtime target.
- Obtain the D1 binding through `cloudflare:workers` as `env.YEUPI_DB` in route-style server code, matching existing handlers.
- New migrations belong in `migrations/` with an increasing numeric prefix and an explicit D1/SQLite purpose.
- Preserve existing tables, constraints, indexes, role values, and foreign-key behavior unless a migration requirement explicitly changes them.
- Use `db.batch(...)` for logically atomic D1 statement groups and preserve existing migration and audit semantics.
- Never run migrations, apply database changes, call live external APIs, deploy, commit, or push unless the user explicitly requests it or separately approves that operational action.
- Do not edit, print, or commit secrets or Cloudflare IDs. Existing environment bindings in `cloudflare.config.ts` may be referenced but not exposed in logs or responses.

## 6. Authentication and email

- Reuse `lib/auth/security.ts` helpers for password hashing, token hashing, cookie handling, and session constants.
- Reuse existing auth route response and audit patterns instead of inventing parallel conventions.
- Email is a server-side integration. Reuse `lib/email/resend.ts` configuration and delivery helpers.
- Verification and reset flows must validate expiry, use, and attempt limits, invalidate or consume codes appropriately, and write security audit events.
- Registration and login must remain resilient to enumeration and account-state differences where the existing UX permits.

## 7. AI Hub and provider rules

- AI server logic must remain provider-neutral. Keep request validation, assistant access control, usage limits, server enablement, routing, and provider calls in their existing module boundaries.
- Never trust browser-provided usage snapshots, role claims, permissions, or provider configuration for authorization.
- Validate the assistant type and message length before provider calls.
- AI may draft, summarize, classify, recommend, or guide. It may not independently execute high-risk actions such as punishment, account locking, refunds, dispute final decisions, publishing, or administrative role changes.
- High-risk or irreversible actions require explicit user/admin approval and audit records.
- Do not add providers or external AI credentials without a server-side configuration and secret-handling design.
- Preserve graceful failure responses and do not expose provider internals or credentials.

## 8. Commerce and payment rules

- Checkout must retain an immutable snapshot of the applicable Pi/VND price, source, timestamp, quantity, totals, conversion, rounding, fees, and payment unit.
- Later rate or configuration changes must not rewrite an existing order snapshot.
- Fixed and market-reference Pi rates are mutually exclusive active modes.
- Missing, stale, or failed market data must follow an approved safe policy; never silently substitute an incorrect rate.
- Payment verification must be server-side and use idempotency, audit records, and explicit error states.
- Do not claim custody, escrow, automatic refund, or settlement behavior unless implemented and verified.

## 9. UI and localization

- Preserve the Vietnamese interface and use clear Vietnamese user-facing copy.
- Prioritize responsive, mobile-first behavior consistent with the existing page and component patterns.
- Keep business status labels accurate; use loading, error, empty, and forbidden states instead of fabricated success.
- Do not add navigation or buttons to areas whose server-side authorization is not implemented.
- Reuse existing page styling and Tailwind patterns. Avoid global style changes for a local component fix.

## 10. Validation and change workflow

1. Inspect the relevant route, module, migration, or component and the linked architecture document before changing behavior.
2. Make the smallest complete change that addresses the request.
3. Preserve existing public behavior unless the request explicitly changes it.
4. Use type-safe data shapes and parameterized D1 statements.
5. Run the smallest relevant validation first:
   - `npm run build`
   - `npx tsc --noEmit` if the build does not sufficiently cover strict typing
   - `node test-pbkdf2.mjs` only for authentication/PBKDF2 changes
6. There is no general test script in `package.json`; do not imply that an npm test suite exists.
7. Report exactly what was run, what passed, and any not-run validation.

## 11. Git and operational safety

- Inspect `git status` before and after work. Preserve unrelated uncommitted files.
- Do not delete files or broad directories without explicit user approval.
- Do not revert, reset, amend, commit, push, deploy, or run migrations without explicit request or approval.
- When asked to commit, create a concise commit message and include the required Copilot trailer:
  `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`
