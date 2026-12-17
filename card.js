import { CONFLICTS, STANCES, weighStances, regionText } from './filters.js';
import { issuesOf, stancesOf } from './guesses.js';
import { ISSUES } from './issues.js';
import { HISTORY } from './history.js';
import { AXES, FAMILIES, LEADERS, PARTIES, PROFILES, STATES, AUTONOMOUS_REGIONS, applyReligion, religionBonus } from './data.js';
import { alsoClose, authority, compassWords, conservatism, individualism, intensity, rankProfiles, religiosity, rightness } from './score.js';
import { INNER, approximateValues } from './values.js';
import { initials } from './detail.js';

export const VERSION = '2.1'; // test version printed on the share image
export const SITE = 'neomediavalist.github.io/NeoAxes'; // shortcut: hard-coded public address; change it if the site is deployed elsewhere.

const SIZES_PX = { tall: [1500, 2506], middle: [1500, 2506], mirror: [1500, 2506], wide: [2400, 1954] };
// Conflicts, historical conflicts and issues side by side under all the other panels: [x, y, width, columns, height] each, on the wider card.
const SIDES_ROW = { tall: [[62, 2330, 668, 2, 372], [755, 2330, 668, 2, 372], [1448, 2330, 668, 2, 372]], wide: [[62, 1778, 909, 2, 372], [990, 1778, 909, 2, 372], [1918, 1778, 909, 2, 372]] };
SIDES_ROW.middle = SIDES_ROW.mirror = SIDES_ROW.tall;
// With them the card is taller, and every column wider by `add`, to keep the wide card's proportions and make the tall one 3:4. `pitch`: from one column to the next.
const WIDER = { tall: { pitch: 700, add: 339, cols: 2 }, wide: { pitch: 765, add: 163, cols: 3 } };
const widerOf = (shape) => WIDER[shape === 'wide' ? 'wide' : 'tall'];
const extraHeight = (shape, sides) => (sides ? SIDES_ROW[shape][0][4] + 26 : 0);
const extraWidth = (shape, sides) => (sides ? widerOf(shape).add * widerOf(shape).cols : 0);
/** A panel [x, y, width, ...] moved and widened for the wider card. */
function widen([x, y, w, ...rest], shape) {
  const { pitch, add } = widerOf(shape);
  return [x + Math.round((x - 62) / pitch) * add, y, w + Math.round((w + 24) / pitch) * add, ...rest];
}
let W = 1500, H = 2000;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = (c, a = 1) => `rgba(${c.join(', ')}, ${a})`;
let T;
/** Colours of a light card with a band in the family colour `hex` across the top. soft() and accent are for text on the band. */
function theme(hex) {
  const base = rgb(hex), light = mix(base, [255, 255, 255], 0.74), deep = mix(base, [0, 0, 0], 0.4);
  return {
    top: css(mix(base, [0, 0, 0], 0.08)), bottom: css(mix(base, [0, 0, 0], 0.32)),
    soft: (a) => css(light, a), accent: css(light), deep: css(deep), label: css(mix(base, [0, 0, 0], 0.3)),
    paper: '#f3f4f7', panel: '#ffffff', line: '#dde1e8', text: '#111827', sub: '#5d6676', track: '#e6e9ef', tint: css(mix(base, [255, 255, 255], 0.84)),
  };
}
const BAND = 372; // height of the coloured band behind the header and the ideology's name
const DISPLAY = '"Space Grotesk", sans-serif', BODY = '"DM Sans", sans-serif';

/**
 * Direct thumbnail URLs for Commons files, via the API (CORS-enabled). The Special:FilePath links the
 * pages use redirect without CORS headers, which would block exporting the canvas. Returns {file: url}.
 */
async function commonsThumbs(files, width) {
  const local = files.filter((f) => f?.startsWith('images/')); // served with the site, same origin
  const titles = [...new Set(files.filter((f) => f && !local.includes(f)))].map((f) => 'File:' + f);
  const out = Object.fromEntries(local.map((f) => [f, f]));
  if (!titles.length) return out;
  const api = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo'
    + `&iiprop=url&iiurlwidth=${width}&titles=${encodeURIComponent(titles.join('|'))}`;
  try {
    const j = await fetch(api).then((r) => r.json());
    const back = Object.fromEntries((j.query.normalized || []).map((x) => [x.to, x.from]));
    for (const p of Object.values(j.query.pages)) {
      const url = p.imageinfo?.[0]?.thumburl;
      if (url) out[(back[p.title] || p.title).slice(5)] = url;
    }
    return out;
  } catch { return out; } // offline or blocked: the card falls back to icons
}

/** Load an image with CORS so the canvas stays exportable; resolves to null if it can't be used. */
function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function fitText(ctx, text, x, y, maxW, size, weight, family, color, align = 'left') {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${family}`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 12);
  ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(text, x, y); ctx.textAlign = 'left';
}

function label(ctx, text, x, y, size = 24, color = T.sub, align = 'left') {
  ctx.font = `500 ${Math.round(size * 1.15)}px ${DISPLAY}`; ctx.fillStyle = color; ctx.textAlign = align;
  ctx.fillText(text, x, y); ctx.textAlign = 'left';
}

function hline(ctx, x1, x2, y, width = 4, color = T.soft(0.45)) {
  ctx.fillStyle = color; ctx.fillRect(x1, y - width / 2, x2 - x1, width);
}

/** A white panel with a hairline border; its title is small capitals in the family colour, after a short bar. */
function panel(ctx, x, y, w, h, title) {
  roundRect(ctx, x, y, w, h, 18, T.panel, T.line);
  if (!title) return;
  roundRect(ctx, x + 28, y + 30, 28, 6, 3, T.label);
  ctx.font = `700 22px ${DISPLAY}`; ctx.letterSpacing = '3px'; ctx.fillStyle = T.label;
  ctx.fillText(title.toUpperCase(), x + 68, y + 41); ctx.letterSpacing = '0px';
}

/** A score as a bold number in the family colour, right-aligned at `right`; returns its width. */
function scoreText(ctx, text, right, cy, size) {
  ctx.font = `700 ${size}px ${DISPLAY}`; ctx.fillStyle = T.deep; ctx.textAlign = 'right';
  ctx.fillText(text, right, cy + size * 0.36); ctx.textAlign = 'left';
  return ctx.measureText(text).width;
}

function badge(ctx, text, right, cy, size, fill = '#fff', color = T.deep) {
  ctx.font = `700 ${size}px ${DISPLAY}`;
  const w = ctx.measureText(text).width + size * 0.9, h = size * 1.45;
  roundRect(ctx, right - w, cy - h / 2, w, h, 8, fill);
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, right - w / 2, cy + size * 0.36); ctx.textAlign = 'left';
  return w;
}

function icon(ctx, path, x, y, size, color, bg) {
  if (bg) roundRect(ctx, x, y, size, size, size * 0.22, bg);
  ctx.save(); ctx.translate(x + size * 0.17, y + size * 0.17); ctx.scale(size * 0.66 / 24, size * 0.66 / 24);
  ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(path)); ctx.restore();
}

/** The site's address with its arrow, which is drawn because many devices show the ↗ character as an emoji. */
function siteAddress(ctx, x, y) {
  ctx.font = `500 30px ${BODY}`; ctx.fillStyle = T.label; ctx.fillText(SITE, x, y);
  icon(ctx, 'M6 18L18 6M9 6h9v9', x + ctx.measureText(SITE).width - 7, y - 33, 48, T.label);
}

const PERSON = 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-7 8-7s8 3 8 7z';

/** A light card with the family colour as a band across the top (`band` px high). */
function background(ctx, band = BAND) {
  ctx.fillStyle = T.paper; ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, band);
  g.addColorStop(0, T.top); g.addColorStop(1, T.bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, band);
  // A row of thin rising bars along the band's lower edge, like axes scores: the card's own mark.
  ctx.fillStyle = T.soft(0.12);
  for (let x = 0, k = 0; x < W; x += 22, k++) { const h = 18 + ((k * 37) % 61); ctx.fillRect(x, band - h, 8, h); }
}

/** The background fading from your colour on the left through the others' to the right; leaves T on your colour. */
function blendedBackground(ctx, band, mine, ...others) {
  T = theme(mine); background(ctx, band);
  const n = others.length + 1;
  others.forEach((color, k) => {
    const over = new OffscreenCanvas(W, H), o = over.getContext('2d'), mid = (k + 1) / n;
    T = theme(color); background(o, band);
    const fade = o.createLinearGradient(W * (mid - 0.6 / n), 0, W * (mid + 0.6 / n), 0); // same eased curve as the portrait's edge
    for (let i = 0; i <= 12; i++) { const t = i / 12; fade.addColorStop(t, `rgba(0,0,0,${(t * t * (3 - 2 * t)).toFixed(3)})`); }
    o.globalCompositeOperation = 'destination-in'; o.fillStyle = fade; o.fillRect(0, 0, W, H);
    ctx.drawImage(over, 0, 0);
  });
  T = theme(mine);
}

/** Vertical scale beside the compass; `top` is the share toward the top label (0..100). */
function vBar(ctx, top, x, y, w, h, [topColor, botColor], [topLabel, botLabel]) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, topColor); g.addColorStop(1, botColor);
  roundRect(ctx, x, y, w, h, 6, g);
  ctx.font = `600 15px ${DISPLAY}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  for (const [text, cy] of [[topLabel, y + h * 0.25], [botLabel, y + h * 0.75]]) {
    ctx.save(); ctx.translate(x + w / 2 + 5, cy); ctx.rotate(-Math.PI / 2); ctx.fillText(text, 0, 0); ctx.restore();
  }
  ctx.textAlign = 'left';
  const my = y + (1 - top / 100) * h;
  roundRect(ctx, x - 8, my - 6, w + 16, 12, 6, '#fff');
  roundRect(ctx, x - 5, my - 3, w + 10, 6, 3, T.deep);
}

function compassBox(ctx, user, x, y, s) {
  const corners = [[240, 122, 133], [98, 180, 236], [134, 217, 111], [238, 224, 90]]; // TL, TR, BL, BR
  const img = ctx.createImageData(s, s);
  for (let py = 0; py < s; py++) for (let px = 0; px < s; px++) {
    const u = px / (s - 1), v = py / (s - 1), i = (py * s + px) * 4;
    for (let k = 0; k < 3; k++) {
      img.data[i + k] = (1 - u) * (1 - v) * corners[0][k] + u * (1 - v) * corners[1][k] + (1 - u) * v * corners[2][k] + u * v * corners[3][k];
    }
    img.data[i + 3] = 255;
  }
  const tmp = new OffscreenCanvas(s, s); tmp.getContext('2d').putImageData(img, 0, 0);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, s, s, 6); ctx.clip(); ctx.drawImage(tmp, x, y);
  ctx.strokeStyle = 'rgba(255, 255, 255, .16)'; ctx.lineWidth = 1;
  for (let k = 1; k < 16; k++) {
    const p = Math.round(x + (k * s) / 16) + 0.5, q = Math.round(y + (k * s) / 16) + 0.5;
    ctx.beginPath(); ctx.moveTo(p, y); ctx.lineTo(p, y + s); ctx.moveTo(x, q); ctx.lineTo(x + s, q); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = T.text; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + s / 2, y); ctx.lineTo(x + s / 2, y + s); ctx.moveTo(x, y + s / 2); ctx.lineTo(x + s, y + s / 2); ctx.stroke();
  // Marker: x = economy (market to the right), y = authority (order at the top).
  const mx = x + (rightness(user) / 100) * s, my = y + (1 - authority(user) / 100) * s;
  ctx.beginPath(); ctx.arc(mx, my, 16, 0, Math.PI * 2); ctx.fillStyle = T.deep; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  label(ctx, 'Authority', x + s / 2, y - 12, 17, T.sub, 'center');
  label(ctx, 'Liberty', x + s / 2, y + s + 30, 17, T.sub, 'center');
  ctx.save(); ctx.translate(x - 14, y + s / 2); ctx.rotate(-Math.PI / 2); label(ctx, 'Left', 0, 0, 17, T.sub, 'center'); ctx.restore();
  ctx.save(); ctx.translate(x + s + 14, y + s / 2); ctx.rotate(Math.PI / 2); label(ctx, 'Right', 0, 0, 17, T.sub, 'center'); ctx.restore();
}

/** Portrait in a circle, framed on the face (face = [left, top, width] in % of the frame), or initials. */
function avatar(ctx, person, img, cx, cy, d) {
  ctx.save(); ctx.beginPath(); ctx.roundRect(cx - d / 2, cy - d / 2, d, d, d * 0.22); ctx.clip();
  ctx.fillStyle = T.tint; ctx.fillRect(cx - d / 2, cy - d / 2, d, d);
  if (img) {
    const [l, t, fw] = person.face, iw = (d * fw) / 100;
    if (fw < 100) { // shortcut: Safari has no ctx.filter and fills the sides unblurred; scale down and up instead if it shows
      const bw = d * 1.2, bh = bw * Math.max(1, img.height / img.width);
      ctx.filter = `blur(${d * 0.08}px)`; ctx.drawImage(img, cx - bw / 2, cy - bh / 2, bw, bh); ctx.filter = 'none';
    }
    ctx.drawImage(img, cx - d / 2 + (d * l) / 100, cy - d / 2 + (d * t) / 100, iw, iw * (img.height / img.width));
  } else {
    ctx.font = `700 ${Math.round(d * 0.36)}px ${DISPLAY}`; ctx.fillStyle = T.deep; ctx.textAlign = 'center';
    ctx.fillText(initials(person.name), cx, cy + d * 0.13); ctx.textAlign = 'left';
  }
  ctx.restore();
}

const questionText = (questions) => (questions === 'custom' ? 'Custom' : questions ? `${questions} questions` : '');

/** Header with a person at the outer edge (right when `mirrored`) and a badge, if any, at the inner one. */
function personHeader(ctx, person, img, mirrored, text, region) {
  let bw = 0;
  if (text) {
    ctx.font = `700 28px ${DISPLAY}`;
    bw = ctx.measureText(text).width + 28 * 0.9;
    badge(ctx, text, mirrored ? 62 + bw : W - 62, 90, 28);
  }
  const edge = person.portrait ? 214 : 62; // friends have no portrait: only their name
  if (person.portrait) avatar(ctx, person, img, mirrored ? W - 62 - 64 : 62 + 64, 100, 128);
  fitText(ctx, person.name, mirrored ? W - edge : edge, 112, W - edge - 62 - bw - 34, 64, 700, DISPLAY, '#fff', mirrored ? 'right' : 'left');
  if (region) fitText(ctx, region, mirrored ? 62 : W - 62, 148, 560, 24, 500, BODY, T.soft(0.85), mirrored ? 'left' : 'right'); // under the question count
}

function header(ctx, questions, region, badgeText) {
  ctx.font = `700 64px ${DISPLAY}`; ctx.fillStyle = '#fff'; ctx.fillText('Neo', 62, 112);
  const neoW = ctx.measureText('Neo').width;
  ctx.font = `400 64px ${DISPLAY}`; ctx.fillText('Axes', 62 + neoW, 112);
  const logoEnd = 62 + neoW + ctx.measureText('Axes').width;
  const meta = [`v${VERSION}`, questionText(questions), region].filter(Boolean).join(' · ');
  const bw = badge(ctx, badgeText, W - 62, 90, 28);
  const gapL = logoEnd + 34, gapR = W - 62 - bw - 34;
  let size = 26;
  do ctx.font = `500 ${size}px ${BODY}`; while (ctx.measureText(meta).width > gapR - gapL - 100 && --size > 14); // several regions can be long
  const metaW = ctx.measureText(meta).width, metaX = (gapL + gapR - metaW) / 2;
  hline(ctx, gapL, metaX - 24, 90, 2, T.soft(0.45));
  hline(ctx, metaX + metaW + 24, gapR, 90, 2, T.soft(0.45));
  ctx.fillStyle = T.soft(0.85); ctx.fillText(meta, metaX, 99);
}

function flag(ctx, state, img, x, cy, w, h) {
  let fw = w, fh = h;
  if (img) { const r = img.width / img.height; if (r > w / h) fh = w / r; else fw = h * r; }
  const fx = x + (w - fw) / 2, fy = cy - fh / 2;
  ctx.save(); ctx.beginPath(); ctx.roundRect(fx, fy, fw, fh, 6); ctx.clip();
  if (img) ctx.drawImage(img, fx, fy, fw, fh);
  else {
    ctx.fillStyle = T.tint; ctx.fillRect(fx, fy, fw, fh);
    ctx.font = `700 ${Math.round(h * 0.42)}px ${DISPLAY}`; ctx.fillStyle = T.deep; ctx.textAlign = 'center';
    ctx.fillText(initials(state.name), x + w / 2, cy + h * 0.15); ctx.textAlign = 'left';
  }
  ctx.restore();
  if (img) { ctx.strokeStyle = T.line; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(fx, fy, fw, fh, 6); ctx.stroke(); } // white flags on the white panel
}

/** Rows of [drawThumb(x, cy), name, score, small line above the name (optional)], like "◯ Name ........ 94%". */
function rows(ctx, items, x, y, step, w, size, thumbW) {
  items.forEach(([thumb, name, score, note], k) => {
    const cy = y + k * step;
    thumb(x, cy);
    if (note) fitText(ctx, note.toUpperCase(), x + thumbW + 18, cy - 12, w - thumbW - 140, 16, 700, BODY, T.label);
    fitText(ctx, name, x + thumbW + 18, cy + size * (note ? 0.62 : 0.36), w - thumbW - 140, size, 500, BODY, T.text);
    scoreText(ctx, `${score}%`, x + w - 6, cy, Math.round(size * 0.95));
    if (k < items.length - 1) hline(ctx, x + thumbW + 18, x + w - 6, cy + step / 2, 1.5, T.line);
  });
}

/** The closest one of its kind, in a panel of its own. */
function matchBlock(ctx, thumb, kind, name, score, below, x, y, w, h) {
  panel(ctx, x, y, w, h);
  const cy = y + h / 2, tx = x + 94, base = cy + (below ? -15 : -5);
  thumb(x + 24, cy);
  const bw = scoreText(ctx, `${score}%`, x + w - 18, base - 6, 24);
  fitText(ctx, kind.toUpperCase(), tx, base, w - 94 - bw - 28, 15, 700, BODY, T.label);
  fitText(ctx, name, tx, base + 28, w - 94 - 16, 25, 600, BODY, T.text);
  if (below) fitText(ctx, below, tx, base + 49, w - 94 - 16, 16, 500, BODY, T.sub);
}

function partyTile(ctx, party, x, cy, w, h) {
  roundRect(ctx, x, cy - h / 2, w, h, 6, party.color);
  fitText(ctx, party.abbr, x + w / 2, cy + 6, w - 8, 17, 700, DISPLAY, '#fff', 'center');
}

function partyPic(ctx, party, img, x, cy, w, h) {
  if (!img) return partyTile(ctx, party, x, cy, w, h);
  if (party.flag) { // fill the box, cropping the edges of a flag whose shape differs
    const r = img.width / img.height, [sw, sh] = r > w / h ? [img.height * w / h, img.height] : [img.width, img.width * h / w];
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, cy - h / 2, w, h, 6); ctx.clip();
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, cy - h / 2, w, h);
    ctx.restore(); return;
  }
  roundRect(ctx, x, cy - h / 2, w, h, 6, '#fff', T.line);
  const r = img.width / img.height, bw = w - 16, bh = h - 12;
  const [dw, dh] = r > bw / bh ? [bw, bw / r] : [bh * r, bh];
  ctx.drawImage(img, x + (w - dw) / 2, cy - dh / 2, dw, dh);
}

/** Conflicts or issues in columns: the side taken, how strongly (a leader's known sides and guesses have no percentage), and what it is about. */
function sidesPanel(ctx, title, list, sides, flags, [x, y, w, cols, h]) {
  panel(ctx, x, y, w, h, title);
  const perCol = Math.ceil(list.length / cols), gap = 26, cw = (w - 50 - gap * (cols - 1)) / cols, step = (h - 84) / perCol;
  list.forEach((c, k) => {
    const v = sides.scores[c.id], none = intensity(v) === 'Balanced', right = +(v >= 50), pct = right ? v : 100 - v;
    const x0 = x + 25 + Math.floor(k / perCol) * (cw + gap), cy = y + 76 + (k % perCol + 0.5) * step, color = none ? '#8a909c' : c.colors[right], tx = x0 + 60, tw = cw - 60;
    const note = sides.guesses?.has(c.id) ? 'guess' : none || sides.guesses ? '' : `${pct}%`;
    if (c.flags && !none) flag(ctx, { name: right ? c.right : c.left }, flags[c.flags[right]], x0, cy, 46, 32);
    else {
      ctx.beginPath(); ctx.arc(x0 + 23, cy, 19, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
      icon(ctx, none ? 'M6 12h12' : c.icons[right], x0 + 6, cy - 17, 34, '#fff');
    }
    fitText(ctx, c.label, tx, cy - 14, tw, 16, 500, BODY, T.sub);
    fitText(ctx, none ? 'No side' : right ? c.right : c.left, tx, cy + 10, tw - (note ? 58 : 0), 22, 600, BODY, none ? T.sub : T.text);
    if (note) fitText(ctx, note, x0 + cw, cy + 10, 56, 20, 700, DISPLAY, T.deep, 'right');
    const fill = (tw * Math.abs(v - 50)) / 100; // from the middle toward the side, as on the page
    roundRect(ctx, tx, cy + 20, tw, 7, 3, T.track);
    if (!none) roundRect(ctx, tx + tw / 2 - (right ? 0 : fill), cy + 20, fill, 7, 3, color);
    ctx.fillStyle = T.sub; ctx.fillRect(tx + tw / 2 - 1, cy + 17, 2, 13);
  });
}

/** A value in its ideology family's colour (val.color), outlined so it also shows on a card of that colour. */
function valueBubble(ctx, val, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 12, val.color);
  const r = h / 2 - 10, cx = x + 10 + r, cy = y + h / 2;
  icon(ctx, val.icon, cx - r, cy - r, 2 * r, '#fff', 'rgba(255, 255, 255, .18)');
  if (val.inner) { // the religion's symbol inside the shield: same 24-grid placement as on the page
    const s = 2 * r * 0.66 / 24;
    ctx.save(); ctx.translate(cx - r + 2 * r * 0.17 + INNER.x * s, cy - r + 2 * r * 0.17 + INNER.y * s); ctx.scale(s * INNER.scale, s * INNER.scale);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(val.inner)); ctx.restore();
  }
  const tx = cx + r + 14;
  ctx.font = `500 15px ${BODY}`; ctx.fillStyle = 'rgba(255, 255, 255, .8)'; ctx.fillText(val.label, tx, y + h / 2 - 6);
  fitText(ctx, val.value, tx, y + h / 2 + 22, x + w - tx - 18, 23, 600, BODY, '#fff');
}

/** Split text into lines no wider than maxW (at most 3; a single over-long word is kept whole). */
function wrap(ctx, text, maxW, font) {
  ctx.font = font;
  const lines = [];
  for (const word of text.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= maxW) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.length > 3 ? [...lines.slice(0, 2), lines.slice(2).join(' ')] : lines;
}

function leaderPortrait(ctx, person, img, p) {
  const aw = Math.round(p.w * 0.5), ax = p.x + p.w - aw, ah = p.h;
  const off = new OffscreenCanvas(aw, ah), o = off.getContext('2d');
  if (img) {
    // face = [left, top, width]: the image's placement in % of a head-and-shoulders square frame.
    const [l, t, fw] = person.face;
    let D = aw * 1.05;
    let iw = (D * fw) / 100, ih = iw * (img.height / img.width);
    const grow = Math.max(1, aw / iw, ah / ih);         // never leave a gap
    D *= grow; iw *= grow; ih *= grow;
    const fx = aw / 2 - D / 2, fy = ah * 0.42 - D / 2;
    let ix = fx + (D * l) / 100, iy = fy + (D * t) / 100;
    ix = Math.min(0, Math.max(aw - iw, ix)); iy = Math.min(0, Math.max(ah - ih, iy));
    o.drawImage(img, ix, iy, iw, ih);
  } else {
    o.save(); o.translate(aw * 0.2, ah * 0.2); o.scale((aw * 0.7) / 24, (aw * 0.7) / 24);
    o.strokeStyle = T.line; o.lineWidth = 1.2; o.stroke(new Path2D(PERSON)); o.restore();
  }
  // Soften the picture's left edge with an eased (smoothstep) curve, so there is no visible start
  // line; from 45% across (before the face, which sits at the middle) the picture is untouched.
  const g = o.createLinearGradient(0, 0, aw, 0);
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    g.addColorStop(t * 0.45, `rgba(0,0,0,${(t * t * (3 - 2 * t)).toFixed(3)})`);
  }
  o.globalCompositeOperation = 'destination-in'; o.fillStyle = g; o.fillRect(0, 0, aw, ah);
  ctx.save(); ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, 14); ctx.clip();
  ctx.drawImage(off, ax, p.y);
  ctx.restore();
}

// Panel origins and widths for each layout: [x, y, width]; the compass also has its height and the size of its square.
const LAYOUTS = {
  tall: { leader: [62, 400, 675], blocks: [62, 755, 675], axes: [762, 398, 676], people: [62, 993, 675], values: [762, 993, 676],
    parties: [62, 1514, 675], modern: [62, 1786, 675], compass: [762, 1514, 676, 518, 350], hist: [62, 2058, 675], us: [762, 2058, 676], foot: 2393 },
  // 'tall' with its columns swapped, for the leader's side of the comparison image.
  mirror: { leader: [763, 400, 675], blocks: [763, 755, 675], axes: [62, 398, 676], people: [763, 993, 675], values: [62, 993, 676],
    parties: [763, 1514, 675], modern: [763, 1786, 675], compass: [62, 1514, 676, 518, 350], hist: [763, 2058, 675], us: [62, 2058, 676], foot: 2393 },
  get middle() { return this.tall; }, // the person between two others
  wide: { leader: [62, 390, 746], blocks: [62, 745, 746], people: [62, 984, 746], parties: [62, 1506, 746], axes: [827, 390, 746], values: [827, 985, 746],
    us: [827, 1506, 746], modern: [1592, 390, 746], hist: [1592, 662, 746], compass: [1592, 934, 746, 818, 420], foot: 1841 },
};

/** Where to stand on every conflict and issue, for sidesPanel(): a leader's known sides and guesses, or somebody's own stances. */
const sidesFor = (slug, stances) => (slug ? stancesOf(LEADERS.find((l) => l.slug === slug)) : { scores: Object.fromEntries(STANCES.map((c, k) => [c.id, stances?.[k] ?? 50])) });
const takesSides = (stances) => Boolean(stances?.some((v) => intensity(v) !== 'Balanced'));

/** Everything drawCard() shows for `user` (a vector) with this religion, these stances on conflicts and these priority regions. `self` is left out of the leaders: a leader is not their own match. */
export function cardData(user, religion, questions = null, self = null, stances, regions) {
  const faith = applyReligion(religion), bonus = religionBonus(religion, user);
  const [ideologies, states, regionList, leaders, parties] = [PROFILES, STATES, AUTONOMOUS_REGIONS, LEADERS.filter((x) => x.slug !== self?.slug), PARTIES].map((list) => weighStances(rankProfiles(user, list, bonus), stances, list === PROFILES ? undefined : regions));
  const fam = FAMILIES[ideologies[0].family];
  const byField = (list) => alsoClose(user, list, list[0], bonus).map(({ dim, item, score }) => ({ ...item, score, dim }));
  const four = (list) => [{ ...list[0], dim: 'Overall' }, ...byField(list)];
  const near = byField(leaders), others = leaders.slice(1).filter((l) => !near.some((n) => n.slug === l.slug)).slice(0, 2);
  return {
    sides: self?.slug || takesSides(stances) ? sidesFor(self?.slug, stances) : undefined, // skipped: no panels
    questions, issues: issuesOf(self?.slug ? self : { stances }), region: regions && `Priority: ${regionText(regions)}`, user, person: self, family: fam.name, color: fam.c, ideology: ideologies[0],
    values: approximateValues(user, faith?.sets ? null : faith?.icon).map((x) => ({ ...x, color: FAMILIES[x.family].c })), // atheist symbols are not a faith
    parties: four(parties), leader: leaders[0],
    people: [...others.map((l) => ({ ...l, dim: 'Overall' })), ...near],
    present: four(states.filter((s) => s.kind === 'present')), historical: four(states.filter((s) => s.kind === 'historical')), autonomous: four(regionList),
  };
}

const SEAM = 1424; // from one person's part to the next: their margins overlap, so the middle gap is 48 px

/** You on the left, a leader or friend mirrored on the right and a second friend between, on one background that fades
 *  from your colour to theirs (2924 × 2506, or 4348 × 2506 for three, and bigger with conflicts and issues).
 *  me = { user, religion, questions }; others = [a ranked leader (with `score`)], or people who go by name, friends or leaders: { name, vector, religion, questions, named: true };
 *  then `me` has a name too and `matches` = [{ names: [a, b], score }] holds every two of you. */
export async function drawComparison(canvas, me, others, matches) {
  const parts = [], last = others.at(-1);
  // Conflicts and issues show when one of you (not counting leaders) takes a side on any, or when you are all leaders; then every part has them.
  const own = [me, ...others].filter((p) => !p.slug), sides = !own.length || own.some((p) => takesSides(p.stances));
  // One after the other: each side's religion changes the shared axis icons while it is drawn.
  for (const [shape, ...args] of [['tall', me.user, me.religion, me.questions, last.named ? { ...me, named: true } : null, me.stances, me.regions],
    ...others.map((p) => [p === last ? 'mirror' : 'middle', p.vector, p.religion, p.questions ?? null, p, p.stances, p.named ? p.regions : me.regions])]) {
    const part = document.createElement('canvas'), data = cardData(...args);
    data.sides = sides ? sidesFor(args[3]?.slug, args[4]) : undefined;
    await drawCard(part, data, shape, false);
    parts.push({ part, color: data.color });
  }
  const ctx = canvas.getContext('2d');
  const extra = extraHeight('tall', sides), wider = extraWidth('tall', sides), seam = SEAM + wider;
  [W, H] = [others.length * seam + SIZES_PX.tall[0] + wider, SIZES_PX.tall[1] + extra];
  canvas.width = W; canvas.height = H; canvas.style.aspectRatio = `${W} / ${H}`;
  blendedBackground(ctx, BAND, ...parts.map((p) => p.color));
  parts.forEach(({ part }, k) => ctx.drawImage(part, k * seam, 0));
  if (!last.named) return;
  // Two people: one badge at the top between them. Three: every two of them, in a row at the bottom.
  const two = matches.length === 1, texts = matches.map((m) => (two ? `${m.score}% match` : `${m.names.join(' + ')}: ${m.score}%`)), gap = 36;
  let size = 42, widths;
  const total = () => { ctx.font = `700 ${size}px ${DISPLAY}`; widths = texts.map((t) => ctx.measureText(t).width + size * 0.9); return widths.reduce((a, b) => a + b) + gap * (texts.length - 1); };
  while (total() > W - 1500 && size > 16) size -= 1; // keep clear of the footer texts at both ends
  let x = (W - total()) / 2;
  texts.forEach((t, k) => { badge(ctx, t, x + widths[k], two ? 200 : LAYOUTS.tall.foot + extra + 4, size, two ? '#fff' : T.deep, two ? T.deep : '#fff'); x += widths[k] + gap; });
}

/**
 * Draw the card. r = { user, issues, region, family, color, ideology, leader, people, present, historical, autonomous, values, parties, sides, person }:
 * ranked lists carry `score`; `people` are the two next closest leaders, then the closest by field, and carry `dim`; parties and states are the closest overall, then by field, with `dim` too; leaders carry `portrait` and `face`, states carry `flag`.
 * `sides` (optional) makes the card bigger, for conflicts and issues.
 * `person` (optional) is whose card this is, instead of yours: a leader, or anyone with { name, named: true }. Shape 'tall', 'middle' or 'mirror' (1500 × 2506) or 'wide' (2400 × 1954).
 * `backdrop` false leaves the background clear.
 */
export async function drawCard(canvas, r, shape = 'tall', backdrop = true) {
  const L = { ...LAYOUTS[shape] }, mirrored = shape === 'mirror';
  if (r.sides) for (const k in L) if (Array.isArray(L[k])) L[k] = widen(L[k], shape);
  const ctx = canvas.getContext('2d');
  await Promise.all([`700 64px ${DISPLAY}`, `500 26px ${DISPLAY}`, `400 64px ${DISPLAY}`, `500 26px ${BODY}`, `700 26px ${BODY}`].map((f) => document.fonts.load(f)));
  const { leader: lead, people } = r;
  const states = [...r.present, ...r.historical, ...r.autonomous];
  // States and parties share one thumbnail request; a party's image is its flag or its logo.
  const smallFiles = [...states.map((s) => s.flag), ...r.parties.map((p) => p.flag || p.logo)];
  const sideFiles = r.sides ? [...CONFLICTS, ...HISTORY].filter((c) => intensity(r.sides.scores[c.id]) !== 'Balanced').map((c) => c.flags[+(r.sides.scores[c.id] >= 50)]) : [];
  const [bigUrl, faceUrls, flagUrls] = await Promise.all([commonsThumbs([lead.portrait], 960),
    commonsThumbs(people.map((l) => l.portrait), 250), commonsThumbs([...smallFiles, ...sideFiles], 120)]);
  const own = r.person && await loadImage((await commonsThumbs([r.person.portrait], 250))[r.person.portrait]);
  const [portrait, faces, flags] = await Promise.all([
    loadImage(bigUrl[lead.portrait]),
    Promise.all(people.map((l) => loadImage(faceUrls[l.portrait]))),
    Promise.all(states.map((s) => loadImage(flagUrls[s.flag]))),
  ]);
  const sideFlags = Object.fromEntries(await Promise.all(sideFiles.map(async (f) => [f, await loadImage(flagUrls[f])])));
  const partyImgs = await Promise.all(r.parties.map((p) => loadImage(flagUrls[p.flag || p.logo])));

  // Shared state: set it only after the last await, so another image being drawn can't change it midway.
  const extra = extraHeight(shape, r.sides), foot = L.foot + extra;
  [W, H] = SIZES_PX[shape]; W += extraWidth(shape, r.sides); H += extra; T = theme(r.color);
  canvas.width = W; canvas.height = H; canvas.style.aspectRatio = `${W} / ${H}`;
  if (backdrop) background(ctx);
  const named = r.person?.named; // everybody's part carries a name, nobody is "you"
  if (r.person) personHeader(ctx, r.person, own, mirrored, named ? questionText(r.questions) : `${r.person.score}% match with you`, named && !r.person.slug && r.region); // two leaders have picked no region
  else header(ctx, r.questions, r.region, 'My result');

  ctx.font = `500 30px ${BODY}`;
  const famW = ctx.measureText(r.family).width + 44;
  const famX = mirrored ? W - 62 - famW : 62;
  roundRect(ctx, famX, 188, famW, 52, 10, 'rgba(255, 255, 255, .16)');
  ctx.fillStyle = '#fff'; ctx.fillText(r.family, famX + 22, 225);
  fitText(ctx, r.ideology.name, mirrored ? W - 58 : 58, 344, W - 120, 124, 700, DISPLAY, '#fbf7ee', mirrored ? 'right' : 'left');

  {
    const [x, y, w] = L.leader, LH = 330;
    panel(ctx, x, y, w, LH);
    leaderPortrait(ctx, lead, portrait, { x, y, w, h: LH });
    const tw = Math.round(w * 0.445);
    const nameLines = wrap(ctx, lead.name, tw, `600 46px ${DISPLAY}`);
    const roleLines = wrap(ctx, `${lead.role}, ${lead.place} · ${lead.years}`, tw - 10, `500 21px ${BODY}`);
    let ty = y + (LH - (70 + 34 + nameLines.length * 50 + 18 + roleLines.length * 28)) / 2 + 58;
    ctx.font = `700 72px ${DISPLAY}`; ctx.fillStyle = T.deep; ctx.fillText(`${lead.score}%`, x + 30, ty);
    ctx.font = `700 18px ${BODY}`; ctx.letterSpacing = '2px'; ctx.fillStyle = T.label; ctx.fillText('MOST COMPATIBLE LEADER', x + 32, ty += 34); ctx.letterSpacing = '0px';
    ctx.font = `600 46px ${DISPLAY}`; ctx.fillStyle = T.text;
    for (const line of nameLines) ctx.fillText(line, x + 30, ty += 50);
    ty += 18; ctx.font = `500 21px ${BODY}`; ctx.fillStyle = T.sub;
    for (const line of roleLines) ctx.fillText(line, x + 32, ty += 28);
  }

  const partyThumb = (pt) => (px, cy) => partyPic(ctx, pt, partyImgs[r.parties.indexOf(pt)], px, cy, 54, 36);
  const stateThumb = (s) => (px, cy) => flag(ctx, s, flags[states.indexOf(s)], px, cy, 54, 36);
  {
    const [x, y, w] = L.blocks, bw = (w - 13) / 2, party = r.parties[0];
    [['Modern state', r.present[0]], ['Historical state', r.historical[0]], ['Autonomous region', r.autonomous[0]], ['Movement', party]].forEach(([kind, item], k) =>
      matchBlock(ctx, (item === party ? partyThumb : stateThumb)(item), kind, item.name, item.score, item.country ?? item.of, x + (k % 2) * (bw + 13), y + Math.floor(k / 2) * 113, bw, 100));
  }
  for (const [[x, y, w], title, [, ...near], thumb] of [[L.parties, 'Movements', r.parties, partyThumb], [L.modern, 'Modern states', r.present, stateThumb],
    [L.hist, 'Historical states', r.historical, stateThumb], [L.us, 'Autonomous regions', r.autonomous, stateThumb]]) {
    panel(ctx, x, y, w, 246, title);
    rows(ctx, near.map((item) => [thumb(item), item.country ?? item.of ? `${item.name} · ${item.country ?? item.of}` : item.name, item.score, item.dim]), x + 26, y + 97, 57, w - 45, 26, 54);
  }

  {
    const [x, y, w] = L.axes;
    panel(ctx, x, y, w, 570, named ? 'NeoAxes' : r.person ? 'Their NeoAxes' : 'Your NeoAxes');
    const perCol = Math.ceil(AXES.length / 2), step = 480 / perCol, fs = 20, ir = 16, gap = 26, cw = (w - 50 - gap) / 2; // two columns
    AXES.forEach((a, k) => {
      const v = r.user[a.id], right = v >= 50, pct = right ? v : 100 - v, ry = y + 88 + (k % perCol) * step, x0 = x + 25 + Math.floor(k / perCol) * (cw + gap);
      const color = v === 50 ? '#8a909c' : a.colors[+right], cy = ry + 2;
      ctx.beginPath(); ctx.arc(x0 + ir, cy, ir, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
      icon(ctx, a.icons[right ? 1 : 0], x0 + ir - ir * 0.9, cy - ir * 0.9, ir * 1.8, '#fff');
      const lx = x0 + 2 * ir + 11, bw = (x0 + cw - lx + 3) / 10;
      fitText(ctx, right ? a.right : a.left, lx, ry, x0 + cw - lx - 58, fs, 600, BODY, T.text);
      const tw = bw * 10 - 3, fill = (tw * Math.abs(v - 50)) / 100; // from the middle toward the leading side, as on the page
      roundRect(ctx, lx, ry + 10, tw, 8, 4, T.track);
      if (fill) roundRect(ctx, lx + tw / 2 - (right ? 0 : fill), ry + 10, Math.max(fill, 6), 8, 4, color);
      ctx.fillStyle = T.sub; ctx.fillRect(lx + tw / 2 - 1, ry + 6, 2, 16);
      ctx.font = `700 ${fs}px ${DISPLAY}`; ctx.fillStyle = T.text; ctx.textAlign = 'right'; ctx.fillText(`${pct}%`, x0 + cw, ry); ctx.textAlign = 'left';
    });
  }

  {
    const [x, y, w] = L.people;
    panel(ctx, x, y, w, 496, 'Leaders');
    rows(ctx, people.map((l, k) => [(px, cy) => avatar(ctx, l, faces[k], px + 29, cy, 58), l.name, l.score, l.dim]), x + 26, y + 109, 80, w - 45, 30, 58);
  }

  {
    const [x, y, w, h = 496] = L.values, bw = (w - 62) / 2, step = (h - 76) / 5;
    panel(ctx, x, y, w, h, named ? 'Values' : r.person ? 'Their values' : 'Your values');
    r.values.forEach((val, k) => valueBubble(ctx, val, x + 25 + (k % 2) * (bw + 12), y + 67 + Math.floor(k / 2) * step, bw, step - 12));
  }

  if (r.sides) {
    [['Conflicts', CONFLICTS], ['Historical conflicts', HISTORY], ['Issues', ISSUES]].forEach(([title, list], k) =>
      sidesPanel(ctx, title, list, r.sides, sideFlags, SIDES_ROW[shape][k]));
  }

  {
    const [x, y, w, h, size] = L.compass, chart = size + 248, beside = w - chart >= 330; // box + three bars = size + 248 px
    const s = beside ? size : Math.min(size, h - 248), cx = x + (beside ? 64 : (w - s - 248) / 2 + 2), top = beside ? y + (h - s) / 2 + 26 : y + (h - 98 - s) / 2 + 30;
    panel(ctx, x, y, w, h, 'Political compass');
    [['Politically', r.family], ...compassWords(r.user, r.issues)].forEach(([title, text], k) => { // beside the chart, or in a row under it
      const bw = beside ? w - chart - 100 : (w - 74) / 3, bh = 78, bx = beside ? x + chart + 75 : x + 25 + k * (bw + 12), by = beside ? top + (s - 3 * bh - 32) / 2 + k * (bh + 16) : y + h - 98;
      roundRect(ctx, bx, by, bw, bh, 12, T.tint);
      fitText(ctx, title, bx + 16, by + 30, bw - 32, 17, 500, BODY, T.label);
      fitText(ctx, text, bx + 16, by + 58, bw - 32, 23, 600, BODY, T.text);
    });
    compassBox(ctx, r.user, cx, top, s);
    vBar(ctx, conservatism(r.user, r.issues), cx + s + 40, top, 40, s, ['#5b8fd9', '#4fb86e'], ['CONSERVATIVE', 'PROGRESSIVE']);
    vBar(ctx, 100 - individualism(r.user), cx + s + 124, top, 40, s, ['#e05a5a', '#3fc6d9'], ['COLLECTIVE', 'INDIVIDUAL']);
    vBar(ctx, religiosity(r.user), cx + s + 208, top, 40, s, ['#e0b84a', '#9aa3ad'], ['RELIGIOUS', 'SECULAR']);
  }

  if (mirrored || shape === 'middle') { // the left part already carries the site's address
    if (named && mirrored) fitText(ctx, `NeoAxes v${VERSION}`, W - 62, foot + 20, 600, 40, 700, DISPLAY, T.text, 'right');
    return;
  }
  ctx.font = `700 40px ${DISPLAY}`; ctx.fillStyle = T.text; ctx.fillText('Discover your profile', 62, foot);
  siteAddress(ctx, 62, foot + 46);
}

/**
 * "My ideal government" image (1500 wide): the two leaders, then the eight ministers, each card in its
 * leader's ideology family colour. seats: [{role, person, fit, family, detail}]; color: your family colour;
 * questions: quiz length or 'custom', and region (in words), for the header; partner (optional): { colors, title }: the family colours of whoever you share the cabinet with.
 */
export async function drawCabinet(canvas, color, seats, questions, partner, region) {
  const M = 62, GAP = 24, CW = (1500 - 2 * M - GAP) / 2, LH = 290, MH = 234, TOP = 300;
  const ctx = canvas.getContext('2d');
  await Promise.all([`700 64px ${DISPLAY}`, `400 64px ${DISPLAY}`, `500 26px ${BODY}`, `700 26px ${BODY}`].map((f) => document.fonts.load(f)));
  const urls = await commonsThumbs(seats.map((s) => s.person.portrait), 300);
  const faces = await Promise.all(seats.map((s) => loadImage(urls[s.person.portrait])));

  [W, H] = [1500, TOP + LH + GAP + Math.ceil(Math.max(0, seats.length - 2) / 2) * (MH + GAP) + 150]; T = theme(color); // after the last await, as in drawCard
  canvas.width = W; canvas.height = H;
  if (partner) blendedBackground(ctx, 270, color, ...partner.colors); else background(ctx, 270);
  header(ctx, questions, region, partner ? `${partner.theirs ? 'Their' : 'Our'} cabinet` : 'My cabinet');
  fitText(ctx, partner ? partner.title : 'My ideal government', M, 240, W - 2 * M, 72, 700, DISPLAY, '#fff');

  seats.forEach((s, k) => {
    const lead = k < 2, x = M + (k % 2) * (CW + GAP);
    const y = lead ? TOP : TOP + LH + GAP + Math.floor((k - 2) / 2) * (MH + GAP), h = lead ? LH : MH;
    roundRect(ctx, x, y, CW, h, 18, s.family.c);
    roundRect(ctx, x, y, CW, h, 18, 'rgba(0, 0, 0, 0.22)');
    const pad = 28, d = lead ? 150 : 112, cy = y + 66 + d / 2; // photo starts below the role line
    ctx.font = `700 ${lead ? 24 : 21}px ${BODY}`; ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fillText(s.role.toUpperCase(), x + pad, y + 44);
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255, 255, 255, 0.62)'; ctx.fillText(s.family.name, x + CW - pad, y + 44); ctx.textAlign = 'left';
    avatar(ctx, s.person, faces[k], x + pad + d / 2, cy, d);
    const tx = x + pad + d + 26, tw = CW - (tx - x) - pad;
    fitText(ctx, s.person.name, tx, cy - (lead ? 8 : 4), tw, lead ? 46 : 36, 700, DISPLAY, '#fff');
    fitText(ctx, s.detail, tx, cy + (lead ? 34 : 30), tw, lead ? 26 : 22, 500, BODY, 'rgba(255, 255, 255, 0.82)');
    const by = y + h - 30, bw = CW - 2 * pad - 90;
    roundRect(ctx, x + pad, by - 6, bw, 12, 6, 'rgba(255, 255, 255, 0.25)');
    roundRect(ctx, x + pad, by - 6, Math.max(12, bw * s.fit / 100), 12, 6, '#fff');
    ctx.font = `700 30px ${DISPLAY}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText(`${s.fit}%`, x + CW - pad, by + 11); ctx.textAlign = 'left';
  });

  ctx.font = `700 40px ${DISPLAY}`; ctx.fillStyle = T.text; ctx.fillText('Build yours', M, H - 80);
  siteAddress(ctx, M, H - 36);
}
