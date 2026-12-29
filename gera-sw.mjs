// Escreve sw.js com a lista de arquivos do jogo e uma versão tirada do conteúdo deles. Rode com "npm run sw" antes de publicar.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const raiz = new URL('.', import.meta.url);
export function geraSW() {
  const pastas = ['data', 'hdri', 'js', 'tex'].flatMap(p => readdirSync(new URL(p, raiz), { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => `${f.parentPath.slice(f.parentPath.lastIndexOf(`/${p}`) + 1)}/${f.name}`));
  // as texturas finas do personagem baixam só quando usadas
  const lista = ['estilo.css', 'icone-192.png', 'icone-512.png', 'index.html', 'manifest.webmanifest', ...pastas.filter(f => !/_n?g\.webp$/.test(f))].sort(), h = createHash('sha1');
  for (const f of lista) h.update(f).update(readFileSync(new URL(f, raiz)));
  return `// gerado por gera-sw.mjs: guarda o jogo no aparelho na primeira visita; versão nova troca tudo
const V = 'imperio-${h.digest('hex').slice(0, 10)}', L = ${JSON.stringify(['./', ...lista])};
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(L.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => /^(souzel|imperio)-/.test(n) && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
`;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) writeFileSync(new URL('sw.js', raiz), geraSW());
