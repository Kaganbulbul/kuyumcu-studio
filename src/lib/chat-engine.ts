// Runs in the Next.js storefront and in the static demo, so it has no imports.
export type ChatProduct = {
  id: string;
  name: string;
  category: string;
  material: string;
  specs: string;
  price: string;
  priceKurus: number | null;
  image: string;
  href: string;
};
export type ChatReply = { question: string; keywords: string; answer: string };
export type ChatData = {
  greeting: string;
  fallback: string;
  replies: ChatReply[];
  categories: string[];
  products: ChatProduct[];
};
export type ChatState = { name: string; productId: string; awaiting: "" | "name" };
export type ChatMessage = {
  from: "shop" | "visitor";
  text: string;
  products?: string[];
  /** Shows the "ask about this product" button. */
  ask?: string;
  /** Shows the WhatsApp link, for a product id or "" for a general message. */
  send?: string;
};
export type ChatAnswer = { messages: ChatMessage[]; state: ChatState };

export const skipName = "Adımı paylaşmadan devam et";
export const anonymousName = "Bir ziyaretçi";

const genericTokens = new Set(["altin", "gram", "set", "urun", "ayar"]);
const questionWords = /\b(fiyat\w*|ne kadar|kac\w*|var mi|nerede|nasil|hangi|istiyorum|goster\w*|bakiyorum|almak|bilgi)\b/;

export function foldChat(value: string) {
  return value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ı", "i");
}

function tokens(value: string) {
  return foldChat(value).split(/[^a-z0-9]+/).filter(Boolean);
}

// "yuzukler" and "yuzugu" both belong to "yuzuk".
function sameWord(word: string, root: string) {
  if (/^\d+$/.test(root)) return word === root;
  if (word.startsWith(root)) return true;
  const soft = root.replace(/k$/, "g");
  return root.length > 3 && (word.startsWith(soft) || (word.length > 3 && root.startsWith(word)));
}

function mentionedCategory(words: string[], categories: string[]) {
  return categories.find((category) => {
    const roots = tokens(category).filter((root) => root !== "altin" && root !== "grubu");
    return roots.some((root) => words.some((word) => {
      const single = root === "setler" ? "set" : root;
      return single === "gram" ? word === "gram" || word === "kulce" : sameWord(word, single);
    }));
  }) ?? "";
}

function budgetKurus(text: string) {
  const match = text.match(/(\d[\d.,]*)\s*(bin|k\b)?\s*(tl|lira|₺)?/);
  if (!match || !/(tl|lira|₺|bin|butce|alti|altinda|kadar|\d{4,})/.test(text)) return 0;
  const digits = match[1].replace(/[.,](?=\d{3}\b)/g, "").replace(",", ".");
  const amount = Number(digits) * (match[2] ? 1000 : 1);
  return Number.isFinite(amount) && amount >= 1000 ? Math.round(amount * 100) : 0;
}

function namedProducts(words: string[], products: ChatProduct[]) {
  const scored = products.map((product) => {
    const roots = [...new Set(tokens(product.name))].filter((root) => !genericTokens.has(root));
    const bullion = words.some((word) => word === "gram" || word === "kulce");
    const hits = roots.filter((root) => words.some((word) => sameWord(word, root)) && (bullion || !/^\d+$/.test(root)));
    return { product, hits: hits.length, share: roots.length ? hits.length / roots.length : 0 };
  }).filter((item) => item.hits > 0);
  const best = Math.max(0, ...scored.map((item) => item.share));
  return scored.filter((item) => item.share === best).map((item) => item.product);
}

function describe(product: ChatProduct) {
  const details = [product.specs, product.material].filter(Boolean).join(", ");
  return `${product.name}${details ? `, ${details}` : ""}. Fiyatı: ${product.price}`;
}

export function readName(value: string) {
  const name = value.replace(/^\s*(merhaba|selam)[,!\s]+/iu, "").replace(/^\s*(benim\s+)?(ad[ıi]m|ismim|ben)\s+/iu, "")
    .replace(/[.!,]+$/u, "").trim().replace(/\s+/g, " ");
  return /^[\p{L}][\p{L}' .-]{1,39}$/u.test(name) && name.split(" ").length <= 4 ? name : "";
}

/** The store receives this as the visitor's own WhatsApp message. */
export function visitorMessage(name: string, product: ChatProduct | undefined, link: string) {
  const hello = name && name !== anonymousName ? `Merhaba, ben ${name}.` : "Merhaba.";
  const request = product
    ? `${product.name} (${[product.specs, product.price].filter(Boolean).join(", ")}) için bilgi almak istiyorum.`
    : "Bilgi almak istiyorum.";
  return [`${hello} ${request}`, link].filter(Boolean).join("\n");
}

export function shopNotice(name: string, productName: string) {
  return `${name} kişisine ${productName} bilgisi gönderildi.`;
}

export function askAbout(productId: string, state: ChatState, data: ChatData): ChatAnswer {
  const product = data.products.find((item) => item.id === productId);
  if (!product) return { messages: [{ from: "shop", text: data.fallback, send: "" }], state };
  if (!state.name) {
    return {
      messages: [{ from: "shop", text: `${product.name} için mesajını hazırlayayım. Adın nedir? Adın yalnızca bu talep için mağazaya iletilir.` }],
      state: { ...state, productId, awaiting: "name" },
    };
  }
  return {
    messages: [{
      from: "shop", send: product.id,
      text: `${state.name === anonymousName ? "Mesajın" : `${state.name}, mesajın`} hazır. WhatsApp açılınca Gönder’e bas, mağaza sana oradan yazsın.`,
    }],
    state: { ...state, productId, awaiting: "" },
  };
}

export function answerChat(input: string, state: ChatState, data: ChatData): ChatAnswer {
  const text = foldChat(input).trim();
  const words = tokens(input);
  const say = (message: Omit<ChatMessage, "from">, next: Partial<ChatState> = {}): ChatAnswer =>
    ({ messages: [{ from: "shop", ...message }], state: { ...state, awaiting: "", ...next } });
  const list = (found: ChatProduct[], lead: string) => found.length === 1
    ? say({ text: describe(found[0]), products: [found[0].id], ask: found[0].id }, { productId: found[0].id })
    : say({ text: lead, products: found.slice(0, 4).map((product) => product.id) });

  if (state.awaiting === "name") {
    if (input === skipName) return askAbout(state.productId, { ...state, name: anonymousName }, data);
    const name = readName(input);
    const isQuestion = input.includes("?") || questionWords.test(text) || /\d/.test(text);
    if (name && !isQuestion) return askAbout(state.productId, { ...state, name }, data);
    if (!isQuestion) return { messages: [{ from: "shop", text: "Adını yalnızca harflerle yazar mısın?" }], state };
  }

  const exact = data.replies.find((reply) => reply.question === input);
  if (exact) return say({ text: exact.answer });

  const category = mentionedCategory(words, data.categories);
  const inCategory = category ? data.products.filter((product) => product.category === category) : data.products;
  const budget = budgetKurus(text);
  if (budget) {
    const affordable = inCategory.filter((product) => product.priceKurus !== null && product.priceKurus <= budget)
      .sort((a, b) => Number(b.priceKurus) - Number(a.priceKurus));
    if (affordable.length) return list(affordable, `Bütçene uyan ${affordable.length} ürün var. Üst fiyattan başlayarak:`);
    return say({ text: `Bu bütçede ${category ? `${category.toLocaleLowerCase("tr-TR")} kategorisinde ` : ""}ürün bulamadım. Başka bir tutar yazabilirsin.` });
  }

  const current = data.products.find((product) => product.id === state.productId);
  const named = namedProducts(words, category ? inCategory : data.products);
  const namedAnywhere = named.length ? named : namedProducts(words, data.products);
  if (namedAnywhere.length && namedAnywhere.length <= 4) return list(namedAnywhere, `${namedAnywhere.length} ürün buldum:`);

  if (category) {
    const cheap = /\b(ucuz\w*|uygun\w*|ekonomik)\b/.test(text);
    const shown = cheap ? [...inCategory].sort((a, b) => Number(a.priceKurus ?? Infinity) - Number(b.priceKurus ?? Infinity)) : inCategory;
    if (shown.length) return list(shown, cheap ? `${category} kategorisinde uygun fiyattan başlayarak:` : `${category} kategorisinde ${shown.length} ürün var:`);
  }

  if (current) {
    if (/\b(kac gram|gramaj|gram)\b/.test(text) || /\bayar\w*\b/.test(text)) return say({ text: `${current.name}: ${current.specs || "ayar ve gram bilgisini mağaza onaylar."}`, ask: current.id });
    if (/\b(fiyat\w*|ne kadar|kac para|kac lira)\b/.test(text)) return say({ text: `${current.name} fiyatı: ${current.price}`, ask: current.id });
    if (/\b(bilgi|istiyorum|almak|ilgilen\w*|begendim|evet|tamam)\b/.test(text)) return askAbout(current.id, state, data);
  }

  if (words.length <= 4 && /^(merhaba|selam|slm|gunaydin|iyi (gunler|aksamlar|geceler)|hey|alo)\b/.test(text)) {
    return say({ text: `Merhaba${state.name && state.name !== anonymousName ? ` ${state.name}` : ""}! Ne arıyorsun? Yüzük, kolye, gram altın gibi bir ürün ya da “20 bin TL altı küpe” gibi bir bütçe yazabilirsin.` });
  }
  if (/\b(tesekkur\w*|sag ?ol\w*|eyvallah)\b/.test(text)) return say({ text: "Rica ederim. Başka bir ürün sormak istersen buradayım." });
  if (/\b(urunler\w*|kategori\w*|neler var|ne var|katalog)\b/.test(text)) {
    return say({ text: `Şu ürünler var: ${data.categories.join(", ")}. Hangisine bakalım?` });
  }
  if (/\b(temsilci|insan|yetkili|whatsapp\w*|mesaj\w*|canli)\b/.test(text)) return say({ text: "Mağazaya doğrudan yazabilirsin.", send: "" });

  const keyword = data.replies.find((reply) => reply.keywords.split(",").map((item) => foldChat(item.trim()))
    .some((item) => item && text.includes(item)));
  if (keyword) return say({ text: keyword.answer });
  return say({ text: data.fallback, send: current?.id ?? "" });
}
