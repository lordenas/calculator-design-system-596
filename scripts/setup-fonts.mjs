#!/usr/bin/env node
/**
 * Downloads Roboto-Regular.ttf to public/fonts for PDF export (Cyrillic support).
 * Run once: pnpm run setup:fonts
 */
import fs from "fs";
import path from "path";
import https from "https";

const FONT_URLS = [
  "https://cdn.jsdelivr.net/gh/googlefonts/roboto@main/src/hinted/Roboto-Regular.ttf",
  "https://cdn.jsdelivr.net/gh/google/fonts@main/apache/roboto/static/Roboto-Regular.ttf",
];

const OUT_DIR = path.join(process.cwd(), "public", "fonts");
const OUT_FILE = path.join(OUT_DIR, "Roboto-Regular.ttf");

function download(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          download(res.headers.location).then(resolve).catch(reject);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => resolve(Buffer.concat(chunks)));
      })
      .on("error", reject);
  });
}

fs.mkdirSync(OUT_DIR, { recursive: true });

(async () => {
  for (const url of FONT_URLS) {
    try {
      const buf = await download(url);
      if (buf.length < 1000) throw new Error("File too small");
      fs.writeFileSync(OUT_FILE, buf);
      console.log("Font saved to public/fonts/Roboto-Regular.ttf");
      process.exit(0);
    } catch (e) {
      console.warn("Try failed:", url, e.message);
    }
  }
  console.error("Failed to download font from any source.");
  process.exit(1);
})();
