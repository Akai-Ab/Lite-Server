import Database from 'better-sqlite3';
import path from 'node:path';
import crypto from 'node:crypto';
import type { User, Group, Mount, Share, AuditLog } from './shared.js';

export class Core {
  private db: Database.Database;

  constructor(dataDir: string) {
    const dbPath = path.join(dataDir, 'lite-server.db');
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.initSchema();
    this.seedDefaults();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        email TEXT,
        role TEXT NOT NULL DEFAULT 'user',
        password_hash TEXT NOT NULL,
        mfa_enabled INTEGER NOT NULL DEFAULT 0,
        mfa_secret TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS groups (
        id TEXT PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        description TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS user_groups (
        user_id TEXT NOT NULL,
        group_id TEXT NOT NULL,
        PRIMARY KEY (user_id, group_id),
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (group_id) REFERENCES groups(id)
      );

      CREATE TABLE IF NOT EXISTS mounts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        driver TEXT NOT NULL DEFAULT 'local',
        config TEXT,
        base_path TEXT NOT NULL,
        read_only INTEGER NOT NULL DEFAULT 0,
        enabled INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS file_entries (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'file',
        size INTEGER NOT NULL DEFAULT 0,
        parent_id TEXT,
        mount_id TEXT NOT NULL,
        virtual_path TEXT NOT NULL,
        storage_path TEXT NOT NULL,
        mime_type TEXT,
        checksum TEXT,
        hidden INTEGER NOT NULL DEFAULT 0,
        read_only INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS shares (
        id TEXT PRIMARY KEY,
        file_entry_id TEXT,
        virtual_path TEXT NOT NULL,
        token TEXT UNIQUE NOT NULL,
        password TEXT,
        expires_at TEXT,
        max_downloads INTEGER,
        download_count INTEGER NOT NULL DEFAULT 0,
        created_by TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token TEXT UNIQUE NOT NULL,
        expires_at TEXT NOT NULL,
        ip_address TEXT,
        user_agent TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        action TEXT NOT NULL,
        resource TEXT,
        resource_id TEXT,
        metadata TEXT,
        ip_address TEXT,
        user_agent TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS trash_items (
        id TEXT PRIMARY KEY,
        original_path TEXT NOT NULL,
        trash_path TEXT NOT NULL,
        deleted_by TEXT,
        deleted_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS access_levels (
        id TEXT PRIMARY KEY,
        file_entry_id TEXT,
        virtual_path TEXT NOT NULL,
        user_id TEXT,
        group_id TEXT,
        permissions TEXT NOT NULL DEFAULT 'read'
      );

      CREATE TABLE IF NOT EXISTS user_quotas (
        user_id TEXT PRIMARY KEY,
        quota_bytes INTEGER NOT NULL DEFAULT 16106127360
      );

      CREATE INDEX IF NOT EXISTS idx_file_entries_virtual_path ON file_entries(virtual_path);
      CREATE INDEX IF NOT EXISTS idx_file_entries_parent_id ON file_entries(parent_id);
      CREATE INDEX IF NOT EXISTS idx_shares_token ON shares(token);
      CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
    `);
  }

  private seedDefaults(): void {
    const mount = this.db.prepare('SELECT id FROM mounts WHERE name = ?').get('default');
    if (!mount) {
      this.db
        .prepare(
          'INSERT INTO mounts (id, name, driver, config, base_path, read_only, enabled) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .run(crypto.randomUUID(), 'default', 'local', '{}', 'data/storage', 0, 1);
    }
  }

  close(): void {
    this.db.close();
  }

  getUserByUsername(username: string): User | undefined {
    return this.db.prepare('SELECT * FROM users WHERE username = ?').get(username) as
      | User
      | undefined;
  }

  getUserById(id: string): User | undefined {
    return this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined;
  }

  getAllUsers(): User[] {
    return this.db.prepare('SELECT * FROM users ORDER BY created_at DESC').all() as User[];
  }

  createUser(
    username: string,
    passwordHash: string,
    email?: string,
    role: string = 'user',
  ): User {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    this.db
      .prepare(
        'INSERT INTO users (id, username, email, role, password_hash, mfa_enabled, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)',
      )
      .run(id, username, email || null, role, passwordHash, now, now);
    return this.getUserById(id)!;
  }

  deleteUser(id: string): void {
    this.db.prepare('DELETE FROM users WHERE id = ?').run(id);
  }

  updatePassword(id: string, passwordHash: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
      .run(passwordHash, now, id);
  }

  getMounts(): Mount[] {
    return this.db.prepare('SELECT * FROM mounts WHERE enabled = 1').all() as Mount[];
  }

  getMountById(id: string): Mount | undefined {
    return this.db.prepare('SELECT * FROM mounts WHERE id = ?').get(id) as Mount | undefined;
  }

  addToTrash(originalPath: string, trashPath: string, deletedBy?: string): void {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        'INSERT INTO trash_items (id, original_path, trash_path, deleted_by, deleted_at) VALUES (?, ?, ?, ?, ?)',
      )
      .run(id, originalPath, trashPath, deletedBy || null, now);
  }

  getAllTrash(): Array<{ id: string; original_path: string; trash_path: string; deleted_by: string | null; deleted_at: string }> {
    return this.db
      .prepare('SELECT * FROM trash_items ORDER BY deleted_at DESC')
      .all() as Array<{
      id: string;
      original_path: string;
      trash_path: string;
      deleted_by: string | null;
      deleted_at: string;
    }>;
  }

  getTrashById(
    id: string,
  ): { id: string; original_path: string; trash_path: string } | undefined {
    return this.db.prepare('SELECT * FROM trash_items WHERE id = ?').get(id) as {
      id: string;
      original_path: string;
      trash_path: string;
    } | undefined;
  }

  removeTrash(id: string): void {
    this.db.prepare('DELETE FROM trash_items WHERE id = ?').run(id);
  }

  clearTrash(): void {
    this.db.prepare('DELETE FROM trash_items').run();
  }

  createShare(
    virtualPath: string,
    createdBy: string,
    password?: string,
    expiresAt?: string,
    maxDownloads?: number,
  ): Share {
    const id = crypto.randomUUID();
    const token = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        'INSERT INTO shares (id, virtual_path, token, password, expires_at, max_downloads, download_count, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)',
      )
      .run(
        id,
        virtualPath,
        token,
        password || null,
        expiresAt || null,
        maxDownloads ?? null,
        createdBy,
        now,
      );
    return this.getShareByToken(token)!;
  }

  getShareByToken(token: string): Share | undefined {
    return this.db.prepare('SELECT * FROM shares WHERE token = ?').get(token) as
      | Share
      | undefined;
  }

  getAllShares(): Share[] {
    return this.db.prepare('SELECT * FROM shares ORDER BY created_at DESC').all() as Share[];
  }

  deleteShare(id: string): void {
    this.db.prepare('DELETE FROM shares WHERE id = ?').run(id);
  }

  incrementShareDownload(id: string): void {
    this.db
      .prepare('UPDATE shares SET download_count = download_count + 1 WHERE id = ?')
      .run(id);
  }

  getShareById(id: string): Share | undefined {
    return this.db.prepare('SELECT * FROM shares WHERE id = ?').get(id) as Share | undefined;
  }

  createGroup(name: string, description?: string): Group {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare('INSERT INTO groups (id, name, description, created_at) VALUES (?, ?, ?, ?)')
      .run(id, name, description || null, now);
    return this.getGroupById(id)!;
  }

  getGroupById(id: string): Group | undefined {
    return this.db.prepare('SELECT * FROM groups WHERE id = ?').get(id) as Group | undefined;
  }

  getAllGroups(): Group[] {
    return this.db.prepare('SELECT * FROM groups ORDER BY created_at DESC').all() as Group[];
  }

  deleteGroup(id: string): void {
    this.db.prepare('DELETE FROM user_groups WHERE group_id = ?').run(id);
    this.db.prepare('DELETE FROM groups WHERE id = ?').run(id);
  }

  addGroupMember(groupId: string, userId: string): void {
    const exists = this.db
      .prepare('SELECT 1 FROM user_groups WHERE user_id = ? AND group_id = ?')
      .get(userId, groupId);
    if (!exists) {
      this.db
        .prepare('INSERT INTO user_groups (user_id, group_id) VALUES (?, ?)')
        .run(userId, groupId);
    }
  }

  removeGroupMember(groupId: string, userId: string): void {
    this.db
      .prepare('DELETE FROM user_groups WHERE user_id = ? AND group_id = ?')
      .run(userId, groupId);
  }

  getGroupMembers(
    groupId: string,
  ): Array<{ user_id: string; username: string; role: string }> {
    return this.db
      .prepare(
        'SELECT u.id as user_id, u.username, u.role FROM user_groups ug JOIN users u ON ug.user_id = u.id WHERE ug.group_id = ?',
      )
      .all(groupId) as Array<{ user_id: string; username: string; role: string }>;
  }

  getUserQuota(userId: string): { quota_bytes: number } {
    const row = this.db
      .prepare('SELECT quota_bytes FROM user_quotas WHERE user_id = ?')
      .get(userId) as { quota_bytes: number } | undefined;
    return row || { quota_bytes: 16106127360 };
  }

  setUserQuota(userId: string, quotaBytes: number): void {
    this.db
      .prepare(
        'INSERT INTO user_quotas (user_id, quota_bytes) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET quota_bytes = ?',
      )
      .run(userId, quotaBytes, quotaBytes);
  }

  getAclByPath(
    virtualPath: string,
  ): Array<{
    id: string;
    virtual_path: string;
    user_id: string | null;
    group_id: string | null;
    permissions: string;
  }> {
    return this.db
      .prepare('SELECT * FROM access_levels WHERE virtual_path = ?')
      .all(virtualPath) as Array<{
      id: string;
      virtual_path: string;
      user_id: string | null;
      group_id: string | null;
      permissions: string;
    }>;
  }

  setAcl(
    virtualPath: string,
    permissions: string,
    userId?: string,
    groupId?: string,
  ): string {
    const id = crypto.randomUUID();
    this.db
      .prepare(
        'INSERT INTO access_levels (id, virtual_path, permissions, user_id, group_id) VALUES (?, ?, ?, ?, ?)',
      )
      .run(id, virtualPath, permissions, userId || null, groupId || null);
    return id;
  }

  deleteAcl(id: string): void {
    this.db.prepare('DELETE FROM access_levels WHERE id = ?').run(id);
  }

  logAudit(
    userId: string | null,
    action: string,
    resource?: string,
    resourceId?: string,
    metadata?: Record<string, unknown>,
    ipAddress?: string,
    userAgent?: string,
  ): void {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        'INSERT INTO audit_logs (id, user_id, action, resource, resource_id, metadata, ip_address, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        id,
        userId,
        action,
        resource || null,
        resourceId || null,
        metadata ? JSON.stringify(metadata) : null,
        ipAddress || null,
        userAgent || null,
        now,
      );
  }

  getAuditLogs(limit: number = 100): AuditLog[] {
    return this.db
      .prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?')
      .all(limit) as AuditLog[];
  }

  clearAuditLogs(): void {
    this.db.prepare('DELETE FROM audit_logs').run();
  }

  getCounts(): { users: number; shares: number; trash: number; audit: number } {
    return this.db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM users) as users,
          (SELECT COUNT(*) FROM shares) as shares,
          (SELECT COUNT(*) FROM trash_items) as trash,
          (SELECT COUNT(*) FROM audit_logs) as audit`,
      )
      .get() as { users: number; shares: number; trash: number; audit: number };
  }
}
