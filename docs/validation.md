# Doğrulama — 30 Kasım 2026
- npm kurulumu tamamlandı; kurulum anındaki audit 0 açık bildirdi.
- npm run build başarılı; derleme içindeki TypeScript kontrolü başarılı.
- Yerel HTTP: / ve /urun/ince-halka 200; /urun/bilinmeyen 404.
- /api/health ve /api/products 200; katalog yanıtında 4 demo ürün doğrulandı.
- İlk derlemede CSS import yolu ve dinamik ürün parametrelerinin prerender sorunu bulundu, düzeltildi ve son derleme geçti.
- Tarayıcı erişim sunucusu kullanılamadı: görsel, mobil ve tıklama testleri yapılmadı. Kategori filtresi tarayıcıda doğrulanmadı.
- Veritabanı, ödeme, gerçek müşteri ve yayın testi kapsam dışı; bu bir yerel başlangıçtır.
- Geliştirme sunucusu 127.0.0.1:3100 üzerinde başlatıldı. Oturum sona ererse README komutuyla yeniden başlatılabilir.

## Kalıcı katalog ve kur güncellemesi

- Üretim derlemesi ve TypeScript başarılı.
- Ayrı test veritabanında ilk fiyat, aralıkta fiyatı koruma, artış, düşüş, eski ve tekrar eden kur, fiyat geçmişi ve hata halinde işlemin geri alınması doğrulandı.
- Üretim sunucusunda üç kur senaryosu için ana sayfa, ürün detayı ve katalog API aynı kayıtlı fiyatı verdi. Bilinmeyen ürün 404 döndü.
- Ozan Döviz Has Altın Satış verisi bir kez okunarak yerel katalogdaki iki demo ürününün fiyatı kaydedildi. Test kurları ayrı dosyaya yazıldı.
- Sürekli kur takibi üretimde etkinleştirilmedi. Görsel tarayıcı testi yapılmadı.

## Kuyumcu paneli, WhatsApp ve periyodik kur

- Son üretim derlemesi ve TypeScript kontrolü başarılı.
- Ayrı test veritabanında giriş, yanlış parola, oturumsuz yazma engeli, çıkış sonrası oturum iptali, ürün ve fotoğraf ekleme, taslak gizliliği, yayın, yayından kaldırma ve eski form çakışması doğrulandı.
- Ürün paneldeki fiyat girdilerinden fiyatlandı. Test numarasıyla üretilen WhatsApp bağlantısının ürün adını ve adresini taşıdığı doğrulandı. Mesaj gönderilmedi.
- Periyodik süreç simüle edilen kur artışı ve HTTP 503 ile denendi. Başarısız okumada kayıtlı fiyat korundu, sonraki başarılı okumada fiyat güncellendi.
- Yerel demoda 300 saniyelik kontrol süreci başlatıldı ve ilk Ozan Döviz okuması başarılı oldu. Aralık demo tercihidir. Üretim kontrol sıklığı ve veri kullanım koşulları halen açık.
- Tarayıcı erişim aracı kullanılamadı. Görsel ve dar ekran testi yapılmadı.

## Panel yenileme döngüsü ve teslim kontrolü

- Geliştirme sunucusu kayıtlarında art arda panel istekleri ve derleme bildirimleri görüldü. 3100 adresi durdurulan geliştirme sunucusundan üretim derlemesini kullanan yerel önizlemeye taşındı. Panel parolası yerel sunucu açılırken yüklenir.
- ESLint, üretim derlemesi ve TypeScript kontrolü başarılı.
- npm run test:panel ayrı veritabanında giriş, yetki, ürün ve fotoğraf, taslak ve yayın, WhatsApp ve çıkışı doğruladı. Kur değişimi ve başarısız okuma sonrasında beş oturumlu panel isteğinde form işlemi aynı kaldı, HMR istemci kodu görülmedi ve düzenleme kaydedildi.
- Katalog ve periyodik kur senaryoları, kur kesintisinden sonra toparlanma dahil yeniden geçti.
- 3100 teslim adresinde yerel parola ve gerçek demo kataloğuyla on ardışık oturumlu HTTP isteği, form kararlılığı ve çıkış doğrulandı. Tarayıcı erişim aracı kullanılamadı.

## Petrol mavisi vitrin

- Üretim derlemesi, TypeScript ve ESLint başarılı.
- Panelden test ürünü ve fotoğraf yayımlandı. Ürün, test kataloğunda kategori filtresiyle ve Türkçe aramayla bulundu. Boş sonuç ve geçersiz kategori doğrulandı.
- Aynı testte ürünün kayıtlı demo fiyatı, mağaza adresi ve WhatsApp bağlantısındaki mağaza numarası ile ürün adresi doğrulandı. Mesaj gönderilmedi.
- 3100 adresinde ana sayfa, sekiz optimize görsel, ürün detayı, panel ve iki tasarım önizlemesi yanıt verdi. Bilinmeyen ürün 404 döndü.
- Açık zemin üzerinde petrol mavisi, soğuk gri ve metin rengi için hesaplanan kontrast oranları sırasıyla 9,76:1, 10,34:1 ve 7,17:1. Tarayıcı aracı erişilemediği için görsel ve dar ekran kontrolü yapılmadı.

## Ayar ve gram, kaynak gizliliği ve dokuz kategori — 1 Aralık 2026

- ESLint, TypeScript, üretim derlemesi ve `npm run test:panel` başarılı. Test, sayfalarda ve API'de kur kaynağı adının, API'de ek milyemin bulunmadığını doğrular.
- Başsız Chrome'da ana sayfa, alyans detayı ve Pages demosu 1440×900, 1024×768, 768×1024, 390×844, 320×640 ve 844×390 boyutlarında açıldı. Yatay taşma, kırık görsel ve kur kaynağı adı yok. Dokuz kartta ayar, gram ve fiyat var. Kategori filtreleri birer ürün gösterdi.
- Fiziksel telefon ve Safari denenmedi.

## Açılış hızı — 1 Aralık 2026

Başsız Chrome, beş ölçümün ortancası. Mobil: 1,6 Mbps, 150 ms gecikme, 4 kat yavaş işlemci. Pages sürümleri aynı yerel sunucuda karşılaştırıldı. Mobil değerler:

| Ölçüm | Önce | Sonra |
|---|---:|---:|
| Pages, ilk görüntü | 436 ms | 240 ms |
| Pages, ana görsel (LCP) | 1552 ms | 556 ms |
| Pages, indirilen veri | 234 KB | 65 KB |
| Uygulama, ilk görüntü | 464 ms | 256 ms |
| Uygulama, tıklamadan ürün başlığına | 198 ms | 23 ms |
| Uygulama, tıklamadan ürün fotoğrafına | 432 ms | 269 ms |

Uygulama `inlineCss` ve `staleTimes` deneysel Next.js ayarlarını kullanır. Önceden yüklenen ürün sayfası en fazla 30 saniye önceki fiyatı gösterebilir. Gerçek sunucu ve telefon ölçümü yapılmadı.

## Menü, arama, fotoğraf öncelikli ürün sayfası ve KVKK — 1 Aralık 2026

- TypeScript, ESLint, üretim derlemesi ve `npm run test:panel` başarılı. Test, mağaza bilgileri kayıtlıyken menüde oluşan sunucu hatasını yakaladı, hata düzeltildi.
- Uygulama ve Pages demosu başsız Chrome'da 1440×900, 768×1024, 390×844, 320×640 ve 844×390 boyutlarında denendi: menüden kategori seçme, Türkçe karaktersiz arama, aramadan ürüne geçiş, fotoğraftan açıklamaya kayma, KVKK sayfası. Yatay taşma, kırık görsel ve konsol hatası yok. Escape menüyü kapatıyor (uygulama).
- Fiziksel telefon, Safari ve ekran okuyucu denenmedi. KVKK metni hukukçu incelemesinden geçmedi.
