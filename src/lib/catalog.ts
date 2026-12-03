export const store = {
  name: "Altınyuva",
  subtitle: "Kuyumculuk & Mücevherat",
  fullName: "Altınyuva Kuyumculuk & Mücevherat",
  slogan: "Altında güvenin adresi.",
  demo: true,
};

const bullionNote = "Temsili külçe. Görsel, gerçek bir markanın ürünü değildir.";
const coinNote = "Görsel temsilidir, gerçek bir sikkenin fotoğrafı değildir. Kulp ve kurdele gram bilgisine dahil değildir.";

// Vitrin sırasıyla: kategori sırası src/lib/categories.ts içindeki ilk listeyle aynıdır.
export const products = [
  { id: "gram-altin", name: "1 gram altın", category: "Gram altın", material: "24 ayar külçe", description: "Fotoğraf örnek bir 1 gram külçeye aittir, mağazanın ürünü değildir. Gerçek stok veya satış bilgisi içermez." },
  { id: "gram-altin-5", name: "5 gram altın", category: "Gram altın", material: "24 ayar külçe", description: bullionNote },
  { id: "gram-altin-10", name: "10 gram altın", category: "Gram altın", material: "24 ayar külçe", description: bullionNote },
  { id: "ceyrek-altin", name: "Çeyrek altın", category: "Sarrafiye grubu", material: "Ziynet çeyrek", description: coinNote },
  { id: "yarim-altin", name: "Yarım altın", category: "Sarrafiye grubu", material: "Ziynet yarım", description: coinNote },
  { id: "tam-altin", name: "Tam altın", category: "Sarrafiye grubu", material: "Ziynet tam", description: coinNote },
  { id: "ata-altin", name: "Ata altın", category: "Sarrafiye grubu", material: "Cumhuriyet sikke altını", description: "Görsel temsilidir, gerçek bir sikkenin fotoğrafı değildir." },
  { id: "burma-bilezik", name: "Burma", category: "Bilezik", material: "Üçlü burma bilezik", description: "Üç telin birbirine sarıldığı temsili burma bilezik. Gerçek stok veya satış bilgisi içermez." },
  { id: "dugum", name: "Düğüm", category: "Bilezik", material: "Düğüm detaylı bilezik", description: "Heykelsi bir formun sade yorumu. Gerçek stok veya satış bilgisi içermez." },
  { id: "bismark", name: "Bismark", category: "Bileklik", material: "Örgü zincir bileklik", description: "Sık halkalı, bileği saran temsili bileklik. Gerçek stok veya satış bilgisi içermez." },
  { id: "halkali-bileklik", name: "Halkalı", category: "Bileklik", material: "Halka zincir bileklik", description: "İç içe halkalardan oluşan temsili bileklik. Gerçek stok veya satış bilgisi içermez." },
  { id: "yalin-kelepce", name: "Yalın", category: "Kelepçe", material: "Menteşeli, taşsız kelepçe", description: "Menteşeli, taşsız temsili kelepçe. Gerçek stok veya satış bilgisi içermez." },
  { id: "acik-kelepce", name: "Açık uçlu", category: "Kelepçe", material: "Top uçlu, taşsız kelepçe", description: "Uçları açık, top detaylı temsili kelepçe. Gerçek stok veya satış bilgisi içermez." },
  { id: "denge", name: "Denge", category: "Küpe", material: "Halka küpe", description: "Birbirini tamamlayan iki halka. Fotoğraf ve teknik özellikler gerçek ürünlerle değiştirilecek." },
  { id: "top-kupe", name: "Top", category: "Küpe", material: "Top küpe", description: "Parlak yüzeyli temsili top küpe. Gram bilgisi çiftin toplamıdır." },
  { id: "isik", name: "Işık", category: "Kolye", material: "Tek taş görünümlü kolye", description: "İnce bir çizgi, küçük bir ışıltı. Bu ürün ve görseli yalnızca arayüzü göstermek içindir." },
  { id: "plaka-kolye", name: "Plaka", category: "Kolye", material: "Yuvarlak plakalı kolye", description: "Yuvarlak plakalı, zincirli temsili kolye. Gerçek stok veya satış bilgisi içermez." },
  { id: "ince-halka", name: "İnce halka", category: "Yüzük", material: "Sade halka yüzük", description: "Gündelik bir sadelik için tasarlanmış temsili halka." },
  { id: "sovalye-yuzuk", name: "Şövalye", category: "Yüzük", material: "Şövalye yüzük", description: "Yüzeyi sade, taşsız temsili şövalye yüzük. Gerçek stok veya satış bilgisi içermez." },
  { id: "soz-alyans", name: "Söz", category: "Yüzük", material: "Bombeli çift alyans", description: "4 mm genişliğinde, iki alyanstan oluşan temsili çift. Gram bilgisi iki alyansın toplamıdır." },
  { id: "isilti-set", name: "Işıltı", category: "Setler", material: "Kolye ve küpe seti", description: "Kolye ve küpeden oluşan temsili set. Gram bilgisi setin toplamıdır." },
  { id: "uclu-set", name: "Üçlü set", category: "Setler", material: "Kolye, küpe ve yüzük seti", description: "Kolye, küpe ve yüzükten oluşan temsili set. Gram bilgisi setin toplamıdır." },
];
