/* 더클 관리자 앱 서비스 워커 — 푸시 알림 표시와 알림을 눌렀을 때 화면 열기만 한다 (오프라인 캐시 없음) */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { title: '더클', body: event.data ? event.data.text() : '' }; }
  const title = data.title || '더클';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      tag: data.tag || undefined,
      renotify: !!data.tag,
      icon: '/api/app-icon?size=192',
      badge: '/api/app-icon?size=96&badge=1',
      data: { url: typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (new URL(c.url).pathname === url && 'focus' in c) return c.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});

// 브라우저가 알림 구독을 바꾸면(만료·갱신) 새 구독을 만들어 서버 기기 목록의 주소를 옮긴다.
// 이게 없으면 서버가 예전 주소로 보내다 410을 받고 기기를 지워, "알림이 저절로 꺼진" 것처럼 보인다.
// 예전 주소를 알려 주지 않는 브라우저를 위해 화면에서 마지막 구독 주소를 캐시(push-meta)에 적어 둔다.
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    let oldEndpoint = event.oldSubscription && event.oldSubscription.endpoint;
    if (!oldEndpoint) {
      try {
        const res = await (await caches.open('push-meta')).match('/__push-endpoint');
        oldEndpoint = res ? await res.text() : null;
      } catch { oldEndpoint = null; }
    }
    let sub = event.newSubscription;
    if (!sub) {
      let key = event.oldSubscription && event.oldSubscription.options && event.oldSubscription.options.applicationServerKey;
      if (!key) {
        try {
          const res = await (await caches.open('push-meta')).match('/__push-key');
          key = res ? await res.text() : null;
        } catch { key = null; }
      }
      if (!key) return;
      sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    }
    if (!oldEndpoint || oldEndpoint === sub.endpoint) return;
    await fetch('/api/push/renew', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oldEndpoint, subscription: sub.toJSON() }) });
    try { await (await caches.open('push-meta')).put('/__push-endpoint', new Response(sub.endpoint)); } catch { /* 무시 */ }
  })());
});

// 설치형 앱 요건을 맞추기 위한 빈 fetch 처리 (네트워크 그대로 사용)
self.addEventListener('fetch', () => {});
