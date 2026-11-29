import { readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const assets = await readdir("dist/assets");
const paths = [
  "./",
  "./index.html",
  "./landscape.webp",
  "./icon-192.png",
  "./icon-512.png",
  "./manifest.webmanifest",
  ...assets.map((x) => "./assets/" + x),
];
const version = createHash("sha256")
  .update(JSON.stringify(paths))
  .digest("hex")
  .slice(0, 12);
await writeFile(
  "dist/sw.js",
  `const prefix='dayflow-'+self.registration.scope, cache=prefix+'-${version}', urls=${JSON.stringify(paths)};
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(urls))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix+'-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET' && e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(cache).then(async c=>(await c.match(e.request,{ignoreVary:true}))||(e.request.mode==='navigate'&&await c.match('./index.html'))||fetch(e.request)));});`,
);
