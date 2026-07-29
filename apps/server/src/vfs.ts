import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { LocalStorageDriver } from './storage.js';
import type { Mount } from './shared.js';

export interface VfsEntry {
  name: string;
  type: 'file' | 'directory';
  size: number;
  modified_at: string;
  virtual_path: string;
}

export class VirtualFileSystem {
  private drivers: Map<string, LocalStorageDriver> = new Map();
  private mounts: Mount[] = [];

  constructor(dataDir: string) {
    this.mounts = this.loadMounts();
    for (const mount of this.mounts) {
      const basePath = path.resolve(dataDir, '..', mount.base_path);
      this.drivers.set(mount.id, new LocalStorageDriver(basePath));
    }
  }

  private loadMounts(): Mount[] {
    return [{
      id: 'default',
      name: 'default',
      driver: 'local',
      config: '{}',
      base_path: 'data/storage',
      read_only: false,
      enabled: true,
    }];
  }

  public getMount(virtualPath: string): { mount: Mount; driver: LocalStorageDriver; relativePath: string } {
    const sorted = [...this.mounts].sort(
      (a, b) => b.base_path.length - a.base_path.length,
    );
    for (const mount of sorted) {
      if (virtualPath.startsWith(mount.base_path) || mount.base_path === '/') {
        return {
          mount,
          driver: this.drivers.get(mount.id)!,
          relativePath: virtualPath.replace(mount.base_path, '').replace(/^\//, '') || '.',
        };
      }
    }
    const def = this.mounts[0];
    return {
      mount: def,
      driver: this.drivers.get(def.id)!,
      relativePath: virtualPath.replace(/^\//, ''),
    };
  }

  async list(virtualPath: string): Promise<VfsEntry[]> {
    const { driver, relativePath } = this.getMount(virtualPath);
    const entries = await driver.list(relativePath || '.');
    const results: VfsEntry[] = [];
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      try {
        const stat = await driver.stat(
          relativePath ? `${relativePath}/${entry.name}` : entry.name,
        );
        results.push({
          name: entry.name,
          type: entry.isDirectory() ? 'directory' : 'file',
          size: stat.size,
          modified_at: stat.mtime.toISOString(),
          virtual_path: virtualPath === '/'
            ? `/${entry.name}`
            : `${virtualPath}/${entry.name}`,
        });
      } catch {
        // skip
      }
    }
    results.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    return results;
  }

  async read(virtualPath: string): Promise<Buffer> {
    const { driver, relativePath } = this.getMount(virtualPath);
    return driver.read(relativePath);
  }

  async readStream(virtualPath: string): Promise<Readable> {
    const { driver, relativePath } = this.getMount(virtualPath);
    return driver.readStream(relativePath);
  }

  async write(virtualPath: string, data: Buffer): Promise<void> {
    const { driver, relativePath } = this.getMount(virtualPath);
    await driver.write(relativePath, data);
  }

  async writeStream(virtualPath: string, destPath: string): Promise<void> {
    const { driver, relativePath } = this.getMount(virtualPath);
    const ws = await driver.writeStream(relativePath);
    const rs = fs.createReadStream(destPath);
    await pipeline(rs, ws);
  }

  async delete(virtualPath: string): Promise<void> {
    const { driver, relativePath } = this.getMount(virtualPath);
    await driver.delete(relativePath);
  }

  async exists(virtualPath: string): Promise<boolean> {
    const { driver, relativePath } = this.getMount(virtualPath);
    return driver.exists(relativePath);
  }

  async mkdir(virtualPath: string): Promise<void> {
    const { driver, relativePath } = this.getMount(virtualPath);
    await driver.mkdir(relativePath);
  }

  async rename(oldPath: string, newPath: string): Promise<void> {
    const src = this.getMount(oldPath);
    const dst = this.getMount(newPath);
    if (src.mount.id !== dst.mount.id) {
      throw new Error('Cross-mount rename not supported');
    }
    await src.driver.rename(src.relativePath, dst.relativePath);
  }

  async copy(sourcePath: string, destPath: string): Promise<void> {
    const { driver: srcDriver, relativePath: srcRel } = this.getMount(sourcePath);
    const { driver: dstDriver, relativePath: dstRel } = this.getMount(destPath);

    const srcStat = await srcDriver.stat(srcRel);
    if (srcStat.isDirectory()) {
      await dstDriver.mkdir(dstRel);
      const entries = await srcDriver.list(srcRel);
      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        await this.copy(
          `${sourcePath}/${entry.name}`,
          `${destPath}/${entry.name}`,
        );
      }
    } else {
      const data = await srcDriver.read(srcRel);
      await dstDriver.write(dstRel, data);
    }
  }

  async search(virtualPath: string, query: string): Promise<VfsEntry[]> {
    const results: VfsEntry[] = [];
    const visited = new Set<string>();
    const lowerQuery = query.toLowerCase();
    await this.searchRecursive(virtualPath, lowerQuery, results, visited, 0);
    return results;
  }

  private async searchRecursive(
    virtualPath: string,
    query: string,
    results: VfsEntry[],
    visited: Set<string>,
    depth: number,
  ): Promise<void> {
    if (depth > 20 || visited.has(virtualPath)) return;
    visited.add(virtualPath);
    const entries = await this.list(virtualPath);
    for (const entry of entries) {
      if (entry.name.toLowerCase().includes(query)) {
        results.push(entry);
      }
      if (entry.type === 'directory') {
        await this.searchRecursive(entry.virtual_path, query, results, visited, depth + 1);
      }
    }
  }

  async stat(virtualPath: string): Promise<fs.Stats> {
    const { driver, relativePath } = this.getMount(virtualPath);
    return driver.stat(relativePath);
  }

  async moveMultiple(sources: string[], destination: string): Promise<void> {
    for (const src of sources) {
      const name = path.posix.basename(src);
      const dest = destination.endsWith('/') ? `${destination}${name}` : `${destination}/${name}`;
      await this.rename(src, dest);
    }
  }

  async copyMultiple(sources: string[], destination: string): Promise<void> {
    for (const src of sources) {
      const name = path.posix.basename(src);
      const dest = destination.endsWith('/') ? `${destination}${name}` : `${destination}/${name}`;
      await this.copy(src, dest);
    }
  }

  getMounts(): Mount[] {
    return this.mounts;
  }
}
