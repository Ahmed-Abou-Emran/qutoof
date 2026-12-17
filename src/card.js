async function quoteCard({ quote, source, url }) {
  const W = 1080, H = 1350, M = 96, CW = W - 2 * M;
  const PAPER = '#F7F2E8', INK = '#2B2620', ACCENT = '#2E5B45', GOLD = '#7E6026', MUTED = '#8A8176';
  const QF = '"Noto Naskh Arabic", "Amiri", "Geeza Pro", serif';
  const SF = '"Reem Kufi", "IBM Plex Sans Arabic", "Geeza Pro", sans-serif';
  const UF = '"IBM Plex Sans Arabic", system-ui, sans-serif';
  const MAX = 64, MIN = 34, LH = 1.9;
  quote = String(quote || '').replace(/[ \t ]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  source = String(source || '').trim();
  url = String(url || '').trim();

  // Wait for web fonts (Arabic subsets need sample text), never longer than 1.5 s.
  if (document.fonts && document.fonts.load) {
    const loads = [
      document.fonts.load('400 48px "Noto Naskh Arabic"', quote.slice(0, 200) || 'ا'),
      document.fonts.load('600 32px "Reem Kufi"', source || 'ا'),
      document.fonts.load('600 32px "IBM Plex Sans Arabic"', source || 'ا'),
      document.fonts.load('400 24px "IBM Plex Sans Arabic"', url || 'a'),
    ].map(p => p.catch(() => null));
    await Promise.race([Promise.all(loads), new Promise(r => setTimeout(r, 1500))]);
  }

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.direction = 'rtl';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Word wrap by measuring whole words; paragraphs (\n) are kept.
  const wrap = (text, width) => {
    const lines = [];
    for (const para of text.split('\n')) {
      let line = '';
      for (const word of para.split(' ').filter(Boolean)) {
        const test = line ? line + ' ' + word : word;
        if (!line || ctx.measureText(test).width <= width) line = test;
        else { lines.push(line); line = word; }
      }
      if (line) lines.push(line);
    }
    return lines;
  };

  // Layout: [ornament][gap][quote][gap][rule][gap][source] centred in the area above the url.
  const ORN = 40, G1 = 56, G2 = 60, G3 = 44, SRC = 30;
  const top = M, bottom = H - M - 56;
  const maxQuoteH = bottom - top - (ORN + G1 + G2 + G3 + SRC + 10);

  let size = MAX, lines;
  for (; size >= MIN; size -= 2) {
    ctx.font = `400 ${size}px ${QF}`;
    lines = wrap(quote, CW);
    if (lines.length * size * LH <= maxQuoteH) break;
  }
  if (size < MIN) {
    size = MIN;
    ctx.font = `400 ${size}px ${QF}`;
    lines = wrap(quote, CW);
    const maxLines = Math.max(1, Math.floor(maxQuoteH / (size * LH)));
    lines = lines.slice(0, maxLines);
    const words = lines[maxLines - 1].split(' ');
    const end = w => w.join(' ').replace(/[\s،,.؛:!؟?\-–—«(﴿]+$/, '') + ' …';
    while (words.length > 1 && ctx.measureText(end(words)).width > CW) words.pop();
    lines[maxLines - 1] = end(words);
  } else if (lines.length > 1) {
    // Balance: narrowest width that keeps the same line count (avoids a lone last word).
    let lo = CW * 0.5, hi = CW;
    for (let k = 0; k < 10; k++) {
      const mid = (lo + hi) / 2;
      if (wrap(quote, mid).length <= lines.length) hi = mid; else lo = mid;
    }
    lines = wrap(quote, hi);
  }
  const lh = size * LH;
  const quoteH = lines.length * lh;
  const groupH = ORN + G1 + quoteH + G2 + G3 + SRC;
  let y = top + Math.max(0, (bottom - top - groupH) / 2);

  // Background + faint frame
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.22; ctx.lineWidth = 1.5;
  ctx.strokeRect(40.5, 40.5, W - 81, H - 81);
  ctx.globalAlpha = 1;

  // Eight-point star with short hairlines
  const cx = W / 2, cy = y + ORN / 2;
  ctx.fillStyle = GOLD; ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 ? 7.5 : 17, a = -Math.PI / 2 + i * Math.PI / 8;
    ctx[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2; ctx.beginPath();
  ctx.moveTo(cx - 34, cy); ctx.lineTo(cx - 90, cy); ctx.moveTo(cx + 34, cy); ctx.lineTo(cx + 90, cy);
  ctx.stroke(); ctx.globalAlpha = 1;
  y += ORN + G1;

  // Quote: baseline sits ~1.25em into each line box
  ctx.fillStyle = INK; ctx.font = `400 ${size}px ${QF}`;
  lines.forEach((l, i) => ctx.fillText(l, cx, y + i * lh + size * 1.25));
  y += quoteH + G2;

  // Rule
  ctx.strokeStyle = GOLD; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.5; ctx.beginPath();
  ctx.moveTo(cx - 48, y); ctx.lineTo(cx + 48, y); ctx.stroke(); ctx.globalAlpha = 1;
  y += G3;

  // Source (shrinks to fit one line)
  if (source) {
    let s = SRC;
    do { ctx.font = `600 ${s}px ${SF}`; } while (ctx.measureText(source).width > CW && --s > 18);
    ctx.fillStyle = ACCENT; ctx.fillText(source, cx, y + s);
  }

  // URL footer
  if (url) {
    ctx.direction = 'ltr'; ctx.fillStyle = MUTED; ctx.font = `400 24px ${UF}`;
    ctx.fillText(url, cx, H - M + 8);
  }

  return new Promise((res, rej) => canvas.toBlob(b => (b ? res(b) : rej(new Error('toBlob failed'))), 'image/png'));
}
