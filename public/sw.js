// Service worker for push notifications only. It deliberately caches nothing:
// the site is password-protected and updates must always be fresh.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

// Payload shape comes from lib/push.ts: { title, body, url, icon }.
self.addEventListener("push", (event) => {
  let data = {
    title: "Bedside News",
    body: "There's a new update.",
    url: "/",
    icon: "/app-icon/192",
  };
  try {
    data = { ...data, ...event.data.json() };
  } catch {
    // Keep the defaults if the payload is missing or not JSON.
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon,
      badge: "/icons/badge-96.png",
      data: { url: data.url },
      // Replace an older unread notification from the same page rather than
      // stacking them.
      tag: `new-update:${data.url}`,
      renotify: true,
    }),
  );
});

// Tapping a notification focuses an open tab of the site, or opens one.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url ?? "/", self.location.origin)
    .href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const existing = windows.find(
        (w) => new URL(w.url).origin === self.location.origin,
      );
      if (existing) {
        await existing.focus();
        return existing.navigate(url);
      }
      return self.clients.openWindow(url);
    })(),
  );
});
