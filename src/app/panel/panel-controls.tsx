"use client";

import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { newCategoryOption } from "@/lib/categories";
import { campaignIcons, campaignTextColor, type Campaign } from "@/lib/site-content";
import styles from "./panel.module.css";

export function SubmitButton({ children, className = styles.primary, confirm, label }: {
  children: ReactNode;
  className?: string;
  confirm?: string;
  label?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} aria-disabled={pending} aria-label={label} onClick={(event) => {
      if (pending || (confirm && !window.confirm(confirm))) event.preventDefault();
    }}>
      {pending ? "Kaydediliyor…" : children}
    </button>
  );
}

// Hosts such as Vercel accept about 4.5 MB per request, so photos are shrunk in the
// browser first. The server still re-encodes them, so this only drops pixels it would drop anyway.
const uploadByteLimit = 4_000_000;
const preparing = "Fotoğraflar hazırlanıyor, lütfen bekleyin.";

async function shrinkPhoto(file: File, maxSide: number) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
  if (!blob) throw new Error("Fotoğraf");
  // Keep the original when it is already smaller.
  return blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
}

/** Shrinks the chosen photos in place. Returns an error message, or "" when the files are ready. */
async function preparePhotos(input: HTMLInputElement, maxSide: number, byteLimit: number) {
  const files = [...input.files ?? []];
  if (files.some((file) => file.size > byteLimit)) return "Bir fotoğraf 8 MB’yi geçmemeli.";
  // Submitting is blocked while the photos are being prepared.
  input.setCustomValidity(preparing);
  try {
    const shrunk = await Promise.all(files.map((file) => shrinkPhoto(file, maxSide)));
    if (shrunk.reduce((sum, file) => sum + file.size, 0) > uploadByteLimit) return "Fotoğraflar birlikte çok büyük. Daha az fotoğraf seçin.";
    const transfer = new DataTransfer();
    shrunk.forEach((file) => transfer.items.add(file));
    input.files = transfer.files;
    return "";
  } catch {
    return "Fotoğraf okunamadı. JPEG, PNG veya WebP seçin.";
  } finally {
    input.setCustomValidity("");
  }
}

export function PhotoPicker({ limit, byteLimit }: { limit: number; byteLimit: number }) {
  const [names, setNames] = useState<string[]>([]);
  const [problem, setProblem] = useState("");
  return (
    <>
      <label>Yeni fotoğraf ekle
        <input name="photos" type="file" multiple accept="image/jpeg,image/png,image/webp" aria-describedby="photo-help" onChange={async (event) => {
          const input = event.currentTarget;
          const files = [...input.files ?? []];
          if (files.length > limit) {
            setProblem(`En fazla ${limit} fotoğraf ekleyebilirsin.`);
            input.value = "";
            setNames([]);
            return;
          }
          setProblem(files.length ? preparing : "");
          const error = await preparePhotos(input, 1600, byteLimit);
          setProblem(error);
          if (error) input.value = "";
          setNames(error ? [] : files.map((file) => file.name));
        }} />
      </label>
      {names.length > 0 && <p>Seçilen: {names.join(", ")}</p>}
      {problem && <p role={problem === preparing ? "status" : "alert"}>{problem}</p>}
    </>
  );
}

export function ImagePicker({ byteLimit }: { byteLimit: number }) {
  const [problem, setProblem] = useState("");
  return (
    <>
      <label>Yeni fotoğraf<input name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={async (event) => {
        const input = event.currentTarget;
        setProblem(input.files?.length ? preparing : "");
        const error = await preparePhotos(input, 2000, byteLimit);
        setProblem(error);
        if (error) input.value = "";
      }} /></label>
      {problem && <p role={problem === preparing ? "status" : "alert"}>{problem}</p>}
    </>
  );
}

export function CampaignPreview({ initial, children }: { initial: Campaign; children: ReactNode }) {
  const [{ messages, color, icon }, setPreview] = useState({ messages: initial.messages, color: initial.color, icon: initial.icon });
  return (
    <div onInput={(event) => {
      const form = event.currentTarget.querySelector("form");
      if (!form) return;
      const fields = new FormData(form);
      setPreview({
        messages: fields.getAll("message").map(String).filter((item) => item.trim()),
        color: String(fields.get("color")), icon: String(fields.get("icon")),
      });
    }}>
      <p className={styles.previewLabel}>Önizleme</p>
      <div className={styles.preview} style={{ background: color, color: campaignTextColor(color) }}>
        {(messages.length ? messages : ["Duyuru metni yaz"]).map((message, index) => (
          <p key={index}>{campaignIcons[icon] && <svg viewBox="0 0 24 24" aria-hidden="true"><path d={campaignIcons[icon].path} /></svg>}{message}</p>
        ))}
      </div>
      {children}
    </div>
  );
}

/** Category select with a "new category" choice that asks for the name right there. */
const purityChoices = [333, 585, 916];
const manualPurity = "elle";

/** Common gold purities, or any other value typed by hand. Empty means the product has no price. */
export function PurityPicker({ value }: { value: number | null }) {
  const initial = value === null ? "" : purityChoices.includes(value) ? String(value) : manualPurity;
  const [choice, setChoice] = useState(initial);
  return (
    <div className={styles.categoryPicker}>
      <label>Ayar milyemi<select name={choice === manualPurity ? undefined : "purity"} value={choice} onChange={(event) => setChoice(event.target.value)}>
        <option value="">Seçin</option>
        {purityChoices.map((purity) => <option key={purity} value={purity}>{purity}</option>)}
        <option value={manualPurity}>Elle yaz</option>
      </select></label>
      {choice === manualPurity && (
        <label>Milyem<input name="purity" inputMode="numeric" pattern="\d{1,4}" required defaultValue={value ?? ""} placeholder="Örneğin 750" autoFocus={initial !== manualPurity} /></label>
      )}
    </div>
  );
}

export function CategoryPicker({ categories, value, nameLimit }: { categories: string[]; value: string; nameLimit: number }) {
  const [creating, setCreating] = useState(false);
  return (
    <div className={styles.categoryPicker}>
      <label>Kategori<select name="category" defaultValue={value} required onChange={(event) => setCreating(event.target.value === newCategoryOption)}>
        <option value="" disabled>Kategori seçin</option>
        {categories.map((category) => <option key={category}>{category}</option>)}
        <option value={newCategoryOption}>+ Yeni kategori ekle</option>
      </select></label>
      {creating && (
        <label>Yeni kategori adı<input name="newCategory" required maxLength={nameLimit} placeholder="Örneğin Halhal" autoFocus aria-describedby="new-category-help" /></label>
      )}
      {creating && <p id="new-category-help" className={styles.hint}>Ürünü kaydettiğinde kategori de oluşur ve vitrinde görünür.</p>}
    </div>
  );
}
