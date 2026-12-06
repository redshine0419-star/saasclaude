/**
 * 서비스 워커가 구독 갱신(pushsubscriptionchange) 때 쓸 수 있게 마지막 구독 주소와 공개 키를 캐시에 적어 둔다.
 * (일부 브라우저는 예전 구독 정보를 넘겨주지 않는다 — public/sw.js 참고) 실패해도 조용히 넘어간다.
 */
export async function rememberPush(endpoint: string, vapidKey: string | null): Promise<void> {
  try {
    if (!('caches' in window)) return;
    const c = await caches.open('push-meta');
    await c.put('/__push-endpoint', new Response(endpoint));
    if (vapidKey) await c.put('/__push-key', new Response(vapidKey));
  } catch {
    /* 저장소를 못 쓰는 환경 — 무시 */
  }
}
