import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'

// Однофайловая сборка для показа проекта с локального диска.
const { output } = await build({
  configFile: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  esbuild: { jsx: 'automatic' },
  build: {
    write: false,
    assetsInlineLimit: 1000000,
    cssCodeSplit: false,
    rollupOptions: {
      input: 'src/main.jsx',
      output: { format: 'iife', inlineDynamicImports: true },
    },
  },
})
const css = output.find((asset) => asset.fileName.endsWith('.css')).source
const js = output.find((item) => item.type === 'chunk').code.replaceAll('</script>', '<\\/script>')
const html = (await readFile('index.html', 'utf8'))
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(/<script[^>]+><\/script>/, () => '<script>' + js + '</script>')
  .replaceAll('./car.png', 'data:image/png;base64,' + (await readFile('public/car.png', 'base64')))
  .replaceAll(
    './mark.svg',
    'data:image/svg+xml;base64,' + (await readFile('public/mark.svg', 'base64')),
  )
await writeFile('PitLane.html', html)

