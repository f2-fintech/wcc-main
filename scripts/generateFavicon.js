const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

function createIco(pngBuffers) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngBuffers.length, 4);

  let offset = 6 + pngBuffers.length * 16;
  const dirEntries = [];
  for (const img of pngBuffers) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(img.width >= 256 ? 0 : img.width, 0);
    entry.writeUInt8(img.height >= 256 ? 0 : img.height, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(img.buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += img.buffer.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffers.map((b) => b.buffer)]);
}

async function generate() {
  const sourceImage = 'C:/Users/dell/.gemini/antigravity-ide/brain/f4466f8f-4e15-468d-86d6-577ec2347490/white_coat_badge_1793594634460.jpg';
  const size = 512;
  const radius = 115;
  const maskSvg = Buffer.from(
    '<svg width="' + size + '" height="' + size + '">' +
    '<rect x="0" y="0" width="' + size + '" height="' + size + '" rx="' + radius + '" ry="' + radius + '" fill="#ffffff" />' +
    '</svg>'
  );

  // Generate high-res 512x512 master PNG with smooth squircle transparency
  const masterBuffer = await sharp(sourceImage)
    .extract({ left: 35, top: 35, width: 1024 - 70, height: 1024 - 70 })
    .resize(size, size)
    .composite([{ input: maskSvg, blend: 'dest-in' }])
    .png()
    .toBuffer();

  // Multi-size ICO: 16, 32, 48, 64, 128, 256
  const icoSizes = [16, 32, 48, 64, 128, 256];
  const pngBuffers = [];
  for (const s of icoSizes) {
    const buf = await sharp(masterBuffer).resize(s, s).png().toBuffer();
    pngBuffers.push({ width: s, height: s, buffer: buf });
  }
  const icoBuffer = createIco(pngBuffers);

  // 180x180 for Apple touch icon
  const appleTouchBuffer = await sharp(masterBuffer).resize(180, 180).png().toBuffer();

  const rootDir = path.resolve(__dirname, '..');

  // 1. src/app/favicon.ico
  fs.writeFileSync(path.join(rootDir, 'src/app/favicon.ico'), icoBuffer);
  console.log('Updated src/app/favicon.ico');

  // 2. src/app/icon.png
  fs.writeFileSync(path.join(rootDir, 'src/app/icon.png'), masterBuffer);
  console.log('Created src/app/icon.png');

  // 3. src/app/apple-icon.png
  fs.writeFileSync(path.join(rootDir, 'src/app/apple-icon.png'), appleTouchBuffer);
  console.log('Created src/app/apple-icon.png');

  // 4. public/favicon.ico
  fs.writeFileSync(path.join(rootDir, 'public/favicon.ico'), icoBuffer);
  console.log('Created public/favicon.ico');

  // 5. public/icon.png
  fs.writeFileSync(path.join(rootDir, 'public/icon.png'), masterBuffer);
  console.log('Created public/icon.png');

  // 6. public/apple-touch-icon.png
  fs.writeFileSync(path.join(rootDir, 'public/apple-touch-icon.png'), appleTouchBuffer);
  console.log('Created public/apple-touch-icon.png');

  // 7. public/images/white-coat-icon.png
  fs.writeFileSync(path.join(rootDir, 'public/images/white-coat-icon.png'), masterBuffer);
  console.log('Created public/images/white-coat-icon.png');

  console.log('All icons successfully created!');
}

generate().catch(console.error);
