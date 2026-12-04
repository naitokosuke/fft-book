import { readFileSync } from "node:fs";
import { html, raw } from "void/html";
import { renderOgImage } from "void/image";

// The card is the top of the page at a 1200 px wide viewport: the hero markup, styled by the page's own CSS.
const BOOK_CSS = readFileSync(new URL("../src/styles/book.css", import.meta.url), "utf8");

// The hero canvas (src/book/engine.ts) drawn as SVG: the renderer runs no JavaScript.
// 539.5 × 298 is the canvas box inside the 1 px border at this viewport; t is the animation phase.
const W = 539.5;
const H = 298;
const T = 0.076;
const C = {
  accent: "#ccff00",
  trace3: "#00ff8a",
  trace2: "#ff4d6d",
  muted: "#8b8e98",
  ink: "#eef1e6",
  line: "#272830",
};
const COMPS = [
  [1, 1, C.accent],
  [3, 0.5, C.trace3],
  [5, 0.3, C.trace2],
] as const;

const path = (n: number, point: (x: number) => [number, number]) =>
  Array.from({ length: n + 1 }, (_, k) =>
    point(k / n)
      .map((v) => v.toFixed(2))
      .join(" "),
  ).join(" L ");

// Thick traces get the page's phosphor halo: a wider, faint stroke underneath.
const glowLine = (d: string, color: string, width: number) =>
  `<path d="M ${d}" stroke="${color}" stroke-width="${width + 5}" stroke-opacity="0.13" fill="none"/>` +
  `<path d="M ${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`;

const text = (x: number, y: number, anchor: string, color: string, s: string, cls = "") =>
  `<text${cls && ` class="${cls}"`} x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}">${s}</text>`;

function heroArt(): string {
  const split = Math.max(W * 0.62, W - 260);
  const lx = 22;
  const lw = split - lx - 30;
  const top = 46;
  const laneH = (H - top - 70) / 3;
  const sy = H - 36;
  const bx0 = split + 30;
  const bw = W - bx0 - 24;
  const base = H - 40;
  const wave = (f: number, x: number) => Math.sin(2 * Math.PI * f * (x * 2 + T));
  const lanes = COMPS.map(([f, a, color], i) => {
    const cy = top + laneH * i + laneH / 2;
    const d = path(240, (x) => [lx + x * lw, cy - a * wave(f, x) * laneH * 0.36]);
    return `<path d="M ${d}" stroke="${color}" stroke-width="1.4" stroke-opacity="0.5" fill="none"/>`;
  });
  const sum = path(320, (x) => [
    lx + x * lw,
    sy - COMPS.reduce((v, [f, a]) => v + a * wave(f, x), 0) * 18,
  ]);
  const bars = COMPS.map(([f, a, color]) => {
    const x = bx0 + bw * (f / 6);
    const h = (base - 60) * a;
    return (
      glowLine(`${x} ${base} L ${x} ${base - h}`, color, 4) +
      `<circle cx="${x}" cy="${base - h}" r="5" fill="${color}"/>` +
      text(x, base + 18, "middle", C.muted, String(f))
    );
  });
  return `<svg class="og-art" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${text(lx, 22, "start", C.muted, "時間領域", "label")}
    ${text(split + 20, 22, "start", C.muted, "周波数領域", "label")}
    ${lanes.join("")}
    ${glowLine(sum, C.accent, 2.4)}
    ${text(lx + lw + 26, sy - 34, "end", C.ink, "= 合計")}
    <path d="M ${split} 30 L ${split} ${H - 14}" stroke="${C.muted}" stroke-dasharray="3 4" fill="none"/>
    ${text(split, 30 + (H - 44) * 0.3, "middle", C.accent, "FFT →")}
    <path d="M ${bx0} ${base} L ${bx0 + bw} ${base}" stroke="${C.line}" fill="none"/>
    ${bars.join("")}
    ${text(W - 10, base + 18, "end", C.muted, "Hz")}
  </svg>`;
}

// Freeze the page's animations at the frame of the original capture.
const CARD_CSS = `
  .hero h1 span { animation: none; }
  .hero-art::after { animation: none; transform: translateX(-64px); }
  .og-art { position: absolute; inset: 0; }
  /* The mono stack has no kanji: they fall back as on the page, to IBM Plex Sans JP where the system has none. */
  .og-art text { font: 16px var(--f-mono), "IBM Plex Sans JP"; dominant-baseline: central; }
  /* macOS draws canvas text heavier than SVG text; 600 matches the weight of the page's labels. */
  .og-art .label { font-weight: 600; }
`;

const card = html`
  <style>
    ${raw(BOOK_CSS)}${raw(CARD_CSS)}
  </style>
  <div id="bgGlow"></div>
  <div class="app">
    <header class="top hero">
      <div>
        <p class="eyebrow"><b>●</b> Interactive textbook · 13 chapters</p>
        <h1><span>FFT</span><br />教科書<small class="for">for ナイトウコウスケ</small></h1>
        <p class="lede">
          波を、周波数で見る。フーリエ級数からフーリエ変換、DFT、FFT、窓関数までを、1
          段ずつ動かせる図で確かめながら進みます。
        </p>
        <div class="cautions">
          <aside class="callout warn caution">
            <p>
              本書は、<a href="#">ナイトウコウスケ</a>が FFT を学習するために AI
              に作らせた教材です。
            </p>
          </aside>
          <aside class="callout warn caution">
            <p>
              本書の章立ては、東北大学の講義資料「<a href="#">やる夫で学ぶディジタル信号処理</a
              >」の流れを参考にしています。フィルタ設計、ラプラス変換、z
              変換など、この先の内容はそちらで学べます。
            </p>
          </aside>
        </div>
        <div class="formula">
          <span>X[k] = Σ<sub>n=0</sub><sup>N−1</sup> x[n]·e<sup>−i2πkn/N</sup></span>
          <span>f<sub>k</sub> = k·f<sub>s</sub>/N</span>
          <span>Δf = f<sub>s</sub>/N</span>
        </div>
      </div>
      <div class="hero-art">${raw(heroArt())}</div>
    </header>
  </div>
`;

// The page's Google Fonts, subset to the card's text so each face is one file.
const GOOGLE_FONTS =
  "family=IBM+Plex+Sans+JP:wght@400;500;700&family=JetBrains+Mono:wght@400;600&family=Zen+Kaku+Gothic+New:wght@700;900";

async function loadFonts() {
  const chars = String(card).replace(/<style>[\s\S]*?<\/style>|<[^>]+>/g, "");
  // The page's JetBrains Mono subsets lack →, so it falls back to the next monospace font, as on the page.
  const text = [...new Set(chars + chars.toUpperCase())]
    .filter((c) => c.trim() && c !== "→")
    .join("");
  const res = await fetch(
    `https://fonts.googleapis.com/css2?${GOOGLE_FONTS}&text=${encodeURIComponent(text)}`,
  );
  if (!res.ok) throw new Error(`Google Fonts: HTTP ${res.status}`);
  const css = await res.text();
  return [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map(([, face]) => ({
    name: face!.match(/font-family:\s*'([^']+)'/)![1]!,
    weight: Number(face!.match(/font-weight:\s*(\d+)/)![1]),
    data: { url: face!.match(/src:\s*url\(([^)]+)\)/)![1]! },
  }));
}

export async function renderCard(): Promise<Uint8Array> {
  return renderOgImage(card, { fonts: await loadFonts(), font: "IBM Plex Sans JP", lang: "ja" });
}
