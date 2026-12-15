# HTTP sözleşmesi

Uygulama controller sınıflarına /api/v1 otomatik eklenir. Bu sürümde iş API’si bulunmaz. Kimlik doğrulama sözleşmesi TBD. Gelecekteki controller yollarında ön eki tekrarlamayın.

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
