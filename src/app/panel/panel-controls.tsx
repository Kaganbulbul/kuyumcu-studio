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

export function PhotoPicker({ limit, byteLimit }: { limit: number; byteLimit: number }) {
  const [names, setNames] = useState<string[]>([]);
  const [problem, setProblem] = useState("");
  return (
    <>
      <label>Yeni fotoğraf ekle
        <input name="photos" type="file" multiple accept="image/jpeg,image/png,image/webp" aria-describedby="photo-help" onChange={(event) => {
          const files = [...event.target.files ?? []];
          const tooMany = files.length > limit;
          const tooBig = files.some((file) => file.size > byteLimit) || files.reduce((sum, file) => sum + file.size, 0) > 28_000_000;
          setProblem(tooMany ? `En fazla ${limit} fotoğraf ekleyebilirsin.` : tooBig ? "Bir fotoğraf 8 MB’yi, hepsi birlikte 28 MB’yi geçmemeli." : "");
          if (tooMany || tooBig) event.target.value = "";
          setNames(tooMany || tooBig ? [] : files.map((file) => file.name));
        }} />
      </label>
      {names.length > 0 && <p>Seçilen: {names.join(", ")}</p>}
      {problem && <p role="alert">{problem}</p>}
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
