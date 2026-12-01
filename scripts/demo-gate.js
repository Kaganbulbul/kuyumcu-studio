// Kilit ekranı. Parola doğruysa sayfanın şifreli hâlini açar ve kendisiyle değiştirir.
(() => {
  const config = JSON.parse(document.getElementById("kilit").textContent);
  const storageKey = "lal-demo-anahtar";
  const form = document.querySelector("form");
  const input = form.querySelector("input");
  const status = document.querySelector("[role=alert]");
  const fromText = (text) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  const toText = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
  const read = (store) => { try { return store(); } catch { return null; } };

  async function derive(password) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password.trim().toLowerCase()), "PBKDF2", false, ["deriveBits"]);
    return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromText(config.salt), iterations: config.iterations }, base, 256);
  }
  async function load(key, path) {
    const response = await fetch(config.root + path);
    if (!response.ok) throw new Error("network");
    const bytes = new Uint8Array(await response.arrayBuffer());
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
  }
  async function unlock(raw) {
    const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
    const html = new TextDecoder().decode(await load(key, config.page));
    read(() => localStorage.setItem(storageKey, toText(raw)));
    window.lalDemo = {
      load: (path) => load(key, path),
      lock() { read(() => localStorage.removeItem(storageKey)); location.reload(); },
    };
    document.open();
    document.write(html);
    document.close();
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
        if (error.message !== "network") read(() => localStorage.removeItem(storageKey));
      }
    }
    document.body.dataset.state = "locked";
  }
  void start();
})();
