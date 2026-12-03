# Kuyumcu Studio ürün planı

Yerel kuyumculara, kendi ürünlerini yönetebilecekleri ve müşterileri WhatsApp üzerinden mağazaya yönlendiren web siteleri sunmak.

## Kesin kararlar

- İlk sürüm vitrin ve WhatsApp yönlendirmesi içerir. Pilot olumlu giderse çevrimiçi satış değerlendirilir.
- Ürünleri kuyumcu kendi panelinden günceller.
- Vitrin fiyatı 10 dakikada bir, eşik beklenmeden Ozan Döviz HAS ALTIN /TL satış kuruyla %3 hedefe çekilir. Böylece fiyat hedefe yalnızca eşiğin dip noktasından dönmez.
- Kur 10 dakikadan sık okunursa aradaki okumalarda oran %2,5’in altına iner veya %3,5’in üstüne çıkarsa fiyat hemen %3 hedefe çekilir.
- İş modeli tek seferlik site satışı ve ihtiyaç halinde bakım hizmetidir.
- Vitrinde panelden yönetilen kampanya şeridi, çok satanlar bölümü, üstüne gelince değişen ürün kareleri ve sağ altta WhatsApp düğmesi bulunur.
- Müşteri demosu parola korumalı yayımlanır.
- Sohbet ürün talebi için ad alır, WhatsApp mesajını mağaza numarasına hazırlar ve talebi panele kaydeder.
- İlk mağaza Altınyuva Kuyumculuk & Mücevherat. Vitrin renkleri mağaza içinden alındı: antrasit üst şerit ve koyu bölümler, pirinç-altın vurgular, açık mermer zemin. Önceki petrol mavisi A tasarımının yerini aldı. Yazı tipleri ui-ux-pro-max önerisiyle başlıkta Cormorant, metinde Montserrat. Boş aramada kategori önerileri gösterilir.
- Menüde en üstte tam sayfa yenileyen “Ana Sayfa”, kategoriler (“Tümü” ilk), slogan, Google Haritalar bağlantılı konum, iletişim ve “Bizi takip edin” başlıklı Instagram hesabı bulunur. Tarihçe bölümü kaldırıldı.
- Arama Enter ile tüm eşleşen ürünleri listeler. Kategori adı aranırsa o kategori açılır.
- Kuyumcu kategorileri panelden ekler ve siler. İçinde ürün olan kategori silinemez.

## Mevcut durum

Yerel demo, örnek vitrin, kategori filtresi, ürün detayları, katalog ve sağlık API uçlarını içeriyor. Yerel SQLite kataloğu, otomatik güncelleme komutu ve vitrinde kayıtlı demo fiyatı hazır. Kuyumcu girişi, ürün ve fotoğraf düzenleme, taslak ve yayın kontrolleri, mağaza iletişimi ve WhatsApp bağlantısı yerel demoda hazır. Mağazaya ait gerçek telefon, adres, alan adı ve ürün içerikleri pilot kurulumda girilecek. Arayüz ve sunucu aynı Next.js ve TypeScript uygulamasında.

## Pilot için önerilen kapsam

1. **Vitrin.** Ürün fotoğrafının altında satış fiyatı, onun altında WhatsApp düğmesi görünür. Hazır mesajda ürün adı ve bağlantısı bulunur. Mesajı müşteri gönderir.
2. **Kuyumcu paneli.** Yetkili kullanıcı ürün ekler, fotoğraf ve ürün bilgilerini düzenler, ürünü yayımlar veya vitrinden kaldırır. Mağaza iletişim bilgilerini günceller. Ana sayfada ürün grupları bulunur: gram altın, sarrafiye grubu, bilezik, bileklik, kelepçe, küpe, kolye, yüzük ve setler. Alyanslar yüzük grubundadır. Mağaza adresi Bize ulaşın bölümünde yer alır. Görsel yön lüks bir izlenim vermelidir.
3. **Fiyat kontrolü.** Sistem kur değişikliğinde güncel baz fiyatı hesaplar ve yayındaki fiyatı iki eşiğe göre kontrol eder. Yeni fiyat otomatik yayımlanır. Kur, eski ve yeni fiyat ve tetikleme nedeni değişiklik kaydına yazılır (öneri).
4. **Pilot değerlendirmesi.** Kuyumcunun ürününü kendi başına yayımlayabilmesini ve WhatsApp bağlantısının doğru ürünü ve mağazayı açmasını test ederiz. WhatsApp tıklamaları ilgi göstergesi olarak kullanılabilir. Mesaj sayısını ve satışa dönüşen görüşmeleri mağaza geri bildirimiyle değerlendiririz.

## Milyem ve kur hesabı

Kaynak, kullanıcının paylaştığı el yazısı not ve iki eşikli güncelleme açıklamasıdır. Örnek kur 6.100 TL/gramdır. 300 milyem ürünün ayar katsayısına 0,300 olarak eklenir. %3 hedef ise nottaki “has fiyatından %3 eklesin” ifadesine göre has kura uygulanan ayrı bir artıştır.

- Baz fiyat = gram × (ayar milyemi + ek ürün milyemi) ÷ 1.000 × güncel ham has altın kuru.
- Hedef vitrin fiyatı = baz fiyat × 1,03.
- Mevcut fiyatın güncel baza göre farkı = (yayındaki vitrin fiyatı ÷ güncel baz fiyat − 1) × 100. Yüzdenin paydası baz fiyattır. Bu yorum, kurun üzerine %3 eklenmesiyle aynı sonucu verir.
- Fark %2,5’in altında veya %3,5’in üstündeyse hedef vitrin fiyatı hesaplanıp yayımlanır. %2,5 ve %3,5 dahil aralıkta yayındaki fiyat bir sonraki 10 dakikalık yenilemeye kadar korunur.
- Gram altın ve sarrafiye grubu için %3 yerine kuyumcunun panelde (Kur ve fiyat) belirlediği kâr payı kullanılır. Varsayılan %3, izin verilen aralık %0–20'dir ve en fazla iki ondalık girilebilir. Eşik aralığı bu orana göre ±0,5 puan kayar. Oran kaydedildiğinde bu iki gruptaki fiyatlar güncel kurla hemen yeniden hesaplanır ve değişiklik kaydına "Kâr payı değişti" nedeniyle yazılır. Diğer gruplar %3'te kalır.

| Ürün örneği | Baz fiyat | %3 hedef fiyat, iki ondalıkla gösterim |
|---|---:|---:|
| 22 ayar, 7 g, 916 + 300 milyem | 51.923,20 TL | 53.480,90 TL |
| 14 ayar, 5 g, 585 + 300 milyem | 26.992,50 TL | 27.802,28 TL |

22 ayar örneğinde 6.100 TL kurla belirlenen fiyat üzerinden, kur 6.200 TL’ye çıkarsa fark yaklaşık %1,34 olur ve hedef fiyat 54.357,63 TL’ye çıkar. Kur bunun yerine 6.000 TL’ye düşerse fark yaklaşık %4,72 olur ve hedef fiyat 52.604,16 TL’ye düşer. Her iki senaryo aynı başlangıç fiyatından bağımsız hesaplanır.

### Demo katalog girdileri

Kur kaynağının adı ve ek milyem müşteriye gösterilmez. Ayar ve gram gösterilir. Gram ve ayar referansları 1 Aralık 2026'da okundu, ürün fiyatları aktarılmadı.

| Ürün | Ayar, gram | Ek milyem | Gram ve ayar referansı |
|---|---|---:|---|
| Bismark bileklik | 14 ayar, 3,20 g | 300 | [idefix](https://www.idefix.com/14-ayar-altin-bismark-bileklik-5-mm-p-5088837) |
| Yalın kelepçe | 14 ayar, 4,44 g | 300 | [Bilezikci](https://www.bilezikci.com/urun/italyan-14-ayar-altin-kelepce-bilezik) |
| Söz alyans çifti | 14 ayar, 4,78 g | 300 | [Altınbaş E0230](https://www.altinbas.com/urun/altin-klasik-bombeli-ikili-alyans-e0230) |
| Işıltı set | 14 ayar, 10,20 g | 300 | [Bilezikci](https://www.bilezikci.com/urun/telkari-14-ayar-altin-kolye-kupeli-taki-seti) |
| Açık uçlu kelepçe | 14 ayar, 5,29 g | 300 | [Bilezikci](https://www.bilezikci.com/urun/kartiyer-14-ayar-kelepce-altin-bilezik) |
| Burma bilezik | 22 ayar, 15,10 g | 300 | [Bilezikci](https://www.bilezikci.com/urun/burma-22-ayar-altin-bilezik-1510-gr) |
| Halkalı bileklik | 14 ayar, 5,00 g | 300 | [Bilezikci](https://www.bilezikci.com/urun/14-ayar-altin-favori-halkali-bileklik) |
| Top küpe | 14 ayar, 1,83 g | 300 | [Bilezikci](https://www.bilezikci.com/urun/14-ayar-altin-top-kupe-8-mm) |
| Plaka kolye | 14 ayar, 2,35 g | 300 | [Bilezikci](https://www.bilezikci.com/urun/24-cm-capli-isimlik-14-ayar-altin-plaka-kolye) |
| Şövalye yüzük | 14 ayar, 2,39 g | 300 | [Bilezikci](https://www.bilezikci.com/urun/dilimli-sovalye-model-14-ayar-altin-yuzuk) |
| Üçlü set | 14 ayar, 10,10 g | 300 | [Bilezikci](https://www.bilezikci.com/urun/kupe-yuzuk-kolyeli-14-ayar-3lu-altin-set) |
| Ziynet çeyrek, yarım, tam | 22 ayar, 1,754 / 3,508 / 7,016 g | 0 | [Hazine ve Maliye Bakanlığı](https://ms.hmb.gov.tr/uploads/sites/7/2021/05/Sorularla_Cumhuriyet_Altini.pdf) |
| Ata (birlik sikke) | 22 ayar, 7,216 g | 0 | Aynı belge |
| 5 ve 10 gram altın | 24 ayar (995) | 0 | 5 g: [idefix](https://www.idefix.com/5-gr-24-ayar-kulce-altin-p-6337716). 10 g aynı ayarla varsayıldı. |
| 1 gram altın | 24 ayar (995), 1 g | 0 | [idefix](https://www.idefix.com/1-gr-3-adet-24-ayar-kulce-altin-p-6337841) |

Düğüm (22 ayar, 9 g) ve Denge (14 ayar, 2,5 g) mevcut temsili değerlerini korur, 300 ek milyemle fiyatlanır.

### Açık kararlar: kampanya ve WhatsApp

Kampanya şimdilik yalnızca duyurudur, fiyatı değiştirmez. Talep bildirimi için Business Platform hesabı ve gönderen numara açılmadı.

### Entegrasyondan önce açık kalanlar

- Kullanıcının verdiği [Ozan Döviz altın sayfası](https://www.ozandoviz.com/caltin.php), tabloyu `goldpagedataredis.php` adresine yaptığı POST isteğinden dolduruyor. Tek deneme isteğinde JSON verisinde `ALTIN` anahtarlı `HAS ALTIN /TL` satırı ve `alis`, `satis` alanları doğrulandı. `995 HAS` ayrı bir satır. Bu, sitenin kullandığı veri adresidir. Resmî API sözleşmesi ve üretimde düzenli kullanım koşulları doğrulanmadı.
- Kontrol sıklığı 10 dakika. Kuyumcu, HAS ALTIN /TL satırındaki Satış sütununu seçti.
- Nihai fiyat yuvarlama kuralı. Kullanıcının isteğiyle demoda sarrafiye ve gram altına da aynı formül uygulanır, kâr payını kuyumcu panelden değiştirir. Bu iki gruptaki ek milyem 0 değeri varsayımdır.
- Kur alınamadığında son geçerli vitrin fiyatı korunuyor ve son başarısız okuma panelde gösteriliyor.

Kur okuma ve iki eşikli hesap kodu hazır. Geliştirici `node --experimental-strip-types scripts/has-altin-kontrol.mts` ile tek kur isteği yapıp örnek fiyatı hesaplayabilir. Hesapta geçici yuvarlama en yakın kuruşa, yarım kuruşta yukarıdır. Güncelleme komutu başarılı kur gözlemlerini katalogda saklar, 10 dakikada bir fiyatları hedefe döndürür ve vitrinin okuduğu veritabanına yazar. Üretim çalıştırma ortamı açık.

## Mimari ve teslim önerisi

İlk müşteride aynı kod tabanından mağaza başına ayrı kurulum ve ayrı veri alanı değerlendirilir. Bu yaklaşım, müşterilerin alan adı, marka ve verilerini bağımsız teslim etmeye uygun bir başlangıç olabilir. Birden fazla mağazayı tek panelden yönetme ihtiyacı oluşursa ortak yönetim seçeneği yeniden değerlendirilir. Barındırma, alan adı ve hesap sahipliği ile bakım kapsamı ilk teslimden önce belirlenir.

İş sırası vitrin ve WhatsApp akışı, giriş ve katalog paneli, örnek ürünle fiyat kuralı, pilot doğrulaması şeklindedir. İlk müşteri görüşmesinde marka, fotoğraflar, ürün alanları ve mağazanın WhatsApp numarası da alınır.

## KVKK aydınlatma metni

`/kvkk` sayfası 6698 sayılı Kanun ve Aydınlatma Tebliği'nin asgari içeriğine göre hazırlanmış taslaktır. Unvan, adres, telefon ve e-posta panelden gelir. Gerçek mağazada yayından önce yurt dışı aktarım şartı (Kanun m. 9), barındırma sağlayıcısı ve mağazanın WhatsApp dışındaki veri işleme süreçleri hukukçuyla tamamlanmalıdır. Metin: `src/lib/kvkk.ts`.
