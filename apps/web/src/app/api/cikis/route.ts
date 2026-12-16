import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';

const home = () => new URL('/', process.env.NEXTAUTH_URL ?? 'http://localhost:3000');

/**
 * Çıkış: oturum çerezlerini siler ve ana sayfaya döner.
 * Durum değiştirdiği için yalnızca POST ile ve yalnızca kendi kökenimizden gelen istekle yapılır (CSRF):
 * başka bir sitedeki bağlantı ya da resim kullanıcıyı oturumdan düşüremez.
 */
export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin');
  if (origin && origin !== home().origin) {
    return NextResponse.json({ title: 'Erişim yok', detail: 'İstek bu siteden gelmediği için reddedildi.' }, { status: 403 });
  }
  const res = NextResponse.redirect(home(), 303);
  const jar = await cookies();
  for (const c of jar.getAll()) {
    if (c.name.includes('next-auth')) res.cookies.delete(c.name);
  }
  return res;
}

/** Eski bağlantılar için: GET çıkış yapmaz, yalnızca ana sayfaya döner. */
export function GET() {
  return NextResponse.redirect(home());
}
