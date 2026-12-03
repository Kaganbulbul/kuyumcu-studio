import type { Metadata } from "next";
import { connection } from "next/server";
import { store } from "@/lib/catalog";
import { safeReturnPath } from "@/lib/site-gate";
import { SubmitButton } from "../panel/panel-controls";
import styles from "../panel/panel.module.css";
import { enterSite } from "./actions";

export const metadata: Metadata = { title: `Giriş · ${store.fullName}` };

const notices: Record<string, string> = {
  wrong: "Parola geçersiz.",
  locked: "Çok fazla hatalı deneme yapıldı. 15 dakika sonra tekrar deneyin.",
};

export default async function SiteSignIn({ searchParams }: PageProps<"/giris">) {
  await connection();
  const params = await searchParams;
  const notice = typeof params.notice === "string" && Object.hasOwn(notices, params.notice) ? notices[params.notice] : undefined;
  return (
    <main className={`${styles.panel} ${styles.login}`}>
      <h1>{store.fullName}</h1>
      <p>Bu demo parola ile korunuyor.</p>
      {notice && <p className={styles.notice} role="alert">{notice}</p>}
      <form action={enterSite} className={styles.form}>
        <input type="hidden" name="sonra" value={safeReturnPath(params.sonra)} />
        <label>Parola<input type="password" name="password" autoComplete="current-password" required maxLength={256} autoFocus /></label>
        <SubmitButton>Siteye gir</SubmitButton>
      </form>
    </main>
  );
}
