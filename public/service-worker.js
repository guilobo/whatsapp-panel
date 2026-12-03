"use strict";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {}
  const count = Math.max(0, Number(data.unreadCount) || 0);
  event.waitUntil(
    (async () => {
      if (count && self.navigator.setAppBadge)
        await self.navigator.setAppBadge(count).catch(() => {});
      else if (self.navigator.clearAppBadge)
        await self.navigator.clearAppBadge().catch(() => {});

      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const visible = windows.find(
        (client) => client.visibilityState === "visible",
      );
      if (visible) {
        visible.postMessage({ type: "push-update", unreadCount: count });
        return;
      }

      await self.registration.showNotification(data.title || "WhatsApp Panel", {
        body: data.body || "New WhatsApp message",
        icon: "/pwa-192.png",
        badge: "/favicon.svg",
        tag: "whatsapp-" + (data.tag || data.chatJid || Date.now()),
        renotify: true,
        data: {
          chatJid: data.chatJid || "",
          instanceId: data.instanceId || "",
        },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {},
    params = new URLSearchParams();
  if (data.instanceId) params.set("instanceId", data.instanceId);
  if (data.chatJid) params.set("chatJid", data.chatJid);
  const target = "/" + (params.size ? "?" + params.toString() : "");
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(async (windows) => {
        const existing = windows.find((client) => "focus" in client);
        if (existing) {
          await existing.navigate(target);
          await existing.focus();
        } else if (self.clients.openWindow) {
          await self.clients.openWindow(target);
        }
      }),
  );
});
