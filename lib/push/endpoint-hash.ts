/**
 * 알림 구독 주소(endpoint)를 화면에 그대로 내보내지 않고, 이 기기가 목록에 있는지 비교만 하도록 짧은 지문으로 바꾼다.
 * 서버(node:crypto)와 브라우저(crypto.subtle)가 같은 값을 낸다: sha256(endpoint) 앞 16자리(hex).
 */
export async function endpointHash(endpoint: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(buf).slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}
