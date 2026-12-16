'use client';

import { Alert, Button, Page } from '@/components/ui';

/**
 * Beklenmeyen hata ekranı. Hatanın ayrıntısı (yığın, iç ileti) kullanıcıya gösterilmez, yalnızca sunucu
 * günlüğüne düşer; ekranda Türkçe genel ileti ve günlükle eşleştirmek için hata kodu görünür.
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Page className="max-w-2xl">
      <Alert tone="bad" title="Bir şeyler ters gitti.">
        <p>İşlem şu anda tamamlanamadı. Sayfayı yenileyip tekrar deneyin; sorun sürerse koordinatöre bildirin.</p>
        {error.digest && <p className="text-xs">Hata kodu: {error.digest}</p>}
      </Alert>
      <Button onClick={reset}>Tekrar dene</Button>
    </Page>
  );
}
