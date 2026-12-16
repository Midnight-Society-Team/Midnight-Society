# Midnight Society · MS-01

Dört kişilik ekibin ücretsiz 2D çok oyunculu mobil oyun projesi. İlk mod Vampire Village, 6–12 kişilik gizli rol oyunu olarak planlanıyor. Reklam, ödeme, üyelik ve mağaza yoktur. Bu sürüm kayıt, giriş ve profil yönetimini içerir. [MS-02 sözleşmesi ve testler](docs/api-contract.md).

## Mimari ve sürümler

Expo istemcisi tek bir modüler Spring Boot uygulamasına HTTP ile bağlanır. PostgreSQL kalıcı veriyi tutar. STOMP/WebSocket oyun olayları ve LiveKit/WebRTC ses iletişimi sonraki işlerde bağlanacak.

| Alan | Sürümler |
| --- | --- |
| Backend | JDK 21, Maven 3.9.11, Wrapper 3.3.4, [Spring Boot 4.1.3](https://spring.io/blog/2026/11/20/spring-boot-4-1-3-available-now/), [springdoc 3.1.0](https://springdoc.org/#what-is-the-compatibility-matrix-of-springdoc-openapi-with-spring-boot) |
| Yönetilen bağımlılıklar | Spring MVC, Security, Data JPA, Validation, WebSocket, Actuator, Flyway, JDBC sürücüsü ve Mockito sürümleri Boot 4.1.3 BOM ile belirlenir. `./mvnw dependency:tree` ile listeleyin. |
| Servisler | PostgreSQL 17 Alpine, LiveKit Server 1.9.9, Docker Engine ve Compose v2 (yerel CLI 2.40.3) |
| Mobil | Node 22.19.0, npm 10.9.3, Expo 58.1.3, Router 58.1.0, dev-client 58.0.23, React Native 0.88.2, React 19.3.0, TypeScript 6.0.3 strict, Axios 1.14.0 |
| Kalite | JUnit Jupiter 5.14.2, Testcontainers 2.0.5, Jest 30.5.2, ESLint 9.39.5, Prettier 3.10.2 |

- `backend/` Java modülleri, profiller, migration, Dockerfile ve Wrapper
- `mobile/app/` Expo Router, `mobile/src/` özellikler ve ortak servisler
- `infra/compose.yaml` yerel servisler, `infra/deployment/` gelecekteki dağıtım ayarları
- `docs/` [mimari](docs/architecture.md), [API](docs/api-contract.md), [kurallar](docs/game-rules.md), [geliştirme](docs/development-guide.md), [test planı](docs/test-plan.md) ve adr
- `.github/` CI, issue ve PR şablonları

## Ön koşullar

Git, internet erişimi, [Temurin JDK 21](https://adoptium.net/temurin/releases/?version=21), [Node.js 22.19.0](https://nodejs.org/dist/v22.19.0/) ve [Docker](https://docs.docker.com/get-started/get-docker/) kurun. Maven ayrıca gerekmez. Yalnız Compose ile backend çalıştırıyorsanız host JDK gerekmiyor.

- macOS üzerinde işlemcinize uygun JDK ve Node .pkg paketlerini, Docker Desktop .dmg dosyasını kurun. Docker Desktop'ı açın. Gerekirse `export JAVA_HOME=$(/usr/libexec/java_home -v 21)` çalıştırın.
- Windows üzerinde JDK .msi kurulumunda JAVA_HOME ve PATH seçeneklerini açın. Node .msi ve Docker Desktop'ı WSL 2 desteğiyle kurun. Linux container modunu kullanın. Yeni PowerShell açın. Aşağıda cp -n yerine (hedef dosya yoksa) Copy-Item, ./mvnw yerine .\\mvnw.cmd, curl yerine curl.exe kullanabilirsiniz.
- Linux üzerinde dağıtımınızın OpenJDK 21 JDK paketini, Docker Engine ve Compose eklentisini kurun. Ubuntu örneği `sudo apt install openjdk-21-jdk`. [Docker kurulumunu](https://docs.docker.com/engine/install/) dağıtımınıza göre tamamlayın. Node sürüm yöneticisi varsa `nvm install 22.19.0` ve `nvm use 22.19.0` çalıştırın.
- Android için [Android Studio](https://developer.android.com/studio), SDK Platform, Build Tools, Platform Tools ve emülatör kurun. ANDROID_HOME değerini SDK dizinine ayarlayın. platform-tools dizinini PATH'e ekleyin. Windows'ta cihaz ve Metro işlemlerini aynı ortamdan yürütün.

```sh
java -version
node -v
npm -v
docker version
docker compose version
```

## Yerel ayarlar

Komutlar aksi belirtilmedikçe proje kökünden çalışır. İlk kurulumda örnekleri kopyalayın. Mevcut .env dosyanız varsa üzerine yazmayın.

```sh
cp -n .env.example .env
cp -n backend/.env.example backend/.env
cp -n mobile/.env.example mobile/.env
```

Kök .env Compose için, backend/.env yalnız yerel Java süreci için, mobile/.env Expo içindir. DB_PASSWORD örnek değerini iki sunucu dosyasında aynı yerel değerle değiştirin. DB_USER ve DB_URL PostgreSQL bağlantısını belirler. Compose içinde sunucu adı postgres, host üzerinden localhost olur. Kök .env içindeki EXPO_PUBLIC değerleri mobil dosyaya otomatik aktarılmaz.

Compose dış portları kök .env içindeki POSTGRES_HOST_PORT=5438 ve BACKEND_HOST_PORT=8095 ile değişir. Container içindeki PostgreSQL 5432 ve Spring Boot 8080 portlarında kalır. Host üzerinden Java çalıştırırken backend/.env içinde DB_URL bağlantı portunu ve SERVER_PORT değerini eşleştirin. Mobil uygulamada mobile/.env içindeki EXPO_PUBLIC_API_URL_IOS ve EXPO_PUBLIC_API_URL_ANDROID adreslerinin portlarını da eşleştirin. EXPO_PUBLIC_API_URL doluysa iki platform için önceliklidir. Eski .env dosyalarında bu değeri boşaltın ve platform adreslerini örnekten alın.

Local için JWT_SECRET boşsa her açılışta geçici anahtar üretilir. Prod için en az 32 rastgele baytlık bir JWT_SECRET sağlayın. LIVEKIT_API_KEY ve LIVEKIT_API_SECRET boş kalabilir. LIVEKIT_URL sunucunun bağlantı adresidir. Mobil pakette yalnız EXPO_PUBLIC_API_URL ve EXPO_PUBLIC_LIVEKIT_URL gibi herkese açık adresler bulunabilir. URL sonuna /api/v1 eklemeyin. Health bu ön ekin dışındadır.

## Docker ile çalıştırma

```sh
docker compose --env-file .env -f infra/compose.yaml config -q
docker compose --env-file .env -f infra/compose.yaml up -d --build
docker compose --env-file .env -f infra/compose.yaml ps
docker compose --env-file .env -f infra/compose.yaml logs -f backend
```

Container başladıktan sonra uygulamanın hazır olması zaman alabilir. Log izlemeyi Ctrl+C ile kapatın. [Health](http://localhost:8095/actuator/health) UP dönmeli. [Swagger UI](http://localhost:8095/swagger-ui/index.html) ve [OpenAPI JSON](http://localhost:8095/v3/api-docs) yalnız local profilinde açılır. Swagger’da kimlik ve profil işlemleri görünür.

```sh
curl -fsS --retry 30 --retry-delay 2 --retry-all-errors http://localhost:8095/actuator/health
curl -fsS http://localhost:8095/v3/api-docs
curl -fsS http://localhost:8095/swagger-ui/index.html
curl -i http://localhost:8095/api/v1/private
docker compose --env-file .env -f infra/compose.yaml exec postgres psql -U midnight -d midnight -c "SELECT version, success FROM public.flyway_schema_history;"
docker compose --env-file .env -f infra/compose.yaml --profile voice down
```

Son HTTP isteği 401 dönmeli. DB_USER değiştiyse psql kullanıcı adını güncelleyin. Flyway ilk açılışta public içinde geçmiş tablosunu ve V1 ile midnight şemasını, V2 ile kimlik tablolarını oluşturur. Hibernate yalnız validate çalıştırır. Gelecek migration dosyaları backend/src/main/resources/db/migration/V3__aciklama.sql biçiminde olmalı. down kalıcı pgdata birimini korur. -v eklemek verileri siler.

## Backend'i IDE veya terminalden çalıştırma

Compose backend'i açıksa önce yukarıdaki down komutunu çalıştırın. Yalnız PostgreSQL başlatın.

```sh
docker compose --env-file .env -f infra/compose.yaml up -d --wait postgres
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

PowerShell'de ` .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"` kullanın. IDE çalışma dizini backend, profil local olmalı. Varsayılan profil prod, bağlantı bilgileri ortamdan sağlanır. Testler kendi geçici veritabanını kullanır. Prod ile local profillerini birleştirmeyin. Profil yolları Bearer JWT gerektirir.

## iOS development build

macOS, Xcode, iOS Simulator runtime ve CocoaPods gereklidir. Xcode Settings → Components altında bir iOS runtime kurun. Çalışan Compose backend varsa ikinci backend süreci açmayın.

```sh
cd mobile
npm ci
open -a Simulator
xcrun simctl list devices available
npm run ios
```

İlk açılışta gerekirse Simulator menüsünden bir iPhone seçin. Sonraki oturumlarda `npm start` ve i tuşunu kullanın. Kayıt veya giriş sonrası menüde bağlantıyı kontrol edin. Simülatörde Safari üzerinden http://localhost:8095/actuator/health adresini de sınayın.

Expo SDK 58 ve expo-modules-jsi 58.0.24 için [Expo #52754](https://github.com/expo/expo/issues/52754) düzeltmesi npm postinstall sırasında scripts/patch-expo-jsi.cjs ile uygulanır. Script yalnız beklenen kaynak dosyasını değiştirir. `--ignore-scripts` kullanıldıysa `npm run postinstall` çalıştırın. Sürüm değişirse resmî düzeltmeyi kontrol edip yamayı yeniden değerlendirin. Swift güvenlik kontrolleri açık kalır.

## Android ve mobil geliştirme

Android Studio Device Manager üzerinden emülatörü açın veya USB hata ayıklaması açık telefonu bağlayın. `adb devices` çıktısını kontrol edin. Yeni terminalde proje kökünden çalıştırın.

```sh
cd mobile
npm ci
npm run android
```

İlk komutlardan sonra Gradle yerel development build oluşturur, cihaza yükler ve Metro'yu başlatır. Sonraki oturumlarda `npm start` çalıştırın ve Android için a tuşuna basın. Native bağımlılıklar değiştiğinde yeniden derleyin. iOS için macOS, Xcode ve CocoaPods ile `npx expo run:ios` kullanın. Ücretli bulut derlemesi gerekmez.

- Android emülatöründe örnek adres http://10.0.2.2:8095, iOS simülatöründe http://localhost:8095 kullanılır.
- Android USB için `adb reverse tcp:8095 tcp:8095` çalıştırıp mobile/.env içinde EXPO_PUBLIC_API_URL=http://127.0.0.1:8095 ayarlayın.
- Gerçek cihazda Wi-Fi için güvenilir aynı ağa bağlanın. Kök .env içine BACKEND_BIND=0.0.0.0 ekleyip Compose up komutunu tekrarlayın. Bilgisayarın LAN IP adresini ipconfig, ip addr veya macOS Ağ ayarlarından bulun. Örneğin EXPO_PUBLIC_API_URL=http://192.168.1.20:8095 kullanın. Güvenlik duvarında yalnız özel ağda 8095 ve Metro erişimine izin verin. Telefon tarayıcısından /actuator/health yolunu deneyin. İşiniz bitince BACKEND_BIND satırını kaldırıp servisi yeniden oluşturun.
- Adres değişince Metro'yu `npm start -- --clear` ile yeniden başlatın. Girişten sonra bağlantı düğmesine dokunun. Backend'i durdurup tekrar deneyin. Ardından servisi açıp tekrar deneyin.

### LiveKit

```sh
docker compose --env-file .env -f infra/compose.yaml --profile voice up -d livekit
curl -fsS --retry 10 --retry-all-errors http://127.0.0.1:7880/
```

Geliştirme sunucusu --dev ile çalışır. Portlar host üzerinde loopback ile sınırlıdır. Gerçek anahtar kullanmayın. [LiveKit Expo rehberine](https://docs.livekit.io/transport/sdk-platforms/expo/) göre **Expo Go native LiveKit SDK için yeterli değildir**. expo-dev-client kuruludur. Ses SDK'sı ve WebRTC henüz bağımlılık listesinde yoktur. Expo 58 ile native sürüm doğrulaması TBD. İlgili issue sırasında aşağıdaki paketleri uyumlu sürümleri kontrol ederek ekleyin.

```sh
npm install @livekit/react-native @livekit/react-native-expo-plugin @livekit/react-native-webrtc @config-plugins/react-native-webrtc livekit-client
```

Bu komut mobile içinde çalıştırılır. Paketler eklendikten sonra mobile/.env içinde ENABLE_LIVEKIT_NATIVE=1 ile app.config.js eklentilerini açın. `npx expo config --type prebuild` ile denetleyip development build'i yenileyin. Bu adımlar kimlik ekranları için gerekli değildir.

## Test ve ekip akışı

```sh
cd backend
./mvnw compile
./mvnw test
./mvnw verify
cd ../mobile
npm run lint
npm run typecheck
npm test
npx expo config --type public
npx expo install --check
npx expo export --platform android
```

Backend çalışırken bilgisayardan gerçek Axios isteği için mobile dizininde aşağıdaki komutu çalıştırın. Jest burada Expo .env dosyasını yüklemez. Adres yalnız test süreci için verilir.

```sh
EXPO_PUBLIC_API_URL=http://127.0.0.1:8095 npm run test:health
```

PowerShell için `cmd /c "set EXPO_PUBLIC_API_URL=http://127.0.0.1:8095&& npm run test:health"` kullanın. Bu kontrol cihaz ile bilgisayar arasındaki ağı sınamaz.

verify için Docker açık olmalıdır. Varsayılan Jest servis testleri ağ yanıtlarını taklit eder. Android export JavaScript paketini üretir. Cihaz testi ayrıca yapılır. PR ve main push işlemlerinde CI çalışır. Branch biçimi feature/MS-XX-short-description veya fix/MS-XX-short-description olmalıdır. PR şablonuna issue, test kanıtı ve varsa ekran görüntüsü ekleyin.

## Sorun giderme

| Belirti | Kontrol |
| --- | --- |
| Maven bağımlılık indiremiyor | Maven Central DNS, proxy, JAVA_HOME ve ~/.m2 yazma yetkisini kontrol edin. |
| mvnw permission denied | macOS/Linux üzerinde chmod +x backend/mvnw çalıştırın. |
| Docker socket erişilemiyor | Docker Desktop veya Engine çalışıyor mu, docker info sunucu bölümü okunabiliyor mu kontrol edin. |
| 5438 veya 8095 dolu | Yerel PostgreSQL ya da ikinci backend sürecini kontrol edin. |
| PostgreSQL parola hatası | Kalıcı birim ilk parolayı tutar. Mevcut bilgilerle bağlanın. |
| Swagger 401 | Yalnız local profilini etkinleştirin. |
| Telefonda bağlantı hatası | Host IP, USB reverse, güvenlik duvarı, bind ve Metro önbelleğini kontrol edin. |
| Native modül bulunamadı | Expo Go yerine dev-client açın ve Android derlemesini yenileyin. |
