import {
  answerChat, anonymousName, askAbout, skipName, visitorMessage,
  type ChatAnswer, type ChatData, type ChatMessage, type ChatProduct, type ChatState,
} from "./chat-engine.ts";

export type ChatOptions = {
  classes: Record<string, string>;
  load: () => Promise<ChatData>;
  greeting: string;
  questions: string[];
  productId: string;
  whatsapp: string;
  website: string;
  kvkkHref: string;
  /** Records the request with the store. Absent in the static demo. */
  record?: (name: string, productId: string) => Promise<void>;
  /** Shows an image that may need decrypting first. */
  setImage?: (image: HTMLImageElement, source: string) => void;
};

const storageKey = "sohbet";
const icons = {
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  send: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  chat: '<path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20l1.2-4.1a8.5 8.5 0 1 1 15.8-4.4Z"/><circle cx="8.5" cy="11.5" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="11.5" r="1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="11.5" r="1" fill="currentColor" stroke="none"/>',
  whatsapp: '<path fill="currentColor" stroke="none" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.1-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.9.8-.9 2.1s.9 2.5 1 2.6c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.7 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.5-.3Z"/>',
};

type Saved = { state: ChatState; messages: ChatMessage[]; open: boolean };

export function mountChat(root: HTMLElement, options: ChatOptions) {
  const { classes } = options;
  let state: ChatState = { name: "", productId: "", awaiting: "" };
  let messages: ChatMessage[] = [];
  let open = false;
  let busy = false;
  let data: ChatData | null = null;
  let loadedAt = 0;
  // Prices follow the live quote, so an answer never uses products older than this.
  const freshForMs = 15 * 1000;
  const loadFresh = async () => {
    if (data && Date.now() - loadedAt < freshForMs) return data;
    try {
      data = await options.load();
      loadedAt = Date.now();
    } catch (error) {
      if (!data) throw error;
    }
    return data;
  };
  try {
    const saved: Saved | null = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    if (saved) ({ state, messages, open } = saved);
  } catch {
    // Storage can be blocked. The conversation then starts again on every page.
  }
  if (options.productId) state = { ...state, productId: options.productId, awaiting: "" };

  function node<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = "") {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }
  function iconButton(className: string, label: string, icon: string) {
    const button = node("button", className);
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>`;
    return button;
  }

  const panel = node("div", classes.assistantPanel);
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Mağaza sohbeti");
  panel.tabIndex = -1;
  const top = node("div", classes.assistantTop);
  const heading = node("div");
  heading.append(node("h2", "", "Nasıl yardımcı olayım?"), node("p", "", "Otomatik sohbet"));
  const closeButton = iconButton(classes.iconButton, "Sohbeti kapat", icons.close);
  top.append(heading, closeButton);
  const log = node("div", classes.assistantLog);
  log.setAttribute("role", "log");
  const form = node("form", classes.assistantForm);
  const input = node("input");
  input.maxLength = 160;
  input.autocomplete = "off";
  input.setAttribute("aria-label", "Mesajın");
  form.append(input, iconButton(classes.iconButton, "Gönder", icons.send));
  form.querySelector("button")!.type = "submit";
  const foot = node("div", classes.assistantFoot);
  const legal = node("p", "", "Adını yazmadan önce ");
  const legalLink = node("a", "", "KVKK metnini");
  legalLink.href = options.kvkkHref;
  legal.append(legalLink, " okuyabilirsin.");
  foot.append(legal);
  panel.append(top, log, form, foot);
  const toggle = iconButton(classes.assistantToggle, "Sohbeti aç", icons.chat);
  const toggleLabel = node("span", classes.assistantLabel, "Sohbet");
  toggle.append(toggleLabel);
  root.replaceChildren(panel, toggle);

  function remember() {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ state, messages: messages.slice(-40), open } satisfies Saved));
    } catch {
      // See above.
    }
  }
  function product(id: string) {
    return data?.products.find((item) => item.id === id);
  }
  function whatsappLink(item: ChatProduct | undefined) {
    const link = item && options.website ? new URL(item.href, options.website).href : "";
    return `https://wa.me/${options.whatsapp}?text=${encodeURIComponent(visitorMessage(state.name, item, link))}`;
  }
  function productCard(item: ChatProduct) {
    const card = node("a", classes.bubbleProduct);
    card.href = item.href;
    const image = node("img");
    image.alt = "";
    image.width = image.height = 56;
    if (item.image) {
      if (options.setImage) options.setImage(image, item.image);
      else image.src = item.image;
    }
    const text = node("span");
    text.append(node("strong", "", item.name), node("span", "", [item.specs, item.price].filter(Boolean).join(" · ")));
    card.append(image, text);
    return card;
  }
  function askButton(id: string) {
    const button = node("button", classes.askButton, "WhatsApp’tan bu ürün için bilgi al");
    button.type = "button";
    button.addEventListener("click", () => void respond("Bu ürün için bilgi almak istiyorum", (ready) => askAbout(id, state, ready)));
    return button;
  }
  function sendButton(id: string) {
    const item = id ? product(id) : undefined;
    const link = node("a", classes.whatsappButton);
    link.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icons.whatsapp}</svg>`;
    link.append("WhatsApp’ta gönder");
    link.href = whatsappLink(item);
    link.target = "_blank";
    link.rel = "noopener";
    link.addEventListener("click", () => {
      if (!item) return;
      const name = state.name || anonymousName;
      void (options.record?.(name, item.id) ?? Promise.resolve()).catch(() => undefined);
      add({ from: "shop", text: `WhatsApp açıldı. Gönder’e bastığında ${item.name} talebin mağazaya ulaşır.` });
    });
    return link;
  }
  function render() {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Sohbeti kapat" : "Sohbeti aç");
    toggleLabel.textContent = open ? "Kapat" : "Sohbet";
    input.placeholder = state.awaiting === "name" ? "Adını yaz" : "Ürün, bütçe veya sorunu yaz";
    const bubbles = [{ from: "shop" as const, text: options.greeting }, ...messages].map((message: ChatMessage) => {
      const bubble = node("div", classes.bubble, message.text);
      bubble.dataset.from = message.from;
      for (const id of message.products ?? []) {
        const item = product(id);
        if (item) bubble.append(productCard(item));
      }
      if (message.ask && product(message.ask)) bubble.append(askButton(message.ask));
      if (message.send !== undefined) bubble.append(sendButton(message.send));
      return bubble;
    });
    const tail: HTMLElement[] = [];
    if (busy) {
      const typing = node("div", classes.typing);
      typing.setAttribute("aria-label", "Yazıyor");
      typing.append(node("i"), node("i"), node("i"));
      tail.push(typing);
    } else {
      const chips = node("div", classes.assistantChips);
      const here = options.productId ? product(options.productId) : undefined;
      const choices = state.awaiting === "name" ? [skipName]
        : messages.length ? ["Ürünleri göster", "Mağazaya yaz"]
          : [...(here ? [`${here.name} fiyatı nedir?`] : ["Ürünleri göster"]), ...options.questions];
      for (const choice of choices) {
        const chip = node("button", "", choice);
        chip.type = "button";
        chip.addEventListener("click", () => void respond(choice, (ready) =>
          answerChat(choice === "Ürünleri göster" ? "kategoriler" : choice === "Mağazaya yaz" ? "whatsapp" : choice, state, ready)));
        chips.append(chip);
      }
      if (state.awaiting !== "name" && messages.length === 0 && here) chips.prepend(askButton(here.id));
      tail.push(chips);
    }
    log.replaceChildren(...bubbles, ...tail);
    log.scrollTop = log.scrollHeight;
  }
  function add(message: ChatMessage) {
    messages = [...messages, message];
    remember();
    render();
  }
  async function respond(text: string, answer: (ready: ChatData) => ChatAnswer) {
    if (busy) return;
    busy = true;
    add({ from: "visitor", text });
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    await new Promise((resolve) => setTimeout(resolve, still ? 0 : 450));
    try {
      const result = answer(await loadFresh());
      state = result.state;
      messages = [...messages, ...result.messages];
    } catch {
      messages = [...messages, { from: "shop", text: "Ürün bilgisine şu an ulaşamadım. Mağazaya doğrudan yazabilirsin.", send: "" }];
    }
    busy = false;
    remember();
    render();
    input.focus({ preventScroll: true });
  }
  function setOpen(next: boolean) {
    open = next;
    remember();
    render();
    if (open) {
      panel.focus({ preventScroll: true });
      loadFresh().then(render, () => undefined);
    } else toggle.focus({ preventScroll: true });
  }

  closeButton.addEventListener("click", () => setOpen(false));
  toggle.addEventListener("click", () => setOpen(!open));
  panel.addEventListener("keydown", (event) => event.key === "Escape" && setOpen(false));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    input.value = "";
    void respond(text, (ready) => answerChat(text, state, ready));
  });
  // A small screen is covered by the chat, so it does not reopen by itself there.
  if (open && matchMedia("(max-width: 760px)").matches) open = false;
  render();
  if (open) loadFresh().then(render, () => undefined);
}
