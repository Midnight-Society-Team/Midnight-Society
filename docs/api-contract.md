# HTTP sözleşmesi

Uygulama controller sınıflarına /api/v1 otomatik eklenir. Gelecekteki controller yollarında ön eki tekrarlamayın.

| GET | Erişim | Beklenen yanıt |
| --- | --- | --- |
| /actuator/health | Anonim | 200 ve {"status":"UP"} veya hazır değilse 503 |
| /swagger-ui/index.html | Yalnız local | Swagger UI |
| /v3/api-docs | Yalnız local | OpenAPI JSON |
| /api/v1/private | Kontrol için var olmayan yol | Anonim isteğe 401 |

Uygulama ve güvenlik hatası örneği

```json
{
  "code": "UNAUTHORIZED",
  "message": "Unauthorized",
  "requestId": "7a276e59-fe8b-485c-9ea7-2a8b6e620678",
  "timestamp": "2026-01-01T00:00:00Z"
}
```

İstemci message yerine code kullanır. requestId sunucuda hata başına üretilir. Zaman UTC ISO 8601 biçimindedir. Actuator kendi durum biçimini kullanır.

## MS-02 kimlik ve profil

JSON gönderin. Aşağıdaki yolların başına `/api/v1` ekleyin. Profil isteklerinde `Authorization: Bearer <accessToken>` gerekir. Diğer modüller için kullanıcı kimliği doğrulanmış JWT içindeki `sub` UUID’sidir. Spring Principal adı aynı değerdir.

| Yöntem ve yol | İstek alanları | Başarı |
| --- | --- | --- |
| POST /auth/register | email, username, password | 201 Oturum |
| POST /auth/login | email, password | 200 Oturum |
| POST /auth/refresh | refreshToken | 200 Yeni oturum |
| POST /auth/logout | refreshToken | 204 Boş gövde |
| GET /me | Gövde yok | 200 Profil |
| PATCH /me | username veya avatarId ya da ikisi | 200 Güncel profil |

Oturum yanıtındaki `user` nesnesi profil yanıtıyla aynıdır.

```json
{
  "accessToken": "<JWT>",
  "refreshToken": "<tek kullanımlık değer>",
  "user": {
    "userId": "acbc783f-decf-42b6-a090-dad81567f141",
    "email": "oyuncu@example.org",
    "username": "oyuncu",
    "avatarId": "moon"
  }
}
```

E-posta kenar boşluklarından arındırılır ve küçük harfe çevrilir (en fazla 254 karakter). Kullanıcı adı büyük/küçük harfe duyarlıdır ve `[A-Za-z0-9_]{3,24}` biçimindedir. Parola en az 8 karakter, en fazla 72 UTF-8 baytıdır. Avatar seçenekleri moon (varsayılan), bat ve wolf. PATCH yalnız izinli alanları uygular. Gövdedeki userId yetki sağlamaz.

| HTTP | Anlam |
| --- | --- |
| 400 | Geçersiz alan, boş değişiklik veya bozuk JSON |
| 401 | Hatalı giriş, pasif hesap, geçersiz ya da süresi bitmiş token |
| 403 | Kimliği doğrulanan kullanıcı için yasak erişim |
| 409 | E-posta veya kullanıcı adı çakışması |
| 429 | Uygulama örneği ve bağlantı IP’si başına takvim dakikasında toplam 20 geçerli biçimde giriş/kayıt isteği aşıldı |

### Saklama ve süreler

V2__identity.sql, midnight şemasına users, profiles ve refresh_sessions tablolarını ekler. UTC zamanları timestamptz, parola BCrypt, 256 bit rastgele refresh değeri SHA-256 özeti olarak saklanır. Yenileme satır kilidi altında önceki oturumu iptal eder ve yeni bir süre başlatır. Çıkış yalnız verilen refresh oturumunu iptal eder. Hesap aktif kaldıkça verilmiş access token süresi dolana kadar çalışır.

HS256 için prod ortamında JWT_SECRET zorunludur. Güvenli bir ortamda `openssl rand -hex 32` ile üretin ve gizli değer yöneticisinden sağlayın. Local/test profilinde boş değer her başlangıçta yeni bir anahtar üretir. JWT_ACCESS_TTL varsayılanı 15m, JWT_REFRESH_TTL varsayılanı 7d. Üretimde HTTPS kullanın. Anahtarı mobil ortama eklemeyin.

Mobil uygulama refresh değerini Expo SecureStore içinde, access değerini bellekte tutar. Açılışta yenileme yapılır. Eş zamanlı 401 yanıtları tek yenilemeyi paylaşır ve her istek en fazla bir kez tekrarlanır. Geçersiz oturum girişe döner. Geçici ağ hatasında saklanan değer korunur. Çevrimdışı çıkış cihazı temizler ancak sunucu oturumu süresi dolana kadar açık kalabilir.

### Yerel doğrulama

Proje kökünde README ortam ayarlarından sonra çalıştırın. Canlı kimlik testi yerel veritabanında rastgele bir test hesabı oluşturur. Jest canlı testinde yalnız SecureStore taklit edilir.

```sh
(cd backend && ./mvnw clean verify)
docker compose --env-file .env -f infra/compose.yaml up -d --build postgres backend
curl -fsS --retry 30 --retry-all-errors --retry-delay 2 http://localhost:8095/actuator/health
docker compose --env-file .env -f infra/compose.yaml exec -T postgres psql -U midnight -d midnight -c 'SELECT version, success FROM public.flyway_schema_history ORDER BY installed_rank'
curl -fsS http://localhost:8095/swagger-ui/index.html >/dev/null
curl -fsS http://localhost:8095/v3/api-docs >/dev/null
cd mobile
npm ci
npm run typecheck && npm run lint && npm test
EXPO_PUBLIC_API_URL=http://127.0.0.1:8095 npx jest --runInBand --testMatch='**/*.live.ts'
npm run ios
```

SecureStore eklendiği için eski development build’i yenileyin. Simülatörde kayıt olun, Profilim üzerinden adı ve avatarı değiştirin. Uygulamayı tamamen kapatıp açın ve güncel profilin geri geldiğini doğrulayın. Çıkış yapın, yeniden açın ve giriş ekranını kontrol edin.
