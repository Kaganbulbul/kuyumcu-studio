# Kuyumcu Studio
Yerel kuyumculara yönelik bağımsız web projesi. Demo mağaza adı: Lâl.

## Çalıştırma
Node.js 22 ve npm ile kuruldu.
```sh
npm ci
npm run build
npm run preview
```
Yerel demo: http://localhost:3100. Önizleme, sayfaları üretim derlemesinden sunar.

Kod geliştirirken ayrı bir portta `npm run dev -- --port 3101` çalıştırılabilir.

## Kontroller
```sh
npm run lint
npm run build
npm run test:panel
```
Üretim sunucusu: `npm run start -- --hostname 127.0.0.1 --port 3100`.

## Yapı
- `src/app`: sayfalar ve `/api/health`, `/api/products` uçları.
- `src/components`: kategori filtresi ve temsili ürün çizimleri.
- `src/lib/catalog.ts`: değiştirilebilir demo marka/katalog.
- `src/app/globals.css`: renk, tipografi ve responsive düzen.
- `docs/plan.md`: karar statüleri, kapsam ve görüşme soruları.

Katalog ve fiyat geçmişi yerel SQLite dosyasında saklanır.

## Kuyumcu paneli

```sh
node --experimental-strip-types scripts/setup-panel.mts
```

Yerel önizlemede [kuyumcu panelini](http://localhost:3100/panel) aç ve `.data/panel-password` içindeki parolayı kullan. Komut mevcut parolayı korur. Parola yeni oluşturulduysa önizlemeyi yeniden başlat. Panelde ürün, fotoğraf ve fiyat girdileri düzenlenebilir, ürün taslakta tutulabilir veya yayımlanabilir. Mağaza iletişimi bölümünde WhatsApp numarasını ülke koduyla, site adresini HTTPS ile gir. Site adresi eklenirse WhatsApp mesajına ürünün bağlantısı da eklenir.

Üretim çalıştırmasında panel girişi için en az 20 karakterli `KUYUMCU_ADMIN_PASSWORD` ortam değişkeni kullanılır. Üretimde web ve kur kontrolü aynı kalıcı SQLite dosyasını kullanmalıdır.

## Demo fiyatlarını güncelleme

```sh
node --experimental-strip-types scripts/refresh-prices.mts
```

Bu komut Ozan Döviz Has Altın Satış verisini bir kez okur ve demo fiyatlarını günceller. `npm run prices` açık kaldığı sürece kuru 10 dakikada bir okur ve fiyatları tam %3 hedefe döndürür. Komuta saniye cinsinden başka bir aralık da verilebilir. 10 dakikadan sık okumalarda aradaki okumalar yalnızca eşik aşılırsa fiyatı değiştirir. Web sunucusu ve güncelleme komutu aynı dizinden çalıştığında `.data/catalog.sqlite` dosyasını paylaşır. Başka bir dosya kullanmak için iki süreçte de aynı mutlak `KUYUMCU_DB_PATH` değerini ver. Kur alınamadığında kaydedilmiş fiyat korunur. Dokuz demo ürününün tamamı hesaplanır.
 Başka projeden dosya, hesap veya secret taşınmadı. Çizimler ve marka örnektir; gerçek satış/fiyat/iletişim içermez.
Tek uygulama seçimi [Next.js kurulum dokümanını](https://nextjs.org/docs/app/getting-started/installation) temel alır. Next.js + TypeScript tanıdık kalırken ayrı servis işletme ihtiyacını erteler.


## GitHub Pages görsel demosu

```sh
node --experimental-strip-types scripts/build-pages-preview.mjs
```

Çıktı `out/pages-preview/` klasörüne yazılır. Bu demo örnek ürünleri, kategori filtresini ve ürün adını içeren WhatsApp bağlantılarını gösterir. GitHub Action, yayın sırasında yapılandırılan kur kaynağından temsili ürünlerin fiyatını hesaplar. Kaynak okunamazsa örnek fiyatlar gösterilir. Vitrin ürünlerin temsili ayar ve gram bilgisini gösterir. Kaynak adı ve ham kur, yayımlanan pakete dahil edilmez. Sayfa fiyatları yeni yayına kadar sabit gösterir. Kur okunduysa başlığın yanında yalnızca saat yazar. WhatsApp açılınca alıcıyı ziyaretçi seçer.

Demo görseli eklendiğinde veya değiştiğinde `node scripts/build-image-variants.mjs` çalıştır ve `public/tasarim/boyut/` çıktısını Git'e ekle.

İlk kurulumda depoda **Settings → Pages → Source → GitHub Actions** seç. Görsel demo dosyaları `main` dalına gönderildiğinde yayın otomatik güncellenir. **Actions → Görsel demo yayını → Run workflow** ile manuel yayın da başlatılabilir. Yayın adresi tamamlanan işin sayfasında görünür.
