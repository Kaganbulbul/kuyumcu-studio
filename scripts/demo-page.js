// Şifreli görseller, kampanya şeridi, kart kareleri, galeri, çok satanlar ve sohbet.
const demoRoot = document.querySelector("[data-root]").dataset.root;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const opened = new Map();

function openImage(path) {
  if (!opened.has(path)) {
    opened.set(path, window.lalDemo.load(path).then((bytes) => URL.createObjectURL(new Blob([bytes], { type: "image/webp" }))));
  }
  return opened.get(path);
}
function showImage(image, path) {
  return openImage(path).then((url) => { image.src = url; }, () => opened.delete(path));
}
function imagePath(image) {
  return (window.lalDemo.mobile && image.dataset.mobile) || image.dataset.gizli;
}
const nearby = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    nearby.unobserve(target);
    // İndirilemeyen görsel yeniden izlemeye alınır, ekrandaysa tekrar denenir.
    void showImage(target, imagePath(target)).then(() => target.getAttribute("src") || setTimeout(() => nearby.observe(target), 5000));
  }
}, { rootMargin: "240px 0px" });
window.watchImages = (scope) => scope.querySelectorAll("img[data-gizli]:not([src]):not([data-critical])").forEach((image) => nearby.observe(image));
document.querySelectorAll("img[data-critical]").forEach((image) => {
  void showImage(image, imagePath(image)).then(() => image.getAttribute("src") || nearby.observe(image));
});
window.watchImages(document);

const campaign = document.querySelector(".campaign");
if (campaign) {
  const messages = JSON.parse(campaign.dataset.messages);
  const signature = messages.join("\n");
  const text = campaign.querySelector("[data-text]");
  let index = 0;
  let paused = false;
  const show = (next) => { index = (next + messages.length) % messages.length; text.textContent = messages[index]; };
  let closed = "";
  try { closed = sessionStorage.getItem("kampanya-kapali"); } catch { /* Depolama kapalı olabilir. */ }
  if (closed === signature) campaign.remove();
  campaign.querySelector("[data-close-campaign]").addEventListener("click", () => {
    try { sessionStorage.setItem("kampanya-kapali", signature); } catch { /* Depolama kapalı olabilir. */ }
    campaign.remove();
  });
  campaign.querySelectorAll("[data-step]").forEach((button) => button.addEventListener("click", () => show(index + Number(button.dataset.step))));
  for (const name of ["pointerenter", "focusin"]) campaign.addEventListener(name, () => { paused = true; });
  for (const name of ["pointerleave", "focusout"]) campaign.addEventListener(name, () => { paused = false; });
  if (messages.length > 1 && !still) setInterval(() => paused || show(index + 1), 5000);
}

for (const frames of document.querySelectorAll(".frames[data-extra]")) {
  const extra = JSON.parse(frames.dataset.extra);
  const ready = [frames.querySelector(".frame")];
  const dots = [...frames.querySelectorAll(".frameDots i")];
  let frame = 0;
  let timer;
  let prepared = false;
  const show = (next) => {
    frame = next % ready.length;
    ready.forEach((item, index) => item.toggleAttribute("data-shown", index === frame));
    dots.forEach((item, index) => item.toggleAttribute("data-on", index === frame));
  };
  const prepare = async () => {
    prepared = true;
    for (const path of extra) {
      const item = document.createElement("span");
      item.className = "frame";
      const image = new Image();
      image.alt = "";
      item.append(image);
      await showImage(image, path);
      if (!image.src) continue;
      await image.decode().catch(() => undefined);
      frames.querySelector(".frameDots").before(item);
      ready.push(item);
      if ("armed" in frames.dataset && frame === 0) show(1);
    }
  };
  frames.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    frames.dataset.armed = "";
    if (!prepared) void prepare();
    else if (ready.length > 1) show(1);
    if (!still) timer = setInterval(() => show(frame + 1), 1400);
  });
  frames.addEventListener("pointerleave", () => {
    delete frames.dataset.armed;
    clearInterval(timer);
    show(0);
  });
}
for (const area of document.querySelectorAll(".frames, .galleryItem")) {
  area.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const box = area.getBoundingClientRect();
    area.style.setProperty("--x", `${((event.clientX - box.left) / box.width) * 100}%`);
    area.style.setProperty("--y", `${((event.clientY - box.top) / box.height) * 100}%`);
    if (area.matches(".galleryItem")) area.dataset.zoom = "";
  });
  area.addEventListener("pointerleave", () => delete area.dataset.zoom);
}
const behavior = still ? "auto" : "smooth";
const track = document.querySelector(".galleryTrack");
if (track) {
  const thumbs = [...document.querySelectorAll(".galleryThumbs button")];
  const arrows = [...document.querySelectorAll(".galleryArrow")];
  let index = 0;
  const go = (next) => track.scrollTo({ left: next * track.clientWidth, behavior });
  const mark = () => {
    index = Math.round(track.scrollLeft / track.clientWidth);
    thumbs.forEach((button, position) => position === index ? button.setAttribute("aria-current", "true") : button.removeAttribute("aria-current"));
    arrows.forEach((button) => { button.disabled = button.dataset.side === "left" ? index === 0 : index === thumbs.length - 1; });
  };
  track.addEventListener("scroll", mark);
  thumbs.forEach((button, position) => button.addEventListener("click", () => go(position)));
  arrows.forEach((button) => button.addEventListener("click", () => go(index + (button.dataset.side === "left" ? -1 : 1))));
  mark();
}
const rail = document.querySelector(".rail");
document.querySelectorAll("[data-rail]").forEach((button) => button.addEventListener("click", () =>
  rail.scrollBy({ left: Number(button.dataset.rail) * rail.clientWidth * 0.8, behavior })));
document.querySelector("[data-lock]").addEventListener("click", () => window.lalDemo.lock());

const chatRoot = document.querySelector(".assistant");
if (chatRoot) {
  const chat = JSON.parse(document.getElementById("sohbet").textContent);
  const products = chat.data.products.map((product) => ({ ...product, href: new URL(`${demoRoot}urun/${product.id}/`, location.href).href }));
  mountChat(chatRoot, {
    classes: new Proxy({}, { get: (_target, name) => String(name) }),
    greeting: chat.data.greeting,
    questions: chat.data.replies.map((reply) => reply.question),
    load: async () => ({ ...chat.data, products }),
    productId: chatRoot.dataset.product, whatsapp: chat.whatsapp, website: location.href, kvkkHref: `${demoRoot}kvkk/`,
    setImage: showImage,
  });
}
// Sayfa sonradan yazıldığı için tarayıcı bağlantıdaki bölüme kendisi gitmez.
if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
