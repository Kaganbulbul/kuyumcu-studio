import assert from "node:assert/strict";
import { products } from "../src/lib/catalog.ts";
import { defaultCategories as categories } from "../src/lib/categories.ts";
import { answerChat, anonymousName, askAbout, readName, skipName, visitorMessage, type ChatData, type ChatState } from "../src/lib/chat-engine.ts";
import { demoPricing } from "../src/lib/demo-pricing.ts";
import { formatPrice } from "../src/lib/format-price.ts";
import { formatSpecs } from "../src/lib/format-specs.ts";
import { evaluatePrice } from "../src/lib/pricing.ts";
import { campaignTextColor, defaultSiteContent } from "../src/lib/site-content.ts";

const data: ChatData = {
  ...defaultSiteContent.assistant, categories,
  products: products.map((product) => {
    const { priceKurus } = evaluatePrice({ ...demoPricing[product.id], quoteKurusPerGram: 610000 });
    return { ...product, specs: formatSpecs(demoPricing[product.id]), priceKurus, price: formatPrice(priceKurus), image: "", href: `/urun/${product.id}` };
  }),
};
const start: ChatState = { name: "", productId: "", awaiting: "" };
const ask = (text: string, state = start) => {
  const { messages, state: next } = answerChat(text, state, data);
  return { ...messages[0], state: next };
};
for (const [text, id] of [["burma bilezik ne kadar", "burma-bilezik"], ["çeyrek", "ceyrek-altin"], ["5 gram altın fiyatı", "gram-altin-5"],
  ["şövalye yüzüğü göster", "sovalye-yuzuk"], ["ata altın var mı", "ata-altin"], ["bismark", "bismark"]]) {
  assert.deepEqual(ask(text).products, [id], text);
  assert.equal(ask(text).ask, id, text);
}
assert.ok(ask("yüzükler").products?.includes("ince-halka"));
assert.equal(ask("gram altın").products?.length, 3);
assert.ok((ask("20 bin tl altı küpe").products ?? []).every((id) => data.products.find((item) => item.id === id)?.category === "Küpe"));
const budget = ask("15.000 TL bütçem var").products ?? [];
assert.ok(budget.length && budget.every((id) => Number(data.products.find((item) => item.id === id)?.priceKurus) <= 1_500_000));
assert.match(ask("merhaba").text, /^Merhaba!/);
assert.equal(ask("taksit yapıyor musunuz").send, "");
assert.equal(ask("mağazaya whatsapp").send, "");

// Ürün talebi: önce ad, sonra WhatsApp düğmesi.
const first = askAbout("burma-bilezik", start, data);
assert.equal(first.state.awaiting, "name");
const named = answerChat("Benim adım Ayşe Yılmaz", first.state, data);
assert.equal(named.state.name, "Ayşe Yılmaz");
assert.equal(named.messages[0].send, "burma-bilezik");
assert.equal(answerChat(skipName, first.state, data).state.name, anonymousName);
assert.equal(answerChat("kaç gram?", first.state, data).state.name, "");
assert.equal(answerChat("http://x.y", first.state, data).state.name, "");
assert.match(answerChat("fiyatı nedir", { ...start, productId: "dugum" }, data).messages[0].text, /Düğüm fiyatı/);
assert.equal(readName("<b>x</b>"), "");
const message = visitorMessage("Ayşe", data.products.find((item) => item.id === "dugum"), "https://example.invalid/urun/dugum");
assert.match(message, /^Merhaba, ben Ayşe\. Düğüm \(22 ayar · 9 g, ₺[\d.,]+\) için bilgi almak istiyorum\.\nhttps:/);
assert.equal(campaignTextColor("#c0414a"), "#ffffff");
assert.equal(campaignTextColor("#ffe08a"), "#000000");
console.log("Sohbet yanıtları, ad alma, ürün talebi ve şerit rengi doğrulandı.");
