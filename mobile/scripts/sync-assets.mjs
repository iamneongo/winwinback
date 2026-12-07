import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const mobile = fileURLToPath(new URL("../", import.meta.url));
const root = path.resolve(mobile, "..");
const images = [
  "dashboard-link-panorama-v1.webp",
  "landing-sky-v2.webp",
  "landing-hero-mascot-v3.webp",
  "dashboard-overview-wallet-promo-v5.webp",
  "dashboard-wallet-promo-v5.webp",
  "dashboard-security-promo-v3.webp",
  "dashboard-cashback-tracking-promo-v3.webp",
  "lucky-draw-mascot-v1.webp",
  "lucky-draw-hero-v2.webp",
  "lucky-draw-stage-v1.webp",
  "contact-support-mascot-v4.webp",
  "logo-shopee.png",
  "logo-tiktok-128.png",
];
mkdirSync(path.join(mobile, "assets/images"), { recursive: true });
for (const name of images)
  copyFileSync(
    path.join(root, "public/images", name),
    path.join(mobile, "assets/images", name),
  );
copyFileSync(
  path.join(root, "public/icons/pwa-512.png"),
  path.join(mobile, "assets/icon.png"),
);
// Keep the exact web SVG artwork, rather than replacing it with similar icons.
const source = readFileSync(
  path.join(root, "src/components/dashboard/MetricIcon.tsx"),
  "utf8",
);
const svgs = [...source.matchAll(/<svg\b[\s\S]*?<\/svg>/g)].map(([svg]) =>
  svg
    .replace(/ aria-hidden="true"/g, "")
    .replace(/ className="[^"]*"/g, "")
    .replace(
      /(strokeWidth|strokeLinecap|strokeLinejoin|stopColor|strokeDasharray)=/g,
      (attribute) =>
        attribute.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
    ),
);
writeFileSync(
  path.join(mobile, "src/artwork.ts"),
  `// Generated from web MetricIcon.tsx by npm run sync:assets.\nexport const metricArtwork = ${JSON.stringify(svgs.slice(0, 4), null, 2)};\nexport const stepArtwork = ${JSON.stringify(svgs.slice(4), null, 2)};\n`,
);
console.log(
  `Synced ${images.length} images, app icon and ${svgs.length} SVGs from the web.`,
);
writeFileSync(
  path.join(mobile, "src/banks.ts"),
  `// Synced from src/lib/banks.ts.\n${readFileSync(path.join(root, "src/lib/banks.ts"), "utf8")}`,
);
