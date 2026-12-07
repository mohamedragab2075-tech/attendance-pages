import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

/* ============ أساسيات ============ */
const CFG = window.HUB_CONFIG || {};
const INIT_HASH = location.hash || '';
const IS_RECOVERY = /type=recovery/.test(INIT_HASH);
const sb = createClient(CFG.url, CFG.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } });

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function stampNow() {
  const now = new Date();
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric', hour12: false }).formatToParts(now);
  const g = (t) => (p.find((x) => x.type === t) || { value: '0' }).value;
  const h = parseInt(g('hour'), 10) % 24;
  const h12 = h % 12 || 12;
  const part = h < 12 ? 'صباحاً' : h < 15 ? 'ظهراً' : h < 18 ? 'عصراً' : 'مساءً';
  const m = parseInt(g('minute'), 10);
  const mtxt = m ? ` و${ar(m)} دقيقة` : '';
  return `آخر تحديث للصفحة الساعة ${ar(h12)}${mtxt} ${part} (${ar(parseInt(g('day'), 10))} ${MONTHS[parseInt(g('month'), 10) - 1]})`;
}

/* ============ الحالة ============ */
const D = {
  programs: [], files: [], history: [], clients: [], secrets: [],
  channels: [], stats: [], videos: [], projects: [], meta: {},
};
let session = null;

const bySort = (a, b) => (a.sort || 0) - (b.sort || 0);
const groupBy = (arr, key) => arr.reduce((m, x) => ((m[x[key]] = m[x[key]] || []).push(x), m), {});

async function loadAll() {
  const map = [
    ['hub_programs', 'programs'], ['hub_program_files', 'files'], ['hub_program_history', 'history'],
    ['hub_clients', 'clients'], ['hub_client_secrets', 'secrets'], ['hub_channels', 'channels'],
    ['hub_channel_stats', 'stats'], ['hub_videos', 'videos'], ['hub_projects', 'projects'],
  ];
  for (const [table, key] of map) {
    const { data, error } = await sb.from(table).select('*');
    if (error) throw new Error(`${table}: ${error.message}`);
    D[key] = (data || []).sort(bySort);
  }
  const meta = await sb.from('hub_meta').select('*');
  if (meta.error) throw new Error(`hub_meta: ${meta.error.message}`);
  D.meta = {};
  (meta.data || []).forEach((r) => { D.meta[r.key] = r.value; });
}

const programsById = () => Object.fromEntries(D.programs.map((p) => [p.id, p]));
const clientsById = () => Object.fromEntries(D.clients.map((c) => [c.id, c]));

/* ============ واجهة مشتركة ============ */
const $root = () => document.getElementById('root');

function header() {
  return `<header class="top"><div class="top-in">
    <div class="brand">
      <div class="logo">MR</div>
      <div class="brand-t"><b>م. محمد رجب</b><span>الصفحة الخاصة</span></div>
    </div>
    <div class="grow"></div>
    <button class="btn-ghost" id="logout" type="button">خروج</button>
  </div></header>`;
}

function shell(inner) {
  return `${header()}<main class="wrap">${inner}<p class="stamp">${esc(stampNow())}</p></main>`;
}

const backBtn = (href, label = 'رجوع') => `<button class="back" type="button" data-go="${esc(href)}"><i>›</i>${esc(label)}</button>`;

function pill(tone, text) {
  const t = tone ? ` t-${tone}` : '';
  return `<span class="pill${t}">${esc(text)}</span>`;
}

const WAIT = ['مستني', 'عليك', 'محتاجة ردك', 'محتاج منك', 'قرارك', 'راجعها', 'قرار', 'لسه'];
const OK = ['جاهز', 'منشور', 'معتمد', 'تم', 'اتقرأ', 'ممكن', 'شغال'];
const BAD = ['مرفوض', 'واقف', 'مقفول', 'مش مناسب', 'ماتجربش', 'مؤجل'];
function toneOf(v) {
  if (!v) return 'mute';
  if (WAIT.includes(v)) return 'wait';
  if (OK.includes(v)) return 'ok';
  if (BAD.includes(v)) return 'bad';
  if (['بنفحص المصدر', 'بيتعمل', 'متجدول', 'اتجرب'].includes(v)) return 'info';
  return 'mute';
}
const DOT = { wait: '✋', ok: '✓', bad: '✕', info: '↻', mute: '•' };

/* ============ الراوتر ============ */
function parse() {
  const raw = (location.hash || '#/').replace(/^#/, '');
  const parts = raw.split('?')[0].split('/').filter(Boolean).map(decodeURIComponent);
  return parts;
}

function go(path) { location.hash = path; }

function render() {
  if (!session) { renderLogin(); return; }
  const p = parse();
  let html;
  try {
    if (p.length === 0) html = viewHome();
    else if (p[0] === 'apps' && p.length === 1) html = viewApps();
    else if (p[0] === 'apps' && p.length === 2) html = viewApp(p[1]);
    else if (p[0] === 'apps' && p[2] === 'releases') html = viewReleases(p[1]);
    else if (p[0] === 'apps' && p[2] === 'clients' && p.length === 3) html = viewAppClients(p[1]);
    else if (p[0] === 'apps' && p[2] === 'clients' && p.length === 4) html = viewClient(p[1], p[3]);
    else if (p[0] === 'apps' && p[2] === 'clients' && p.length === 5) html = viewClientSection(p[1], p[3], p[4]);
    else if (p[0] === 'media') html = viewMedia();
    else if (p[0] === 'projects' && p.length === 1) html = viewProjects();
    else if (p[0] === 'projects' && p.length === 2) html = viewProject(p[1]);
    else if (p[0] === 'passwords') html = viewPasswords();
    else html = `<div class="empty">الصفحة مش موجودة</div>${backBtn('#/', 'الرئيسية')}`;
  } catch (e) {
    html = `<div class="err">حصلت مشكلة في العرض: ${esc(e.message)}</div>`;
  }
  $root().innerHTML = shell(html);
  bind();
  window.scrollTo(0, 0);
}

function bind() {
  const lo = document.getElementById('logout');
  if (lo) lo.onclick = async () => { await sb.auth.signOut(); };
  document.querySelectorAll('[data-go]').forEach((el) => {
    el.onclick = () => go(el.getAttribute('data-go'));
  });
  document.querySelectorAll('[data-copy]').forEach((el) => {
    el.onclick = async () => {
      try { await navigator.clipboard.writeText(el.getAttribute('data-copy')); el.textContent = 'اتنسخ'; }
      catch { el.textContent = 'مش متاح'; }
    };
  });
}

/* ============ الدخول ============ */
function renderLogin(msg) {
  $root().innerHTML = `<div class="login">
    <div class="logo">MR</div>
    <h1>م. محمد رجب</h1>
    <p class="sub">الصفحة الخاصة — الدخول بإيميل وباسورد</p>
    ${msg ? `<div class="err">${esc(msg)}</div>` : ''}
    <form id="login-form">
      <label for="em">الإيميل</label>
      <input id="em" type="email" autocomplete="username" inputmode="email" required>
      <label for="pw">الباسورد</label>
      <input id="pw" type="password" autocomplete="current-password" required>
      <button class="btn" id="login-btn" type="submit">دخول</button>
    </form>
    <p style="text-align:center;margin:12px 0 0"><button class="btn-ghost" id="forgot" type="button">نسيت الباسورد؟</button></p>
    <div id="login-msg"></div>
    <div class="or">أو</div>
    <div class="soon">🔒 الدخول بجوجل هيتفعّل قريب</div>
    <p class="stamp">${esc(stampNow())}</p>
  </div>`;

  const forgot = document.getElementById('forgot');
  if (forgot) forgot.onclick = async () => {
    const email = (document.getElementById('em').value || '').trim();
    const box = document.getElementById('login-msg');
    if (!email) { box.innerHTML = '<div class="err">اكتب الإيميل الأول</div>'; return; }
    forgot.disabled = true;
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    forgot.disabled = false;
    box.innerHTML = error
      ? `<div class="err">${esc(error.message)}</div>`
      : '<div class="pill t-ok" style="display:block;text-align:center;margin-top:8px">بعتنالك لينك على الإيميل تحدد منه باسوردك</div>';
  };

  const form = document.getElementById('login-form');
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const btn = document.getElementById('login-btn');
    const email = document.getElementById('em').value.trim();
    const password = document.getElementById('pw').value;
    btn.disabled = true; btn.textContent = 'بيدخل…';
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      btn.disabled = false; btn.textContent = 'دخول';
      const el = document.querySelector('.err');
      const text = error.message === 'Invalid login credentials' ? 'الإيميل أو الباسورد غلط' : error.message;
      if (el) el.textContent = text; else document.querySelector('.login').insertAdjacentHTML('afterbegin', `<div class="err">${esc(text)}</div>`);
    }
  };
}

function renderSignup(msg) {
  $root().innerHTML = `<div class="login">
    <div class="logo">MR</div>
    <h1>إنشاء حساب</h1>
    <p class="sub">لمرة واحدة بس — حساب صاحب الصفحة</p>
    ${msg ? `<div class="err">${esc(msg)}</div>` : ''}
    <form id="signup-form">
      <label for="em">الإيميل</label>
      <input id="em" type="email" autocomplete="username" inputmode="email" required>
      <label for="pw">الباسورد</label>
      <input id="pw" type="password" autocomplete="new-password" required>
      <button class="btn" id="signup-btn" type="submit">إنشاء الحساب</button>
    </form>
  </div>`;
  document.getElementById('signup-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const btn = document.getElementById('signup-btn');
    const email = document.getElementById('em').value.trim();
    const password = document.getElementById('pw').value;
    btn.disabled = true; btn.textContent = 'بيبعت…';
    const { data, error } = await sb.auth.signUp({ email, password });
    btn.disabled = false; btn.textContent = 'إنشاء الحساب';
    const box = document.querySelector('.login');
    if (error) {
      box.insertAdjacentHTML('afterbegin', `<div class="err">${esc(error.message)}</div>`);
      return;
    }
    const confirmed = !!(data && data.user && data.user.email_confirmed_at);
    box.insertAdjacentHTML('afterbegin', `<div class="pill t-ok">تم إنشاء الحساب${confirmed ? ' — مؤكد' : ' — مستني تأكيد الإيميل'}</div>`);
  };
}

function renderSetPassword(msg) {
  $root().innerHTML = `<div class="login">
    <div class="logo">MR</div>
    <h1>باسورد جديد</h1>
    <p class="sub">اكتب الباسورد اللي تحبه مرتين</p>
    ${msg ? `<div class="err">${esc(msg)}</div>` : ''}
    <form id="setpw-form">
      <label for="pw1">الباسورد الجديد</label>
      <input id="pw1" type="password" autocomplete="new-password" required minlength="8">
      <label for="pw2">تأكيد الباسورد</label>
      <input id="pw2" type="password" autocomplete="new-password" required minlength="8">
      <button class="btn" id="setpw-btn" type="submit">حفظ الباسورد</button>
    </form>
  </div>`;
  document.getElementById('setpw-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const a = document.getElementById('pw1').value;
    const b = document.getElementById('pw2').value;
    const btn = document.getElementById('setpw-btn');
    if (a !== b) { document.querySelector('.login').insertAdjacentHTML('afterbegin', '<div class="err">الباسوردين مش زي بعض</div>'); return; }
    btn.disabled = true; btn.textContent = 'بيحفظ…';
    const { error } = await sb.auth.updateUser({ password: a });
    btn.disabled = false; btn.textContent = 'حفظ الباسورد';
    if (error) { document.querySelector('.login').insertAdjacentHTML('afterbegin', `<div class="err">${esc(error.message)}</div>`); return; }
    document.querySelector('.login').insertAdjacentHTML('afterbegin', '<div class="pill t-ok" style="display:block;text-align:center;margin-bottom:12px">تم حفظ الباسورد — جوه الصفحة دلوقتي</div>');
    history.replaceState(null, '', location.pathname);
    location.hash = '#/';
    try { await loadAll(); } catch (e) { /* ignore */ }
    render();
  };
}

function renderLinkError(msg) {
  $root().innerHTML = `<div class="login">
    <div class="logo">MR</div>
    <h1>اللينك مش صالح</h1>
    <div class="err">${esc(msg || 'اللينك انتهى أو استُخدم قبل كده.')}</div>
    <p class="sub">اطلب لينك جديد من صفحة الدخول.</p>
    <button class="btn" id="to-login" type="button">رجوع للدخول</button>
  </div>`;
  document.getElementById('to-login').onclick = () => { location.hash = '#/'; location.reload(); };
}

function urlAuthError() {
  const raw = INIT_HASH;
  if (!raw.includes('error')) return null;
  const q = new URLSearchParams(raw.replace(/^#/, ''));
  const code = q.get('error_code') || q.get('error') || '';
  const desc = q.get('error_description') || '';
  if (!code && !desc) return null;
  if (/expired|invalid|denied/i.test(code + ' ' + desc)) return 'اللينك انتهى أو مش صالح.';
  return desc ? decodeURIComponent(desc.replace(/\+/g, ' ')) : 'اللينك مش صالح.';
}

/* ============ الرئيسية ============ */
function viewHome() {
  const note = D.meta.note ? `<div class="hero"><span class="ic">📌</span><div><h2>ملاحظة</h2><p>${esc(D.meta.note)}</p></div></div>` : '';
  return `${note}
  <h1>الرئيسية</h1>
  <p class="sub">كل حاجة في مكان واحد: البرامج، الميديا، والمشاريع.</p>
  <div class="grid">
    ${card('#/apps', '🧩', 'البرامج', `${ar(D.programs.length)} برامج — الإصدارات واللينكات`)}
    ${card('#/media', '🎬', 'الميديا', 'القنوات والأرقام والفيديوهات')}
    ${card('#/projects', '📁', 'المشاريع', `${ar(D.projects.length)} مشروع`)}
  </div>`;
}

function card(href, icon, title, sub) {
  return `<a class="card" href="${href}"><span class="ic">${icon}</span><span class="card-tx"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="chev">›</span></a>`;
}

/* ============ البرامج ============ */
function viewApps() {
  const files = groupBy(D.files, 'program_id');
  return `${backBtn('#/', 'الرئيسية')}
  <h1>البرامج</h1>
  <p class="sub">كل برنامج في فولدر لوحده.</p>
  <div class="folders">
    ${D.programs.map((p) => {
      const fs = files[p.id] || [];
      const vers = [...new Set(fs.map((f) => f.ver).filter(Boolean))];
      const sub = vers.length ? `الإصدار ${vers.join(' · ')}` : 'مفيش ملفات مسجلة';
      return `<a class="folder" href="#/apps/${encodeURIComponent(p.id)}">
        <span class="ic">${esc(p.icon || '🧩')}</span>
        <span class="folder-tx"><b>${esc(p.name)}</b><small>${esc(sub)}</small></span>
        <span class="chev">›</span></a>`;
    }).join('')}
  </div>`;
}

function viewApp(id) {
  const p = programsById()[id];
  if (!p) return `<div class="empty">البرنامج مش موجود</div>${backBtn('#/apps')}`;
  const clients = D.clients.filter((c) => c.program === id);
  return `${backBtn('#/apps', 'البرامج')}
  <h1>${esc(p.icon || '')} ${esc(p.name)}</h1>
  ${p.note ? `<p class="sub">${esc(p.note)}</p>` : ''}
  <div class="folders">
    ${folder(`#/apps/${encodeURIComponent(id)}/releases`, '⬇️', 'الإصدار واللينكات', 'ملفات البرنامج ولينكات التحميل')}
    ${folder(`#/apps/${encodeURIComponent(id)}/clients`, '🏢', 'مشاريع العملاء', clients.length ? `${ar(clients.length)} عميل` : 'مفيش عملاء لسه')}
    ${folder(`#/apps/${encodeURIComponent(id)}/releases#history`, '🗂️', 'سجل الإصدارات', 'آخر ٦ إصدارات والباقي في الأرشيف')}
  </div>`;
}

function folder(href, icon, title, sub) {
  return `<a class="folder" href="${href}"><span class="ic">${icon}</span>
    <span class="folder-tx"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="chev">›</span></a>`;
}

/* ---- الإصدار واللينكات + سجل الإصدارات ---- */
function fileRow(f) {
  const isApk = /\.apk(\?|$)/i.test(f.href);
  const icon = isApk ? '⬇️' : '↗️';
  return `<a class="dl" href="${esc(f.href)}" target="_blank" rel="noopener">
    <span class="ic">${icon}</span>
    <span class="dl-tx"><b>${esc(f.platform)}${f.ver ? ' — ' + esc(f.ver) : ''}</b><small>${esc(f.meta || '')}</small></span>
    <span class="chev">›</span></a>`;
}

function verKey(name) {
  const m = String(name || '').match(/[٠-٩]+(?:[٫.][٠-٩]+)+/);
  if (!m) return null;
  return m[0].replace(/٫/g, '.').replace(/[٠-٩]/g, (c) => String(AR.indexOf(c)));
}
const cmpVer = (a, b) => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d;
  }
  return 0;
};

function historyRow(h) {
  const tone = toneOf(h.label && h.label.includes('أرشيف') ? '' : '');
  const head = `<span class="dot t-${tone}">${DOT[tone]}</span><span class="row-n">${esc(h.label || h.ver || '')}</span>${h.value ? pill(toneOf(h.value), h.value) : ''}`;
  return h.detail
    ? `<details class="row"><summary class="row-h">${head}<span class="chev">⌄</span></summary><p>${esc(h.detail)}</p></details>`
    : `<div class="row"><div class="row-h">${head}</div></div>`;
}

function viewReleases(id) {
  const p = programsById()[id];
  if (!p) return `<div class="empty">البرنامج مش موجود</div>${backBtn('#/apps')}`;
  const files = D.files.filter((f) => f.program_id === id);
  const hist = D.history.filter((h) => h.program_id === id);
  const keyed = hist.map((h) => ({ h, v: h.ver ? verKey(h.ver) : verKey(h.label) }));
  const vers = [...new Set(keyed.map((k) => k.v).filter(Boolean))].sort(cmpVer);
  const keep = new Set(vers.slice(Math.max(0, vers.length - 6)));
  const visible = [], archived = [];
  keyed.forEach((k) => { (!k.v || keep.has(k.v) ? visible : archived).push(k.h); });

  return `${backBtn(`#/apps/${encodeURIComponent(id)}`, p.name)}
  <h1>${esc(p.name)}</h1>
  <h2>⬇️ الإصدار واللينكات</h2>
  ${files.length ? `<div class="btns">${files.map(fileRow).join('')}</div>` : `<div class="empty">مفيش ملفات مسجلة لسه</div>`}
  <h2 id="history">🗂️ سجل الإصدارات</h2>
  ${hist.length ? `<div class="rows">
      ${visible.map(historyRow).join('')}
      ${archived.length ? `<details class="row"><summary class="row-h"><span class="dot t-mute">•</span><span class="row-n">أرشيف الإصدارات (${ar(archived.length)} صف)</span><span class="chev">⌄</span></summary>
        <div class="rows" style="padding:0 12px 12px">${archived.map(historyRow).join('')}</div></details>` : ''}
    </div>` : `<div class="empty">مفيش إصدارات قديمة مسجلة لسه</div>`}`;
}

/* ---- مشاريع العملاء ---- */
function viewAppClients(id) {
  const p = programsById()[id];
  if (!p) return `<div class="empty">البرنامج مش موجود</div>${backBtn('#/apps')}`;
  const clients = D.clients.filter((c) => c.program === id);
  return `${backBtn(`#/apps/${encodeURIComponent(id)}`, p.name)}
  <h1>مشاريع العملاء</h1>
  <p class="sub">${esc(p.name)}</p>
  ${clients.length ? `<div class="folders">${clients.map((c) => `
    <a class="folder" href="#/apps/${encodeURIComponent(id)}/clients/${encodeURIComponent(c.id)}">
      <span class="ic">${esc(c.icon || '🏢')}</span>
      <span class="folder-tx"><b>${esc(c.name)}</b><small>${esc(c.notes || '')}</small></span>
      <span class="chev">›</span></a>`).join('')}</div>`
    : `<div class="empty">مفيش عملاء لسه</div>`}`;
}

const CLIENT_SECTIONS = [
  ['program', '📱', 'البرنامج', 'نسخ العميل ولينكاتها'],
  ['server', '☁️', 'السيرفر', 'الرابط والحالة'],
  ['accounts', '🔑', 'الحسابات والنسخ الاحتياطي', 'الإيميل والدرايف'],
  ['license', '📄', 'الترخيص والملاحظات', 'الصلاحية والأجهزة'],
];

function viewClient(appId, cid) {
  const p = programsById()[appId];
  const c = clientsById()[cid];
  if (!p || !c) return `<div class="empty">العميل مش موجود</div>${backBtn('#/apps')}`;
  return `${backBtn(`#/apps/${encodeURIComponent(appId)}/clients`, 'مشاريع العملاء')}
  <h1>${esc(c.icon || '🏢')} ${esc(c.name)}</h1>
  <p class="sub">${esc(p.name)}${c.notes ? ' — ' + esc(c.notes) : ''}</p>
  <div class="folders">
    ${CLIENT_SECTIONS.map(([k, ic, t, s]) => folder(`#/apps/${encodeURIComponent(appId)}/clients/${encodeURIComponent(cid)}/${k}`, ic, t, s)).join('')}
  </div>`;
}

function kvRow(label, value) {
  return `<div class="kv-i"><span>${esc(label)}</span><b>${value ? esc(value) : 'مستني'}</b></div>`;
}

function viewClientSection(appId, cid, sec) {
  const p = programsById()[appId];
  const c = clientsById()[cid];
  if (!p || !c) return `<div class="empty">العميل مش موجود</div>${backBtn('#/apps')}`;
  const title = (CLIENT_SECTIONS.find((s) => s[0] === sec) || [])[2] || '';
  const head = `${backBtn(`#/apps/${encodeURIComponent(appId)}/clients/${encodeURIComponent(cid)}`, c.name)}<h1>${esc(title)}</h1>`;
  const sw = c.software || {};

  if (sec === 'program') {
    const links = [];
    if (sw.android && sw.android.href) links.push(`<a class="dl" href="${esc(sw.android.href)}" target="_blank" rel="noopener"><span class="ic">⬇️</span><span class="dl-tx"><b>${esc(sw.android.label || 'نسخة العميل — أندرويد')}</b><small>${esc(sw.android.ver || '')}</small></span><span class="chev">›</span></a>`);
    if (sw.web && sw.web.href) links.push(`<a class="dl" href="${esc(sw.web.href)}" target="_blank" rel="noopener"><span class="ic">↗️</span><span class="dl-tx"><b>${esc(sw.web.label || 'نسخة الويب')}</b><small>${esc(sw.web.ver || '')}</small></span><span class="chev">›</span></a>`);
    return `${head}${links.length ? `<div class="btns">${links.join('')}</div>` : `<div class="empty">مفيش نسخ مسجلة لسه</div>`}`;
  }

  if (sec === 'server') {
    const rows = [kvRow('حالة السيرفر', c.server_status), kvRow('رابط السيرفر', c.server_url)];
    if (c.server_note) rows.push(kvRow('ملاحظة', c.server_note));
    return `${head}<div class="kv">${rows.join('')}</div>`;
  }

  if (sec === 'accounts') {
    const secrets = D.secrets.filter((s) => s.client_id === cid);
    return `${head}
      <div class="kv">${kvRow('إيميل العميل', c.email)}</div>
      <h2>🔑 الحسابات</h2>
      ${secrets.length ? `<div class="rows">${secrets.map((s) => `
        <div class="row"><div class="row-h"><span class="dot t-ok">•</span><span class="row-n">${esc(s.title)}</span></div>
        <p class="solo">${esc(s.detail || 'مستني')}${s.note ? `<br><small>${esc(s.note)}</small>` : ''}</p></div>`).join('')}</div>`
        : `<div class="empty">مفيش حسابات مسجلة لسه</div>`}
      <h2>💾 النسخ الاحتياطي</h2>
      ${c.drive_url ? `<a class="dl" href="${esc(c.drive_url)}" target="_blank" rel="noopener"><span class="ic">📂</span><span class="dl-tx"><b>${esc(c.drive_label || 'درايف العميل')}</b><small>نسخ احتياطي</small></span><span class="chev">›</span></a>` : `<div class="empty">مفيش نسخة احتياطية مسجلة لسه</div>`}`;
  }

  if (sec === 'license') {
    return `${head}<div class="kv">
      ${kvRow('الترخيص لحد', c.license_expires)}
      ${kvRow('عدد الأجهزة', c.license_devices)}
      ${kvRow('ملاحظات', c.notes)}
    </div>`;
  }
  return `${head}<div class="empty">القسم مش موجود</div>`;
}

/* ============ الميديا ============ */
function viewMedia() {
  const stats = groupBy(D.stats, 'channel_id');
  const vids = groupBy(D.videos, 'channel_id');
  const gaps = Array.isArray(D.meta.gaps) ? D.meta.gaps : [];
  const unpub = D.meta.unpublished || null;

  return `${backBtn('#/', 'الرئيسية')}
  <h1>الميديا</h1>
  <p class="sub">${esc(D.meta.stats_asof || 'الأرقام بتتحدث مع المراجعة، مش عدّاد لحظي.')}</p>
  ${D.channels.map((ch) => {
    const ss = stats[ch.id] || [];
    const vv = vids[ch.id] || [];
    return `<section class="sect">
      <h2>${esc(ch.name)}</h2>
      ${ch.href ? `<p class="note">${esc(ch.href)}</p>` : ''}
      <div class="kv">${ss.map((s) => `<div class="chstat"><div class="t"><b>${esc(s.value == null ? '—' : s.value)}</b><span>${esc(s.label)}</span></div>${s.note ? `<small>${esc(s.note)}</small>` : ''}</div>`).join('') || '<div class="empty">مفيش أرقام لسه</div>'}</div>
      ${vv.length ? `<h3>آخر الفيديوهات</h3><div class="rows">${vv.map((v) => `<div class="row"><div class="row-h"><span class="dot t-info">•</span><span class="row-n">${esc(v.title)}</span>${v.views ? pill('info', v.views) : ''}</div></div>`).join('')}</div>` : ''}
      ${ch.foot ? `<p class="note">${esc(ch.foot)}</p>` : ''}
    </section>`;
  }).join('')}
  ${gaps.length ? `<details class="row"><summary class="row-h"><span class="dot t-mute">•</span><span class="row-n">ملاحظات وحدود الأرقام</span><span class="chev">⌄</span></summary><div style="padding:0 16px 12px"><ul>${gaps.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></div></details>` : ''}
  ${unpub ? `<section class="sect"><h2>⏳ لسه منزلش</h2>${unpub.note ? `<p class="sub">${esc(unpub.note)}</p>` : ''}
    <div class="rows">${(unpub.items || []).map((u) => `<div class="row"><div class="row-h"><span class="dot t-${esc(u.tone || 'mute')}">${DOT[u.tone] || '•'}</span><span class="row-n">${esc(u.name)}${u.channel ? `<br><small style="color:var(--ink2)">${esc(u.channel)}</small>` : ''}</span>${u.status ? pill(u.tone || 'mute', u.status) : ''}</div></div>`).join('')}</div></section>` : ''}`;
}

/* ============ المشاريع ============ */
function viewProjects() {
  const decisions = Array.isArray(D.meta.decisions) ? D.meta.decisions : [];
  return `${backBtn('#/', 'الرئيسية')}
  <h1>المشاريع</h1>
  <p class="sub">${ar(D.projects.length)} مشروع</p>
  ${decisions.length ? `<section class="sect"><h2>✋ مستني قرارك <span class="pill t-wait">${ar(decisions.length)} قرارات</span></h2>
    <div class="kv">${decisions.map((d) => `<div class="kv-i"><span>${esc(d.name)}</span><b>${esc(d.value || 'مستني')}</b>${d.detail ? `<small style="color:var(--ink2);font-weight:400">${esc(d.detail)}</small>` : ''}</div>`).join('')}</div></section>` : ''}
  <div class="grid">
    ${D.projects.map((p) => `<a class="card" href="#/projects/${encodeURIComponent(p.id)}">
      <span class="ic">${esc(p.icon || '📁')}</span>
      <span class="card-tx"><b>${esc(p.short || p.name)}</b><small>${esc(p.summary || '')}</small></span>
      <span class="chev">›</span></a>`).join('')}
  </div>`;
}

function renderBlock(b) {
  if (!b || !b.kind) return '';
  if (b.kind === 'rows') {
    return `<h3>${esc(b.heading)}</h3><div class="rows">${(b.items || []).map((i) => {
      const tone = toneOf(i.value);
      const head = `<span class="dot t-${tone}">${DOT[tone]}</span><span class="row-n">${esc(i.name)}</span>${i.value ? pill(tone, i.value) : ''}`;
      return i.detail
        ? `<details class="row"><summary class="row-h">${head}<span class="chev">⌄</span></summary><p>${esc(i.detail)}</p></details>`
        : `<div class="row"><div class="row-h">${head}</div></div>`;
    }).join('')}</div>`;
  }
  if (b.kind === 'links') {
    return `<h3>${esc(b.heading)}</h3>${b.intro ? `<p class="sub">${esc(b.intro)}</p>` : ''}
      <div class="btns">${(b.links || []).map((l) => `<a class="dl" href="${esc(l.href)}" target="_blank" rel="noopener">
        <span class="ic">↗️</span><span class="dl-tx"><b>${esc(l.label)}</b>${l.note ? `<small>${esc(l.note)}</small>` : ''}</span><span class="chev">›</span></a>`).join('')}</div>`;
  }
  if (b.kind === 'texts') {
    return `<h3>${esc(b.heading)}</h3>${b.intro ? `<p class="sub">${esc(b.intro)}</p>` : ''}
      ${(b.texts || []).map((t) => `<div class="row" style="margin-bottom:8px"><div class="row-h"><span class="row-n">${esc(t.title)}</span></div><p class="solo" style="white-space:pre-wrap">${esc(t.body)}</p></div>`).join('')}`;
  }
  if (b.kind === 'callout') {
    return `<div class="hero"><span class="ic">💡</span><div><h2>${esc(b.title)}</h2><p>${esc(b.text)}</p></div></div>`;
  }
  if (b.kind === 'image') {
    return `<h3>${esc(b.heading)}</h3><div class="empty">${esc(b.caption || 'الصورة')} — الملف هيتنقل على التخزين الجديد</div>`;
  }
  if (b.kind === 'videos') {
    return `<h3>${esc(b.heading)}</h3>${b.intro ? `<p class="sub">${esc(b.intro)}</p>` : ''}
      <div class="rows">${(b.videos || []).map((v) => `<div class="row"><div class="row-h"><span class="dot t-info">•</span><span class="row-n">${esc(v.title)}</span></div><p class="solo">${esc(v.note || '')}</p></div>`).join('')}</div>`;
  }
  if (b.kind === 'clients') {
    return `<h3>${esc(b.heading)}</h3><div class="rows">${(b.items || []).map((c) => `<div class="row"><div class="row-h"><span class="dot t-ok">•</span><span class="row-n">${esc(c.name)}</span></div><p class="solo">${esc(c.note || '')}<br><small style="overflow-wrap:anywhere">${esc(c.url || '')}</small></p></div>`).join('')}</div>`;
  }
  return '';
}

function viewProject(id) {
  const p = D.projects.find((x) => x.id === id);
  if (!p) return `<div class="empty">المشروع مش موجود</div>${backBtn('#/projects')}`;
  const blocks = (p.body && p.body.blocks) || [];
  return `${backBtn('#/projects', 'المشاريع')}
  <h1>${esc(p.icon || '')} ${esc(p.title || p.name)}</h1>
  ${p.badge ? `<p class="sub">${esc(p.badge)}</p>` : ''}
  ${p.summary ? `<div class="hero"><span class="ic">📌</span><div><p>${esc(p.summary)}</p></div></div>` : ''}
  ${blocks.map(renderBlock).join('')}`;
}

/* ============ كلمات السر ============ */
function viewPasswords() {
  const cid = clientsById();
  const groups = groupBy(D.secrets, 'client_id');
  return `${backBtn('#/', 'الرئيسية')}
  <h1>كلمات السر</h1>
  <p class="sub">الحسابات المسجلة لكل عميل. الأرقام والحروف الحساسة مش بتتكتب في الصفحة العامة.</p>
  ${Object.keys(groups).length ? Object.keys(groups).map((id) => {
    const c = cid[id] || { name: id };
    return `<section class="sect"><h2>${esc(c.icon || '🏢')} ${esc(c.name)}</h2>
      <div class="rows">${groups[id].map((s) => `<div class="row"><div class="row-h"><span class="dot t-ok">•</span><span class="row-n">${esc(s.title)}</span>
        ${s.detail ? `<button class="copy" type="button" data-copy="${esc(s.detail)}">نسخ</button>` : ''}</div>
        <p class="solo">${esc(s.detail || 'مستني')}${s.note ? `<br><small>${esc(s.note)}</small>` : ''}</p></div>`).join('')}</div></section>`;
  }).join('') : `<div class="empty">مفيش حسابات مسجلة لسه</div>`}`;
}

/* ============ تشغيل ============ */
async function boot() {
  const bad = urlAuthError();
  if (bad) { renderLinkError(bad); return; }
  const { data } = await sb.auth.getSession();
  session = data.session || null;
  if (IS_RECOVERY && session) { renderSetPassword(); return; }
  if (session) {
    try { await loadAll(); } catch (e) {
      $root().innerHTML = `<div class="login"><div class="err">مش قادر أقرا البيانات: ${esc(e.message)}</div></div>`;
      return;
    }
  }
  render();

  sb.auth.onAuthStateChange(async (event, s) => {
    session = s || null;
    if (event === 'PASSWORD_RECOVERY') { renderSetPassword(); return; }
    if (!session) { renderLogin(); return; }
    if (!D.programs.length) { try { await loadAll(); } catch (e) { /* ignore */ } }
    render();
  });

  window.addEventListener('hashchange', render);
}

boot();
