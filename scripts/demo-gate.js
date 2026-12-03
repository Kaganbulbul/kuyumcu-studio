// Kilit ekranı. Parola doğruysa sayfanın şifreli hâlini açar ve kendisiyle değiştirir.
(() => {
  const config = JSON.parse(document.getElementById("kilit").textContent);
  const storageKey = "lal-demo-anahtar";
  const form = document.querySelector("form");
  const input = form.querySelector("input");
  const status = document.querySelector("[role=alert]");
  const mobile = matchMedia("(max-width: 600px) and (max-resolution: 2.5dppx)").matches;
  const fromText = (text) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  const toText = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
  const read = (store) => { try { return store(); } catch { return null; } };

  async function derive(password) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password.trim().toLowerCase()), "PBKDF2", false, ["deriveBits"]);
    return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromText(config.salt), iterations: config.iterations }, base, 256);
  }
  async function download(path, fresh, priority) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch(config.root + path, { signal: controller.signal, cache: fresh ? "reload" : "default", priority });
      if (!response.ok) throw new Error(String(response.status));
      return new Uint8Array(await response.arrayBuffer());
    } finally {
      clearTimeout(timer);
    }
  }
  // Mobil bağlantıda istekler kopabildiği için her dosya birkaç kez denenir.
  async function load(key, path, priority = "low") {
    let bytes;
    for (let attempt = 0; !bytes; attempt += 1) {
      try {
        bytes = await download(path, attempt > 0, priority);
      } catch {
        if (attempt === 3) throw new Error("network");
        await new Promise((resolve) => setTimeout(resolve, 600 * 2 ** attempt));
      }
    }
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
  }
  function demoImages(loadImage) {
    const sources = new Map();
    const pending = new WeakSet();

    function source(path) {
      if (!sources.has(path)) {
        const image = loadImage(path).then((bytes) => new Promise((resolve, reject) => {
          // A data URL stays usable in the document created by document.write.
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(new Blob([bytes], { type: "image/webp" }));
        })).catch(() => {
          sources.delete(path);
          return null;
        });
        sources.set(path, image);
      }
      return sources.get(path);
    }

    async function show(image, path) {
      const url = await source(path);
      if (!url) return false;
      image.src = url;
      return true;
    }

    async function reveal(image, retry = true) {
      if (pending.has(image) || image.hasAttribute("src")) return;
      pending.add(image);
      const { gizli, mobile: compact } = image.dataset;
      const loaded = (mobile && compact && await show(image, compact)) || await show(image, gizli);
      pending.delete(image);
      if (!loaded && retry && image.isConnected) {
        setTimeout(() => {
          if (image.isConnected) void reveal(image, false);
        }, 3000);
      }
    }

    const nearby = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries, observer) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        void reveal(target);
      }
    }, { rootMargin: "240px 0px" }) : null;

    function watch(scope) {
      for (const image of scope.querySelectorAll("img[data-gizli]:not([src])")) {
        if (nearby && !image.hasAttribute("data-critical")) nearby.observe(image);
        else void reveal(image);
      }
    }

    return { show, watch };
  }

  async function unlock(raw) {
    const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
    const page = load(key, config.page, "high");
    const primary = config.primary?.[mobile ? "mobile" : "full"];
    let image = primary && load(key, primary, "high").catch(() => null);
    // Fonts are optional: the page keeps its fallback fonts if one cannot be loaded.
    const fonts = (config.fonts ?? []).map((font) => load(key, font.path).then((bytes) => ({ ...font, bytes })).catch(() => null));
    const decrypted = await page;
    const unzipped = new Blob([decrypted]).stream().pipeThrough(new DecompressionStream("gzip"));
    const html = await new Response(unzipped).text();
    read(() => localStorage.setItem(storageKey, toText(raw)));
    const images = demoImages(async (path) => {
      if (path !== primary || !image) return load(key, path, path === primary ? "high" : "low");
      const prefetched = image;
      image = null;
      const bytes = await prefetched;
      if (!bytes) throw new Error("network");
      return bytes;
    });
    window.watchImages = images.watch;
    window.lalDemo = {
      showImage: images.show,
      lock() { read(() => localStorage.removeItem(storageKey)); location.reload(); },
    };
    document.open();
    document.write(html);
    document.close();
    for (const source of document.querySelectorAll("script[data-demo-script]")) {
      const script = document.createElement("script");
      script.textContent = source.textContent;
      source.replaceWith(script);
    }
    images.watch(document);
    for (const font of await Promise.all(fonts)) {
      if (!font) continue;
      const face = new FontFace(font.family, font.bytes, { weight: "300 700", style: font.style, display: "swap" });
      document.fonts.add(face);
      face.load().catch(() => {});
    }
  }
  async function attempt(password) {
    document.body.dataset.state = "busy";
    status.textContent = "";
    try {
      await unlock(await derive(password));
    } catch (error) {
      document.body.dataset.state = "locked";
      status.textContent = error.message === "network" ? "Sayfa yüklenemedi. Bağlantını kontrol edip tekrar dene."
        : "Parola yanlış. Bağlantıdaki parolayı eksiksiz yaz.";
      input.focus();
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void attempt(input.value);
  });
  async function start() {
    if (!globalThis.crypto?.subtle) {
      document.body.dataset.state = "locked";
      status.textContent = "Bu tarayıcı güvenli bağlantı olmadan sayfayı açamıyor.";
      return;
    }
    if (typeof DecompressionStream !== "function") {
      document.body.dataset.state = "locked";
      status.textContent = "Vitrini açmak için tarayıcını güncelle.";
      return;
    }
    const link = location.hash.match(/^#anahtar=(.+)$/);
    if (link) {
      history.replaceState(null, "", location.pathname + location.search);
      return attempt(decodeURIComponent(link[1]));
    }
    const saved = read(() => localStorage.getItem(storageKey));
    if (saved) {
      try {
        return await unlock(fromText(saved));
      } catch (error) {
        if (error.message === "network") status.textContent = "Sayfa yüklenemedi. Bağlantını kontrol edip sayfayı yenile.";
        else read(() => localStorage.removeItem(storageKey));
      }
    }
    document.body.dataset.state = "locked";
  }
  void start();
})();
