self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { /* aviso sem conteúdo */ }
  const tarefas = [self.registration.showNotification(String(d.titulo || 'Teste de avisos'), {
    body: String(d.texto || ''),
    icon: 'icone-192.png',
    badge: 'aviso-96.png',
    tag: 'teste-' + (d.id || Date.now()),
    data: { link: d.link || '' },
    vibrate: [120, 60, 120]
  })];
  if (self.navigator && self.navigator.setAppBadge && d.numero > 0) tarefas.push(self.navigator.setAppBadge(d.numero).catch(() => {}));
  e.waitUntil(Promise.all(tarefas));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const link = String((e.notification.data || {}).link || '');
  e.waitUntil(self.clients.openWindow(/^https:\/\/claude\.ai\//.test(link) ? link : self.registration.scope));
});
