// Business Platform notification to the store. The sender must be a number that is
// registered with the platform, so it cannot be the store's own WhatsApp number.
const apiVersion = "v27.0";

export type NoticeStatus = "sent" | "failed" | "off";

function readConfig() {
  const token = process.env.WHATSAPP_TOKEN;
  const sender = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const template = process.env.WHATSAPP_TEMPLATE;
  if (!token || !sender || !template || !/^\d{5,20}$/.test(sender)) return null;
  return { token, sender, template, language: process.env.WHATSAPP_TEMPLATE_LANGUAGE ?? "tr" };
}

export function isNoticeConfigured() {
  return readConfig() !== null;
}

export async function notifyShop(to: string, visitor: string, product: string): Promise<NoticeStatus> {
  const config = readConfig();
  if (!config || !to) return "off";
  try {
    const response = await fetch(`https://graph.facebook.com/${apiVersion}/${config.sender}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        messaging_product: "whatsapp", recipient_type: "individual", to: `+${to}`, type: "template",
        template: {
          name: config.template, language: { code: config.language },
          components: [{ type: "body", parameters: [visitor, product].map((text) => ({ type: "text", text })) }],
        },
      }),
    });
    if (!response.ok) console.error("WhatsApp bildirimi reddedildi:", response.status);
    return response.ok ? "sent" : "failed";
  } catch {
    console.error("WhatsApp bildirimi gönderilemedi.");
    return "failed";
  }
}
