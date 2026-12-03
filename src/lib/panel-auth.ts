import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { deletePanelSession, hasPanelSession, savePanelSession } from "@/lib/catalog-store";

const sessionCookie = "kuyumcu_panel";
const sessionSeconds = 8 * 60 * 60;
const digest = (value: string) => createHash("sha256").update(value).digest();
const sessionHash = (token: string, configuredPassword: string) =>
  createHash("sha256").update(token).update("\0").update(configuredPassword).digest("hex");

function password() {
  const configured = process.env.KUYUMCU_ADMIN_PASSWORD;
  return configured && configured.length >= 20 ? configured : null;
}

export function isPanelConfigured() {
  return password() !== null;
}

export async function isPanelSignedIn() {
  const token = (await cookies()).get(sessionCookie)?.value;
  const configuredPassword = password();
  return Boolean(configuredPassword && token && await hasPanelSession(sessionHash(token, configuredPassword)));
}

export async function signInToPanel(candidate: string) {
  const expected = password();
  if (!expected || !timingSafeEqual(digest(expected), digest(candidate))) return false;
  const cookieStore = await cookies();
  const previousToken = cookieStore.get(sessionCookie)?.value;
  if (previousToken) await deletePanelSession(sessionHash(previousToken, expected));
  const token = randomBytes(32).toString("hex");
  await savePanelSession(sessionHash(token, expected), Date.now() + sessionSeconds * 1000);
  const host = (await headers()).get("host");
  const local = /^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host ?? "");
  cookieStore.set(sessionCookie, token, {
    httpOnly: true,
    secure: !local,
    sameSite: "lax",
    path: "/",
    maxAge: sessionSeconds,
  });
  return true;
}

export async function signOutOfPanel() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookie)?.value;
  const configuredPassword = password();
  if (token && configuredPassword) await deletePanelSession(sessionHash(token, configuredPassword));
  cookieStore.delete(sessionCookie);
}
