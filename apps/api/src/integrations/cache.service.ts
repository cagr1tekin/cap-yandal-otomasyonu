import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { APP_CONFIG, type AppConfig } from '../config';
import { PrismaService } from '../prisma/prisma.service';

/** Süreli sayaçlar (hatalı giriş kilidi). REDIS_URL varsa Redis'te, yoksa veritabanındaki Counter tablosunda tutulur. */
@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger('Cache');
  readonly redis?: Redis;

  constructor(
    @Inject(APP_CONFIG) config: AppConfig,
    private readonly prisma: PrismaService,
  ) {
    if (!config.REDIS_URL) return;
    this.redis = new Redis(config.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
    this.redis.on('error', (e) => this.logger.warn(`Redis: ${e.message}`));
  }

  /** Sayacı bir artırır; ilk artışta süresini başlatır. Redis'e ulaşılamazsa 0 döner (sınır uygulanamaz). */
  async increment(key: string, ttlSeconds: number): Promise<number> {
    if (!this.redis) {
      // Tek deyim: eş zamanlı denemelerde de sayaç doğru artar; süresi dolmuş sayaç baştan başlar.
      // Saat uygulamadan verilir; Prisma tarihleri UTC yazar.
      const now = new Date();
      const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
      const [row] = await this.prisma.$queryRaw<{ count: number }[]>`
        INSERT INTO "Counter" ("key", "count", "expiresAt") VALUES (${key}, 1, ${expiresAt})
        ON CONFLICT ("key") DO UPDATE SET
          "count" = CASE WHEN "Counter"."expiresAt" <= ${now} THEN 1 ELSE "Counter"."count" + 1 END,
          "expiresAt" = CASE WHEN "Counter"."expiresAt" <= ${now} THEN EXCLUDED."expiresAt" ELSE "Counter"."expiresAt" END
        RETURNING "count"`;
      return row.count;
    }
    try {
      const n = await this.redis.incr(key);
      if (n === 1) await this.redis.expire(key, ttlSeconds);
      return n;
    } catch {
      return 0;
    }
  }

  async count(key: string): Promise<number> {
    if (!this.redis) return (await this.prisma.counter.findFirst({ where: { key, expiresAt: { gt: new Date() } } }))?.count ?? 0;
    try {
      return Number((await this.redis.get(key)) ?? 0);
    } catch {
      return 0;
    }
  }

  async remove(key: string) {
    if (!this.redis) {
      await this.prisma.counter.deleteMany({ where: { key } });
      return;
    }
    try {
      await this.redis.del(key);
    } catch {
      /* yok say */
    }
  }

  async ping() {
    try {
      return (await this.redis?.ping()) === 'PONG';
    } catch {
      return false;
    }
  }

  async onModuleDestroy() {
    this.redis?.disconnect();
  }
}
