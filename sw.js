// versão 3: se a pessoa limpar o aviso, ele volta sem som; só sai ao tocar nele ou abrir o aplicativo
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const linkValido = l => /^https:\/\/claude\.ai\//.test(String(l || '')) ? String(l) : '';
function mostrar(d, semSom) {
  const op = {
    body: d.texto,
    icon: 'icone-192.png',
    badge: 'aviso-96.png',
    tag: 'teste-' + d.id,
    data: d
  };
  if (semSom) op.silent = true; else op.vibrate = [120, 60, 120];
  return self.registration.showNotification(d.titulo, op);
}

self.addEventListener('push', e => {
  let r = {};
  try { r = e.data ? e.data.json() : {}; } catch (_) { /* aviso sem conteúdo */ }
  e.waitUntil(mostrar({
    titulo: String(r.titulo || 'Teste de avisos'),
    texto: String(r.texto || ''),
    link: linkValido(r.link),
    id: String(r.id || Date.now())
  }, false));
});

// a pessoa limpou o aviso (um só ou todos): volta sem som
self.addEventListener('notificationclose', e => {
  const d = e.notification.data;
  if (d && d.id) e.waitUntil(mostrar(d, true));
});

// tocar no aviso tira só ele e abre o aplicativo com o botão da conversa
// (o link vai depois do #, que o navegador não envia ao servidor)
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {};
  const u = new URL(self.registration.scope);
  u.searchParams.set('aviso', d.id || '1');
  u.hash = new URLSearchParams({ titulo: d.titulo || '', link: linkValido(d.link) }).toString();
  e.waitUntil(self.clients.openWindow(u.href));
});
