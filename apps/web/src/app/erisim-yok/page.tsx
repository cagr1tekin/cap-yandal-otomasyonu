import Link from 'next/link';
import { buttonVariants, Page, PageHero } from '@/components/ui';

export const metadata = { title: 'Erişim yok' };

/** Rolün yetkisi olmayan bir sayfa istendiğinde gösterilir (yetki sunucuda, API'de denetlenir). */
export default function AccessDenied() {
  return (
    <>
      <PageHero title="Erişim yok" />
      <Page className="max-w-2xl">
        <p className="text-su-muted">
          Bu sayfayı görüntüleme yetkiniz bulunmuyor. Her rol yalnızca kendi işlemlerini görebilir: öğrenci kendi kartını, bölüm
          başkanı bütün kayıtları salt okunur olarak, koordinatör yönetim ekranlarını. Bir yanlışlık olduğunu düşünüyorsanız
          koordinatörle iletişime geçin.
        </p>
        <Link href="/panel" className={buttonVariants()}>
          Ana panele dön
        </Link>
      </Page>
    </>
  );
}
