# Graphite

A task and focus app with Google sign-in where each account has its own synced tasks. Live: https://graphite-vert-rho.vercel.app

## Stack

- **React + TypeScript + Vite** — UI
- **Tailwind CSS + Framer Motion** — styling and motion
- **Zustand** — local state, persisted per user
- **Clerk** — Google sign-in
- **Vercel serverless functions** — sync API
- **Upstash Redis** — per-user task storage
- **PWA service worker** — installable, works offline

## Features

- Smart lists: Inbox, Today, Upcoming, Starred, Completed
- Natural-language quick add with due dates
- Focus timer tied to a task
- Per-account sync across devices
- Installable PWA