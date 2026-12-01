# Graphite

A glassmorphism task dashboard for capturing work, staying in focus, and syncing across devices.

## Built with

React, Vite, TypeScript, Tailwind CSS, Framer Motion, Zustand, Clerk, Vercel serverless functions, Upstash Redis, and an installable PWA.

## Features

- Tasks with stars, completion, drag-and-drop reorder, due dates, and NLP quick-add
- Smart lists: Inbox, Today, Upcoming, Starred, and Completed
- Focus stopwatch tied to the task you are working on
- Google sign-in via Clerk with per-user sync in Redis
- Installable PWA with offline-friendly local state

## Environment

Copy `.env.example` to `.env.local` and set:

- `VITE_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from the Clerk dashboard (enable Google as a sign-in method)
- Clerk **Frontend API proxy** at `/_clerk` (see `vercel.json` rewrites and `api/clerk-proxy`). Set `CLERK_PUBLISHABLE_KEY` on Vercel if needed for the proxy function (same value as the Vite publishable key). In Clerk, production domain proxy URL must be `https://<your-host>/_clerk`.
- Redis REST URL and token (`KV_*` on Vercel or `UPSTASH_*` from Upstash)

Without Redis configured, the app runs locally only (no remote sync). Without Clerk keys, the client shows a configuration error.

## Scripts

- `npm run dev` — Vite dev server with `/api/sync` middleware
- `npm run build` — typecheck and production build
- `npm test` — lightweight task/time logic checks