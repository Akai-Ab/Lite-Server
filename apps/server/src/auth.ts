import crypto from 'node:crypto';
import * as argon2 from 'argon2';
import type { User, Session } from './shared.js';

export interface AuthService {
  hashPassword(password: string): Promise<string>;
  verifyPassword(password: string, hash: string): Promise<boolean>;
  createSession(user: User): Promise<Session>;
  validateSession(token: string): Promise<Session | null>;
  destroySession(token: string): Promise<void>;
  getSession(token: string): Session | undefined;
  cleanup(): void;
}

export class AuthManager implements AuthService {
  private sessions: Map<string, Session> = new Map();
  private sessionMaxAge: number;

  constructor(sessionMaxAge: number = 86400) {
    this.sessionMaxAge = sessionMaxAge;
    setInterval(() => this.cleanup(), 60000);
  }

  async hashPassword(password: string): Promise<string> {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }

  async createSession(user: User): Promise<Session> {
    const now = Date.now();
    const session: Session = {
      id: crypto.randomUUID(),
      user_id: user.id,
      token: crypto.randomUUID(),
      expires_at: new Date(now + this.sessionMaxAge * 1000).toISOString(),
      ip_address: null,
      user_agent: null,
      created_at: new Date(now).toISOString(),
    };
    this.sessions.set(session.token, session);
    return session;
  }

  async validateSession(token: string): Promise<Session | null> {
    const session = this.sessions.get(token);
    if (!session) return null;
    if (new Date(session.expires_at) < new Date()) {
      this.sessions.delete(token);
      return null;
    }
    return session;
  }

  async destroySession(token: string): Promise<void> {
    this.sessions.delete(token);
  }

  getSession(token: string): Session | undefined {
    return this.sessions.get(token);
  }

  cleanup(): void {
    const now = new Date();
    for (const [token, session] of this.sessions) {
      if (new Date(session.expires_at) < now) {
        this.sessions.delete(token);
      }
    }
  }
}
