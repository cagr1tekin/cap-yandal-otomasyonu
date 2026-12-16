import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { APP_CONFIG, type AppConfig } from '../config';

/** Redis üzerinde basit JSON önbellek. Redis yoksa sessizce önbelleksiz çalışır. */
@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger('Cache');
  readonly redis: Redis;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.redis = new Redis(config.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
    this.redis.on('error', (e) => this.logger.warn(`Redis: ${e.message}`));
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const v = await this.redis.get(key);
      return v ? (JSON.parse(v) as T) : null;
    } catch {
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number) {
    try {
      await this.redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch {
      /* önbellek isteğe bağlıdır */
    }
  }

  /** Sayacı bir artırır; ilk artışta süresini başlatır. Redis yoksa 0 döner (sınır uygulanamaz). */
  async increment(key: string, ttlSeconds: number): Promise<number> {
    try {
      const n = await this.redis.incr(key);
      if (n === 1) await this.redis.expire(key, ttlSeconds);
      return n;
    } catch {
      return 0;
    }
  }

  async count(key: string): Promise<number> {
    try {
      return Number((await this.redis.get(key)) ?? 0);
    } catch {
      return 0;
    }
  }

  async remove(key: string) {
    try {
      await this.redis.del(key);
    } catch {
      /* yok say */
    }
  }

  async del(pattern: string) {
    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length) await this.redis.del(...keys);
    } catch {
      /* yok say */
    }
  }

  async ping() {
    try {
      return (await this.redis.ping()) === 'PONG';
    } catch {
      return false;
    }
  }

  async onModuleDestroy() {
    this.redis.disconnect();
  }
}
