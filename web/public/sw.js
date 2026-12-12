self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open("before-assets-v1")
      .then((c) => c.addAll(["/hills.webp", "/192.png"])),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    url.origin === location.origin &&
    ["/hills.webp", "/192.png"].includes(url.pathname)
  )
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
self.addEventListener("push", (event) =>
  event.waitUntil(
    self.registration.showNotification("Before", {
      body: event.data?.text() || "Check your timeline",
      icon: "/192.png",
    }),
  ),
);
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/"));
});
