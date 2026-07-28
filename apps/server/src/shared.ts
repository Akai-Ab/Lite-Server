import { z } from 'zod';

export const UserRole = z.enum(['admin', 'user', 'guest']);
export type UserRole = z.infer<typeof UserRole>;

export const FileType = z.enum(['file', 'directory', 'symlink']);
export type FileType = z.infer<typeof FileType>;

export const Permission = z.enum(['read', 'write', 'delete', 'share', 'admin']);
export type Permission = z.infer<typeof Permission>;

export const AuditAction = z.enum([
  'login',
  'logout',
  'upload',
  'download',
  'delete',
  'rename',
  'move',
  'copy',
  'share',
  'unshare',
  'admin_action',
]);
export type AuditAction = z.infer<typeof AuditAction>;

export const ChunkStatus = z.enum(['pending', 'uploaded', 'failed']);
export type ChunkStatus = z.infer<typeof ChunkStatus>;

export const PluginLifecycle = z.enum(['loaded', 'enabled', 'disabled']);
export type PluginLifecycle = z.infer<typeof PluginLifecycle>;

export const PluginHook = z.enum([
  'onStartup',
  'onLogin',
  'onUpload',
  'onDownload',
  'onDelete',
  'onRequest',
  'onShutdown',
  'onFileCreated',
  'onFileMoved',
  'onFileRenamed',
  'onShareCreated',
  'onShareDeleted',
]);
export type PluginHook = z.infer<typeof PluginHook>;

export const UserSchema = z.object({
  id: z.string(),
  username: z.string().min(1).max(64),
  email: z.string().email().optional(),
  role: UserRole,
  password_hash: z.string(),
  mfa_enabled: z.boolean().default(false),
  mfa_secret: z.string().nullable().default(null),
  created_at: z.string(),
  updated_at: z.string(),
});
export type User = z.infer<typeof UserSchema>;

export const GroupSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(64),
  description: z.string().optional(),
  created_at: z.string(),
});
export type Group = z.infer<typeof GroupSchema>;

export const FileEntrySchema = z.object({
  id: z.string(),
  name: z.string(),
  type: FileType,
  size: z.number().default(0),
  parent_id: z.string().nullable(),
  mount_id: z.string(),
  virtual_path: z.string(),
  storage_path: z.string(),
  mime_type: z.string().nullable(),
  checksum: z.string().nullable(),
  hidden: z.boolean().default(false),
  read_only: z.boolean().default(false),
  created_at: z.string(),
  updated_at: z.string(),
});
export type FileEntry = z.infer<typeof FileEntrySchema>;

export const MountSchema = z.object({
  id: z.string(),
  name: z.string(),
  driver: z.string(),
  config: z.string(),
  base_path: z.string(),
  read_only: z.boolean().default(false),
  enabled: z.boolean().default(true),
});
export type Mount = z.infer<typeof MountSchema>;

export const SessionSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  token: z.string(),
  expires_at: z.string(),
  ip_address: z.string().nullable(),
  user_agent: z.string().nullable(),
  created_at: z.string(),
});
export type Session = z.infer<typeof SessionSchema>;

export const ShareSchema = z.object({
  id: z.string(),
  file_entry_id: z.string().nullable(),
  virtual_path: z.string(),
  token: z.string(),
  password: z.string().nullable(),
  expires_at: z.string().nullable(),
  max_downloads: z.number().nullable(),
  download_count: z.number().default(0),
  created_by: z.string(),
  created_at: z.string(),
});
export type Share = z.infer<typeof ShareSchema>;

export const AuditLogSchema = z.object({
  id: z.string(),
  user_id: z.string().nullable(),
  action: AuditAction,
  resource: z.string().nullable(),
  resource_id: z.string().nullable(),
  metadata: z.string().nullable(),
  ip_address: z.string().nullable(),
  user_agent: z.string().nullable(),
  created_at: z.string(),
});
export type AuditLog = z.infer<typeof AuditLogSchema>;

export const PluginSchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  description: z.string().nullable(),
  author: z.string().nullable(),
  path: z.string(),
  config: z.string().nullable(),
  lifecycle: PluginLifecycle,
  hooks: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Plugin = z.infer<typeof PluginSchema>;

export const PluginManifestSchema = z.object({
  name: z.string(),
  version: z.string(),
  description: z.string().optional(),
  author: z.string().optional(),
  hooks: z.array(PluginHook),
  dependencies: z.record(z.string()).optional(),
});
export type PluginManifest = z.infer<typeof PluginManifestSchema>;

export const ApiSuccessSchema = z.object({
  success: z.literal(true),
  data: z.unknown(),
});
export type ApiSuccess = z.infer<typeof ApiSuccessSchema>;

export const ApiErrorSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

export const PaginationSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(50),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional().default('asc'),
});
export type Pagination = z.infer<typeof PaginationSchema>;

export const PaginatedResultSchema = z.object({
  items: z.array(z.unknown()),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
  pages: z.number(),
});
export type PaginatedResult = z.infer<typeof PaginatedResultSchema>;

export const HealthStatusSchema = z.object({
  status: z.literal('ok'),
  uptime: z.number(),
  version: z.string(),
  timestamp: z.string(),
});

export const MetricsSchema = z.object({
  userCount: z.number(),
  shareCount: z.number(),
  trashCount: z.number(),
  auditCount: z.number(),
});

export const UploadSessionSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  filename: z.string(),
  total_size: z.number(),
  chunk_size: z.number(),
  total_chunks: z.number(),
  chunks_uploaded: z.number(),
  parent_id: z.string().nullable(),
  virtual_path: z.string(),
  storage_path: z.string(),
});
export type UploadSession = z.infer<typeof UploadSessionSchema>;

export const UploadChunkSchema = z.object({
  upload_id: z.string(),
  chunk_index: z.number(),
  status: ChunkStatus,
  size: z.number(),
  checksum: z.string().nullable(),
});
export type UploadChunk = z.infer<typeof UploadChunkSchema>;

export const ConfigSchema = z.object({
  host: z.string().default('0.0.0.0'),
  port: z.number().int().min(1).max(65535).default(3000),
  dataDir: z.string().default('./data'),
  logLevel: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  corsOrigins: z.array(z.string()).default([]),
  sessionMaxAge: z.number().int().positive().default(86400),
  uploadChunkSize: z.number().int().positive().default(1048576),
  uploadMaxSize: z.number().int().positive().default(16106127360),
  maxConcurrentUploads: z.number().int().positive().default(10),
  rateLimitMax: z.number().int().positive().default(1000),
  rateLimitWindow: z.number().int().positive().default(60000),
  tlsEnabled: z.boolean().default(false),
  tlsCert: z.string().optional(),
  tlsKey: z.string().optional(),
});
export type Config = z.infer<typeof ConfigSchema>;

export const CreateUserInputSchema = z.object({
  username: z.string().min(1).max(64),
  email: z.string().email().optional(),
  password: z.string().min(1),
  role: UserRole.optional().default('user'),
});

export const LoginInputSchema = z.object({
  username: z.string(),
  password: z.string(),
});

export const ChangePasswordInputSchema = z.object({
  password: z.string().min(1),
});

export const CreateShareInputSchema = z.object({
  virtual_path: z.string(),
  password: z.string().optional(),
  expires_at: z.string().optional(),
  max_downloads: z.number().optional(),
});

export const FileOpInputSchema = z.object({
  path: z.string().optional(),
  oldPath: z.string().optional(),
  newPath: z.string().optional(),
  sources: z.array(z.string()).optional(),
  destination: z.string().optional(),
  q: z.string().optional(),
  content: z.string().optional(),
  pathBase64: z.string().optional(),
});

export function success<T>(data: T): ApiSuccess {
  return { success: true as const, data };
}

export function error(code: string, message: string, details?: unknown): ApiError {
  return { success: false as const, error: { code, message, details } };
}
