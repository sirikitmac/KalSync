import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

/**
 * After the build, list every script and stylesheet in dist/assets inside dist/sw.js,
 * so the installed app can open any page offline, not only the pages already visited.
 */
function precacheList(): Plugin {
  let outDir = 'dist'
  return {
    name: 'kadaan-precache-list',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir
    },
    closeBundle() {
      const files = readdirSync(join(outDir, 'assets'))
        .filter((f) => /\.(js|css)$/.test(f))
        .map((f) => `/assets/${f}`)
      const sw = join(outDir, 'sw.js')
      const src = readFileSync(sw, 'utf8')
      const version = files.join('').length.toString(36) + files.length
      writeFileSync(sw, src.replace('const PRECACHE = []', `const PRECACHE = ${JSON.stringify(files)}`).replace("'kadaan-v1'", `'kadaan-${version}'`))
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), precacheList()],
})
