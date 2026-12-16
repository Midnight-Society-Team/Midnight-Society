import { isAxiosError } from "axios";

export function invalidName(name: string) {
  if (!/^[A-Za-z0-9_]{3,24}$/.test(name))
    return "Kullanıcı adı 3–24 karakter olmalı. İngilizce harf, rakam ve alt çizgi kullanın.";
}
export function validate(
  email: string,
  password: string,
  name?: string,
  confirm?: string,
) {
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    email.trim().length > 254
  )
    return "Geçerli bir e-posta girin.";
  if (name !== undefined && invalidName(name)) return invalidName(name);
  if (
    !password.trim() ||
    password.length < 8 ||
    encodeURIComponent(password).replace(/%../g, "x").length > 72
  )
    return "Parola en az 8 karakter ve en fazla 72 bayt olmalı.";
  if (name !== undefined && password !== confirm)
    return "Parolalar eşleşmiyor.";
}
export function message(error: unknown) {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  switch (status) {
    case 400:
      return "Girdiğiniz bilgileri kontrol edin.";
    case 401:
      return "E-posta veya parola hatalı.";
    case 403:
      return "Bu işlem için izniniz yok.";
    case 409:
      return "E-posta veya kullanıcı adı kullanımda.";
    case 429:
      return "Çok fazla deneme yaptınız. Bir dakika sonra tekrar deneyin.";
    default:
      return status
        ? "Sunucu hatası. Tekrar deneyin."
        : "İşlem tamamlanamadı. Bağlantınızı kontrol edin.";
  }
}
