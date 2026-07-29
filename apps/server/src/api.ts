import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import path from 'node:path';
import crypto from 'node:crypto';
import fsp from 'node:fs/promises';
import archiver from 'archiver';
import { AuthManager, AuthService } from './auth.js';
import { Core } from './core.js';
import { VirtualFileSystem } from './vfs.js';
import {
  success,
  error,
  LoginInputSchema,
  CreateUserInputSchema,
  ChangePasswordInputSchema,
  CreateShareInputSchema,
  type User,
} from './shared.js';

function getToken(request: FastifyRequest): string | null {
  const auth = request.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7);
}

async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
  auth: AuthService,
  core: Core,
): Promise<{ user: User; session: ReturnType<typeof auth.getSession> } | null> {
  const token = getToken(request);
  if (!token) {
    reply.status(401).send(error('UNAUTHORIZED', 'Missing authentication token'));
    return null;
  }
  const session = await auth.validateSession(token);
  if (!session) {
    reply.status(401).send(error('UNAUTHORIZED', 'Invalid or expired session'));
    return null;
  }
  const user = core.getUserById(session.user_id);
  if (!user) {
    reply.status(401).send(error('UNAUTHORIZED', 'User not found'));
    return null;
  }
  return { user, session };
}

async function requireAdmin(
  request: FastifyRequest,
  reply: FastifyReply,
  auth: AuthService,
  core: Core,
): Promise<{ user: User; session: ReturnType<typeof auth.getSession> } | null> {
  const result = await authenticate(request, reply, auth, core);
  if (!result) return null;
  if (result.user.role !== 'admin') {
    reply.status(403).send(error('FORBIDDEN', 'Admin access required'));
    return null;
  }
  return result;
}

export async function registerApiRoutes(
  app: FastifyInstance,
  auth: AuthManager,
  core: Core,
  vfs: VirtualFileSystem,
  dataDir: string,
): Promise<void> {
  const startTime = Date.now();

  app.get('/health', async (_request, _reply) => {
    return success({
      status: 'ok',
      uptime: Date.now() - startTime,
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/metrics', async (_request, _reply) => {
    const counts = core.getCounts();
    return success({
      userCount: counts.users,
      shareCount: counts.shares,
      trashCount: counts.trash,
      auditCount: counts.audit,
    });
  });

  app.post('/api/auth/login', async (request, reply) => {
    const parsed = LoginInputSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send(error('INVALID_INPUT', 'Invalid input', parsed.error.issues));
    }
    const { username, password } = parsed.data;
    const user = core.getUserByUsername(username);
    if (!user) {
      return reply.status(401).send(error('INVALID_CREDENTIALS', 'Invalid username or password'));
    }
    const valid = await auth.verifyPassword(password, user.password_hash);
    if (!valid) {
      return reply.status(401).send(error('INVALID_CREDENTIALS', 'Invalid username or password'));
    }
    const session = await auth.createSession(user);
    core.logAudit(user.id, 'login', 'auth', user.id, undefined, request.ip, request.headers['user-agent']);
    return success({ token: session.token, user: { id: user.id, username: user.username, email: user.email, role: user.role } });
  });

  app.post('/api/auth/logout', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    await auth.destroySession(result.session!.token);
    core.logAudit(result.user.id, 'logout', 'auth', result.user.id, undefined, request.ip, request.headers['user-agent']);
    return success({ message: 'Logged out' });
  });

  app.get('/api/files', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const queryPath = (request.query as Record<string, string>).path || '/';
    try {
      const entries = await vfs.list(queryPath);
      return success(entries);
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.get('/api/files/download', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const filePath = (request.query as Record<string, string>).path;
    if (!filePath) {
      return reply.status(400).send(error('MISSING_PATH', 'Path parameter is required'));
    }
    try {
      const fileName = path.posix.basename(filePath);
      const stream = await vfs.readStream(filePath);
      core.logAudit(result.user.id, 'download', 'file', filePath, undefined, request.ip, request.headers['user-agent']);
      return reply.header('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`).send(stream);
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.get('/api/files/download-zip', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const folderPath = (request.query as Record<string, string>).path;
    if (!folderPath) {
      return reply.status(400).send(error('MISSING_PATH', 'Path parameter is required'));
    }
    try {
      const exists = await vfs.exists(folderPath);
      if (!exists) {
        return reply.status(404).send(error('NOT_FOUND', 'Folder not found'));
      }
      const archive = archiver('zip', { zlib: { level: 9 } });
      const folderName = path.posix.basename(folderPath) || 'download';
      reply.header('Content-Type', 'application/zip');
      reply.header('Content-Disposition', `attachment; filename="${encodeURIComponent(folderName)}.zip"`);
      core.logAudit(result.user.id, 'download', 'folder', folderPath, undefined, request.ip, request.headers['user-agent']);

      archive.pipe(reply.raw);

      async function addToArchive(vPath: string, arcPrefix: string) {
        const entries = await vfs.list(vPath);
        for (const entry of entries) {
          const fullPath = `${vPath}/${entry.name}`;
          const arcName = arcPrefix ? `${arcPrefix}/${entry.name}` : entry.name;
          if (entry.type === 'directory') {
            archive.append('', { name: `${arcName}/` });
            await addToArchive(fullPath, arcName);
          } else {
            const data = await vfs.read(fullPath);
            archive.append(data, { name: arcName });
          }
        }
      }
      await addToArchive(folderPath, '');
      await archive.finalize();
      return;
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.post('/api/files/upload', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const queryPath = (request.query as Record<string, string>).path || '/';

    try {
      const data = await request.file();
      if (!data) {
        return reply.status(400).send(error('NO_FILE', 'No file provided'));
      }
      const fileName = data.filename.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/^\.+/, '').slice(0, 255) || 'unnamed';
      const destPath = queryPath.endsWith('/') ? `${queryPath}${fileName}` : `${queryPath}/${fileName}`;
      const buffer = await data.toBuffer();
      await vfs.write(destPath, buffer);
      core.logAudit(result.user.id, 'upload', 'file', destPath, { size: buffer.length }, request.ip, request.headers['user-agent']);
      return success({ path: destPath, size: buffer.length, name: fileName });
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.delete('/api/files', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const body = request.body as Record<string, unknown> | undefined;
    const filePath = (body?.path as string) || ((request.query as Record<string, string>).path);
    if (!filePath) {
      return reply.status(400).send(error('MISSING_PATH', 'Path is required'));
    }
    try {
      const trashPath = `/uploads/.trash/${crypto.randomUUID()}_${path.posix.basename(filePath)}`;
      const { driver, relativePath } = vfs.getMount(filePath);
      const trashFullPath = path.resolve(dataDir, '..', 'data', 'storage', 'uploads', '.trash');
      await fsp.mkdir(trashFullPath, { recursive: true });
      await driver.rename(relativePath, path.join(trashFullPath, path.posix.basename(trashPath)).replace(path.resolve(dataDir, '..', 'data', 'storage'), ''));
      core.addToTrash(filePath, trashPath, result.user.id);
      core.logAudit(result.user.id, 'delete', 'file', filePath, undefined, request.ip, request.headers['user-agent']);
      return success({ message: 'Moved to trash' });
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.delete('/api/files/bulk', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const body = request.body as { paths?: string[] } | undefined;
    if (!body?.paths || !Array.isArray(body.paths)) {
      return reply.status(400).send(error('INVALID_INPUT', 'paths array is required'));
    }
    try {
      const trashDir = path.resolve(dataDir, '..', 'data', 'storage', 'uploads', '.trash');
      await fsp.mkdir(trashDir, { recursive: true });
      for (const filePath of body.paths) {
        const trashPath = `/uploads/.trash/${crypto.randomUUID()}_${path.posix.basename(filePath)}`;
        const { driver, relativePath } = vfs.getMount(filePath);
        const trashDest = path.join('.trash', path.posix.basename(trashPath));
        await driver.rename(relativePath, path.join('uploads', trashDest));
        core.addToTrash(filePath, trashPath, result.user.id);
      }
      core.logAudit(result.user.id, 'delete', 'files', 'bulk', { count: body.paths.length }, request.ip, request.headers['user-agent']);
      return success({ message: `${body.paths.length} items moved to trash` });
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.post('/api/files/mkdir', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const body = request.body as { path?: string } | undefined;
    if (!body?.path) {
      return reply.status(400).send(error('MISSING_PATH', 'path is required'));
    }
    try {
      await vfs.mkdir(body.path);
      core.logAudit(result.user.id, 'upload', 'directory', body.path, undefined, request.ip, request.headers['user-agent']);
      return success({ path: body.path });
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.post('/api/files/rename', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const body = request.body as { oldPath?: string; newPath?: string } | undefined;
    if (!body?.oldPath || !body?.newPath) {
      return reply.status(400).send(error('INVALID_INPUT', 'oldPath and newPath are required'));
    }
    try {
      await vfs.rename(body.oldPath, body.newPath);
      core.logAudit(result.user.id, 'rename', 'file', body.oldPath, { newPath: body.newPath }, request.ip, request.headers['user-agent']);
      return success({ oldPath: body.oldPath, newPath: body.newPath });
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.post('/api/files/move', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const body = request.body as { sources?: string[]; destination?: string } | undefined;
    if (!body?.sources || !body?.destination) {
      return reply.status(400).send(error('INVALID_INPUT', 'sources and destination are required'));
    }
    try {
      await vfs.moveMultiple(body.sources, body.destination);
      core.logAudit(result.user.id, 'move', 'files', undefined, { sources: body.sources, destination: body.destination }, request.ip, request.headers['user-agent']);
      return success({ message: 'Moved' });
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.post('/api/files/copy', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const body = request.body as { sources?: string[]; destination?: string } | undefined;
    if (!body?.sources || !body?.destination) {
      return reply.status(400).send(error('INVALID_INPUT', 'sources and destination are required'));
    }
    try {
      await vfs.copyMultiple(body.sources, body.destination);
      core.logAudit(result.user.id, 'copy', 'files', undefined, { sources: body.sources, destination: body.destination }, request.ip, request.headers['user-agent']);
      return success({ message: 'Copied' });
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.get('/api/files/search', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const query = (request.query as Record<string, string>);
    const q = query.q || '';
    const searchPath = query.path || '/';
    try {
      const results = await vfs.search(searchPath, q);
      return success(results);
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.get('/api/files/content', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const filePath = (request.query as Record<string, string>).path;
    if (!filePath) {
      return reply.status(400).send(error('MISSING_PATH', 'Path is required'));
    }
    try {
      const data = await vfs.read(filePath);
      return success({ content: data.toString('utf-8'), path: filePath });
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.put('/api/files/content', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const body = request.body as { path?: string; content?: string } | undefined;
    if (!body?.path || body.content === undefined) {
      return reply.status(400).send(error('INVALID_INPUT', 'path and content are required'));
    }
    try {
      await vfs.write(body.path, Buffer.from(body.content, 'utf-8'));
      core.logAudit(result.user.id, 'upload', 'file', body.path, undefined, request.ip, request.headers['user-agent']);
      return success({ path: body.path });
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.get('/api/users', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const users = core.getAllUsers().map(({ password_hash, mfa_secret, ...u }) => u);
    return success(users);
  });

  app.post('/api/users', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const parsed = CreateUserInputSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send(error('INVALID_INPUT', 'Invalid input', parsed.error.issues));
    }
    const { username, email, password, role } = parsed.data;
    const existing = core.getUserByUsername(username);
    if (existing) {
      return reply.status(409).send(error('CONFLICT', 'Username already exists'));
    }
    const passwordHash = await auth.hashPassword(password);
    const user = core.createUser(username, passwordHash, email, role);
    core.logAudit(result.user.id, 'admin_action', 'user', user.id, { action: 'create' }, request.ip, request.headers['user-agent']);
    const { password_hash, mfa_secret, ...safe } = user;
    return success(safe);
  });

  app.delete('/api/users/:id', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const { id } = request.params as { id: string };
    const user = core.getUserById(id);
    if (!user) {
      return reply.status(404).send(error('NOT_FOUND', 'User not found'));
    }
    core.deleteUser(id);
    core.logAudit(result.user.id, 'admin_action', 'user', id, { action: 'delete' }, request.ip, request.headers['user-agent']);
    return success({ message: 'User deleted' });
  });

  app.post('/api/users/:id/password', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const { id } = request.params as { id: string };
    const parsed = ChangePasswordInputSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send(error('INVALID_INPUT', 'Invalid input', parsed.error.issues));
    }
    const user = core.getUserById(id);
    if (!user) {
      return reply.status(404).send(error('NOT_FOUND', 'User not found'));
    }
    const passwordHash = await auth.hashPassword(parsed.data.password);
    core.updatePassword(id, passwordHash);
    core.logAudit(result.user.id, 'admin_action', 'user', id, { action: 'change_password' }, request.ip, request.headers['user-agent']);
    return success({ message: 'Password changed' });
  });

  app.get('/api/trash', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    return success(core.getAllTrash());
  });

  app.post('/api/trash/restore', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const body = request.body as { id?: string } | undefined;
    if (!body?.id) {
      return reply.status(400).send(error('INVALID_INPUT', 'id is required'));
    }
    const item = core.getTrashById(body.id);
    if (!item) {
      return reply.status(404).send(error('NOT_FOUND', 'Trash item not found'));
    }
    try {
      const trashDest = path.resolve(dataDir, '..', 'data', 'storage', 'uploads', '.trash', path.posix.basename(item.trash_path));
      const origDest = path.resolve(dataDir, '..', 'data', 'storage', item.original_path.replace(/^\//, ''));
      await fsp.mkdir(path.dirname(origDest), { recursive: true });
      await fsp.rename(trashDest, origDest);
      core.removeTrash(body.id);
      core.logAudit(result.user.id, 'admin_action', 'trash', body.id, { action: 'restore' }, request.ip, request.headers['user-agent']);
      return success({ message: 'Restored' });
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.delete('/api/trash/:id', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const { id } = request.params as { id: string };
    const item = core.getTrashById(id);
    if (!item) {
      return reply.status(404).send(error('NOT_FOUND', 'Trash item not found'));
    }
    const trashPath = path.resolve(dataDir, '..', 'data', 'storage', 'uploads', '.trash', path.posix.basename(item.trash_path));
    try {
      await fsp.rm(trashPath, { recursive: true, force: true });
    } catch {
      // ignore
    }
    core.removeTrash(id);
    core.logAudit(result.user.id, 'admin_action', 'trash', id, { action: 'permanent_delete' }, request.ip, request.headers['user-agent']);
    return success({ message: 'Permanently deleted' });
  });

  app.delete('/api/trash', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const items = core.getAllTrash();
    const trashDir = path.resolve(dataDir, '..', 'data', 'storage', 'uploads', '.trash');
    for (const item of items) {
      try {
        await fsp.rm(path.join(trashDir, path.posix.basename(item.trash_path)), { recursive: true, force: true });
      } catch {
        // ignore
      }
    }
    core.clearTrash();
    core.logAudit(result.user.id, 'admin_action', 'trash', undefined, { action: 'empty' }, request.ip, request.headers['user-agent']);
    return success({ message: 'Trash emptied' });
  });

  app.get('/api/audit', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    return success(core.getAuditLogs());
  });

  app.delete('/api/audit', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    core.clearAuditLogs();
    core.logAudit(result.user.id, 'admin_action', 'audit', undefined, { action: 'clear' }, request.ip, request.headers['user-agent']);
    return success({ message: 'Audit logs cleared' });
  });

  app.post('/api/shares', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const parsed = CreateShareInputSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send(error('INVALID_INPUT', 'Invalid input', parsed.error.issues));
    }
    const { virtual_path, expires_at, max_downloads } = parsed.data;
    const exists = await vfs.exists(virtual_path);
    if (!exists) {
      return reply.status(404).send(error('NOT_FOUND', 'File not found'));
    }
    const passwordHash = parsed.data.password ? await auth.hashPassword(parsed.data.password) : undefined;
    const share = core.createShare(virtual_path, result.user.id, passwordHash, expires_at, max_downloads);
    core.logAudit(result.user.id, 'share', 'share', share.id, { path: virtual_path }, request.ip, request.headers['user-agent']);
    return success(share);
  });

  app.get('/api/shares', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    return success(core.getAllShares());
  });

  app.delete('/api/shares/:id', async (request, reply) => {
    const result = await authenticate(request, reply, auth, core);
    if (!result) return;
    const { id } = request.params as { id: string };
    const share = core.getShareById(id);
    if (!share) {
      return reply.status(404).send(error('NOT_FOUND', 'Share not found'));
    }
    core.deleteShare(id);
    core.logAudit(result.user.id, 'unshare', 'share', id, undefined, request.ip, request.headers['user-agent']);
    return success({ message: 'Share deleted' });
  });

  app.get('/api/public/shares/:token', async (request, reply) => {
    const { token } = request.params as { token: string };
    const share = core.getShareByToken(token);
    if (!share) {
      return reply.status(404).send(error('NOT_FOUND', 'Share not found'));
    }
    if (share.expires_at && new Date(share.expires_at) < new Date()) {
      return reply.status(410).send(error('EXPIRED', 'Share has expired'));
    }
    if (share.max_downloads && share.download_count >= share.max_downloads) {
      return reply.status(410).send(error('LIMIT_REACHED', 'Download limit reached'));
    }
    const fileName = path.posix.basename(share.virtual_path);
    return success({
      filename: fileName,
      protected: !!share.password,
      expired: false,
      limit: share.max_downloads ? share.max_downloads - share.download_count : null,
    });
  });

  app.get('/api/public/shares/:token/download', async (request, reply) => {
    const { token } = request.params as { token: string };
    const share = core.getShareByToken(token);
    if (!share) {
      return reply.status(404).send(error('NOT_FOUND', 'Share not found'));
    }
    if (share.expires_at && new Date(share.expires_at) < new Date()) {
      return reply.status(410).send(error('EXPIRED', 'Share has expired'));
    }
    if (share.max_downloads && share.download_count >= share.max_downloads) {
      return reply.status(410).send(error('LIMIT_REACHED', 'Download limit reached'));
    }
    const queryPassword = (request.query as Record<string, string>).password;
    if (share.password) {
      if (!queryPassword) {
        return reply.status(403).send(error('PASSWORD_REQUIRED', 'Password is required'));
      }
      const valid = await auth.verifyPassword(queryPassword, share.password);
      if (!valid) {
        return reply.status(403).send(error('PASSWORD_REQUIRED', 'Invalid password'));
      }
    }
    try {
      const fileName = path.posix.basename(share.virtual_path);
      const stream = await vfs.readStream(share.virtual_path);
      core.incrementShareDownload(share.id);
      core.logAudit(null, 'download', 'share', share.id, { path: share.virtual_path }, request.ip, request.headers['user-agent']);
      return reply.header('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`).send(stream);
    } catch (err) {
      return reply.status(500).send(error('INTERNAL', (err as Error).message));
    }
  });

  app.get('/api/users/:id/quota', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const { id } = request.params as { id: string };
    return success(core.getUserQuota(id));
  });

  app.post('/api/users/:id/quota', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const { id } = request.params as { id: string };
    const body = request.body as { quota_bytes?: number } | undefined;
    if (!body?.quota_bytes) {
      return reply.status(400).send(error('INVALID_INPUT', 'quota_bytes is required'));
    }
    core.setUserQuota(id, body.quota_bytes);
    core.logAudit(result.user.id, 'admin_action', 'quota', id, { quota_bytes: body.quota_bytes }, request.ip, request.headers['user-agent']);
    return success({ user_id: id, quota_bytes: body.quota_bytes });
  });

  app.get('/api/groups', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    return success(core.getAllGroups());
  });

  app.post('/api/groups', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const body = request.body as { name?: string; description?: string } | undefined;
    if (!body?.name) {
      return reply.status(400).send(error('INVALID_INPUT', 'name is required'));
    }
    const group = core.createGroup(body.name, body.description);
    core.logAudit(result.user.id, 'admin_action', 'group', group.id, { action: 'create' }, request.ip, request.headers['user-agent']);
    return success(group);
  });

  app.delete('/api/groups/:id', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const { id } = request.params as { id: string };
    const group = core.getGroupById(id);
    if (!group) {
      return reply.status(404).send(error('NOT_FOUND', 'Group not found'));
    }
    core.deleteGroup(id);
    core.logAudit(result.user.id, 'admin_action', 'group', id, { action: 'delete' }, request.ip, request.headers['user-agent']);
    return success({ message: 'Group deleted' });
  });

  app.get('/api/groups/:id/members', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const { id } = request.params as { id: string };
    return success(core.getGroupMembers(id));
  });

  app.post('/api/groups/:id/members', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const { id } = request.params as { id: string };
    const body = request.body as { user_id?: string } | undefined;
    if (!body?.user_id) {
      return reply.status(400).send(error('INVALID_INPUT', 'user_id is required'));
    }
    core.addGroupMember(id, body.user_id);
    core.logAudit(result.user.id, 'admin_action', 'group', id, { action: 'add_member', user_id: body.user_id }, request.ip, request.headers['user-agent']);
    return success({ message: 'Member added' });
  });

  app.delete('/api/groups/:id/members/:userId', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const { id, userId } = request.params as { id: string; userId: string };
    core.removeGroupMember(id, userId);
    core.logAudit(result.user.id, 'admin_action', 'group', id, { action: 'remove_member', user_id: userId }, request.ip, request.headers['user-agent']);
    return success({ message: 'Member removed' });
  });

  app.get('/api/acl', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const queryPath = (request.query as Record<string, string>).path || '/';
    return success(core.getAclByPath(queryPath));
  });

  app.post('/api/acl', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const body = request.body as {
      virtual_path?: string;
      permissions?: string;
      user_id?: string;
      group_id?: string;
    } | undefined;
    if (!body?.virtual_path || !body?.permissions) {
      return reply.status(400).send(error('INVALID_INPUT', 'virtual_path and permissions are required'));
    }
    const id = core.setAcl(body.virtual_path, body.permissions, body.user_id, body.group_id);
    core.logAudit(result.user.id, 'admin_action', 'acl', id, body, request.ip, request.headers['user-agent']);
    return success({ id, ...body });
  });

  app.delete('/api/acl/:id', async (request, reply) => {
    const result = await requireAdmin(request, reply, auth, core);
    if (!result) return;
    const { id } = request.params as { id: string };
    core.deleteAcl(id);
    core.logAudit(result.user.id, 'admin_action', 'acl', id, { action: 'delete' }, request.ip, request.headers['user-agent']);
    return success({ message: 'ACL deleted' });
  });
}
