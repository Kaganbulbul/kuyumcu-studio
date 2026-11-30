import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

mkdirSync(".data", { recursive: true, mode: 0o700 });
try {
  writeFileSync(".data/panel-password", randomBytes(24).toString("base64url") + "\n", { flag: "wx", mode: 0o600 });
  console.log("Yerel panel parolası .data/panel-password dosyasında oluşturuldu.");
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  console.log("Mevcut yerel panel parolası korundu.");
}
