# Milestone 02 — Persistence & Local Accounts

Adds the per-user layer: **everything (accounts and runs) lives in the browser's IndexedDB** — no server, no server database.

## What's in here

- **`idb.ts`** — a small promise-wrapped IndexedDB layer. Two stores in `crisis-manager-db`:
  - `users` — commander profiles.
  - `runs` — every crisis run, indexed by `userId` so each user's history is isolated and fast to load.
- **`auth.ts`** — local account management:
  - Registration + login with **salted SHA-256** password hashing (Web Crypto). Passwords are never stored in plaintext.
  - Session is a localStorage user-id pointer into IndexedDB; `logout()` clears it.
  - `saveRun` / `loadRuns` / `deleteRun` — the per-user run persistence API the app calls after every single decision, so nothing is ever lost on refresh.
- Also carries `data.ts`, `engine.ts`, `types.ts` from Milestone 01 (this layer imports them).

## Why IndexedDB instead of a server

Multiple commanders can register on the same device, each with fully isolated run histories — and the whole app stays deployable as a static Next.js site with zero backend. Swap the device, start clean; share the device, your runs are still yours.

## Check it

```bash
npm install
npx tsc --noEmit
```

(The IndexedDB APIs are browser-only — open any page with DevTools → Application → IndexedDB → `crisis-manager-db` to inspect the stores live.)
