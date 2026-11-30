// Serves site/ the way GitHub Pages does: the case study at /Nudge/ and the prototype at
// /Nudge/app/. Used by the case study checks.
//   node scripts/serve-site.mjs [port]   (default 4174)
import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createGzip } from 'node:zlib'

const ROOT = fileURLToPath(new URL('../site/', import.meta.url))
const PORT = Number(process.argv[2] ?? 4174)
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.avif': 'image/avif', '.woff2': 'font/woff2', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.txt': 'text/plain',
  '.webm': 'video/webm', '.mp4': 'video/mp4',
}

createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname === '/' ) { res.writeHead(302, { location: '/Nudge/' }); return res.end() }
  if (!url.pathname.startsWith('/Nudge/')) { res.writeHead(404); return res.end('not found') }
  let file = normalize(join(ROOT, decodeURIComponent(url.pathname.slice('/Nudge/'.length))))
  if (!file.startsWith(normalize(ROOT))) { res.writeHead(403); return res.end() }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) { res.writeHead(404); return res.end('not found') }
  const type = TYPES[extname(file)] ?? 'application/octet-stream'
  // Byte ranges, as GitHub Pages serves them: video players ask for parts of the file.
  const size = statSync(file).size
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '')
  if (range) {
    const start = range[1] ? Number(range[1]) : size - Number(range[2])
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
    if (start >= size || start > end) { res.writeHead(416, { 'content-range': `bytes */${size}` }); return res.end() }
    res.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1, 'cache-control': 'no-cache' })
    return createReadStream(file, { start, end }).pipe(res)
  }
  // Gzip text like GitHub Pages does, so local Lighthouse runs measure what visitors get.
  const gzip = /text|javascript|json|svg|manifest/.test(type) && /gzip/.test(req.headers['accept-encoding'] ?? '')
  res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache', 'accept-ranges': 'bytes', ...(gzip ? { 'content-encoding': 'gzip', vary: 'accept-encoding' } : { 'content-length': size }) })
  const stream = createReadStream(file)
  if (gzip) stream.pipe(createGzip()).pipe(res)
  else stream.pipe(res)
}).listen(PORT, () => console.log(`site on http://localhost:${PORT}/Nudge/`))
