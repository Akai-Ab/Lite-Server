# Lite-Server — Production Requirement Document (PRD)

> **Version:** 1.0.0  
> **Author:** Abdurrahman  
> **License:** MIT  
> **Last Updated:** 2026-07-29  

---

## 1. Executive Summary

**Lite-Server** is a modern, lightweight, self-hosted file management platform built with TypeScript and Node.js. It provides a secure REST API backend powered by Fastify, paired with a responsive React-based web frontend, enabling users to upload, download, browse, organize, and share files through a unified single-port deployment. The platform is designed for small-to-medium deployments where simplicity, speed, and local-first storage are priorities.

---

## 2. Project Goals

| Goal | Description |
|------|-------------|
| **Lightweight** | Minimal resource footprint; runs on machines with as little as 512MB RAM |
| **Self-Hosted** | Single-binary-style deployment; no external services required |
| **Secure** | Authentication, authorization, audit logging, rate limiting, and path traversal protection |
| **Modern** | TypeScript-first, ESM modules, Zod validation, React UI |
| **Extensible** | Plugin hook system, mount-based VFS, ACL model, group-based permissions |

---

## 3. System Architecture

### 3.1 High-Level Architecture

```
┌──────────────────────────────────────────────────┐
│                   Client (Browser)                │
│              React SPA (apps/web)                 │
└──────────────────┬───────────────────────────────┘
                   │ HTTP / REST API
┌──────────────────▼───────────────────────────────┐
│              Fastify API Server                   │
│              (apps/server/src/api.ts)             │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────────┐│
│  │  Auth  │ │  VFS   │ │  Core  │ │ Plugins    ││
│  │Manager │ │ Layer  │ │  (DB)  │ │ (Hooks)    ││
│  └───┬────┘ └───┬────┘ └───┬────┘ └────────────┘│
│      │          │          │                      │
│  ┌───▼──────────▼──────────▼──────────────────┐  │
│  │         better-sqlite3 Database            │  │
│  │         (data/lite-server.db)              │  │
│  └────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────┐  │
│  │     Local Filesystem Storage Driver        │  │
│  │     (data/storage/uploads/...)             │  │
│  └────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────┘
```

### 3.2 Monorepo Structure

```
lite-server/
├── apps/
│   ├── server/          # Fastify backend (API, Auth, VFS, Core)
│   │   ├── src/
│   │   │   ├── index.ts      # Entry point & bootstrap
│   │   │   ├── api.ts        # All REST API route handlers
│   │   │   ├── core.ts       # Database layer & business logic
│   │   │   ├── auth.ts       # Authentication service (Argon2)
│   │   │   ├── vfs.ts        # Virtual Filesystem abstraction
│   │   │   ├── storage.ts    # Local filesystem storage driver
│   │   │   └── shared.ts     # Zod schemas & shared types
│   │   ├── config.json       # Runtime configuration
│   │   └── package.json
│   ├── web/             # React frontend (File Manager UI)
│   │   ├── src/
│   │   │   ├── App.tsx       # Complete SPA (~1958 lines)
│   │   │   ├── index.css     # Full stylesheet (~27KB)
│   │   │   └── main.tsx      # React DOM entry
│   │   ├── vite.config.ts
│   │   └── package.json
│   └── data/            # Shared data workspace
│       └── storage/     # File storage root
├── data/                # Default data directory
│   ├── lite-server.db   # SQLite database
│   └── storage/         # Physical file storage
├── assets/              # Project assets (banner.png)
├── package.json         # Root workspace config
├── pnpm-workspace.yaml  # PNPM workspace definition
├── tsconfig.json        # Base TypeScript configuration
├── .prettierrc          # Code formatting rules
├── .gitignore
├── LICENSE              # MIT
└── README.md
```

### 3.3 Workspace Configuration

- **Package Manager:** pnpm v9.0+ with workspace protocol
- **Workspaces:** `apps/*` (server, web)
- **Node.js:** ≥ 20.0.0
- **Module System:** ESM (`"type": "module"`)
- **TypeScript:** 5.5+ with strict mode enabled

---

## 4. Backend — Server Application

### 4.1 Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Runtime | Node.js | ≥ 20.0.0 |
| Language | TypeScript | ^5.5.0 |
| HTTP Framework | Fastify | ^4.28.0 |
| Database | better-sqlite3 | ^12.11.1 |
| Password Hashing | Argon2 (argon2id) | ^0.31.2 |
| Schema Validation | Zod | ^3.23.8 |
| File Archiving | archiver (zip) | ^8.0.0 |
| Logging | Pino + pino-pretty | ^9.2.0 |
| Dev Runner | tsx (watch mode) | ^4.16.0 |
| Build | tsc + tsc-alias | native |
| Test Framework | Vitest | ^1.6.0 |

### 4.2 Fastify Plugins

| Plugin | Purpose |
|--------|---------|
| `@fastify/cors` | Cross-Origin Resource Sharing |
| `@fastify/rate-limit` | Request rate limiting |
| `@fastify/multipart` | File upload handling (multipart/form-data) |
| `@fastify/cookie` | Cookie-based session support |
| `@fastify/swagger` | OpenAPI spec generation |
| `@fastify/swagger-ui` | Interactive API documentation at `/docs` |
| `@fastify/static` | Serve built frontend from `apps/web/dist` |

### 4.3 Configuration Schema

Runtime configuration is loaded from `apps/server/config.json` and validated with Zod:

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `host` | string | `"0.0.0.0"` | Bind address |
| `port` | number | `3000` | Listen port (1–65535) |
| `dataDir` | string | `"./data"` | Data and database directory |
| `logLevel` | enum | `"info"` | `fatal` \| `error` \| `warn` \| `info` \| `debug` \| `trace` |
| `corsOrigins` | string[] | `[]` | Allowed CORS origins (empty = allow all) |
| `sessionMaxAge` | number | `86400` | Session TTL in seconds (24h) |
| `uploadChunkSize` | number | `1048576` | Upload chunk size (1MB) |
| `uploadMaxSize` | number | `16106127360` | Max upload size (15GB) |
| `maxConcurrentUploads` | number | `10` | Concurrent upload limit |
| `rateLimitMax` | number | `1000` | Max requests per window |
| `rateLimitWindow` | number | `60000` | Rate limit window (ms) |
| `tlsEnabled` | boolean | `false` | Enable TLS/HTTPS |
| `tlsCert` | string | — | TLS certificate path |
| `tlsKey` | string | — | TLS private key path |

### 4.4 Database Schema (SQLite)

#### Tables

| Table | Purpose | Key Fields |
|-------|---------|------------|
| `users` | User accounts | id, username, email, role, password_hash, mfa_enabled, mfa_secret |
| `groups` | User groups | id, name, description |
| `user_groups` | Many-to-many user↔group | user_id, group_id (composite PK) |
| `mounts` | VFS mount points | id, name, driver, config, base_path, read_only, enabled |
| `file_entries` | File metadata index | id, name, type, size, parent_id, mount_id, virtual_path, storage_path, mime_type, checksum, hidden, read_only |
| `shares` | Shared file links | id, virtual_path, token, password, expires_at, max_downloads, download_count, created_by |
| `sessions` | Auth sessions | id, user_id, token, expires_at, ip_address, user_agent |
| `audit_logs` | Activity audit trail | id, user_id, action, resource, resource_id, metadata, ip_address, user_agent |
| `trash_items` | Soft-deleted items | id, original_path, trash_path, deleted_by, deleted_at |
| `access_levels` | Path-based ACLs | id, file_entry_id, virtual_path, user_id, group_id, permissions |
| `user_quotas` | Storage quotas per user | user_id, quota_bytes |

#### Indexes

| Index | Target |
|-------|--------|
| `idx_file_entries_virtual_path` | file_entries(virtual_path) |
| `idx_file_entries_parent_id` | file_entries(parent_id) |
| `idx_shares_token` | shares(token) |
| `idx_sessions_token` | sessions(token) |
| `idx_audit_logs_user_id` | audit_logs(user_id) |
| `idx_audit_logs_created_at` | audit_logs(created_at) |

---

## 5. Core Modules

### 5.1 Authentication (`auth.ts`)

| Feature | Implementation |
|---------|---------------|
| Password Hashing | Argon2id (memoryCost: 64MB, timeCost: 3, parallelism: 4) |
| Session Storage | In-memory `Map<token, Session>` |
| Session Expiry | 24 hours, auto-cleanup of expired sessions |
| Token Format | `crypto.randomUUID()` |
| Auth Header | `Authorization: Bearer <token>` |

#### Interface: `AuthService`

```typescript
interface AuthService {
  hashPassword(password: string): Promise<string>
  verifyPassword(password: string, hash: string): Promise<boolean>
  createSession(user: User): Promise<Session>
  validateSession(token: string): Promise<Session | null>
  destroySession(token: string): Promise<void>
}
```

### 5.2 Virtual Filesystem (`vfs.ts`)

The VFS provides a mount-based abstraction over physical storage drivers.

| Feature | Description |
|---------|-------------|
| Mount System | Multiple mounts with path-prefix matching |
| Default Mount | `local` driver at base path `/`, pointing to `data/storage` |
| Path Resolution | Virtual path → mount + storage path |
| Read-Only Enforcement | Per-mount read-only flag |
| Cross-Mount Copy | Reads from source, writes to destination |
| Cross-Mount Rename | Blocked (throws error) |
| Recursive Search | DFS-based filename search within directory trees |
| Hidden File Filtering | Excludes `.trash` and dotfiles from listings |

#### Operations

| Operation | Method |
|-----------|--------|
| List directory | `list(virtualPath)` |
| Read file (buffer) | `read(virtualPath)` |
| Read file (stream) | `readStream(virtualPath)` |
| Write file (buffer) | `write(virtualPath, data)` |
| Write file (stream) | `writeStream(virtualPath)` |
| Delete (recursive) | `delete(virtualPath)` |
| Check existence | `exists(virtualPath)` |
| Create directory | `mkdir(virtualPath)` |
| Rename / move | `rename(oldPath, newPath)` |
| Copy | `copy(sourcePath, destPath)` |
| Search | `search(virtualPath, query)` |

### 5.3 Storage Driver (`storage.ts`)

| Feature | Implementation |
|---------|---------------|
| Driver | `LocalStorageDriver` (local filesystem) |
| Read/Write | Both buffer and stream modes |
| Auto-mkdir | Parent directories auto-created on write |
| Path Traversal Protection | Validates resolved path stays within basePath |
| Streams | Web Streams API (`ReadableStream`, `WritableStream`) |

### 5.4 Core Business Logic (`core.ts`)

| Domain | Operations |
|--------|------------|
| **User Management** | create, getByUsername, getById, getAll, delete, updatePassword |
| **Audit Logging** | log, getAll (with limit), clear |
| **Trash Management** | add, getAll, getById, remove, clear (bulk) |
| **Share Management** | create, getByToken, getAll, delete, incrementDownload |
| **Quota Management** | get, set (per-user) |
| **Group Management** | create, getAll, delete, addMember, removeMember, getMembers |
| **ACL Management** | set, get (by path), delete |

---

## 6. REST API Reference

### 6.1 Response Format

All API responses follow a unified envelope:

```typescript
// Success
{ "success": true, "data": <payload> }

// Error
{ "success": false, "error": { "code": "<ERROR_CODE>", "message": "<description>" } }
```

### 6.2 Endpoint Catalog

#### System

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/health` | No | Health check (status, uptime, version) |
| `GET` | `/metrics` | No | System metrics (user/share/trash/audit counts) |
| `GET` | `/docs` | No | Swagger UI interactive API documentation |

#### Authentication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/auth/login` | No | Login (username + password) → token |
| `POST` | `/api/auth/logout` | Yes | Destroy current session |

#### File Operations

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| `GET` | `/api/files?path=` | Yes | Any | List directory contents |
| `GET` | `/api/files/download?path=` | Yes | Any | Download single file (stream) |
| `GET` | `/api/files/download-zip?path=` | Yes | Any | Download folder as ZIP archive |
| `POST` | `/api/files/upload?path=` | Yes | Any | Upload file (multipart, supports pathBase64) |
| `DELETE` | `/api/files` | Yes | Admin | Soft-delete file/folder → trash |
| `DELETE` | `/api/files/bulk` | Yes | Admin | Bulk soft-delete (array of paths) |
| `POST` | `/api/files/mkdir` | Yes | Any | Create new directory |
| `POST` | `/api/files/rename` | Yes | Any | Rename file/folder (oldPath → newPath) |
| `POST` | `/api/files/move` | Yes | Any | Move multiple sources to destination |
| `POST` | `/api/files/copy` | Yes | Any | Copy multiple sources to destination |
| `GET` | `/api/files/search?q=&path=` | Yes | Any | Recursive filename search |
| `GET` | `/api/files/content?path=` | Yes | Any | Read text file content (UTF-8) |
| `PUT` | `/api/files/content` | Yes | Any | Write/update text file content |

#### User Management

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| `GET` | `/api/users` | Yes | Any | List all users |
| `POST` | `/api/users` | Yes | Any | Create new user |
| `DELETE` | `/api/users/:id` | Yes | Any | Delete user by ID |
| `POST` | `/api/users/:id/password` | Yes | Any | Change user password |

#### Trash Management

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| `GET` | `/api/trash` | Yes | Admin | List all trash items |
| `POST` | `/api/trash/restore` | Yes | Admin | Restore item from trash |
| `DELETE` | `/api/trash/:id` | Yes | Admin | Permanently delete single trash item |
| `DELETE` | `/api/trash` | Yes | Admin | Empty all trash (permanent delete) |

#### Audit Logs

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| `GET` | `/api/audit` | Yes | Admin | Get audit logs (last 100) |
| `DELETE` | `/api/audit` | Yes | Admin | Clear all audit logs |

#### Shares

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| `POST` | `/api/shares` | Yes | Any | Create share link (optional: password, expiry, max downloads) |
| `GET` | `/api/shares` | Yes | Any | List all shares |
| `DELETE` | `/api/shares/:id` | Yes | Any | Delete share link |

#### Public Share Access (No Authentication)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/public/shares/:token` | No | Get share metadata (filename, protected, expired, limit) |
| `GET` | `/api/public/shares/:token/download?password=` | No | Download shared file (validates password/expiry/limit) |

#### Quotas

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| `GET` | `/api/users/:id/quota` | Yes | Any | Get user quota |
| `POST` | `/api/users/:id/quota` | Yes | Admin | Set user quota |

#### Groups

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| `GET` | `/api/groups` | Yes | Any | List all groups |
| `POST` | `/api/groups` | Yes | Admin | Create group |
| `DELETE` | `/api/groups/:id` | Yes | Admin | Delete group |
| `GET` | `/api/groups/:id/members` | Yes | Any | List group members |
| `POST` | `/api/groups/:id/members` | Yes | Admin | Add user to group |
| `DELETE` | `/api/groups/:id/members/:userId` | Yes | Admin | Remove user from group |

#### Access Control Lists (ACL)

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| `GET` | `/api/acl?path=` | Yes | Any | Get ACLs for a path |
| `POST` | `/api/acl` | Yes | Admin | Set ACL (virtualPath + permissions + user/group) |
| `DELETE` | `/api/acl/:id` | Yes | Admin | Delete ACL entry |

---

## 7. Shared Type Definitions (`shared.ts`)

All schemas are defined with Zod and exported as both schemas and TypeScript types.

### 7.1 Enums

| Enum | Values |
|------|--------|
| `UserRole` | `admin`, `user`, `guest` |
| `FileType` | `file`, `directory`, `symlink` |
| `Permission` | `read`, `write`, `delete`, `share`, `admin` |
| `AuditAction` | `login`, `logout`, `upload`, `download`, `delete`, `rename`, `move`, `copy`, `share`, `unshare`, `admin_action` |
| `ChunkStatus` | `pending`, `uploaded`, `failed` |
| `PluginLifecycle` | `loaded`, `enabled`, `disabled` |
| `PluginHook` | `onStartup`, `onLogin`, `onUpload`, `onDownload`, `onDelete`, `onRequest`, `onShutdown`, `onFileCreated`, `onFileMoved`, `onFileRenamed`, `onShareCreated`, `onShareDeleted` |

### 7.2 Entity Schemas

| Schema | Key Properties |
|--------|----------------|
| `UserSchema` | id, username, email, role, passwordHash, mfaEnabled, mfaSecret, timestamps |
| `GroupSchema` | id, name, description, createdAt |
| `FileEntrySchema` | id, name, type, size, parentId, mountId, virtualPath, storagePath, mimeType, checksum, hidden, readOnly, timestamps |
| `MountSchema` | id, name, driver, config, basePath, readOnly, enabled |
| `SessionSchema` | id, userId, token, expiresAt, ipAddress, userAgent, createdAt |
| `ShareSchema` | id, fileEntryId, token, password, expiresAt, maxDownloads, downloadCount, createdBy, createdAt |
| `AuditLogSchema` | id, userId, action, resource, resourceId, metadata, ipAddress, userAgent, createdAt |
| `PluginSchema` | id, name, version, description, author, path, config, lifecycle, hooks, timestamps |
| `PluginManifestSchema` | name, version, description, author, hooks, dependencies |

### 7.3 Utility Schemas

| Schema | Purpose |
|--------|---------|
| `ApiSuccessSchema` | `{ success: true, data }` |
| `ApiErrorSchema` | `{ success: false, error: { code, message, details? } }` |
| `PaginationSchema` | page, limit, sort, order |
| `PaginatedResultSchema` | items, total, page, limit, pages |
| `HealthStatusSchema` | status, uptime, version, timestamp |
| `MetricsSchema` | requestsTotal, requestsActive, bytesUploaded/Downloaded, activeSessions |
| `UploadSessionSchema` | id, userId, filename, totalSize, chunkSize, totalChunks, chunksUploaded, parentId, virtualPath, storagePath |
| `UploadChunkSchema` | uploadId, chunkIndex, status, size, checksum |

---

## 8. Frontend — Web Application

### 8.1 Technology Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| React | ^18.3.1 | UI framework |
| React DOM | ^18.3.1 | DOM rendering |
| react-dropzone | ^14.2.3 | Drag-and-drop file upload |
| Vite | ^5.3.4 | Dev server & build tool |
| TypeScript | ^5.5.0 | Type safety |

### 8.2 Frontend Features

#### Authentication UI
- Login form (username + password)
- Token persistence in `localStorage` (`ar-web-token`, `ar-web-user`)
- Auto-redirect on expired/invalid sessions
- Logout functionality

#### File Explorer
- **Directory browsing** with breadcrumb navigation
- **List view** and **Grid view** toggle
- **File type icons** (directories, images, videos, archives, documents, code)
- **File size formatting** (B → TB)
- **Category filtering:** All, Images, Videos, Archive, Folders, Documents (per-path persistence)
- **File search** (recursive, via API)
- **Multi-select** with checkbox selection
- **Drag-and-drop upload** (via react-dropzone)
- **Folder upload** (via native file input with `webkitdirectory`)
- **Upload progress** indicator
- **File preview** (images, videos via blob URL)
- **Text file editor** (inline read/write for `.txt`, `.md`, `.json`, `.js`, `.ts`, `.py`, etc.)
- **Create new folder** modal
- **Rename** file/folder modal
- **Cut/Copy/Paste** clipboard operations
- **Download** single file
- **Download as ZIP** (folders)
- **Delete** (single + bulk, soft-delete to trash)
- **Share link creation** modal (password, expiry date, max downloads)

#### Admin Console
- **Tabbed interface:** Users, Groups, Shares, Audit
- **User management:** List, create (username/email/password/role), delete, change password
- **Group management:** List, create (name/description), delete, view members, add/remove members
- **Share management:** List all shares, delete share links
- **Audit log viewer:** View activity logs, clear all logs
- **Trash management:** View trash items, restore, permanent delete, empty all

#### UI/UX Features
- **Dark/Light theme** toggle with `localStorage` persistence (`ar-theme`)
- **Toast notification system** (success, error, info — auto-dismiss 4s, max 5 visible)
- **Responsive layout**
- **Single-page application** (no routing library — state-driven views)

### 8.3 Dev Server Configuration

```typescript
// vite.config.ts
{
  port: 3001,              // Vite dev server
  proxy: {
    '/api': {
      target: 'http://localhost:3000',   // Proxy API to backend
      changeOrigin: true
    }
  }
}
```

### 8.4 Production Serving

The Fastify backend serves the built frontend statically from `apps/web/dist/` via `@fastify/static`. Both API and UI are accessible from a single port (`:3000`).

---

## 9. Security

### 9.1 Implemented Security Measures

| Measure | Implementation |
|---------|---------------|
| Password Hashing | Argon2id (64MB memory, 3 iterations, 4 parallelism) |
| Session Tokens | `crypto.randomUUID()` — cryptographically secure |
| Session Expiry | 24-hour TTL with automatic cleanup |
| Path Traversal Protection | Resolved path must start with driver basePath |
| Rate Limiting | Configurable max requests per time window |
| CORS | Configurable allowed origins |
| Request Auth | Bearer token validation on every request via `onRequest` hook |
| Soft Delete | Files moved to `.trash` before permanent deletion |
| Audit Logging | All significant actions recorded with IP/User-Agent |
| Input Validation | Zod schemas for all configuration and entity types |
| File Upload Limits | Configurable max file size |
| Share Protection | Optional password, expiry date, download count limits |

### 9.2 Role-Based Access Control

| Role | File Browse | Upload | Download | Delete | Admin Panel | Manage Users | Manage ACL |
|------|:-----------:|:------:|:--------:|:------:|:-----------:|:------------:|:----------:|
| `admin` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `user` | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `guest` | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |

### 9.3 Default Credentials

| Field | Value |
|-------|-------|
| Username | `admin` |
| Password | `admin` |

> ⚠️ **Must be changed immediately in production deployments.**

---

## 10. Plugin System (Schema-Ready)

The plugin architecture is defined at the type/schema level and prepared for future implementation:

### 10.1 Plugin Hooks

| Hook | Trigger |
|------|---------|
| `onStartup` | Server start |
| `onShutdown` | Server shutdown |
| `onLogin` | User authentication |
| `onRequest` | Every HTTP request |
| `onUpload` | File uploaded |
| `onDownload` | File downloaded |
| `onDelete` | File deleted |
| `onFileCreated` | File created |
| `onFileMoved` | File moved |
| `onFileRenamed` | File renamed |
| `onShareCreated` | Share link created |
| `onShareDeleted` | Share link deleted |

### 10.2 Plugin Manifest

```typescript
{
  name: string,
  version: string,
  description?: string,
  author?: string,
  hooks: PluginHook[],
  dependencies?: Record<string, string>
}
```

---

## 11. Build & Development

### 11.1 Scripts

| Command | Scope | Description |
|---------|-------|-------------|
| `pnpm install` | Root | Install all workspace dependencies |
| `pnpm dev` | All | Run all apps in dev mode concurrently |
| `pnpm build` | All | Build all apps for production |
| `pnpm start` | Server | Start production server (`node dist/index.js`) |
| `pnpm test` | All | Run tests across all workspaces |
| `pnpm lint` | All | Lint all workspaces |
| `pnpm clean` | All | Remove `dist/` from all workspaces |
| `pnpm typecheck` | All | TypeScript type checking (no emit) |

### 11.2 Server Build

```bash
# Compiles TypeScript → JavaScript + resolves path aliases
tsc && tsc-alias
# Output: apps/server/dist/
```

### 11.3 Web Build

```bash
# TypeScript check + Vite production build
tsc && vite build
# Output: apps/web/dist/
```

### 11.4 Development Workflow

```bash
# Terminal 1: Backend (tsx watch mode, auto-reload on file changes)
cd apps/server && pnpm dev    # → http://localhost:3000

# Terminal 2: Frontend (Vite HMR dev server)
cd apps/web && pnpm dev       # → http://localhost:3001 (proxies /api → :3000)
```

---

## 12. Deployment

### 12.1 Access Points

| Application | URL |
|-------------|-----|
| API & UI Server | `http://localhost:3000` |
| API Documentation (Swagger) | `http://localhost:3000/docs` |
| File Manager UI | `http://localhost:3000` |
| Vite Dev Server (dev only) | `http://localhost:3001` |

### 12.2 Production Deployment Steps

```bash
# 1. Install dependencies
pnpm install

# 2. Build both apps
pnpm build

# 3. Configure (optional)
# Edit apps/server/config.json

# 4. Start server (serves API + static frontend on single port)
pnpm start
```

### 12.3 Environment Variables

| Variable | Description |
|----------|-------------|
| `CONFIG_PATH` | Override config file location (default: `apps/server/config.json`) |

### 12.4 Data Persistence

| Artifact | Location | Description |
|----------|----------|-------------|
| Database | `data/lite-server.db` | SQLite database (users, sessions, shares, audit, ACL, etc.) |
| File Storage | `data/storage/` | Physical uploaded files |
| Trash | `data/storage/uploads/.trash/` | Soft-deleted files (prefixed with UUID) |

---

## 13. Code Quality & Standards

### 13.1 TypeScript Configuration

- **Target:** ES2022 (server), ES2020 (web)
- **Module:** ESNext
- **Strict Mode:** Enabled
- **Additional Checks:** `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`
- **Source Maps:** Enabled
- **Declaration Files:** Generated (server)

### 13.2 Formatting (`.prettierrc` / EditorConfig)

| Setting | Value |
|---------|-------|
| Indent Style | Spaces |
| Indent Size | 2 |
| End of Line | LF |
| Charset | UTF-8 |
| Trailing Whitespace | Trim (except `.md`) |
| Final Newline | Insert |

### 13.3 Tools

| Tool | Version | Purpose |
|------|---------|---------|
| ESLint | ^9.5.0 | Code linting |
| Prettier | ^3.3.0 | Code formatting |
| Vitest | ^1.6.0 | Unit testing |
| tsup | ^8.1.0 | TypeScript bundler (available in root) |

---

## 14. Constraints & Limitations

### 14.1 Current Limitations

| Area | Limitation |
|------|-----------|
| Session Storage | In-memory only — sessions lost on server restart |
| Storage Drivers | Only `local` filesystem driver implemented |
| Plugin System | Schema-defined only — runtime loading not yet implemented |
| MFA | Schema-ready (`mfaEnabled`, `mfaSecret`) — not enforced at login |
| ACL Enforcement | ACL records stored — not enforced in file operation middleware |
| Quota Enforcement | Quotas stored — not enforced during upload |
| Chunked Upload | Schema-defined (`UploadSession`, `UploadChunk`) — not implemented in API |
| Cross-Mount Rename | Explicitly blocked; only copy + delete supported |
| File Indexing | File entries table exists but VFS relies on live filesystem scanning |
| Search | Recursive DFS — no indexing, can be slow on large directories |
| Frontend | Single monolithic `App.tsx` (~1958 lines, ~80KB) |
| Auth Scope | User creation/deletion not restricted to admin role in API |
| TLS | Configuration fields present but not wired in server bootstrap |

### 14.2 System Requirements

| Requirement | Minimum |
|-------------|---------|
| Node.js | ≥ 20.0.0 |
| RAM | 512MB |
| Storage | 18GB recommended |
| OS | Windows, Linux, macOS |

---

## 15. Future Roadmap (Schema-Ready)

Based on type definitions and schemas already present in the codebase:

| Feature | Status | Evidence |
|---------|--------|----------|
| Multi-Factor Authentication (MFA) | Schema-ready | `mfaEnabled`, `mfaSecret` fields on User |
| Chunked/Resumable Uploads | Schema-ready | `UploadSessionSchema`, `UploadChunkSchema` |
| Plugin Runtime | Schema-ready | `PluginSchema`, `PluginManifestSchema`, hooks enum |
| ACL Enforcement | Schema-ready | `AccessLevelSchema`, `access_levels` table |
| Quota Enforcement | Schema-ready | `user_quotas` table, get/set operations |
| TLS/HTTPS | Config-ready | `tlsEnabled`, `tlsCert`, `tlsKey` in config |
| Symlink Support | Schema-ready | `FileType` includes `symlink` |
| Pagination | Schema-ready | `PaginationSchema`, `PaginatedResultSchema` |
| Metrics Dashboard | Schema-ready | `MetricsSchema` (bytes uploaded/downloaded, active sessions) |
| File Checksums | Schema-ready | `checksum` field on `FileEntry` |
| MIME Type Detection | Schema-ready | `mimeType` field on `FileEntry` |

---

*Built with ❤️ by Abdurrahman*
