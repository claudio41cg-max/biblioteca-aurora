const CACHE = 'libria-v171';
const HOME = './index.html?v=171';
const EDITOR = './nova-estante.html?v=171';
const SCOPE = new URL(self.registration.scope);
const PROJECT_CACHE = /^(aurora|libria)-v\d+$/;
const SETTINGS = './configuracoes.html?v=171';
const NAVIGATION_TIMEOUT_MS = 6000;

async function fetchWithTimeout(resource, milliseconds) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), milliseconds);
  try { return await fetch(resource, {signal: controller.signal}); }
  finally { clearTimeout(timer); }
}

function localResource(url) {
  return url.origin === SCOPE.origin && url.pathname.startsWith(SCOPE.pathname);
}

// Guarde os scripts e estilos versionados pela própria página. A instalação
// só fica pronta quando o catálogo puder ser aberto sem a rede.
// A revisão da cena também atualiza as luzes animadas da árvore natalina no cache offline.
// As versões novas do importador e do banco local habilitam a inclusão progressiva de partes de audiolivros.
// A revisão do fluxo também inclui a união segura de dois cadastros de audiolivro já existentes.
// Os testes do fluxo incremental também acompanham a versão publicada do importador.
// Correção menor no teste de regressão do fluxo de audiolivros.
// Confirmação final do teste de regressão do importador incremental.
// Atualização da validação de extensões para os lotes MP3, M4A e M4B.
// Revisão das asserções de cache do importador de audiolivros.
// O leitor de audiolivros agora atualiza as faixas ao ser restaurado do histórico do Android.
// Testes de regressão acompanham a versão atual do leitor e a retomada após importação.
// O editor inclui a categoria Magia separada das decorações gerais.
// v174: a home aguarda o IndexedDB e mostra apenas o acervo real do aparelho.
// v175: audiolivros aceitam até 300 partes, armazenam Blobs e mesclam duplicatas idênticas com segurança.
// Atalho para o portal externo de livros e acesso separado ao catálogo Notion.
// Link único de instalação: salva o endereço Notion no aparelho antes de instalar o PWA.
// v176: o catálogo Notion abre diretamente da biblioteca principal, sem página intermediária.
// Leitor PDF: restaura a ponta da folha na borda e remove a altura excedente que cortava o conteúdo.
// As verificações de versão do editor foram atualizadas para a nova categoria.
async function prepareHome() {
  const homeURL = new URL(HOME, SCOPE);
  const settingsURL = new URL(SETTINGS, SCOPE);
  const editorURL = new URL(EDITOR, SCOPE);
  const readerURLs = [
    './meus-livros.html','./ler-epub.html','./ouvir-livro.html',
    './ler-online.html','./explorar-livros.html'
  ].map(path => new URL(path, SCOPE));
  const [response, settingsResponse, editorResponse, ...readerResponses] = await Promise.all([
    fetchWithTimeout(homeURL, 12000),
    fetchWithTimeout(settingsURL, 12000),
    fetchWithTimeout(editorURL, 12000),
    ...readerURLs.map(url => fetchWithTimeout(url, 12000))
  ]);
  if (!response.ok) throw new Error('Catálogo indisponível para instalação.');
  if (!settingsResponse.ok) throw new Error('Configurações indisponíveis para instalação.');
  if (!editorResponse.ok) throw new Error('Editor de estantes indisponível para instalação.');
  if (readerResponses.some(page => !page.ok)) throw new Error('Uma das páginas de leitura está indisponível para instalação.');
  const pageResponses = [
    [response,homeURL],[settingsResponse,settingsURL],[editorResponse,editorURL],
    ...readerResponses.map((page,index) => [page,readerURLs[index]])
  ];
  const resources = new Set();
  for (const [pageResponse, pageURL] of pageResponses) {
    const html = await pageResponse.clone().text();
    for (const match of html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi)) {
      const url = new URL(match[1], pageURL);
      if (localResource(url) && /\.(?:m?js|css|webmanifest|png)$/i.test(url.pathname)) resources.add(url.href);
    }
  }
  // O módulo 3D é importado dinamicamente pelo loader, então precisa entrar no cache offline explicitamente.
  resources.add(new URL('./aurora-livro-3d.mjs?v=27', SCOPE).href);
  resources.add(new URL('./libria-book-geometry.js?v=1', SCOPE).href);
  // Three.js is self-hosted so the physical book remains 3D in an installed PWA,
  // including tablets with no connection to the public CDN.
  resources.add(new URL('./vendor/three.module.js?v=0.187.0', SCOPE).href);
  resources.add(new URL('./vendor/three.core.js', SCOPE).href);
  resources.add(new URL('./aurora-reader-notes.js?v=1', SCOPE).href);
  resources.add(new URL('./libria-reader-return.js?v=3', SCOPE).href);
  // PDF.js and its exact matching worker are hosted locally for reliable tablet/PWA imports.
  resources.add(new URL('./vendor/pdf.worker.min.js?v=3.11.174', SCOPE).href);
  resources.add(new URL('./vendor/pdf.worker.min.js?v=3.11.174&fallback=3', SCOPE).href);
  resources.add(new URL('./vendor/pdf.worker.min.js?v=3.11.174&fallback=4', SCOPE).href);
  for (const asset of [
    './assets/ambientes/parede-5.svg','./assets/ambientes/parede-6.svg',
    './assets/ambientes/parede-7.svg','./assets/ambientes/parede-8.svg',
    './assets/ambientes/prateleira-5.svg','./assets/ambientes/prateleira-6.svg',
    './assets/ambientes/prateleira-7.svg','./assets/ambientes/prateleira-8.svg',
    './assets/customizador/coruja-mensageira.png',
    './assets/customizador/chapeu-bruxo.png',
    './assets/customizador/pocoes-magicas.png',
    './assets/customizador/caldeirao-magico.png',
    './assets/customizador/ampulheta-celestial.png',
    './assets/customizador/arvore-natalina.svg',
    './assets/customizador/presentes-natalinos.svg',
    './assets/customizador/natal-arvore.png',
    './assets/customizador/natal-papai-noel.png',
    './assets/customizador/natal-rena.png',
    './assets/customizador/natal-boneco-de-neve.png',
    './assets/customizador/natal-presentes.png',
    './assets/customizador/natal-lanterna.png',
    './assets/customizador/natal/arvore-natalina.png',
    './assets/customizador/natal/boneco-de-neve.png',
    './assets/customizador/natal/papai-noel.png',
    './assets/customizador/natal/rena-natalina.png',
    './assets/customizador/professor/corujinha-professora.png',
    './assets/customizador/professor/livros-maca-lapis.png',
    './assets/customizador/professor/globo-academico.png',
    './assets/customizador/professor/diploma-professor.png',
    './assets/customizador/professor/quadro-professor.png',
    './assets/customizador/professor/diploma-formatura.png',
    './assets/customizador/professor/quadro-academico.png',
    './assets/customizador/professor/caneca-material-escolar.png',
    './assets/customizador/professor/caneca-professor-personalizada.png'
  ]) resources.add(new URL(asset, SCOPE).href);
  if (!resources.size) throw new Error('Recursos do catálogo indisponíveis para instalação.');
  const cache = await caches.open(CACHE);
  await cache.addAll([...resources]);
  for (const [pageResponse,pageURL] of pageResponses) await cache.put(pageURL,pageResponse);
  await Promise.allSettled(['./icons/aurora-192.png','./icons/aurora-512.png']
    .map(icon => cache.add(new URL(icon, SCOPE))));
}

self.addEventListener('install', event => {
  event.waitUntil(prepareHome().then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const previous = names.filter(name => name !== CACHE && PROJECT_CACHE.test(name)).at(-1);
    // Preserve a edição anterior como reserva para leitores já usados offline.
    await Promise.all(names.filter(name => name !== CACHE && name !== previous && PROJECT_CACHE.test(name))
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function cached(resource, options) {
  const current = await caches.open(CACHE);
  const hit = await current.match(resource, options);
  if (hit) return hit;
  const names = await caches.keys();
  const previous = names.filter(name => name !== CACHE && PROJECT_CACHE.test(name)).at(-1);
  return previous ? (await caches.open(previous)).match(resource, options) : undefined;
}

function offlinePage() {
  const home = new URL(HOME, SCOPE);
  return new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Página indisponível offline</title><style>body{max-width:32rem;margin:12vh auto;padding:0 20px;font:16px/1.6 system-ui;color:#29251e;background:#fcf4e5}a{color:#593c23}</style><h1>Esta página precisa de conexão</h1><p>Abra esta página com internet para prepará-la para uso offline.</p><p><a href="${home.href}">Voltar ao catálogo</a></p></html>`,
    {status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
}

async function navigate(request, url) {
  const home = new URL(HOME, SCOPE);
  const editor = new URL(EDITOR, SCOPE);
  const settings = new URL(SETTINGS, SCOPE);
  const isHome = url.pathname === SCOPE.pathname || url.pathname === home.pathname;
  const page = isHome ? home : url.pathname === editor.pathname ? editor : url.pathname === settings.pathname ? settings : null;
  const resource = page ? new Request(page) : request;
  try {
    const response = await fetchWithTimeout(resource, NAVIGATION_TIMEOUT_MS);
    if (response.ok) {
      const copy = response.clone();
      await (await caches.open(CACHE)).put(resource, copy).catch(() => {});
    }
    return response;
  } catch {
    // As consultas guardam apenas o ID a abrir. O mesmo HTML serve cada livro.
    if(url.pathname===editor.pathname){
      const current=await (await caches.open(CACHE)).match(resource);
      return current||offlinePage();
    }
    return (await cached(resource)) || (await cached(request, {ignoreSearch:true})) || offlinePage();
  }
}

async function asset(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  try {
    const response = await fetch(request);
    if (response.ok || response.type === 'opaque') {
      await cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch {
    return (await cached(request)) || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') {
    if (localResource(url)) event.respondWith(navigate(request, url));
    return;
  }
  // Não intercepte outro aplicativo hospedado no mesmo domínio.
  if (url.origin === SCOPE.origin && !localResource(url)) return;
  event.respondWith(asset(request));
});
