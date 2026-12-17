import sharp from 'sharp'
const print = sharp('tools/logo.webp').extract({ left: 69, top: 59, width: 346, height: 356 })
await print.clone().webp({ quality: 94 }).toFile('public/costamix.webp')
await print.clone().png().toFile('tools/door.png')
// White roundel on the lime band, printed twice around the mixer.
const logo = await print.clone().resize(434, 446).png().toBuffer()
const stripe = Buffer.from(`<svg width="1536" height="1024" xmlns="http://www.w3.org/2000/svg">
<rect width="100%" height="100%" fill="white"/>
<path fill="#88cb24" d="M0 342H1536V586H0Z"/>
<ellipse cx="804" cy="502" rx="252" ry="260" fill="white"/></svg>`)
const decal = await sharp(logo)
  .composite([
    {
      input: Buffer.from(
        '<svg width="434" height="446" xmlns="http://www.w3.org/2000/svg"><ellipse cx="217" cy="223" rx="242" ry="253"/></svg>',
      ),
      blend: 'dest-in',
    },
  ])
  .png()
  .toBuffer()
const band = await sharp(stripe)
  .composite([{ input: decal, left: 587, top: 279 }])
  .png()
  .toBuffer()
await sharp(band).png().toFile('tools/drum.png')
