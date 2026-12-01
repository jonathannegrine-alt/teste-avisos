// Lista dos avisos que ainda não foram vistos. Fica só neste celular; usada pela página e pelo sw.js.
self.Avisos = (() => {
  const abrir = () => new Promise((ok, erro) => {
    const r = indexedDB.open('teste-avisos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('ativos', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
  });
  const usar = async (modo, acao) => {
    const banco = await abrir();
    try {
      return await new Promise((ok, erro) => {
        const t = banco.transaction('ativos', modo);
        const pedido = acao(t.objectStore('ativos'));
        t.oncomplete = () => ok(pedido.result);
        t.onerror = () => erro(t.error);
        t.onabort = () => erro(t.error);
      });
    } finally { banco.close(); }
  };
  return {
    guardar: d => usar('readwrite', s => s.put(d)),
    tirar: id => usar('readwrite', s => s.delete(id)),
    limpar: () => usar('readwrite', s => s.clear()),
    listar: () => usar('readonly', s => s.getAll()),
    pegar: id => usar('readonly', s => s.get(id))
  };
})();
