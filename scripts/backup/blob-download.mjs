#!/usr/bin/env node
/**
 * Vercel Blob의 모든 파일을 <폴더>에 내려받는다 (백업용, .github/workflows/backup-blob.yml).
 * 파일 경로(pathname)를 그대로 지키고, manifest.json에 원래 주소·크기·올린 날을 남긴다 — 복구 때 DB의 주소와 맞춰 본다.
 * 필요한 환경변수: BLOB_READ_WRITE_TOKEN
 */
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(path.join(process.env.NODE_PATH || process.cwd(), 'x.js'));
const { list } = await import(pathToFileURL(require.resolve('@vercel/blob')).href);

const out = process.argv[2] || 'blob';
const token = process.env.BLOB_READ_WRITE_TOKEN;
if (!token) {
  console.error('BLOB_READ_WRITE_TOKEN 이 없습니다');
  process.exit(1);
}

const all = [];
let cursor;
do {
  const page = await list({ token, cursor, limit: 1000 });
  all.push(...page.blobs);
  cursor = page.hasMore ? page.cursor : undefined;
} while (cursor);
console.log(`파일 ${all.length}개`);

let done = 0;
let failed = 0;
let bytes = 0;
const queue = [...all];
async function worker() {
  for (let b = queue.shift(); b; b = queue.shift()) {
    const safe = path.normalize(b.pathname).replace(/^(\.\.(\/|\\|$))+/, '');
    const dest = path.join(out, 'files', safe);
    try {
      const res = await fetch(b.downloadUrl || b.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await mkdir(path.dirname(dest), { recursive: true });
      await writeFile(dest, buf);
      bytes += buf.length;
      done++;
    } catch (e) {
      failed++;
      console.error(`실패: ${b.pathname} (${e instanceof Error ? e.message : e})`);
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
await mkdir(out, { recursive: true });
await writeFile(path.join(out, 'manifest.json'), JSON.stringify({ at: new Date().toISOString(), count: all.length, files: all.map((b) => ({ pathname: b.pathname, url: b.url, size: b.size, uploadedAt: b.uploadedAt })) }, null, 1));
console.log(`내려받음 ${done}개 (${(bytes / 1e6).toFixed(1)}MB), 실패 ${failed}개`);
// 일부라도 실패하면 작업을 실패로 표시해 알림이 가게 한다
if (failed > 0) process.exit(1);
