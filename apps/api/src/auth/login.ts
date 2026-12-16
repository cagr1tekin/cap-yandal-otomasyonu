import { Body, Controller, HttpCode, HttpStatus, Inject, Logger, Post, UnauthorizedException } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { badRequest, forbidden, Problem, ZodPipe } from '../common/http';
import { APP_CONFIG, type AppConfig } from '../config';
import { IdentityPort } from '../identity/identity';
import { CacheService } from '../integrations/cache.service';
import { PrismaService } from '../prisma/prisma.service';
import { LocalTokenVerifier, Public, SESSION_SECONDS } from './auth';
import { hashPassword, hashToken, verifyPassword } from './password';
import { passwordProblems } from './password-policy';

const LoginSchema = z.object({ username: z.string().trim().min(1).max(64), password: z.string().min(1).max(128) });
// Uzunluk ve karmaşıklık kuralları passwordProblems'te; burada yalnız biçim sınırı.
const SetPasswordSchema = z.object({
  token: z.string().min(20).max(100),
  password: z.string().min(1).max(128),
});
const ForgotSchema = z.object({ username: z.string().trim().min(1).max(64) });

/** Hesap kilidi: aynı kullanıcı adıyla art arda 5 hatalı girişte hesap 15 dakika kilitlenir. */
export const LOCK_AFTER = 5;
export const LOCK_SECONDS = 15 * 60;
const failKey = (username: string) => `giris-hata:${username.trim().toLocaleLowerCase('tr')}`;

/** Kullanıcı yokken de aynı sürede yanıt vermek için kullanılan sahte özet (kullanıcı adı taraması). */
const DUMMY_HASH = hashPassword('kullanici-yok');

/** Giriş, şifre belirleme ve şifre yenileme isteği. Kendi kendine kayıt yoktur; hesapları koordinatör açar. */
@Public()
@Controller('auth')
export class LoginController {
  private readonly logger = new Logger('Giris');

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: LocalTokenVerifier,
    private readonly identity: IdentityPort,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async login(@Body(new ZodPipe(LoginSchema)) body: z.infer<typeof LoginSchema>) {
    // Kilit kullanıcı adına göre sayılır; hesap olsun olmasın aynı davranır (kullanıcı adı taraması sızmaz).
    const key = failKey(body.username);
    if ((await this.cache.count(key)) >= LOCK_AFTER) throw this.locked();
    const user = await this.prisma.user.findUnique({ where: { username: body.username } });
    const ok = await verifyPassword(body.password, user?.passwordHash ?? (await DUMMY_HASH));
    if (!user || !user.passwordHash || !ok) {
      const fails = await this.cache.increment(key, LOCK_SECONDS);
      if (fails >= LOCK_AFTER) {
        this.logger.warn(`Hesap kilitlendi: ${body.username}`);
        if (user && fails === LOCK_AFTER) {
          await this.audit.log('sistem', {
            action: 'ACCOUNT_LOCKED',
            entity: 'User',
            entityId: user.username,
            after: { hataliDeneme: fails, kilitDakika: LOCK_SECONDS / 60 },
          });
        }
        throw this.locked();
      }
      throw new UnauthorizedException('Kullanıcı adı ya da şifre hatalı.');
    }
    if (!user.active) throw forbidden('Hesabınız pasif durumda.');
    await this.cache.remove(key);
    return { accessToken: await this.tokens.issue(user), expiresIn: SESSION_SECONDS, username: user.username, displayName: user.displayName };
  }

  @Post('password')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async setPassword(@Body(new ZodPipe(SetPasswordSchema)) body: z.infer<typeof SetPasswordSchema>) {
    const user = await this.prisma.user.findUnique({ where: { resetTokenHash: hashToken(body.token) } });
    if (!user || !user.resetExpiresAt || user.resetExpiresAt < new Date()) throw badRequest('Bağlantı geçersiz ya da süresi dolmuş. Koordinatörden yeni bağlantı isteyin.');
    if (!user.active) throw forbidden('Hesabınız pasif durumda.');
    const problems = passwordProblems(body.password, user.username);
    if (problems.length) throw badRequest(problems.join(' '), { errors: problems.map((message) => ({ path: 'password', message })) });
    await this.prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(body.password), resetTokenHash: null, resetExpiresAt: null } });
    // Şifresini yenileyen kullanıcının kilidi açılır.
    await this.cache.remove(failKey(user.username));
    return { ok: true, username: user.username };
  }

  /** Hesap varsa e-postasına yeni bağlantı gider; hesabın olup olmadığı yanıttan anlaşılmaz. */
  @Post('forgot')
  @HttpCode(200)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  async forgot(@Body(new ZodPipe(ForgotSchema)) body: z.infer<typeof ForgotSchema>) {
    // E-posta kapalıyken bağlantı yalnızca koordinatörün ekranında üretilir.
    if (!this.config.MAIL_ENABLED) return { ok: true, mail: false };
    const user = await this.prisma.user.findUnique({ where: { username: body.username } });
    if (user?.active) await this.identity.invite(user.username).catch(() => undefined);
    return { ok: true, mail: true };
  }

  private locked() {
    return new Problem(
      HttpStatus.TOO_MANY_REQUESTS,
      'Hesap geçici olarak kilitlendi',
      `Art arda ${LOCK_AFTER} hatalı giriş denemesi yapıldı. Güvenlik için hesap ${LOCK_SECONDS / 60} dakika kilitlendi; daha sonra tekrar deneyin ya da şifrenizi yenileyin.`,
    );
  }
}
