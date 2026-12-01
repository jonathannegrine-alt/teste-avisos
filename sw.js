// versão 4: guarda a lista de avisos não vistos. Se a pessoa limpar, todos os que faltarem voltam sem som,
// mesmo que o celular só avise do fechamento de um deles. Só saem ao tocar no aviso ou abrir o aplicativo.
importScripts('avisos-db.js?v=4');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const espera = ms => new Promise(ok => setTimeout(ok, ms));
const linkValido = l => /^https:\/\/claude\.ai\//.test(String(l || '')) ? String(l) : '';
const etiqueta = id => 'teste-' + id;

function mostrar(d, semSom) {
  const op = { body: d.texto, icon: 'icone-192.png', badge: 'aviso-96.png', tag: etiqueta(d.id), data: d };
  if (semSom) op.silent = true; else op.vibrate = [120, 60, 120];
  return self.registration.showNotification(d.titulo, op);
}

// compara a lista guardada com a barra e traz de volta o que falta
async function repor() {
  const naBarra = new Set((await self.registration.getNotifications()).map(n => n.tag));
  for (const d of await self.Avisos.listar()) {
    if (naBarra.has(etiqueta(d.id))) continue;
    if (!(await self.Avisos.pegar(d.id))) continue; // foi visto enquanto conferia
    await mostrar(d, true);
    if (!(await self.Avisos.pegar(d.id))) { // foi visto enquanto voltava
      for (const n of await self.registration.getNotifications({ tag: etiqueta(d.id) })) n.close();
    }
  }
}

self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let r = {};
    try { r = e.data ? e.data.json() : {}; } catch (_) { /* aviso sem conteúdo */ }
    const d = { titulo: String(r.titulo || 'Teste de avisos'), texto: String(r.texto || ''), link: linkValido(r.link), id: String(r.id || Date.now()) };
    try { await self.Avisos.guardar(d); } catch (_) { /* sem a lista, o aviso ainda aparece */ }
    await mostrar(d, false);
    try { await repor(); } catch (_) { /* tenta de novo no próximo fechamento ou aviso */ }
  })());
});

self.addEventListener('notificationclose', e => {
  e.waitUntil((async () => {
    // "limpar tudo" fecha um por vez: espera terminar e confere duas vezes
    await espera(1500); await repor();
    await espera(3000); await repor();
  })());
});

// tocar no aviso tira só ele e abre o aplicativo com o botão da conversa
// (o link vai depois do #, que o navegador não envia ao servidor)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {};
  const u = new URL(self.registration.scope);
  u.searchParams.set('aviso', d.id || '1');
  u.hash = new URLSearchParams({ titulo: d.titulo || '', link: linkValido(d.link) }).toString();
  e.waitUntil(Promise.all([
    self.clients.openWindow(u.href),
    d.id ? self.Avisos.tirar(d.id).catch(() => {}) : null
  ]));
});
