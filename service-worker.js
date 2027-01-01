// Versiones anteriores de la web pudieron instalar un service worker que guardaba
// páginas antiguas. Este lo sustituye, vacía su caché y se desinstala.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.registration.unregister()),
  );
});
