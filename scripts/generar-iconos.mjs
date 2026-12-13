// Genera los íconos PNG de la PWA a partir del logo. Uso: node scripts/generar-iconos.mjs
import sharp from "sharp";

const LOGO = "src/assets/logo.svg";

for (const size of [192, 512]) {
  await sharp(LOGO, { density: 512 })
    .resize(size, size)
    .png()
    .toFile(`public/icons/icon-${size}.png`);
  console.log(`public/icons/icon-${size}.png`);
}

// Versión "maskable": el logo al 80 % sobre fondo de color, para que Android pueda recortarlo en círculo.
const inner = await sharp(LOGO, { density: 512 }).resize(410, 410).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: "#4f46e5" } })
  .composite([{ input: inner, gravity: "center" }])
  .png()
  .toFile("public/icons/icon-maskable-512.png");
console.log("public/icons/icon-maskable-512.png");
