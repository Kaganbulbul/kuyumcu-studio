# Lâl ana sayfa tasarım seçenekleri

- A · Petrol mavisi. Yüzde 60 Ghost White (`#FEFFFA`), yüzde 30 soğuk gri (`#3D4046`), yüzde 10 petrol mavisi (`#0A4962`). Renk adları ile ekranda basılı iki kod uyuşmadığı için gri ve mavi ton görseldeki renk örneklerine göre seçildi.
- B · Antrasit ve sarı. Yüzde 60 antrasit (`#2B2D31`), yüzde 30 gümüş (`#D9DADC`), yüzde 10 sarı (`#FFC93C`).
- Oranlar arayüz rollerini belirler. Ürün ve kampanya fotoğrafları bu renk dağılımından bağımsızdır.
- Canlı demo yolları `/tasarim/petrol` ve `/tasarim/antrasit`. Örnek ürünler kalıcı mağaza kataloğuna aktarılmadı. Filtreler ve WhatsApp mesaj akışı iki seçenekte de denenebilir.
- Dört ürün adı, teknik detay ve fotoğrafı [Leva Gold’un açık kataloğundan](https://levagold.com/) tasarım referansı olarak kullanıldı. Ürün fiyatı ve stok kaydı aktarılmadı. Ürün fotoğrafları yayın öncesi mağaza varlıklarıyla değiştirilmeli veya kullanım hakkı doğrulanmalı.

## Seçilen tasarım

A · Petrol mavisi ana vitrinde ve ürün detaylarında kullanılır. Kategori filtreleri, arama ve kartlar panelde yayımlanan katalogdan beslenir. WhatsApp bağlantıları paneldeki mağaza ayarlarını kullanır. Leva Gold referans ürünleri önizlemelerde, üç fotoğrafı ayrıca kategori tanıtımında kullanılır. Canlı ürünler kendi panel fotoğraflarını gösterir.

## Kampanya fotoğrafları

Görseller yerleşik ImageGen ile oluşturuldu, WebP olarak `public/tasarim` klasöründe tutuluyor.

- `petrol.webp`: Petrol mavisi kumaş üzerinde, stüdyo ışığında burgulu ve ince sarı altın bilezikler takan bir el. Yatay 3:2, sağda takı vurgusu, metinsiz ve logosuz.
- `antrasit.webp`: Koyu kayrak taşında ışık alan üç sculptural sarı altın bilezik. Yatay 3:2, fotoğrafın solunda web metni için doğal koyu alan, metinsiz ve logosuz.

Dört örnek ürün fotoğrafı yerleşik ImageGen ile açık kireç taşı üzerinde tek karelik bir 2 × 2 ürün çekimi olarak oluşturuldu ve kartlara ayrıldı. İlk karede sade altın halka, ikinci karede tek taşlı ince kolye, üçüncü karede düğümlü bilezik, dördüncü karede halka küpeler yer alır. Dosyalar `public/tasarim/demo-urun/` altında. Panelden yüklenen fotoğraf önceliklidir.

Bileklik, alyans, çeyrek ve gram altın görselleri proje için kodla üç boyutlu çizildi. Set görseli projedeki kolye ve küpe fotoğraflarının birleşimidir. Başka mağazanın fotoğrafı kullanılmadı.

Ana sayfadaki kategori kutuları, o kategorinin ilk ürün görselini gösterir. Gram altın, sarrafiye ve ikinci ürün görselleri de kodla çizildi. Sarrafiye görselleri gerçek sikke tasarımını kopyalamaz.

1 gram altın fotoğrafı Wikimedia Commons'taki kamu malı [1g goldbarren.jpg](https://commons.wikimedia.org/wiki/File:1g_goldbarren.jpg) dosyasıdır (Molch-Entertainment, kendi çalışması). Külçenin üzerindeki 999,9 ibaresi, hesapta kullanılan 995 değerinden farklıdır. Lisansı doğrulanabilen bir çeyrek altın fotoğrafı bulunamadığı için çeyrek çizim olarak kaldı.
