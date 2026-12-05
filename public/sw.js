// Service worker: shows "something washed up" notifications.
// Pushes carry no data; the text lives here.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("Message In A Bottle", {
      body: "The tide came in. Something washed up on your shore.",
      icon: "/icon-192.png",
      badge: "/badge-96.png",
      tag: "shore",
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = "/?view=shore";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const win of windows) {
        if ("focus" in win) {
          win.navigate(target);
          return win.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
