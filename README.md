# Lite-Server

> A modern, lightweight, self-hosted file management platform built with TypeScript and Node.js.

Lite-Server provides a secure REST API backend powered by Fastify, paired with a responsive React-based web frontend, enabling users to upload, download, browse, organize, and share files through a unified single-port deployment. Designed for small-to-medium deployments where simplicity, speed, and local-first storage are priorities.

## Features

- **Secure** — Authentication with Argon2 hashing, authorization, audit logging, rate limiting, and path traversal protection
- **Lightweight** — Minimal resource footprint; runs on machines with as little as 512MB RAM
- **Self-Hosted** — Single-binary-style deployment; no external services required
- **Modern Stack** — TypeScript-first, ESM modules, Zod validation, React UI
- **Extensible** — Plugin hook system, mount-based VFS, ACL model, group-based permissions

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | TypeScript, Fastify, better-sqlite3, Argon2, Zod |
| Frontend | TypeScript, React 18, Vite, react-dropzone |
| Monorepo | pnpm workspaces |
| Deployment | Single-port proxy (frontend dev server proxies `/api` to backend) |

## Getting Started

### Prerequisites

- Node.js >= 20.0.0
- pnpm

### Installation

```bash
pnpm install
```

### Development

Start both backend and frontend in development mode:

```bash
# Start both server and web
pnpm dev
```

Or start them individually:

```bash
# Backend only (Fastify on port 3000)
pnpm --filter @lite-server/server dev

# Frontend only (Vite on port 3001, proxies /api to :3000)
pnpm --filter @lite-server/web dev
```

### Build

```bash
pnpm build
```

### Production

```bash
pnpm start
```

## Project Structure

```
lite-server/
├── apps/
│   ├── server/          # Fastify backend (API, Auth, VFS, Core)
│   │   ├── src/
│   │   │   ├── index.ts     # Entry point & bootstrap
│   │   │   ├── api.ts       # REST API route handlers
│   │   │   ├── core.ts      # Database layer & business logic
│   │   │   ├── auth.ts      # Authentication service
│   │   │   ├── vfs.ts       # Virtual Filesystem abstraction
│   │   │   ├── storage.ts   # Storage driver
│   │   │   └── shared.ts    # Zod schemas & shared types
│   │   ├── config.json      # Runtime configuration
│   │   └── package.json
│   ├── web/             # React frontend (File Manager UI)
│   │   ├── src/
│   │   │   ├── App.tsx      # SPA
│   │   │   ├── index.css    # Stylesheet
│   │   │   └── main.tsx     # React DOM entry
│   │   ├── vite.config.ts
│   │   └── package.json
│   └── data/            # Shared data workspace
├── package.json
├── pnpm-workspace.yaml
└── tsconfig.json
```

## API Documentation

See [Lite-Server.md](./Lite-Server.md) for the complete PRD with detailed API endpoint documentation, architecture overview, and deployment guide.

## License

MIT — see [LICENSE](./LICENSE) for details.
