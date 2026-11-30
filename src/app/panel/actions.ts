"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { saveCatalogProduct, saveShopSettings } from "@/lib/catalog-store";
import { categories } from "@/lib/categories";
import { isPanelSignedIn, signInToPanel, signOutOfPanel } from "@/lib/panel-auth";

function text(form: FormData, name: string) {
  const field = form.get(name);
  return typeof field === "string" ? field.trim() : "";
}

export async function login(form: FormData) {
  const candidate = form.get("password");
  if (typeof candidate !== "string" || candidate.length > 256 || !(await signInToPanel(candidate))) {
    redirect("/panel?notice=login");
  }
  redirect("/panel");
}

export async function logout() {
  await signOutOfPanel();
  redirect("/panel");
}

function safeWebsite(value: string) {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.origin;
  } catch {
    return null;
  }
  return null;
}

export async function saveSettings(form: FormData) {
  if (!(await isPanelSignedIn())) redirect("/panel");
  const whatsapp = text(form, "whatsapp").replace(/[+\s()-]/g, "");
  const address = text(form, "address");
  const website = safeWebsite(text(form, "website"));
  const phone = text(form, "phone");
  const email = text(form, "email");
  const legalName = text(form, "legalName");
  const history = text(form, "history");
  if ((whatsapp && !/^[1-9]\d{7,14}$/.test(whatsapp)) || address.length > 300 || website === null ||
      (phone && !/^\+?[0-9 ()-]{7,20}$/.test(phone)) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
      email.length > 120 || legalName.length > 200 || history.length > 1500) {
    redirect("/panel?notice=settings-invalid#magaza");
  }
  saveShopSettings({ whatsapp, address, website, phone, email, legalName, history });
  revalidatePath("/");
  revalidatePath("/urun/[id]", "page");
  redirect("/panel?notice=settings-saved#magaza");
}

async function readPhoto(form: FormData) {
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return form.has("removePhoto") ? null : undefined;
  if (file.size > 750_000) throw new Error("Fotoğraf boyutu");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const hex = Buffer.from(bytes.subarray(0, 12)).toString("hex");
  if (hex.startsWith("ffd8ff")) return { bytes, type: "image/jpeg" as const };
  if (hex.startsWith("89504e470d0a1a0a")) return { bytes, type: "image/png" as const };
  if (hex.startsWith("52494646") && hex.slice(16, 24) === "57454250") {
    return { bytes, type: "image/webp" as const };
  }
  throw new Error("Fotoğraf biçimi");
}

export async function saveProduct(form: FormData) {
  if (!(await isPanelSignedIn())) redirect("/panel");
  const id = text(form, "id") || undefined;
  if (id && !/^[a-z0-9-]{1,64}$/.test(id)) redirect("/panel");
  const revision = Number(text(form, "revision"));
  const editor = id ? `/panel?urun=${encodeURIComponent(id)}&` : "/panel?urun=yeni&";
  const name = text(form, "name");
  const category = text(form, "category");
  const material = text(form, "material");
  const description = text(form, "description");
  const grams = text(form, "grams").replace(",", ".");
  const purity = text(form, "purity");
  const additional = text(form, "additional");
  const hasInputs = Boolean(grams || purity || additional);
  const [wholeGrams, decimals = ""] = grams.split(".");
  const weightMilligrams = Number(wholeGrams) * 1000 + Number(decimals.padEnd(3, "0"));
  const purityMillesimal = Number(purity);
  const additionalMillesimal = Number(additional);

  if (!name || name.length > 100 || !categories.includes(category) || material.length > 120 ||
      description.length > 1200 || !Number.isSafeInteger(revision) || revision < 0) {
    redirect(editor + "notice=invalid#urun-formu");
  }
  if (hasInputs && (
    !/^\d{1,5}(?:\.\d{1,3})?$/.test(grams) || weightMilligrams <= 0 ||
    !/^\d{1,4}$/.test(purity) || purityMillesimal < 1 || purityMillesimal > 1000 ||
    !/^\d{1,4}$/.test(additional) || additionalMillesimal > 1000
  )) {
    redirect(editor + "notice=pricing#urun-formu");
  }

  let photo;
  try {
    photo = await readPhoto(form);
  } catch {
    redirect(editor + "notice=photo#urun-formu");
  }
  const savedId = saveCatalogProduct(id, revision, {
    name, category, material, description, photo, published: form.has("published"),
    pricing: hasInputs ? { weightMilligrams, purityMillesimal, additionalMillesimal } : null,
  });
  if (!savedId) redirect(editor + "notice=conflict#urun-formu");
  revalidatePath("/");
  revalidatePath(`/urun/${savedId}`);
  redirect(`/panel?urun=${savedId}&notice=saved#urun-formu`);
}
