// 카드뉴스 이미지 만들기 (인스타그램 1080×1350 + 블로그용 webp)
//
//   node scripts/card-news/render.mjs --fonts <IBM Plex Sans KR 글꼴 폴더> [--png <인스타용 PNG 폴더>] [slug ...]
//
// 원고는 lib/blog/card-news-data.ts. 글꼴 폴더는 @fontsource/ibm-plex-sans-kr 패키지 폴더(400.css·500.css·700.css가 있는 곳).
// 글이 카드에 넘치면 글자 크기를 조금씩 줄여 맞추고, 그래도 넘치면 오류로 알린다.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { DECKS, END_SLIDE } from '../../lib/blog/card-news-data.ts';

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const fonts = opt('--fonts');
const pngDir = opt('--png');
if (!fonts) { console.error('--fonts 폴더를 지정하세요'); process.exit(1); }
const only = new Set(args);
const decks = DECKS.filter((d) => !only.size || only.has(d.slug));

const pwPath = process.env.PLAYWRIGHT_PATH || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pwPath);

const N = '#14213D', Y = '#F5B700';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmt = (s = '') => esc(s).replace(/\*\*([\s\S]+?)\*\*/g, '<b>$1</b>').replace(/==([\s\S]+?)==/g, '<span class="hl">$1</span>').replace(/\n/g, '<br>');

function slideHtml(s, i, total) {
  const foot = `<div class="foot"><span class="logo">더클</span><span>${i} / ${total}</span></div>`;
  const label = (l) => `<div class="label">${fmt(l)}</div>`;
  const title = (t) => (t ? `<h2>${fmt(t)}</h2>` : '');
  const note = (n) => (n ? `<p class="note">${fmt(n)}</p>` : '');
  const items = (xs) => xs.map((x) => `<li><b>${fmt(x.b)}</b>${x.s ? `<span>${fmt(x.s)}</span>` : ''}</li>`).join('');
  let inner;
  switch (s.t) {
    case 'cover':
      return `<div class="s dark cover"><div class="fit"><div class="tag">${fmt(s.tag)}</div><h1>${fmt(s.title)}</h1>${s.sub ? `<p class="sub">${fmt(s.sub)}</p>` : ''}</div><div class="swipe">옆으로 넘겨 보세요 →</div>${foot}</div>`;
    case 'end':
      return `<div class="s dark cover"><div class="fit"><div class="tag">${fmt(s.tag)}</div><h2 class="w">${fmt(s.title)}</h2><div class="url">${esc(s.url)}</div></div><p class="disc">${fmt(s.disc)}</p>${foot}</div>`;
    case 'big':
      inner = `${label(s.label)}<h2 class="xl">${fmt(s.title)}</h2>${s.body ? `<p class="body">${fmt(s.body)}</p>` : ''}${note(s.note)}`; break;
    case 'list':
      inner = `${label(s.label)}${title(s.title)}<ul class="list ${s.tone || ''}">${items(s.items)}</ul>${note(s.note)}`; break;
    case 'steps':
      inner = `${label(s.label)}${title(s.title)}<ol class="num">${items(s.items)}</ol>${note(s.note)}`; break;
    case 'table':
      inner = `${label(s.label)}${title(s.title)}<table><tr>${s.head.map((h) => `<th>${fmt(h)}</th>`).join('')}</tr>${s.rows.map((r) => `<tr>${r.map((c, k) => `<td${k === 0 ? ' class="k"' : ''}>${fmt(c)}</td>`).join('')}</tr>`).join('')}</table>${note(s.note)}`; break;
    case 'qa':
      inner = `${label(s.label)}${s.items.map((x) => `<div class="qa"><p class="q">${fmt(x.q)}</p><p class="a">${fmt(x.a)}</p></div>`).join('')}`; break;
    case 'quote':
      inner = `${label(s.label)}${title(s.title)}${s.quotes.map((x) => `<div class="bubble">${x.who ? `<p class="who">${fmt(x.who)}</p>` : ''}<p>${fmt(x.text)}</p></div>`).join('')}${note(s.note)}`; break;
  }
  return `<div class="s"><div class="fit">${inner}</div>${foot}</div>`;
}

const css = `
@import url('${pathToUrl(path.join(fonts, '400.css'))}'); @import url('${pathToUrl(path.join(fonts, '500.css'))}'); @import url('${pathToUrl(path.join(fonts, '700.css'))}');
*{box-sizing:border-box;margin:0;padding:0}
html{font-size:calc(10px * var(--k, 1))}
body{width:1080px;height:1350px;font-family:'IBM Plex Sans KR',sans-serif;color:${N};word-break:keep-all;overflow-wrap:break-word}
.s{position:relative;width:1080px;height:1350px;padding:100px 90px 0;background:#F7F8FB;overflow:hidden}
.fit{position:relative;z-index:1;max-height:1070px}
.cover .fit{max-height:960px}
.s:not(.cover) .fit{height:1070px;display:flex;flex-direction:column;justify-content:safe center;align-items:flex-start}
.s:not(.cover) .fit>*{align-self:stretch}.s:not(.cover) .fit>.label{align-self:flex-start}
.s.dark{background:${N};color:#fff}
.s.dark::after{content:'';position:absolute;right:-160px;top:-160px;width:520px;height:520px;border-radius:50%;background:${Y}}
.tag{display:inline-block;background:${Y};color:${N};font-weight:700;font-size:3.4rem;padding:12px 26px;border-radius:999px}
h1{font-size:10.4rem;line-height:1.2;font-weight:700;margin-top:220px;letter-spacing:-2px}
.hl{color:${Y}}
.s:not(.dark) .hl{color:inherit;box-shadow:inset 0 -0.32em 0 ${Y}}
.sub{font-size:4.2rem;line-height:1.5;margin-top:52px;opacity:.9;font-weight:500}
.swipe{position:absolute;left:90px;bottom:160px;font-size:3.4rem;color:${Y};font-weight:700}
.label{display:inline-block;font-size:3.1rem;font-weight:700;color:#8A6400;background:#FFF3CC;padding:10px 24px;border-radius:12px}
h2{font-size:6.6rem;line-height:1.3;font-weight:700;margin-top:44px;letter-spacing:-1px}
h2.xl{font-size:8.4rem;margin-top:64px}
h2.w{color:#fff;font-size:8rem;margin-top:60px}
.body{font-size:4.2rem;line-height:1.6;margin-top:48px;color:#3A4556}
.note{font-size:3.2rem;color:#4A5568;margin-top:36px;line-height:1.5}
.list{list-style:none;margin-top:44px;display:flex;flex-direction:column;gap:22px}
.list li{background:#fff;border-radius:24px;padding:28px 36px;border-left:12px solid ${Y};display:flex;flex-direction:column;gap:8px}
.list.ok li{border-left-color:#1F7A4D}.list.warn li{border-left-color:#C0392B}
.list b,.num b{font-size:4.1rem;line-height:1.35}
.list span,.num span{font-size:3.2rem;color:#4A5568;line-height:1.45}
.num{list-style:none;counter-reset:n;margin-top:44px;display:flex;flex-direction:column;gap:22px}
.num li{counter-increment:n;position:relative;background:#fff;border-radius:24px;padding:28px 36px 28px 140px;display:flex;flex-direction:column;gap:8px;border:3px solid #E3E7EE;min-height:120px;justify-content:center}
.num li::before{content:counter(n);position:absolute;left:36px;top:50%;transform:translateY(-50%);width:76px;height:76px;border-radius:50%;background:${Y};font-size:4.2rem;font-weight:700;display:flex;align-items:center;justify-content:center}
table{width:100%;border-collapse:separate;border-spacing:0;margin-top:48px;background:#fff;border-radius:24px;overflow:hidden;border:3px solid #E3E7EE}
th{background:${N};color:#fff;font-size:3.6rem;padding:26px 14px}
td{font-size:3.5rem;text-align:center;padding:28px 14px;border-top:2px solid #E3E7EE;line-height:1.4}
td.k{font-weight:700;background:#F3F5F8;font-size:3.4rem}
.qa{margin-top:36px;background:#fff;border-radius:24px;padding:34px 40px;border:3px solid #E3E7EE}
.q{font-size:3.9rem;font-weight:700;line-height:1.4}
.a{font-size:3.4rem;line-height:1.55;margin-top:14px;color:#3A4556}
.bubble{margin-top:30px;background:#fff;border-radius:28px 28px 28px 6px;padding:30px 38px;border:3px solid #E3E7EE;font-size:3.5rem;line-height:1.55;color:#2A3446}
.who{font-size:3rem;font-weight:700;color:#8A6400;margin-bottom:8px}
.url{display:inline-block;margin-top:56px;background:${Y};color:${N};font-size:6rem;font-weight:700;padding:22px 40px;border-radius:20px}
.disc{position:absolute;left:90px;right:90px;bottom:140px;font-size:2.8rem;line-height:1.5;opacity:.7}
.foot{position:absolute;left:90px;right:90px;bottom:56px;display:flex;justify-content:space-between;align-items:center;font-size:30px;color:#8A93A3}
.dark .foot{color:rgba(255,255,255,.6)}
.logo{font-weight:700;font-size:38px;color:${N}}
.dark .logo{color:${Y}}
`;
function pathToUrl(p) { return 'file://' + path.resolve(p); }

const root = path.resolve(new URL('../..', import.meta.url).pathname);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
const tmp = path.join(root, '.next', 'card-news-slide.html');
fs.mkdirSync(path.dirname(tmp), { recursive: true });
let failed = 0;

for (const d of decks) {
  const slides = [...d.slides, { t: 'end', ...END_SLIDE }];
  const outDir = path.join(root, 'public', 'blog', 'cards', d.slug);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  if (pngDir) fs.mkdirSync(path.join(pngDir, d.slug), { recursive: true });
  for (let i = 0; i < slides.length; i++) {
    fs.writeFileSync(tmp, `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${css}</style></head><body>${slideHtml(slides[i], i + 1, slides.length)}</body></html>`);
    await page.goto('file://' + tmp);
    await page.evaluate(() => document.fonts.ready);
    // 카드 안에 들어가는 가장 큰 글자 크기를 찾는다 (1.4배 → 0.72배). 표지·마지막 장은 기본 크기.
    const k = await page.evaluate((fixed) => {
      const fit = document.querySelector('.fit');
      const over = () => fit.scrollHeight > fit.clientHeight + 1 || fit.scrollWidth > fit.clientWidth + 1;
      let k = fixed ? 1 : 1.3;
      const set = () => document.documentElement.style.setProperty('--k', String(k));
      set();
      while (over() && k > 0.72) { k -= 0.02; set(); }
      return over() ? -1 : k;
    }, slides[i].t === 'cover' || slides[i].t === 'end');
    const name = String(i + 1).padStart(2, '0');
    if (k < 0) { failed++; console.error(`[넘침] ${d.slug} ${name}`); }
    else if (process.env.CARD_DEBUG || k < 0.9) console.log(`[축소 ${k.toFixed(2)}] ${d.slug} ${name}`);
    const png = await page.screenshot();
    await sharp(png).webp({ quality: 86 }).toFile(path.join(outDir, `${name}.webp`));
    if (pngDir) fs.writeFileSync(path.join(pngDir, d.slug, `${name}.png`), png);
  }
  if (pngDir) fs.writeFileSync(path.join(pngDir, d.slug, 'caption.txt'), `${d.caption.trim()}\n\n전체 글은 더클 블로그에서 볼 수 있어요 👉 프로필 링크\n\n${d.tags.map((t) => '#' + t).join(' ')}\n`);
  console.log(`[완료] ${d.slug} ${slides.length}장`);
}
await browser.close();
fs.rmSync(tmp, { force: true });
if (failed) { console.error(`넘친 카드 ${failed}장 — 원고를 줄이세요`); process.exit(1); }
