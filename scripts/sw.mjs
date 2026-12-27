import { readdirSync, writeFileSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const paths = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js')
  .map((f) => f.parentPath.slice(4) + '/' + f.name)
const hash = createHash('sha256')
for (const p of paths.sort()) hash.update(p).update(readFileSync('dist' + p))
writeFileSync(
  'dist/sw.js',
  `const version='maylab-${hash.digest('hex').slice(0, 16)}',assets=${JSON.stringify(paths)}
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(assets))))
self.addEventListener('message',e=>{if(e.data==='activate')self.skipWaiting()})
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('maylab-')&&k!==version)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==location.origin||u.search)return
 const path=u.pathname==='/'?'/index.html':u.pathname
 if(assets.includes(path))e.respondWith(caches.open(version).then(async c=>(await c.match(path))||fetch(e.request)))
})`,
)
