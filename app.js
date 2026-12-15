import { AXES, QUESTIONS, ANSWERS, RELIGIONS, applyReligion, isOldResult, readScores } from './data.js';
import { drawQuestions, scoreAxes, intensity } from './score.js';
import { poleIcon, logoIcon, sideIcon } from './detail.js';
import { resultHash } from './friend.js';
import { CONFLICTS } from './conflicts.js';
import { REGION_NOTE, mountRegions } from './regions.js';

const $ = (id) => document.getElementById(id);
// Quiz length from ?n=: one (QUICK), two (STANDARD) or four (DEEP) statements per pole, drawn at random each time.
const N = Number(new URLSearchParams(location.search).get('n'));
const CUSTOM = new URLSearchParams(location.search).has('custom');
const QUICK = 2 * AXES.length, STANDARD = 4 * AXES.length, DEEP = 8 * AXES.length;
const ALL_QS = drawQuestions(QUESTIONS, N === QUICK ? 1 : N === DEEP ? 4 : 2);
let QS = ALL_QS; // minus the axes the picked religion fixes (atheism, antitheism)
const answers = [];
let i = 0;
let religion;
let advancing = false; // set during the auto-advance pause, so a second click can't skip a question

const AXIS = Object.fromEntries(AXES.map((a, k) => [a.id, { ...a, n: k + 1 }]));
const TONES = ['agree', 'agree', '', 'disagree', 'disagree'];
const ICONS = {
  agree: '<path d="m6 12 4 4 8-8"/>',
  '': '<path d="M6 12h12"/>',
  disagree: '<path d="m7 7 10 10M17 7 7 17"/>',
};

$('answers').innerHTML = ANSWERS.map((a, k) =>
  `<button class="ans ${TONES[k]}" type="button" data-v="${a.value}" aria-pressed="false">
    <span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[TONES[k]]}</svg></span>${a.label}<span class="radio" aria-hidden="true"></span>
  </button>`).join('');
const FAITH = AXES.find((a) => a.id === 'piety');
const POLE_ICONS = [...FAITH.icons]; // before applyReligion swaps them, so going back shows the plain ones
$('faith-pill').style.setProperty('--pc', FAITH.colors[1]);
$('faith-pill').innerHTML = `<span class="dot">${poleIcon(POLE_ICONS[1])}</span>${FAITH.label}`;
const relButton = (r, icon, label = r.label) =>
  `<button class="ans" type="button" data-r="${r.id}"><span class="ico" aria-hidden="true">${r.logo ? logoIcon(r.logo) : poleIcon(icon)}</span>`
  + `<span>${label}${r.desc && label === r.label ? `<small>${r.desc}</small>` : ''}</span><span class="radio" aria-hidden="true"></span></button>`;
function showReligions(parent) {
  $('faith-q').textContent = parent?.id === 'other' ? 'Which religion?' : parent?.id === 'none' ? 'How would you describe it?' : parent ? `Which tradition of ${parent.label}?` : 'Before we start: what is your religion?';
  $('religions').innerHTML = parent
    ? parent.branches.map((b) => relButton(b, b.icon || parent.icon)).join('') + relButton(parent, parent.icon || POLE_ICONS[parent.id === 'none' ? 0 : 1], parent.id === 'other' ? 'Something else' : parent.id === 'none' ? 'Just no religion' : `Just ${parent.label}`)
      + '<button class="ans" type="button" data-back><span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>Back to religions<span></span></button>'
    : RELIGIONS.map((r) => relButton(r, r.icon || POLE_ICONS[r.id === 'none' ? 0 : 1])).join('');
}
showReligions();
$('religions').addEventListener('click', (e) => {
  const b = e.target.closest('.ans');
  if (!b) return;
  if (b.hasAttribute('data-back')) return showReligions();
  const top = RELIGIONS.find((r) => r.id === b.dataset.r);
  if (top?.branches && !$('religions').querySelector('[data-back]')) return showReligions(top);
  religion = applyReligion(b.dataset.r);
  QS = ALL_QS.filter((q) => !(q.axis in (religion?.sets ?? {})));
  answers.length = 0; i = 0;
  $('faith-step').hidden = true;
  if (CUSTOM) return showSliders();
  $('quiz').hidden = false;
  showQuestion();
});

// The home page shows your last result; with storage blocked, the result page must still open.
// `q` is the question count shown on the share image, or 'custom'.
function openResult(q, hash) {
  const result = `?q=${q}#${hash}`;
  try { localStorage.setItem('neoaxes:last', result); } catch {}
  location.assign('result.html' + result);
}

// After the statements: conflicts (optional), then the region.
let result; // { q, scores, stances }, waiting for these steps
const stances = {};
function showConflicts(q, scores) {
  result = { q, scores };
  $('conflicts').innerHTML = CONFLICTS.map((c) => sliderRow(c, stances[c.id] ?? 50)).join('');
  $('quiz').hidden = $('custom-step').hidden = true;
  $('conflict-step').hidden = false;
  scrollTo(0, 0);
}
function showRegions(withStances) {
  result.stances = withStances ? CONFLICTS.map((c) => stances[c.id] ?? 50) : undefined;
  $('conflict-step').hidden = true;
  $('region-step').hidden = false;
  scrollTo(0, 0);
}
$('region-note').textContent = REGION_NOTE;
const pickedRegions = mountRegions($('regions'));
$('conflict-save').addEventListener('click', () => showRegions(true));
$('conflict-skip').addEventListener('click', () => showRegions(false));
$('region-back').addEventListener('click', () => { $('region-step').hidden = true; $('conflict-step').hidden = false; });
$('region-save').addEventListener('click', () =>
  openResult(result.q, resultHash({ ...result, religion: religion?.icon && religion.id, regions: pickedRegions() })));
$('conflict-back').addEventListener('click', () => {
  $('conflict-step').hidden = true;
  $(CUSTOM ? 'custom-step' : 'quiz').hidden = false;
  if (!CUSTOM) go(-1);
});

const custom = {};
const sliderColor = (a, v) => intensity(v) === 'Balanced' ? '#8a909c' : a.colors[v >= 50 ? 1 : 0];
const sliderLabel = (a, v) => intensity(v) === 'Balanced' ? 'Balanced' : `${v >= 50 ? v : 100 - v}% ${v >= 50 ? a.right : a.left}`;
const sliderRow = (a, v, fixed) =>
  `<label class="slider" style="--pc:${sliderColor(a, v)}"><span class="head">${a.label}<span>${sliderLabel(a, v)}</span></span>
    <input type="range" min="0" max="100" value="${v}" data-axis="${a.id}" aria-label="${a.label}: ${a.left} to ${a.right}"${fixed ? ' disabled' : ''}>
    <span class="poles"><span>${sideIcon(a, 0)} ${a.left}</span><span>${a.right} ${sideIcon(a, 1)}</span></span></label>`;
function showSliders() {
  $('sliders').innerHTML = AXES.map((a) => {
    const fixed = religion?.sets?.[a.id];
    return sliderRow(a, fixed ?? custom[a.id] ?? 50, fixed !== undefined);
  }).join('');
  $('custom-step').hidden = false;
}
for (const [id, axes, values] of [['sliders', AXES, custom], ['conflicts', CONFLICTS, stances]]) $(id).addEventListener('input', (e) => {
  const a = axes.find((x) => x.id === e.target.dataset.axis), v = Number(e.target.value);
  values[a.id] = v;
  const row = e.target.closest('.slider');
  row.style.setProperty('--pc', sliderColor(a, v));
  row.querySelector('.head span').textContent = sliderLabel(a, v);
});
$('custom-back').addEventListener('click', () => { $('custom-step').hidden = true; $('faith-step').hidden = false; });
$('custom-save').addEventListener('click', () => showConflicts('custom', AXES.map((a) => religion?.sets?.[a.id] ?? custom[a.id] ?? 50)));

$('segs').innerHTML = AXES.map(() => '<span><i style="width:0%"></i></span>').join('');

function showQuestion() {
  const q = QS[i], axis = AXIS[q.axis];
  const done = answers.filter((v) => v !== undefined).length;
  $('count').innerHTML = `Question <b>${i + 1} of ${QS.length}</b>`;
  $('pct').textContent = `${Math.round(100 * done / QS.length)}% complete`;
  [...$('segs').children].forEach((seg, k) => {
    const own = QS.map((x, j) => [x, j]).filter(([x]) => x.axis === AXES[k].id);
    seg.firstElementChild.style.width = own.length ? `${100 * own.filter(([, j]) => answers[j] !== undefined).length / own.length}%` : '100%';
  });
  $('num').textContent = String(i + 1).padStart(2, '0');
  const side = q.toward === 'right' ? 1 : 0; // the pill names the pole that agreeing pushes toward
  $('axis-pill').style.setProperty('--pc', axis.colors[side]);
  $('axis-pill').innerHTML = `<span class="dot">${poleIcon(axis.icons[side])}</span>${side ? axis.right : axis.left}`;
  $('axis-pill').title = `${axis.label}: ${axis.left} ↔ ${axis.right}`;
  $('help').innerHTML = `This statement measures <b>${axis.left}</b> ↔ <b>${axis.right}</b>. Agreeing moves you toward <b>${q.toward === 'right' ? axis.right : axis.left}</b>.`;
  $('statement').textContent = religion?.law && q.tailored ? q.tailored(religion) : q.text;
  document.querySelectorAll('.ans').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === answers[i])));
  $('next').disabled = answers[i] === undefined;
}

function go(step) {
  i += step;
  if (i < QS.length) showQuestion();
  else {
    const user = { ...scoreAxes(AXES, QS, answers), ...religion?.sets };
    showConflicts(QS.length, AXES.map((a) => user[a.id]));
  }
}

$('answers').addEventListener('click', (e) => {
  const b = e.target.closest('.ans');
  if (!b || advancing) return;
  answers[i] = Number(b.dataset.v);
  showQuestion();
  if ($('auto').checked) {
    advancing = true;
    setTimeout(() => { advancing = false; go(1); }, 180); // brief pause so the choice is seen
  }
});
// Switch: swap in an unused statement on the same axis and pole; scoring stays balanced.
const shown = new Set();
$('switch-btn').addEventListener('click', () => {
  if (advancing) return;
  const pool = QUESTIONS.filter((q) => q.axis === QS[i].axis && q.toward === QS[i].toward && !QS.includes(q));
  shown.add(QS[i]);
  if (pool.every((q) => shown.has(q))) pool.forEach((q) => shown.delete(q));
  const fresh = pool.filter((q) => !shown.has(q));
  QS[i] = fresh[Math.floor(Math.random() * fresh.length)];
  answers[i] = undefined;
  showQuestion();
});
$('next').addEventListener('click', () => !advancing && answers[i] !== undefined && go(1));
$('back').addEventListener('click', () => {
  if (advancing) return;
  if (i > 0) return go(-1);
  $('quiz').hidden = true; $('faith-step').hidden = false;
});
$('help-btn').addEventListener('click', (e) => {
  const open = $('help').hidden;
  $('help').hidden = !open;
  e.currentTarget.setAttribute('aria-expanded', String(open));
});

$('restart-top').addEventListener('click', () => location.assign(location.pathname + location.search));

// Links to results from before they had their own page (quiz.html#n,n,...) still open them.
if (readScores(location.hash.slice(1)) || isOldResult(location.hash.slice(1))) location.replace('result.html' + location.hash);
else $(CUSTOM || [QUICK, STANDARD, DEEP].includes(N) ? 'faith-step' : 'length-step').hidden = false;
