import sharp from "sharp";
import { fileURLToPath } from "node:url";

const assets = fileURLToPath(new URL("../mobile/assets/", import.meta.url));
// Reuse the approved single-color brand mark rather than redrawing the arrow.
const { data, info } = await sharp(assets + "animations/launch-logo.png")
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  const alpha = Math.max(
    0,
    Math.min(255, Math.round(((data[i + 1] - 70) / (233 - 70)) * data[i + 3])),
  );
  data[i] = data[i + 1] = data[i + 2] = 255;
  data[i + 3] = alpha;
}
// Center the actual arrow bounds, not the offset square of the source artwork.
const mark = await sharp(data, { raw: info }).trim().png().toBuffer();
async function icon(name, size, markWidth, background, color) {
  const resized = await sharp(mark)
    .resize({ width: markWidth })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < resized.data.length; i += 4) {
    resized.data[i] = color[0];
    resized.data[i + 1] = color[1];
    resized.data[i + 2] = color[2];
  }
  const foreground = await sharp(resized.data, { raw: resized.info })
    .png()
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background },
  })
    .composite([
      {
        input: foreground,
        left: Math.floor((size - resized.info.width) / 2),
        top: Math.floor((size - resized.info.height) / 2),
      },
    ])
    .png()
    .toFile(assets + name);
}
const lime = [183, 233, 97];
// Android's adaptive foreground is 108dp with a 66dp safe circle. Keeping
// the mark 48dp wide protects the arrow under OEM masks and parallax zoom.
await icon("adaptive-foreground.png", 1080, 480, "#00000000", lime);
await icon("adaptive-monochrome.png", 1080, 480, "#00000000", [255, 255, 255]);
await icon("launcher-icon.png", 1024, 620, "#0b2c46", lime);
await icon("notification-icon.png", 96, 56, "#00000000", [255, 255, 255]);
await icon("notification-logo.png", 256, 144, "#0b2c46", lime);
console.log("Generated safe-area launcher, adaptive and notification icons.");
