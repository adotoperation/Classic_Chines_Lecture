import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "www");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const file of ["index.html", "styles.css", "app.js", "privacy.html"]) {
  fs.copyFileSync(path.join(root, file), path.join(outDir, file));
}

fs.cpSync(path.join(root, "data"), path.join(outDir, "data"), { recursive: true });
console.log("Built Android web bundle into www/ (excluding audio/ to keep APK compact).");
