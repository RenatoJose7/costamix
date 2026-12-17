import { build } from 'esbuild'
import { chromium } from 'playwright'
import sharp from 'sharp'

const count = 24
const output = await build({
  entryPoints: ['tools/usina-scene.mjs'],
  bundle: true,
  write: false,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: output.outputFiles[0].text })
  const frames = []
  for (let i = 0; i < count; i++) {
    const base64 = await page.evaluate(progress => window.usinaFrame(progress), i / (count - 1))
    frames.push({ input: Buffer.from(base64, 'base64'), left: 0, top: 500 * i })
  }
  await sharp(frames[0].input).webp({ quality: 87 }).toFile('public/usina-maquete.webp')
  await sharp({ create: { width: 800, height: 500 * count, channels: 4, background: '#0000' } })
    .composite(frames).webp({ quality: 77, effort: 6 }).toFile('public/usina-giro.webp')
} finally {
  await browser.close()
}
