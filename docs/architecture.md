# Sistem mimarisi

Expo Router → Axios → tek Spring Boot uygulaması → PostgreSQL

Backend tek süreç ve tek dağıtım birimi olan modüler monolittir. Her özellik kendi verisinden sorumludur. Özellikler arası erişim servis sözleşmesi üzerinden yapılır. Controller, service, repository, entity, dto ve mapper paketleri ihtiyaç oldukça ilgili özelliğin altında açılır. Ortak HTTP, güvenlik ve hata kodu common altında kalır.

Mobilde app yalnız yönlendirme ve geçici durum ekranını taşır. src/features işlevleri, src/services bağlantıları ve src/shared tekrar kullanılan parçaları içerir.

Gelecek modların kuralları game altında mod bazında ayrılacak. Ortak mod arayüzü TBD. Planlanan oyun olayları STOMP/WebSocket, ses medyası LiveKit/WebRTC üzerinden taşınacak. Bu sürümde broker, socket rotası, ses bağlantısı ve token yoktur. Dağıtım hedefi TBD.
