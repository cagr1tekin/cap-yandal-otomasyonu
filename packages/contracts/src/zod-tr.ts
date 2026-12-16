import { z, ZodIssueCode, type ZodErrorMap } from 'zod';

/**
 * Zod doğrulama iletilerinin Türkçesi. Şemada özel ileti yazılmamış alanlar ("String must contain…" gibi)
 * kullanıcıya İngilizce görünmesin diye bütün uygulamada varsayılan eşleme olarak kurulur.
 */
export const turkishErrorMap: ZodErrorMap = (issue, ctx) => {
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === 'undefined' || issue.received === 'null') return { message: 'Bu alan zorunludur.' };
      if (issue.expected === 'number' || issue.expected === 'bigint') return { message: 'Sayı girilmelidir.' };
      if (issue.expected === 'date') return { message: 'Geçerli bir tarih girilmelidir.' };
      return { message: 'Değer türü geçersiz.' };
    case ZodIssueCode.too_small:
      if (issue.type === 'string') return { message: Number(issue.minimum) <= 1 ? 'Bu alan boş bırakılamaz.' : `En az ${issue.minimum} karakter girilmelidir.` };
      if (issue.type === 'array') return { message: `En az ${issue.minimum} seçim yapılmalıdır.` };
      if (issue.type === 'number') return { message: `Değer en az ${issue.minimum} olmalıdır.` };
      return { message: 'Değer çok küçük.' };
    case ZodIssueCode.too_big:
      if (issue.type === 'string') return { message: `En çok ${issue.maximum} karakter girilebilir.` };
      if (issue.type === 'array') return { message: `En çok ${issue.maximum} öğe seçilebilir.` };
      if (issue.type === 'number') return { message: `Değer en çok ${issue.maximum} olabilir.` };
      return { message: 'Değer çok büyük.' };
    case ZodIssueCode.invalid_string:
      if (issue.validation === 'email') return { message: 'Geçerli bir e-posta adresi girilmelidir.' };
      if (issue.validation === 'url') return { message: 'Geçerli bir adres (URL) girilmelidir.' };
      if (issue.validation === 'datetime' || issue.validation === 'date') return { message: 'Geçerli bir tarih girilmelidir.' };
      return { message: 'Biçim geçersiz.' };
    case ZodIssueCode.invalid_enum_value:
      return { message: 'Listedeki seçeneklerden biri seçilmelidir.' };
    case ZodIssueCode.invalid_date:
      return { message: 'Geçerli bir tarih girilmelidir.' };
    case ZodIssueCode.unrecognized_keys:
      return { message: 'Tanımsız alan gönderildi.' };
    default:
      return { message: ctx.defaultError === 'Required' ? 'Bu alan zorunludur.' : 'Değer geçersiz.' };
  }
};

z.setErrorMap(turkishErrorMap);
