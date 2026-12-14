'use client';

import { useEffect } from 'react';

/** 블로그 조회수 신호 — 같은 브라우저는 하루(KST) 한 번만 보낸다. 저장소를 못 쓰면 그냥 보낸다 */
export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    if ((navigator as Navigator & { webdriver?: boolean }).webdriver) return;
    const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    const key = `blog-viewed:${slug}`;
    try {
      if (localStorage.getItem(key) === today) return;
      localStorage.setItem(key, today);
    } catch {
      /* 개인정보 보호 모드 등 — 세기는 한다 */
    }
    fetch(`/api/blog/${encodeURIComponent(slug)}/view`, { method: 'POST', keepalive: true }).catch(() => {});
  }, [slug]);
  return null;
}
