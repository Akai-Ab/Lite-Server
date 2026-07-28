import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable, Writable } from 'node:stream';

export interface StorageDriver {
  read(virtualPath: string): Promise<Buffer>;
  readStream(virtualPath: string): Promise<Readable>;
  write(virtualPath: string, data: Buffer): Promise<void>;
  writeStream(virtualPath: string): Promise<Writable>;
  delete(virtualPath: string): Promise<void>;
  exists(virtualPath: string): Promise<boolean>;
  mkdir(virtualPath: string): Promise<void>;
  stat(virtualPath: string): Promise<fs.Stats>;
  rename(oldPath: string, newPath: string): Promise<void>;
  list(virtualPath: string): Promise<fs.Dirent[]>;
}

export class LocalStorageDriver implements StorageDriver {
  private basePath: string;

  constructor(basePath: string) {
    this.basePath = path.resolve(basePath);
  }

  private resolvePath(virtualPath: string): string {
    const resolved = path.resolve(this.basePath, virtualPath.replace(/^\//, ''));
    if (!resolved.startsWith(this.basePath)) {
      throw new Error('Path traversal detected');
    }
    return resolved;
  }

  private async ensureDir(filePath: string): Promise<void> {
    const dir = path.dirname(filePath);
    await fsp.mkdir(dir, { recursive: true });
  }

  async read(virtualPath: string): Promise<Buffer> {
    const fullPath = this.resolvePath(virtualPath);
    return fsp.readFile(fullPath);
  }

  async readStream(virtualPath: string): Promise<Readable> {
    const fullPath = this.resolvePath(virtualPath);
    return fs.createReadStream(fullPath);
  }

  async write(virtualPath: string, data: Buffer): Promise<void> {
    const fullPath = this.resolvePath(virtualPath);
    await this.ensureDir(fullPath);
    await fsp.writeFile(fullPath, data);
  }

  async writeStream(virtualPath: string): Promise<Writable> {
    const fullPath = this.resolvePath(virtualPath);
    await this.ensureDir(fullPath);
    return fs.createWriteStream(fullPath);
  }

  async delete(virtualPath: string): Promise<void> {
    const fullPath = this.resolvePath(virtualPath);
    try {
      const stat = await fsp.stat(fullPath);
      if (stat.isDirectory()) {
        await fsp.rm(fullPath, { recursive: true, force: true });
      } else {
        await fsp.unlink(fullPath);
      }
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') throw err;
    }
  }

  async exists(virtualPath: string): Promise<boolean> {
    try {
      await fsp.access(this.resolvePath(virtualPath));
      return true;
    } catch {
      return false;
    }
  }

  async mkdir(virtualPath: string): Promise<void> {
    const fullPath = this.resolvePath(virtualPath);
    await fsp.mkdir(fullPath, { recursive: true });
  }

  async stat(virtualPath: string): Promise<fs.Stats> {
    return fsp.stat(this.resolvePath(virtualPath));
  }

  async rename(oldPath: string, newPath: string): Promise<void> {
    const oldFull = this.resolvePath(oldPath);
    const newFull = this.resolvePath(newPath);
    await this.ensureDir(newFull);
    await fsp.rename(oldFull, newFull);
  }

  async list(virtualPath: string): Promise<fs.Dirent[]> {
    const fullPath = this.resolvePath(virtualPath);
    try {
      return await fsp.readdir(fullPath, { withFileTypes: true });
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') return [];
      throw err;
    }
  }
}
