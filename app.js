import { AXES, QUESTIONS, ANSWERS, RELIGIONS, applyReligion, isOldResult, readScores } from './data.js';
import { drawQuestions, scoreAxes } from './score.js';
import { poleIcon, logoIcon, sliderRow, onSlide } from './detail.js';
import { resultHash } from './friend.js';
import { CONFLICTS, REGION_NOTE, STANCES, mountRegions } from './filters.js';
import { ISSUES } from './issues.js';
import { HISTORY } from './history.js';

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

// After the statements: conflicts, issues and historical conflicts (all optional), then the priority regions.
let result; // { q, scores }, waiting for these steps
const stances = {}, skipped = new Set(); // skipped: the sections whose sliders don't count
function showStep(id) {
  for (const step of ['quiz', 'custom-step', 'conflict-step', 'issue-step', 'history-step', 'region-step']) $(step).hidden = step !== id;
  scrollTo(0, 0);
}
function showConflicts(q, scores) {
  result = { q, scores };
  for (const [id, list] of [['conflicts', CONFLICTS], ['issues', ISSUES], ['history', HISTORY]]) $(id).innerHTML = list.map((c) => sliderRow(c, stances[c.id] ?? 50)).join('');
  showStep('conflict-step');
}
for (const [step, list, next] of [['conflict', CONFLICTS, 'issue-step'], ['issue', ISSUES, 'history-step'], ['history', HISTORY, 'region-step']]) {
  $(`${step}-save`).addEventListener('click', () => { skipped.delete(list); showStep(next); });
  $(`${step}-skip`).addEventListener('click', () => { skipped.add(list); showStep(next); });
}
/** One stance per entry of STANCES, or undefined when every section was skipped. */
const pickedStances = () => (skipped.size === 3 ? undefined
  : STANCES.map((c) => ([...skipped].some((list) => list.includes(c)) ? 50 : stances[c.id] ?? 50)));
$('region-note').textContent = REGION_NOTE;
const pickedRegions = mountRegions($('regions'));
$('region-back').addEventListener('click', () => showStep('history-step'));
$('history-back').addEventListener('click', () => showStep('issue-step'));
$('issue-back').addEventListener('click', () => showStep('conflict-step'));
$('region-save').addEventListener('click', () =>
  openResult(result.q, resultHash({ ...result, stances: pickedStances(), religion: religion?.icon && religion.id, regions: pickedRegions() })));
$('conflict-back').addEventListener('click', () => {
  showStep(CUSTOM ? 'custom-step' : 'quiz');
  if (!CUSTOM) go(-1);
});

const custom = {};
function showSliders() {
  $('sliders').innerHTML = AXES.map((a) => {
    const fixed = religion?.sets?.[a.id];
    return sliderRow(a, fixed ?? custom[a.id] ?? 50, fixed !== undefined);
  }).join('');
  $('custom-step').hidden = false;
}
for (const [id, axes, values] of [['sliders', AXES, custom], ['conflicts', CONFLICTS, stances], ['issues', ISSUES, stances], ['history', HISTORY, stances]]) onSlide($(id), axes, values);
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
  $('axis-pill').title = `${axis.label}: ${axis.left} or ${axis.right}`;
  $('help').innerHTML = `This statement measures <b>${axis.left}</b> <i class="lr" role="img" aria-label="versus"></i> <b>${axis.right}</b>. Agreeing moves you toward <b>${q.toward === 'right' ? axis.right : axis.left}</b>.`;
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
