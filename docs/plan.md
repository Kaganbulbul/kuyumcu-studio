# Kuyumcu Studio ürün planı

Yerel kuyumculara, kendi ürünlerini yönetebilecekleri ve müşterileri WhatsApp üzerinden mağazaya yönlendiren web siteleri sunmak.

## Kesin kararlar

- İlk sürüm vitrin ve WhatsApp yönlendirmesi içerir. Pilot olumlu giderse çevrimiçi satış değerlendirilir.
- Ürünleri kuyumcu kendi panelinden günceller.
- Ozan Döviz HAS ALTIN /TL satış kuru değiştiğinde mevcut vitrin fiyatı kontrol edilir. Oran %2,5’in altına inerse veya %3,5’in üstüne çıkarsa fiyat otomatik olarak güncel kurla %3 hedefe çekilir.
- İş modeli tek seferlik site satışı ve ihtiyaç halinde bakım hizmetidir.
- Kullanıcı açık zemin, soğuk gri ve petrol mavisi kullanan A tasarımını ana vitrin için seçti.

## Mevcut durum

Yerel demo, örnek vitrin, kategori filtresi, ürün detayları, katalog ve sağlık API uçlarını içeriyor. Yerel SQLite kataloğu, otomatik güncelleme komutu ve vitrinde kayıtlı demo fiyatı hazır. Kuyumcu girişi, ürün ve fotoğraf düzenleme, taslak ve yayın kontrolleri, mağaza iletişimi ve WhatsApp bağlantısı yerel demoda hazır. Mağazaya ait gerçek telefon, adres, alan adı ve ürün içerikleri pilot kurulumda girilecek. Arayüz ve sunucu aynı Next.js ve TypeScript uygulamasında.

## Pilot için önerilen kapsam

1. **Vitrin.** Ürün fotoğrafının altında satış fiyatı, onun altında WhatsApp düğmesi görünür. Hazır mesajda ürün adı ve bağlantısı bulunur. Mesajı müşteri gönderir.
2. **Kuyumcu paneli.** Yetkili kullanıcı ürün ekler, fotoğraf ve ürün bilgilerini düzenler, ürünü yayımlar veya vitrinden kaldırır. Mağaza iletişim bilgilerini günceller. Ana sayfada ürün grupları bulunur: bileklik, kolye, küpe, yüzük, alyans, set, bilezik, sarrafiye ve gram altın. Mağaza adresi Bize ulaşın bölümünde yer alır. Görsel yön lüks bir izlenim vermelidir.
3. **Fiyat kontrolü.** Sistem kur değişikliğinde güncel baz fiyatı hesaplar ve yayındaki fiyatı iki eşiğe göre kontrol eder. Yeni fiyat otomatik yayımlanır. Kur, eski ve yeni fiyat ve tetikleme nedeni değişiklik kaydına yazılır (öneri).
4. **Pilot değerlendirmesi.** Kuyumcunun ürününü kendi başına yayımlayabilmesini ve WhatsApp bağlantısının doğru ürünü ve mağazayı açmasını test ederiz. WhatsApp tıklamaları ilgi göstergesi olarak kullanılabilir. Mesaj sayısını ve satışa dönüşen görüşmeleri mağaza geri bildirimiyle değerlendiririz.

## Milyem ve kur hesabı

Kaynak, kullanıcının paylaştığı el yazısı not ve iki eşikli güncelleme açıklamasıdır. Örnek kur 6.100 TL/gramdır. 300 milyem ürünün ayar katsayısına 0,300 olarak eklenir. %3 hedef ise nottaki “has fiyatından %3 eklesin” ifadesine göre has kura uygulanan ayrı bir artıştır.

- Baz fiyat = gram × (ayar milyemi + ek ürün milyemi) ÷ 1.000 × güncel ham has altın kuru.
- Hedef vitrin fiyatı = baz fiyat × 1,03.
- Mevcut fiyatın güncel baza göre farkı = (yayındaki vitrin fiyatı ÷ güncel baz fiyat − 1) × 100. Yüzdenin paydası baz fiyattır. Bu yorum, kurun üzerine %3 eklenmesiyle aynı sonucu verir.
- Fark %2,5’in altında veya %3,5’in üstündeyse hedef vitrin fiyatı hesaplanıp yayımlanır. %2,5 ve %3,5 dahil aralıkta yayındaki fiyat korunur.

| Ürün örneği | Baz fiyat | %3 hedef fiyat, iki ondalıkla gösterim |
|---|---:|---:|
| 22 ayar, 7 g, 916 + 300 milyem | 51.923,20 TL | 53.480,90 TL |
| 14 ayar, 5 g, 585 + 300 milyem | 26.992,50 TL | 27.802,28 TL |

22 ayar örneğinde 6.100 TL kurla belirlenen fiyat üzerinden, kur 6.200 TL’ye çıkarsa fark yaklaşık %1,34 olur ve hedef fiyat 54.357,63 TL’ye çıkar. Kur bunun yerine 6.000 TL’ye düşerse fark yaklaşık %4,72 olur ve hedef fiyat 52.604,16 TL’ye düşer. Her iki senaryo aynı başlangıç fiyatından bağımsız hesaplanır.

### Entegrasyondan önce açık kalanlar

- Kullanıcının verdiği [Ozan Döviz altın sayfası](https://www.ozandoviz.com/caltin.php), tabloyu `goldpagedataredis.php` adresine yaptığı POST isteğinden dolduruyor. Tek deneme isteğinde JSON verisinde `ALTIN` anahtarlı `HAS ALTIN /TL` satırı ve `alis`, `satis` alanları doğrulandı. `995 HAS` ayrı bir satır. Bu, sitenin kullandığı veri adresidir. Resmî API sözleşmesi ve üretimde düzenli kullanım koşulları doğrulanmadı.
- Kontrol sıklığı açık. Kuyumcu, HAS ALTIN /TL satırındaki Satış sütununu seçti.
- Nihai fiyat yuvarlama kuralı ve sarrafiye ile gram altın ürünlerine aynı formülün uygulanıp uygulanmayacağı.
- Kur alınamadığında son geçerli vitrin fiyatı korunuyor ve son başarısız okuma panelde gösteriliyor.

Kur okuma ve iki eşikli hesap kodu hazır. Geliştirici `node --experimental-strip-types scripts/has-altin-kontrol.mts` ile tek kur isteği yapıp örnek fiyatı hesaplayabilir. Hesapta geçici yuvarlama en yakın kuruşa, yarım kuruşta yukarıdır. Güncelleme komutu başarılı kur gözlemlerini katalogda saklar ve eşik dışındaki demo fiyatlarını vitrinin okuduğu veritabanına yazar. İstenirse komuta kontrol aralığı verilebilir. Üretim kontrol sıklığı ve çalıştırma ortamı açık.

## Mimari ve teslim önerisi

İlk müşteride aynı kod tabanından mağaza başına ayrı kurulum ve ayrı veri alanı değerlendirilir. Bu yaklaşım, müşterilerin alan adı, marka ve verilerini bağımsız teslim etmeye uygun bir başlangıç olabilir. Birden fazla mağazayı tek panelden yönetme ihtiyacı oluşursa ortak yönetim seçeneği yeniden değerlendirilir. Barındırma, alan adı ve hesap sahipliği ile bakım kapsamı ilk teslimden önce belirlenir.

İş sırası vitrin ve WhatsApp akışı, giriş ve katalog paneli, örnek ürünle fiyat kuralı, pilot doğrulaması şeklindedir. İlk müşteri görüşmesinde marka, fotoğraflar, ürün alanları ve mağazanın WhatsApp numarası da alınır.
