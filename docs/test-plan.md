# MS-01 doğrulama planı

| Kontrol | Beklenen sonuç |
| --- | --- |
| Maven test | Bozuk gövde için 400, benzersiz hata kimliği ve zaman |
| Maven verify | Testcontainers PostgreSQL 17 üzerinde V1 başarılı, midnight şeması var, üç profilde health UP, korumalı GET 401, Swagger yalnız local |
| Compose | PostgreSQL healthy olduktan sonra backend başlar. down ve up sonrasında Flyway geçmişi korunur |
| Mobile Jest | UP, DOWN, ağ kesintisi ve HTTP 503 ayırt edilir |
| Android development build | Uygulama açılır, backend kapatılınca yeniden denemede hata ve açılınca Bağlı görünür |
| Voice profili | Varsayılan başlatmada LiveKit yoktur. Profil açıldığında servis çalışır |

Cihaz matrisi ve iOS imzalama süreci TBD. Paket üretmek, gerçek cihaz testinden ayrı bir kontroldür.

## MS-01 kabul durumu · 16 Aralık 2026

| Kriter | Durum | Kanıt veya kalan adım |
| --- | --- | --- |
| Monorepo, modüler yapı, kurulum belgeleri | PASS | Klasörler, README ve ortam örnekleri mevcut |
| Spring Boot, Docker PostgreSQL, Flyway, health UP | PASS | Ekip tarafından 8095 üzerinden bildirildi. Bu oturumdan tekrar erişilemedi |
| Compose portları ve LiveKit profili | PASS | Varsayılan dış portlar 5438 ve 8095. Voice profili config kontrolü |
| CI dosyaları | PASS | Portlar güncellendi. GitHub üzerinde çalıştırılmadı |
| Secret kontrolleri | PASS | Kaynaklarda bilinen anahtar kalıpları tarandı |
| ExpoModulesJSI Swift derlemesi | PASS | Xcode 26.0.1, Swift 6.2, arm64 iOS simülatörü. Orijinal kaynak 946:36 hatası verdi. Yamalı modül derlendi |
| npm ci ile kalıcı düzeltme | PASS | Temiz kurulum ve ikinci postinstall aynı dosyayı üretti |
| Mobil lint, TypeScript, Jest ve platform paketleri | PASS | 4 birim testi geçti. iOS localhost:8095, Android 10.0.2.2:8095 |
| Backend birim testi | PASS | Maven test 1/1 |
| Maven verify, Swagger ve OpenAPI | BLOCKED | Docker erişimi ve localhost bağlantısı gerekli |
| iOS development build ve uygulama açılışı | BLOCKED | CoreSimulator bağlantısı ve Xcode workspace açılışı doğrulanmalı |
| Mobil istemci ile gerçek health kontrolü | FAIL | Node üzerinden bağlantı kurulamadı. Simülatörde test bekliyor |

Kapatma için README'deki iOS adımlarını tamamlayın. Simülatörde Bağlı durumunu, gerçek Axios testini, Swagger erişimini ve Maven verify sonucunu kaydedin.
