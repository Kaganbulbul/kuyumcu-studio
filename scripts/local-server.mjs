import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const [mode, ...args] = process.argv.slice(2);
if (mode !== "dev" && (mode !== "preview" || args.length > 0)) {
  throw new Error("Yerel sunucu modu dev veya preview olmalı.");
}

const projectDir = fileURLToPath(new URL("../", import.meta.url));
const nextBin = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const env = { ...process.env };

if (!env.KUYUMCU_ADMIN_PASSWORD) {
  try {
    const passwordFile = new URL("../.data/panel-password", import.meta.url);
    env.KUYUMCU_ADMIN_PASSWORD = readFileSync(passwordFile, "utf8").trim();
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

const nextArgs = mode === "preview"
  ? ["start", "--hostname", "127.0.0.1", "--port", "3100"]
  : ["dev", "--hostname", "127.0.0.1", ...args];
const server = spawn(process.execPath, [nextBin, ...nextArgs], {
  cwd: projectDir,
  env,
  stdio: "inherit",
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.kill(signal));
}
server.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
server.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal === "SIGINT" ? 130 : 143);
});
