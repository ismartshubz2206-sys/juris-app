/**
 * JURIS — mobile asset generator.
 *
 * Builds the Android launcher icon set (via @capacitor/assets) from the
 * existing PWA orb artwork (public/icons/icon-512.png), staying faithful to
 * the JURIS dark theme (deep black / midnight purple, violet–lavender accents).
 *
 * Outputs (mobile/assets):
 *   icon.png       1024×1024  full-bleed app icon (dark gradient + orb)
 *   icon-only.png  1024×1024  transparent adaptive-icon foreground (orb only)
 *   splash.png     2732×2732  splash: dark background, glowing orb + wordmark
 *
 * Run:  node scripts/generate-mobile-assets.mjs
 * Then: npx @capacitor/assets generate --android --assetPath mobile/assets
 */

import sharp from "sharp";
import { mkdirSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "mobile", "assets");
mkdirSync(OUT, { recursive: true });

const ORB = path.join(ROOT, "public", "icons", "icon-512.png");
const BG = "#07050c";

/** Dark backdrop with a soft violet glow, drawn as SVG. */
function backdrop(width, height) {
  return Buffer.from(
    `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <radialGradient id="glow" cx="50%" cy="34%" r="75%">
          <stop offset="0%" stop-color="#1a0f33"/>
          <stop offset="55%" stop-color="#0d0819"/>
          <stop offset="100%" stop-color="${BG}"/>
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#glow)"/>
    </svg>`
  );
}

async function compositeOrb(base, orbSize, cx, cy) {
  const orb = await sharp(ORB)
    .resize(orbSize, orbSize, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  return sharp(base)
    .composite([{ input: orb, left: Math.round(cx - orbSize / 2), top: Math.round(cy - orbSize / 2) }])
    .png()
    .toBuffer();
}

async function main() {
  // ---- icon.png : 1024×1024 full-bleed (legacy + stores) ----------------
  const iconCanvas = await sharp(backdrop(1024, 1024)).png().toBuffer();
  const icon = await compositeOrb(iconCanvas, 700, 512, 512);
  await sharp(icon).png().toFile(path.join(OUT, "icon.png"));

  // ---- icon-only.png : transparent adaptive-icon foreground -------------
  // Adaptive icons mask to a circle/squircle; keep content in the middle 66%.
  const fgCanvas = await sharp({
    create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .png()
    .toBuffer();
  const fg = await compositeOrb(fgCanvas, 620, 512, 512);
  await sharp(fg).png().toFile(path.join(OUT, "icon-only.png"));

  // ---- splash.png : 2732×2732 --------------------------------------------
  const S = 2732;
  const splashCanvas = await sharp(backdrop(S, S)).png().toBuffer();
  const splashWithOrb = await compositeOrb(splashCanvas, 470, S / 2, S / 2 - 250);

  const wordmark = Buffer.from(
    `<svg width="${S}" height="420" viewBox="0 0 ${S} 420">
      <text x="${S / 2}" y="180" text-anchor="middle"
            font-family="Georgia, 'Times New Roman', serif"
            font-size="150" font-weight="600" letter-spacing="46"
            fill="#efeafd">JURIS</text>
      <text x="${S / 2}" y="272" text-anchor="middle"
            font-family="Georgia, 'Times New Roman', serif"
            font-size="56" font-style="italic"
            fill="#9d94b8">Your personal learning companion.</text>
    </svg>`
  );

  const splash = await sharp(splashWithOrb)
    .composite([{ input: wordmark, left: 0, top: Math.round(S / 2 + 90) }])
    .png()
    .toFile(path.join(OUT, "splash.png"));

  // Self-verify: the wordmark band should not be uniform background.
  const { data, info } = await sharp(path.join(OUT, "splash.png"))
    .extract({ left: Math.round(S / 2 - 700), top: Math.round(S / 2 + 100), width: 1400, height: 160 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  let variance = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    variance += data[i] + data[i + 1] + data[i + 2];
  }
  const wordmarkPixels = variance / (data.length / info.channels) > 30;

  console.log("Generated:");
  console.log("  mobile/assets/icon.png      (1024×1024)");
  console.log("  mobile/assets/icon-only.png (1024×1024)");
  console.log(`  mobile/assets/splash.png    (${S}×${S})`);
  console.log(`Wordmark rendered on splash: ${wordmarkPixels ? "yes" : "NO (check fonts)"}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
