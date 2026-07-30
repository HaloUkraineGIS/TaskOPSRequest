// Копіює статичні файли Calcite Components (іконки, t9n-переклади тощо) у public/assets.
// Vite копіює вміст public/ у корінь dist/ як є, тому після цього кроку файли
// опиняться саме там, де Calcite їх і шукає за замовчуванням: <base>/assets/...
// Запускається автоматично через npm-хуки "postinstall" і "prebuild" (див. package.json),
// тому працює однаково і локально (Windows/Mac/Linux), і в GitHub Actions.
import { existsSync, rmSync, cpSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const src = join(root, "node_modules", "@esri", "calcite-components", "dist", "calcite", "assets");
const dest = join(root, "public", "assets");

if (!existsSync(src)) {
  console.error("[copy-calcite-assets] Не знайдено вихідну папку:", src);
  console.error("[copy-calcite-assets] Переконайтесь, що виконано `npm install` перед цим скриптом.");
  process.exit(1);
}

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true });

console.log(`[copy-calcite-assets] Скопійовано Calcite assets -> ${dest}`);
