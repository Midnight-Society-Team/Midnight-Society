# Ekip geliştirme rehberi

Kurulum ve komutlar [README](../README.md) içindedir.

1. Bir issue seçin, etkilenecek modülü ve diğer ekiplere bağımlılıkları belirtin.
2. main üzerinden feature/MS-XX-short-description veya fix/MS-XX-short-description açın.
3. Paylaşılan bir API değişiyorsa önce [sözleşmeyi](api-contract.md) güncelleyin. Yeni mimari kararlar için adr altına gerekçe ve sonuçları yazın.
4. Migration numarasını ekip içinde koordine edin. Uygulanmış SQL dosyasını değiştirmeyin.
5. İlgili testleri çalıştırın. PR içinde issue, yapılan değişiklik, sonuçlar, kısıtlar ve gerekiyorsa ekran görüntüsü paylaşın. CI sonucunu kontrol edin. Zorunlu onay sayısı TBD.
