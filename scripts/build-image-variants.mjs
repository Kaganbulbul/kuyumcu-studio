// Pages demosunun ekran boyutuna göre seçtiği küçük görselleri üretir.
// Kaynak görsel eklenince veya değişince yerelde çalıştır ve çıktıyı Git'e ekle.
import { mkdir, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const source = fileURLToPath(new URL("../public/tasarim/", import.meta.url));
const output = `${source}boyut/`;

async function resize(file, name, widths, quality) {
  for (const width of widths) {
    await sharp(source + file).resize(width).webp({ quality, effort: 6 }).toFile(`${output}${name}-${width}.webp`);
  }
}

await mkdir(output, { recursive: true });
await resize("petrol.webp", "petrol", [480, 800, 1200], 72);
for (const file of await readdir(`${source}demo-urun`)) {
  await resize(`demo-urun/${file}`, file.replace(".webp", ""), [240, 400], 76);
}
