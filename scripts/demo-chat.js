const chatRoot = document.querySelector(".assistant");
const chat = JSON.parse(document.getElementById("sohbet").textContent);
const demoRoot = chatRoot.closest("[data-root]").dataset.root;
const products = chat.data.products.map((product) => ({
  ...product, href: new URL(`${demoRoot}urun/${product.id}/`, location.href).href,
}));
mountChat(chatRoot, {
  classes: new Proxy({}, { get: (_target, name) => String(name) }),
  greeting: chat.data.greeting,
  questions: chat.data.replies.map((reply) => reply.question),
  load: async () => ({ ...chat.data, products }),
  productId: chatRoot.dataset.product, whatsapp: chat.whatsapp, website: location.href, kvkkHref: `${demoRoot}kvkk/`,
  setImage: window.lalDemo.showImage,
});
