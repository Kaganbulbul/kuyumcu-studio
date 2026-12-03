"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { guardedSignIn, samePassword } from "@/lib/login-guard";
import { safeReturnPath, siteCookie, siteCookieSeconds, sitePassword, siteToken } from "@/lib/site-gate";

export async function enterSite(form: FormData) {
  const back = safeReturnPath(form.get("sonra"));
  const password = sitePassword();
  if (!password) redirect(back);
  const candidate = form.get("password");
  const result = await guardedSignIn("site", () =>
    typeof candidate === "string" && candidate.length <= 256 && samePassword(candidate, password));
  if (result !== "ok") {
    redirect(`/giris?notice=${result}` + (back === "/" ? "" : `&sonra=${encodeURIComponent(back)}`));
  }
  const host = (await headers()).get("host");
  const local = /^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host ?? "");
  (await cookies()).set(siteCookie, siteToken(password), {
    httpOnly: true, secure: !local, sameSite: "lax", path: "/", maxAge: siteCookieSeconds,
  });
  redirect(back);
}
