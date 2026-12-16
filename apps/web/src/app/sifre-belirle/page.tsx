import Link from 'next/link';
import { Alert, Card, Page, PageHero } from '@/components/ui';
import { SetPasswordForm } from './forms';

export const metadata = { title: 'Şifre belirle' };

export default async function SetPasswordPage({ searchParams }: { searchParams: Promise<{ anahtar?: string; kullanici?: string }> }) {
  const { anahtar, kullanici } = await searchParams;
  const username = kullanici && /^[a-z0-9._-]{3,64}$/i.test(kullanici) ? kullanici : undefined;
  return (
    <>
      <PageHero title="Şifre belirle" subtitle="Bağlantı tek kullanımlıktır; şifreyi belirledikten sonra giriş sayfasından girebilirsiniz." />
      <Page className="max-w-xl">
        <Card className="space-y-4">
          {anahtar ? (
            <SetPasswordForm token={anahtar} username={username} />
          ) : (
            <Alert tone="bad">
              Bağlantı eksik. E-postadaki bağlantıyı açın ya da{' '}
              <Link href="/sifremi-unuttum" className="underline">
                yeni bağlantı isteyin
              </Link>
              .
            </Alert>
          )}
        </Card>
      </Page>
    </>
  );
}
