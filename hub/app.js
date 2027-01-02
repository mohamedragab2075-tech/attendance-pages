import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

/* ============ أساسيات ============ */
const CFG = window.HUB_CONFIG || {};
const INIT_HASH = location.hash || '';
const IS_RECOVERY = /type=recovery/.test(INIT_HASH);
/* اختبار الاحتياطي: ?snaptest=1 بيحاكي 402 على كل طلبات سوبابيز، و?snaptest=1&snaponly=1 بيقرا اللقطة بس */
const TEST_SNAPTEST = /[?&]snaptest=1/.test(location.search);
const TEST_SNAPONLY = /[?&]snaponly=1/.test(location.search);
const sb = createClient(CFG.url, CFG.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' }, global: { fetch: (i, n) => window.fetch(i, n) } });
if (TEST_SNAPTEST) {
  const _realFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const u = String((input && input.url) || input || '');
    if (CFG.url && u.indexOf(CFG.url) === 0 && u.indexOf('/auth/v1/') < 0) {
      return Promise.resolve(new Response(JSON.stringify({ message: 'Payment Required', code: '402' }), { status: 402, headers: { 'Content-Type': 'application/json' } }));
    }
    return _realFetch(input, init);
  };
}

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// أرقام الإصدارات بتتعرض إنجليزي دائمًا: الأرقام العربية في الخط ده بتتلخبط (١ بتتقري ٩)
const latVer = (v) => String(v == null ? '' : v).replace(/[٠-٩]+(?:[٫.][٠-٩]+)+/g,
  (m) => m.replace(/٫/g, '.').replace(/[٠-٩]/g, (c) => String(AR.indexOf(c))));
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
// وقت النشر: بيتكتب وقت الرفع على GitHub Pages، مش وقت فتح الصفحة.
const BUILD_STAMP = '٢ يناير، ١٠:١٥ م';
const BUILD_STAMP_LONG = 'آخر تحديث للصفحة الساعة ١٠ و١٥ دقيقة مساءً (٢ يناير)';

function stampNow() {
  return BUILD_STAMP_LONG;
}

/* ============ حالة سيرفرات المشاريع ============ */
const PALM = { url: 'https://hncgurjzsdaeobtdhoqg.supabase.co', anon: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhuY2d1cmp6c2RhZW9idGRob3FnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2Nzk2NDYsImV4cCI6MjExMTI1NTY0Nn0.U47vQ3SZn-na6QSmKmbKxfIY-PDXCdTu5oxwv53zZFM' };
const SRVS = {};
const BKS = {};
const SRV_TXT = { ok: 'شغال', warning: 'فيه تنبيه', error: 'واقف', unknown: 'مش معروف', stale: 'مش متأكد', fail: 'مش قادر أجيب الحالة', loading: 'بيفحص…' };
const SRV_TONE = { ok: 'ok', warning: 'warn', error: 'err', unknown: 'unk', stale: 'warn', fail: 'unk', loading: 'unk' };
const SRV_STALE_MIN = 30;
const APP_NAME = { docs: 'المستندات', attendance: 'الحضور', palmcity: 'بالم سيتي', palm: 'بالم سيتي', hvac: 'التكييف', cable: 'الكابلات', panel: 'البانل', battery: 'البطاريات', bundle: 'الباكدج', aida: 'عايدة', storekeeper: 'أمين المخزن', viewer: 'المشاهد', fingerprint: 'الحضور' };

function cairoParts(d, opts) {
  const p = new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: 'Africa/Cairo' }, opts)).formatToParts(d);
  return (t) => (p.find((x) => x.type === t) || { value: '' }).value;
}

// وقت عربي مفهوم بتوقيت مصر: «٩:١٧ ص»
function arClock(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const g = cairoParts(d, { hour: '2-digit', minute: '2-digit', hour12: false });
  const h = parseInt(g('hour'), 10) % 24;
  const m = String(parseInt(g('minute'), 10)).padStart(2, '0');
  return `${ar(h % 12 || 12)}:${ar(m)} ${h < 12 ? 'ص' : 'م'}`;
}

// «٨ ديسمبر» لو اليوم مختلف
function arDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const g = cairoParts(d, { day: 'numeric', month: 'numeric' });
  return `${ar(parseInt(g('day'), 10))} ${MONTHS[parseInt(g('month'), 10) - 1] || ''}`.trim();
}
const arDay = arDate;

function cairoKey(d) {
  const g = cairoParts(d, { day: 'numeric', month: 'numeric', year: 'numeric' });
  return g('year') + '-' + g('month') + '-' + g('day');
}

function isToday(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return false;
  return cairoKey(d) === cairoKey(new Date());
}

function sizeTxt(n) {
  const v = Number(n);
  if (!v) return '';
  if (v < 1024) return ar(v) + ' بايت';
  if (v < 1048576) return ar(Math.round(v / 1024)) + ' كيلوبايت';
  return ar((v / 1048576).toFixed(1)) + ' ميجا';
}

// نوع النسخة بشكل مفهوم بدل القيمة الخام
function appName(v) {
  const s = String(v || '').split(':')[0].trim();
  if (!s) return '';
  return APP_NAME[s] || 'نسخة';
}

function srvLabel(c) {
  const base = c.id === 'palm-city' ? 'سيرفر ' + String(c.name || '') : String(c.name || '');
  const tag = c.app_key === 'stock' ? 'المخازن' : (c.app_key === 'fingerprint' ? 'الحضور' : '');
  if (!tag || base.indexOf(tag) !== -1) return base;
  return base + ' — ' + tag;
}

function srvState(c) {
  const st = SRVS[c.id] || { state: 'loading' };
  if (st.state === 'ok' || st.state === 'warning') {
    const t = st.checked ? new Date(st.checked).getTime() : 0;
    if (!t || isNaN(t) || (Date.now() - t) > SRV_STALE_MIN * 60000) return { state: 'stale', checked: st.checked, backup: st.backup };
  }
  return st;
}

function srvRow(c) {
  const st = srvState(c);
  const tone = SRV_TONE[st.state] || 'unk';
  const meta = [];
  if (st.checked) meta.push('آخر فحص ' + arClock(st.checked));
  if (st.backup) meta.push('آخر نسخة احتياطية ' + arClock(st.backup) + (isToday(st.backup) ? '' : ' · ' + arDay(st.backup)));
  return `<div class="srvbar ${tone}"><span class="srvdot"></span><b>${esc(srvLabel(c))}</b><span class="srvst">${esc(SRV_TXT[st.state] || SRV_TXT.unknown)}</span>${meta.length ? `<span class="srvmeta">${esc(meta.join(' · '))}</span>` : ''}</div>`;
}

function srvList() {
  const list = (D.clients || []).filter((c) => c.server_url);
  if (!list.length) return '';
  return `<div class="srvlist" id="srvbars">${list.map(srvRow).join('')}</div>`;
}

function foldRow(href, icon, title, sub, extra) {
  return `<a class="folder foldrow${extra ? ' ' + extra : ''}" href="${href}"><span class="ic">${icon}</span><span class="folder-tx"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="chev">›</span></a>`;
}

function srvStrip() {
  const list = (D.clients || []).filter((c) => c.server_url);
  if (!list.length) return '';
  const rows = list.map((c) => ({ c, st: srvState(c) }));
  const pick = (a) => rows.filter((r) => a.indexOf(r.st.state) !== -1).map((r) => srvLabel(r.c));
  const bad = pick(['error', 'fail']);
  const warn = pick(['warning', 'stale']);
  const unk = pick(['unknown']);
  const loading = pick(['loading']);
  const cap = (a) => (a.length > 2 ? a.slice(0, 2).join('، ') + ' و' + ar(a.length - 2) + ' غيرهم' : a.join('، '));
  let tone = 'tone-ok', txt = 'كلهم شغالين';
  if (bad.length) { tone = 'tone-err'; txt = 'واقف: ' + cap(bad); }
  else if (warn.length) { tone = 'tone-warn'; txt = 'محتاج نظرة: ' + cap(warn); }
  else if (unk.length) { tone = 'tone-unk'; txt = 'مش معروف: ' + cap(unk); }
  else if (loading.length) { tone = 'tone-unk'; txt = 'بيفحص…'; }
  const row = foldRow('#/servers', '🖥️', 'السيرفرات', `${ar(list.length)} سيرفر — ${txt}`, tone);
  return row.replace('class="folder foldrow', 'id="srvstrip" class="folder foldrow');
}

function paintServer() {
  const el = document.getElementById('srvbars');
  if (el) {
    const box = document.createElement('div');
    box.innerHTML = srvList();
    const next = box.firstElementChild;
    if (next) el.replaceWith(next);
  }
  const st = document.getElementById('srvstrip');
  if (st) {
    const box2 = document.createElement('div');
    box2.innerHTML = srvStrip();
    const next2 = box2.firstElementChild;
    if (next2) st.replaceWith(next2);
  }
}

function srvBase(c) {
  return {
    url: String((c && c.server_url) || PALM.url).replace(/\/+$/, ''),
    key: String((c && c.anon_key) || (CFG && CFG.anonKey) || PALM.anon).trim(),
  };
}

async function pingClient(c) {
  const b = srvBase(c);
  try {
    const r = await fetch(b.url + '/rest/v1/rpc/app_ping_public', {
      method: 'POST', cache: 'no-store',
      headers: { apikey: b.key, Authorization: 'Bearer ' + b.key, 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!r.ok) throw new Error('http');
    const j = await r.json();
    const row = Array.isArray(j) ? j[0] : j;
    if (!row || !row.status) throw new Error('empty');
    SRVS[c.id] = {
      state: ['ok', 'warning', 'error'].includes(row.status) ? row.status : 'unknown',
      checked: row.checked_at || null,
      backup: row.backup_at || null,
    };
  } catch (e) {
    SRVS[c.id] = { state: 'fail', checked: null, backup: null };
  }
}

async function loadServer(force) {
  const list = (D.clients || []).filter((c) => c.server_url);
  if (!force) {
    /* مش بنعمل فحص إلا لو التاب باين، والنتيجة بتتستخدم ٥ دقايق */
    if (hiddenTab()) { paintServer(); return; }
    if (SRVS_AT && Date.now() - SRVS_AT < SRV_MS && Object.keys(SRVS).length) { paintServer(); return; }
  }
  await Promise.all(list.map(pingClient));
  SRVS_AT = Date.now();
  cacheWrite();
  paintServer();
}

function backupBlock(cid) {
  const bk = BKS[cid] || { state: 'loading', rows: [] };
  if (bk.state === 'loading') return '<div class="empty">بيتحمّل…</div>';
  if (bk.state === 'fail') return '<div class="empty">مش قادر أجيب قائمة النسخ دلوقتي</div>';
  if (bk.state === 'empty') return '<div class="empty">مفيش نسخ لسه</div>';
  const b = bk.rows[0] || {};
  const when = [arDate(b.created_at), arClock(b.created_at)].filter(Boolean).join(' · ');
  const sz = sizeTxt(b.size_bytes);
  const ap = appName(b.app);
  const sub = [sz, ap].filter(Boolean).join(' · ');
  return `<div class="rows"><div class="row"><div class="row-h"><span class="dot t-ok">•</span><span class="row-n">آخر نسخة${when ? ' — ' + esc(when) : ''}${sub ? `<br><small style="color:var(--ink2)">${esc(sub)}</small>` : ''}</span></div></div></div>`;
}

function paintBackups() {
  const el = document.getElementById('bkbox');
  if (el) el.innerHTML = backupBlock(el.getAttribute('data-cid'));
}

async function loadBackups(force) {
  const list = (D.clients || []).filter((c) => c.server_url);
  if (!list.length) return;
  if (!force && hiddenTab()) { paintBackups(); return; }
  const fresh = BKS_AT && (Date.now() - BKS_AT < CACHE_MS) && list.every((c) => BKS[c.id] && BKS[c.id].state !== 'loading');
  if (fresh) { paintBackups(); return; }
  await Promise.all(list.map(async (c) => {
    const b = srvBase(c);
    try {
      const r = await fetch(b.url + '/rest/v1/rpc/app_backups_public', {
        method: 'POST', cache: 'no-store',
        headers: { apikey: b.key, Authorization: 'Bearer ' + b.key, 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!r.ok) throw new Error('http');
      const j = await r.json();
      const rows = Array.isArray(j) ? j : [];
      BKS[c.id] = { state: rows.length ? 'ok' : 'empty', rows: rows.slice(0, 12) };
    } catch (e) {
      BKS[c.id] = { state: 'fail', rows: [] };
    }
  }));
  BKS_AT = Date.now();
  cacheWrite();
  paintBackups();
}

// نوع الجهاز بلغة عادية من الـuser agent (لو مش متسجل: فاضي، ومفيش تخمين)
function devType(ua) {
  const s = String(ua || '');
  if (!s) return '';
  const ios = /iPhone|iPad|iPod/i.test(s);
  const android = /Android/i.test(s);
  let br = '';
  if (/Edg\//i.test(s) || /EdgiOS/i.test(s)) br = 'إيدج';
  else if (/OPR\//i.test(s) || /Opera/i.test(s)) br = 'أوبرا';
  else if (/CriOS/i.test(s)) br = 'كروم';
  else if (/FxiOS/i.test(s)) br = 'فايرفوكس';
  else if (/Chrome\//i.test(s)) br = 'كروم';
  else if (/Firefox\//i.test(s)) br = 'فايرفوكس';
  else if (/Safari\//i.test(s)) br = 'سفاري';
  let os = '';
  if (ios) os = /iPad/i.test(s) ? 'آيباد' : 'آيفون';
  else if (android) os = 'أندرويد';
  else if (/Windows/i.test(s)) os = 'ويندوز';
  else if (/Macintosh|Mac OS X/i.test(s)) os = 'ماك';
  else if (/Linux/i.test(s)) os = 'لينكس';
  if (!br && !os) return '';
  return [br, os].filter(Boolean).join(' على ');
}

// هل ده الجهاز اللي فاتح منه دلوقتي؟ نفس الـUA وظهور خلال آخر ٥ دقايق
const ownDevKey = (cid) => 'hub_own_dev_' + String(cid || '');
const normDev = (v) => String(v || '').toUpperCase().replace(/[^0-9A-F]/g, '');
function getOwnDev(cid) { try { return normDev(localStorage.getItem(ownDevKey(cid)) || ''); } catch (e) { return ''; } }
function setOwnDev(cid, dev) { try { const v = normDev(dev); if (v) localStorage.setItem(ownDevKey(cid), v); } catch (e) {} }

function isThisDevice(ua, seen) {
  if (!ua || String(ua) !== navigator.userAgent) return false;
  const d = new Date(seen);
  if (isNaN(d.getTime())) return false;
  return (Date.now() - d.getTime()) < 5 * 60 * 1000;
}

/* ============ الحالة ============ */
const HUB_VER = 'V.165';

const D = {
  programs: [], files: [], history: [], clients: [], secrets: [],
  channels: [], stats: [], videos: [], projects: [], pe: [], sites: [], meta: {}, changelog: [],
};
let session = null;
let LAST_PATH = '';

/* ============ كاش الجلسة: يمنع إعادة سحب الجداول مع كل تحميل ============ */
const CACHE_KEY = 'hubCacheV1';
const CACHE_MS = 600000; /* ١٠ دقايق */
let DATA_AT = 0;          /* وقت آخر قراءة حقيقية من الداتابيز */
let BKS_AT = 0;           /* وقت آخر قراءة لقايمة النسخ */
let SRVS_AT = 0;          /* وقت آخر فحص للسيرفرات */
let VERS_AT = 0;          /* وقت آخر قراءة لأرقام الإصدارات (مانيفستات + appup) */
const SRV_MS = 300000;    /* فحص السيرفرات: ٥ دقايق */
const VERS_MS = 600000;   /* أرقام الإصدارات: ١٠ دقايق */
/* قاعدة الكوتة: مفيش أي طلب شبكة والتاب مش باين */
const hiddenTab = () => (typeof document !== 'undefined' && document.visibilityState === 'hidden');

function cacheRead() {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || !o.t || !o.d) return null;
    if (Date.now() - o.t > CACHE_MS) return null;
    return o;
  } catch (e) { return null; }
}
function cacheWrite() {
  try {
    const d = JSON.parse(JSON.stringify(D));
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({
      t: Date.now(), d: d, bks: BKS, bksAt: BKS_AT,
      srv: SRVS, srvAt: SRVS_AT, versAt: VERS_AT,
      manv: (typeof MANV !== 'undefined' ? MANV.rows : {}), pagev: (typeof PAGEV !== 'undefined' ? PAGEV.rows : {}),
    }));
  } catch (e) {}
}
/* نفس الكاش بيتستخدم في مسار الدخول المتأخر كمان — الجلسة بتوصل بعد أول رسم */
function applyCache(c) {
  if (!c) return false;
  Object.assign(D, c.d || {});
  DATA_AT = c.t;
  LOADED = true;
  if (c.bks) { Object.assign(BKS, c.bks); BKS_AT = c.bksAt || c.t; }
  if (c.srv) { Object.assign(SRVS, c.srv); SRVS_AT = c.srvAt || 0; }
  if (c.manv) { Object.assign(MANV.rows, c.manv); }
  if (c.pagev) { Object.assign(PAGEV.rows, c.pagev); }
  VERS_AT = c.versAt || 0;
  return true;
}

function cacheClear() {
  try { sessionStorage.removeItem(CACHE_KEY); sessionStorage.removeItem('devCountV1'); } catch (e) {}
  VERS_AT = 0; SRVS_AT = 0; BKS_AT = 0;
}
function dataLine() {
  if (!DATA_AT) return '';
  const when = arClock(new Date(DATA_AT).toISOString());
  if (PARTIAL) return `<div class="dline"><span>آخر تحديث للبيانات ${esc(when)} — جزء من البيانات لسه بيوصل</span><button class="btn-ghost drefresh" id="datarefresh" type="button">تحديث</button></div>`;
  if (SNAPMODE) return `<div class="dline"><span>البيانات من نسخة محفوظة — مش الداتا الحية (آخر تحديث ${esc(when)})</span><button class="btn-ghost drefresh" id="datarefresh" type="button">تحديث</button></div>`;
  return `<div class="dline"><span>آخر تحديث للبيانات ${esc(when)}</span><button class="btn-ghost drefresh" id="datarefresh" type="button">تحديث</button></div>`;
}

const bySort = (a, b) => (a.sort || 0) - (b.sort || 0);
const groupBy = (arr, key) => arr.reduce((m, x) => ((m[x[key]] = m[x[key]] || []).push(x), m), {});

/* ============ لقطة بيانات ثابتة: الصفحة تشتغل لو سوبابيز وقف (402) أو النت قطع ============ */
const SNAP_URL = 'snap.json';
const SNAP = { ok: false, tried: false, at: '', ver: '', manRaw: {}, fileDate: {}, data: null };
const SNAP_MSG = 'السيرفر مقفول مؤقتًا — جرّب بعد ٢ يناير';
const DEV_KEY = 'hubDeviceV1';
let SNAPMODE = false;
let FORCE_LOGIN = false;

async function loadSnapshot() {
  if (SNAP.ok) return true;
  if (SNAP.tried) return false;
  SNAP.tried = true;
  try {
    const r = await tfetch(SNAP_URL + '?cb=' + Date.now(), { cache: 'no-store' }, 4000);
    if (!r || !r.ok) return false;
    const j = await r.json();
    if (!j || !j.tables) return false;
    SNAP.data = j;
    SNAP.ok = true;
    SNAP.at = j.built_at || '';
    SNAP.ver = j.ver || '';
    SNAP.manRaw = j.man_raw || {};
    SNAP.fileDate = j.file_date || {};
    return true;
  } catch (e) { return false; }
}
async function snapMan(url) {
  const u = String(url || '').split('?')[0];
  if (!u) return null;
  if (SNAP.manRaw[u]) return SNAP.manRaw[u];
  await loadSnapshot();
  return SNAP.manRaw[u] || null;
}
async function snapAppup() {
  await loadSnapshot();
  const a = SNAP.data && SNAP.data.appup;
  return a && a.rows ? a.rows : null;
}
/* مفاتيح العملاء (anon/control) مش بتتحط في اللقطة — بتتشال قبل التوليد وبرضه عند القراءة */
const SECRET_FIELD = /(key|hash|token|secret|pass|role)/i;
function stripSecrets(list) {
  return (list || []).map((c) => {
    const o = Object.assign({}, c);
    Object.keys(o).forEach((k) => {
      if (k === 'app_key') return; /* اسم التطبيق (stock/fingerprint) مش سر */
      if (SECRET_FIELD.test(k)) delete o[k];
    });
    delete o.anon_key; delete o.control_key;
    return o;
  });
}
function applySnapshot() {
  if (!SNAP.ok) return false;
  const t = (SNAP.data && SNAP.data.tables) || {};
  ['programs', 'files', 'history', 'clients', 'channels', 'stats', 'videos', 'projects', 'pe', 'sites', 'changelog'].forEach((k) => {
    D[k] = Array.isArray(t[k]) ? t[k] : [];
  });
  D.clients = stripSecrets(D.clients);
  D.meta = t.meta || {};
  D.secrets = [];
  const m = (SNAP.data && SNAP.data.man) || {};
  MAN.owner = m.owner || null;
  MAN.client = m.client || null;
  MAN.byClient = m.byClient || {};
  MAN.byFile = m.byFile || {};
  MAN.fileDate = SNAP.fileDate || m.fileDate || {};
  MAN.err = '';
  const a = SNAP.data && SNAP.data.appup;
  if (a && a.rows) { APPUP.rows = a.rows; APPUP.ok = true; APPUP.err = ''; }
  LOADED = true;
  LOADING = false;
  DATA_AT = SNAP.at ? new Date(SNAP.at).getTime() : Date.now();
  SNAPMODE = true;
  return true;
}
function snapErr(msg) {
  const m = String(msg || '');
  return /402|payment required|quota|egress|exceed|restricted/i.test(m) ? SNAP_MSG : '';
}
function snapToast(msg) {
  let el = document.getElementById('snaptoast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'snaptoast';
    el.style.cssText = 'position:fixed;inset-inline:16px;bottom:16px;z-index:99;background:#1f2937;color:#fff;padding:12px 14px;border-radius:12px;font:14px/1.5 inherit;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.25)';
    document.body.appendChild(el);
  }
  el.textContent = msg || SNAP_MSG;
  clearTimeout(window.__snapToastT);
  window.__snapToastT = setTimeout(() => { try { el.remove(); } catch (e) {} }, 6000);
}

/* ===== سرعة الفتح: طلبات متوازية + مهلة لكل طلب + هيكل بيظهر على طول ===== */
let PARTIAL = false;                 /* فيه جدول مجاش في الوقت — بنكمل بالباقي ونقول */
const Q_TIMEOUT_MS = 6000;           /* أقصى انتظار لطلب واحد */

/* أي وعد بيرجع في ميعاده أو { __timeout: true } — مفيش انتظار أبدي */
function withTimeout(p, ms, label) {
  return new Promise((resolve) => {
    let done = false;
    const t = setTimeout(() => {
      if (!done) { done = true; resolve({ __timeout: true, error: { message: 'timeout ' + (label || '') } }); }
    }, ms || Q_TIMEOUT_MS);
    Promise.resolve(p).then(
      (v) => { if (!done) { done = true; clearTimeout(t); resolve(v); } },
      (e) => { if (!done) { done = true; clearTimeout(t); resolve({ error: { message: String((e && e.message) || e) } }); } }
    );
  });
}

/* نفس الحماية لأي fetch: مفيش طلب يعلّق الصفحة للأبد */
async function tfetch(url, opts, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => { try { ctl.abort(); } catch (e) {} }, ms || 4500);
  try {
    return await fetch(url, Object.assign({}, opts || {}, { signal: ctl.signal }));
  } catch (e) {
    return null;
  } finally {
    clearTimeout(t);
  }
}

/* هيكل بسيط بيترسم قبل أي طلب، بدل شاشة فاضية على «بيحمّل…» */
function paintSkeleton() {
  const r = document.getElementById('root');
  if (!r || r.querySelector('.top')) return;
  const sk = 'background:#e8edf5;border-radius:12px;';
  const tile = '<div style="' + sk + 'height:86px"></div>';
  r.innerHTML = '<header class="top"><div class="top-in">'
    + '<div class="brand"><div class="logo">MR</div><div class="brand-t"><b>م. محمد رجب</b><span>الصفحة الخاصة</span></div></div>'
    + '<div class="grow"></div></div></header>'
    + '<main class="wrap">'
    + '<div style="' + sk + 'height:26px;width:190px;margin:18px 0 10px"></div>'
    + '<div style="display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));margin-top:14px">'
    + tile + tile + tile + tile + tile + tile
    + '</div>'
    + '<p class="sub" style="margin-top:16px">بيحدّث البيانات…</p>'
    + '</main>';
}

async function loadAll() {
  LOADING = true;
  PARTIAL = false;
  /* كل الجداول مرة واحدة — الأول كان واحد ورا التاني فالصفحة تقعد ٥–١٢ ث فاضية */
  const map = [
    ['hub_programs', 'programs', 1], ['hub_program_files', 'files', 1], ['hub_program_history', 'history', 0],
    ['hub_clients', 'clients', 1], ['hub_client_secrets', 'secrets', 1], ['hub_channels', 'channels', 0],
    ['hub_channel_stats', 'stats', 0], ['hub_videos', 'videos', 0], ['hub_projects', 'projects', 1],
    ['hub_page_elements', 'pe', 0], ['hub_meta', 'meta', 1], ['hub_sites', 'sites', 0], ['hub_changelog', 'changelog', 0],
  ];
  const res = await Promise.all(map.map(async (row) => ({
    table: row[0], key: row[1], required: row[2],
    r: await withTimeout(sb.from(row[0]).select('*'), Q_TIMEOUT_MS, row[0]),
  })));
  for (const it of res) {
    const r = it.r;
    const failed = !r || r.error;
    if (failed) {
      /* جدول عناصر الصفحة لو لسه مش موجود، الصفحة تشتغل من غيره بدل ما تقع */
      if (it.table === 'hub_page_elements') { D[it.key] = []; continue; }
      /* مهلة عدّت: نعتبره غايب ونكمّل بالباقي ونقول للمستخدم */
      if (r && r.__timeout) { D[it.key] = it.key === 'meta' ? {} : []; PARTIAL = true; continue; }
      /* خطأ حقيقي (صلاحيات/402...): الأساسي يوقف للاحتياطي زي الأول */
      if (it.required) throw new Error(`${it.table}: ${(r && r.error && r.error.message) || 'error'}`);
      D[it.key] = it.key === 'meta' ? {} : [];
      PARTIAL = true;
      continue;
    }
    if (it.table === 'hub_meta') {
      const meta = {};
      (r.data || []).forEach((x) => { meta[x.key] = x.value; });
      D.meta = meta;
      continue;
    }
    if (it.table === 'hub_changelog') {
      D.changelog = (r.data || []).sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
      continue;
    }
    D[it.key] = (r.data || []).sort(bySort);
  }
  await loadJobsFile();
  /* الكروت تظهر بمجرد ما الجداول توصل، والأرقام تتحدّث بعدها — مش نستنى المانيفستات */
  try { if (session) { render(); } } catch (e) {}
  await loadVersions(true);
  try { render(); } catch (e) {}
  /* أرقام الملفات بتيجي من الشبكة بعد الرسم، وساعات أول جولة بترجع فاضية —
     فبنعيد ٣ مرات على مهل، وكل محاولة بتقرا أرقام الإصدارات بس (مش الداتابيز). */
  (function retryVer(n) {
    if (hiddenTab()) return;
    const want = (D.files || []).filter(function (f) { return !!fileManUrl2(f) || !!pageVerUrl(f); }).length;
    const got = Object.keys(MANV.rows).length + Object.keys(PAGEV.rows).length;
    if (n >= 3 || (want && got >= want)) return;
    const gap = [2000, 6000, 15000][n] || 15000;
    setTimeout(function () {
      if (hiddenTab()) return;
      Promise.all([loadFileManifests(true), loadPageVers()]).then(function () {
        VERS_AT = Date.now();
        cacheWrite();
        try { render(); } catch (e) {}
        retryVer(n + 1);
      });
    }, gap);
  })(0);
  LOADED = true;
  LOADING = false;
}

/* مربع وظائف لينكد إن: المصدر الأول ملف data/jobs.json في نفس الريبو —
   تحديثه كوميت ملف بس، من غير أي كتابة على سوبابيز.
   لو الملف مش موجود أو فشل، بنرجع لصف hub_projects زي الأول (fallback). */
const JOBS_FILE = './data/jobs.json';
async function loadJobsFile() {
  try {
    const r = await fetch(JOBS_FILE + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r || !r.ok) return false;
    const j = await r.json();
    if (!j || !j.body || !Array.isArray(j.body.blocks) || !j.body.blocks.length) return false;
    const p = (D.projects || []).find((x) => x.id === 'jobs');
    if (!p) return false;
    if (j.summary) p.summary = String(j.summary);
    p.body = j.body;
    return true;
  } catch (e) { return false; }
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
    <button class="btn-ghost" id="chpw" type="button">تغيير كلمة السر</button>
    ${SNAPMODE ? '<button class="btn-ghost" id="snapLogin" type="button">دخول</button>' : ''}
    <button class="btn-ghost" id="logout" type="button">خروج</button>
  </div></header>`;
}

function shell(inner) {
  return `${header()}<main class="wrap">${dataLine()}${editBar()}${inner}<p class="stamp">${esc(stampNow())} · ${esc(HUB_VER)}</p>${footer()}</main>`;
}

function footer() {
  return `<footer class="foot"><span class="flogo">MR</span><span class="foot-t">Powered by Eng. Mohamed Ragab · ${HUB_VER}</span></footer>`;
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
  const parts = raw.split('?')[0].split('#')[0].split('/').filter(Boolean).map(decodeURIComponent);
  return parts;
}

function go(path) { location.hash = path; }


/* ===== أيقونة التاب: أيقونة البرنامج نفسه ===== */
// أسماء ملفات الأيقونات المنشورة في hub/icons/ — واحدة لكل برنامج
const FAV_BASE = 'https://oukcgyajfvhxkliuaxpm.supabase.co/storage/v1/object/public/app-dist/icons/';
// أيقونات البرامج على تخزين مشروع الهب — كل برنامج: 32 (التاب) · 180 (أيفون) · 192 · 512
const FAVICONS = {
  attend:  { 32: FAV_BASE + 'attend-32.png',  180: FAV_BASE + 'attend-180.png',  192: FAV_BASE + 'attend-192.png',  512: FAV_BASE + 'attend-512.png' },
  stock:   { 32: FAV_BASE + 'stock-32.png',   180: FAV_BASE + 'stock-180.png',   192: FAV_BASE + 'stock-192.png',   512: FAV_BASE + 'stock-512.png' },
  aida:    { 32: FAV_BASE + 'aida-32.png',    180: FAV_BASE + 'aida-180.png',    192: FAV_BASE + 'aida-192.png',    512: FAV_BASE + 'aida-512.png' },
  loads:   { 32: FAV_BASE + 'loads-32.png',   180: FAV_BASE + 'loads-180.png',   192: FAV_BASE + 'loads-192.png',   512: FAV_BASE + 'loads-512.png' },
  hvac:    { 32: FAV_BASE + 'hvac-32.png',    180: FAV_BASE + 'hvac-180.png',    192: FAV_BASE + 'hvac-192.png',    512: FAV_BASE + 'hvac-512.png' },
  panel:   { 32: FAV_BASE + 'panel-32.png',   180: FAV_BASE + 'panel-180.png',   192: FAV_BASE + 'panel-192.png',   512: FAV_BASE + 'panel-512.png' },
  battery: { 32: FAV_BASE + 'battery-32.png', 180: FAV_BASE + 'battery-180.png', 192: FAV_BASE + 'battery-192.png', 512: FAV_BASE + 'battery-512.png' },
  bundle:  { 32: FAV_BASE + 'bundle-32.png',  180: FAV_BASE + 'bundle-180.png',  192: FAV_BASE + 'bundle-192.png',  512: FAV_BASE + 'bundle-512.png' },
};
function applyFavicon(pid) {
  const set = (rel, sizes, href, type) => {
    const sel = 'link[rel="' + rel + '"]' + (sizes ? '[sizes="' + sizes + '"]' : '');
    let el = document.head.querySelector(sel);
    if (!el) {
      el = document.createElement('link');
      el.rel = rel;
      if (sizes) el.sizes = sizes;
      if (type) el.type = type;
      document.head.appendChild(el);
    }
    if (el.getAttribute('href') !== href) el.setAttribute('href', href);
  };
  const ic = (pid && FAVICONS[pid]) ? FAVICONS[pid] : null;
  set('icon', '32x32', ic ? ic[32] : 'icon-192.png', 'image/png');
  set('icon', '192x192', ic ? ic[192] : 'icon-192.png', 'image/png');
  set('icon', '512x512', ic ? ic[512] : 'icon-192.png', 'image/png');
  set('apple-touch-icon', '180x180', ic ? ic[180] : 'apple-touch-icon-180.png', 'image/png');
}

function render() {
  if (!session && (!SNAPMODE || FORCE_LOGIN)) { renderLogin(); return; }
  const p = parse();
  try { applyFavicon(p[0] === 'apps' && p[1] ? p[1] : null); } catch (e) { /* الأيقونة مش أساسية */ }
  let html;
  try {
    if (p.length === 0) html = viewHome();
    else if (p[0] === 'apps' && p.length === 1) html = viewApps();
    else if (p[0] === 'clients' && p.length === 1) html = viewAllClients();
    else if (p[0] === 'password') html = viewChangePassword();
    else if (p[0] === 'apps' && p.length === 2) html = viewApp(p[1]);
    else if (p[0] === 'apps' && p[2] === 'releases') html = viewReleases(p[1]);
    else if (p[0] === 'apps' && p[2] === 'log') html = viewAppLog(p[1]);
    else if (p[0] === 'apps' && p[2] === 'clients' && p.length === 3) html = viewAppClients(p[1]);
    else if (p[0] === 'apps' && p[2] === 'clients' && p.length === 4) html = viewClient(p[1], p[3]);
    else if (p[0] === 'apps' && p[2] === 'clients' && p.length === 5) html = viewClientSection(p[1], p[3], p[4]);
    else if (p[0] === 'servers') html = viewServers();
    else if (p[0] === 'list' && p.length === 2) html = viewList(p[1]);
    else if (p[0] === 'log') html = viewLog();
    else if (p[0] === 'sites') html = viewSites();
    else if (p[0] === 'media') html = viewMedia();
    else if (p[0] === 'projects' && p[1] === 'g' && p.length === 3) html = viewProjectGroup(p[2]);
    else if (p[0] === 'projects' && p.length === 1) html = viewProjects();
    else if (p[0] === 'projects' && p.length === 2) html = viewProject(p[1]);
    else if (p[0] === 'passwords') html = viewPasswords();
    else if (p[0] === 'page-edit') html = viewPageEdit();
    else html = `<div class="empty">الصفحة مش موجودة</div>${backBtn('#/', 'الرئيسية')}`;
  } catch (e) {
    html = `<div class="err">حصلت مشكلة في العرض — جرّب تحديث الصفحة، ولو كرر ابعتلي.</div>`;
  }
  $root().innerHTML = shell(html);
  bind();
  window.scrollTo(0, 0);
  if ((location.hash || '').includes('#history')) {
    const el = document.getElementById('history');
    if (el) el.scrollIntoView({ block: 'start' });
  }
  LAST_PATH = location.hash || '#/';
}

function bind() {
  const lo = document.getElementById('logout');
  if (lo) lo.onclick = async () => { try { await sb.auth.signOut(); } catch (e) { /* مفيش جلسة على المشروع الجديد */ } FORCE_LOGIN = true; render(); };
  const sl = document.getElementById('snapLogin');
  if (sl) sl.onclick = () => { FORCE_LOGIN = true; render(); };
  const cp = document.getElementById('chpw');
  if (cp) cp.onclick = () => go('#/password');
  bindChangePassword();
  const drf = document.getElementById('datarefresh');
  if (drf) drf.onclick = async () => {
    drf.disabled = true;
    drf.textContent = 'بيحدّث…';
    try {
      cacheClear();
      BKS_AT = 0;
      await loadAll();
      DATA_AT = Date.now();
      await loadServer(true);
      await loadBackups(true);
      render();
    } catch (e) { showJsError(String((e && e.message) || e)); }
    const again = document.getElementById('datarefresh');
    if (again) { again.disabled = false; again.textContent = 'تحديث'; }
  };
  const srf = document.getElementById('srvrefresh');
  if (srf) srf.onclick = async () => { srf.disabled = true; srf.textContent = 'بيفحص…'; try { await loadServer(true); } catch (e) {} srf.disabled = false; srf.textContent = 'أعد الفحص'; };
  document.querySelectorAll('[data-copy]').forEach((b) => {
    b.onclick = async () => {
      const v = b.getAttribute('data-copy') || '';
      const was = b.textContent;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(v);
        else throw new Error('no clipboard');
        b.textContent = 'اتنسخ ✓';
      } catch (e) { b.textContent = 'اضغط مطولاً للنسخ'; }
      setTimeout(() => { b.textContent = was; }, 1800);
    };
  });
  document.querySelectorAll('[data-go]').forEach((el) => {
    el.onclick = () => go(el.getAttribute('data-go'));
  });
  document.querySelectorAll('[data-copy]').forEach((el) => {
    el.onclick = async () => {
      try { await navigator.clipboard.writeText(el.getAttribute('data-copy')); el.textContent = 'اتنسخ'; }
      catch { el.textContent = 'مش متاح'; }
    };
  });
  document.querySelectorAll('[data-pedo]').forEach((b) => {
    b.onclick = async (e) => {
      e.preventDefault(); e.stopPropagation();
      const kind = b.getAttribute('data-pekind');
      const ref = b.getAttribute('data-pe');
      const act = b.getAttribute('data-pedo');
      const grp = b.closest('[data-pegroup]');
      const refs = grp ? [...grp.querySelectorAll('[data-peitem]')].map((el) => el.getAttribute('data-peitem')) : [ref];
      b.disabled = true;
      try {
        if (act === 'hide') await peSet(kind, ref, { hidden: !peHidden(kind, ref) });
        else if (act === 'remove') {
          if (!window.confirm('هيتشال من الصفحة بس، والأصل مش بيتمسح. تقدر ترجعه من «اللي شلته». تكمل؟')) { b.disabled = false; return; }
          await peSet(kind, ref, { removed: true });
        } else if (act === 'up' || act === 'down') await peMove(kind, refs, ref, act === 'up' ? -1 : 1);
        await loadAll(); render();
      } catch (err) { b.disabled = false; }
    };
  });
  document.querySelectorAll('[data-perestore]').forEach((b) => {
    b.onclick = async () => {
      const kind = b.getAttribute('data-perestore-kind');
      const ref = b.getAttribute('data-perestore');
      b.disabled = true;
      try { await peSet(kind, ref, { removed: false, hidden: false }); await loadAll(); render(); } catch (err) { b.disabled = false; }
    };
  });
  const eOn = document.getElementById('edit-on');
  if (eOn) eOn.onclick = () => { EDIT.on = true; render(); };
  const eOff = document.getElementById('edit-off');
  if (eOff) eOff.onclick = () => { EDIT.on = false; render(); };
  const devBox = document.getElementById('dev-box');
  if (devBox) { const pp = parse(); if (pp.length === 5) loadDevices(devBox, pp[1], pp[3]); }
  const accBox = document.getElementById('acc-box');
  if (accBox) { const pp = parse(); if (pp.length === 5) loadAccounts(accBox, pp[1], pp[3]); }
  const admBox = document.getElementById('adm-box');
  if (admBox) { const pp = parse(); if (pp.length === 5) loadAdmin(admBox, pp[1], pp[3]); }
  const subBox = document.getElementById('sub-box');
  if (subBox) { const pp = parse(); if (pp.length === 5) loadSubscription(subBox, pp[1], pp[3]); }
  const logBox = document.getElementById('log-box');
  if (logBox) { const pp = parse(); if (pp.length === 5) loadLog(logBox, pp[1], pp[3]); }
  if (document.getElementById('dev-count')) loadDeviceCount();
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
      <div class="pw-wrap"><input id="pw" type="password" autocomplete="current-password" required><button class="pw-eye" type="button" data-pw-eye aria-label="إظهار كلمة السر">👁️</button></div>
      <button class="btn" id="login-btn" type="submit">دخول</button>
    </form>
    <div id="login-msg"></div>
    <div class="or">أو</div>
    <div class="soon">🔒 الدخول بجوجل هيتفعّل قريب</div>
    <p class="stamp">${esc(stampNow())} · ${esc(HUB_VER)}</p>
    ${footer()}
  </div>`;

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
      <div class="pw-wrap"><input id="pw" type="password" autocomplete="new-password" required><button class="pw-eye" type="button" data-pw-eye aria-label="إظهار كلمة السر">👁️</button></div>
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
function digestRows() {
  const blocks = [['digest', D.meta.digest, '📌'], ['blocked', D.meta.blocked, '⏳']]
    .filter(([k, o]) => o && Array.isArray(o.items) && o.items.length);
  return blocks.map(([k, o, ic]) => foldRow(`#/list/${k}`, ic, o.title || 'مستني قرارك', `${ar(o.items.length)} ${o.items.length === 1 ? 'بند' : 'بنود'} — افتح تشوفهم`)).join('');
}

function viewList(k) {
  const o = k === 'blocked' ? D.meta.blocked : D.meta.digest;
  if (!o || !Array.isArray(o.items) || !o.items.length) return `<div class="empty">مفيش حاجة هنا</div>${backBtn('#/', 'الرئيسية')}`;
  const dot = k === 'blocked' ? 't-wait' : 't-info';
  return `${backBtn('#/', 'الرئيسية')}
  <h1>${esc(o.title || '')}</h1>
  ${o.sub ? `<p class="sub">${esc(o.sub)}</p>` : ''}
  <div class="rows">${o.items.map((t) => `<div class="row"><div class="row-h"><span class="dot ${dot}">•</span><span class="row-n">${esc(t)}</span></div></div>`).join('')}</div>`;
}

function viewLog() {
  const rows = logFor(null);
  return `${backBtn('#/', 'الرئيسية')}
  <h1>🗒️ آخر التعديلات</h1>
  <p class="sub">${rows.length ? `${ar(rows.length)} تعديل — الأحدث فوق` : 'مفيش تعديلات متسجلة لسه'}</p>
  ${rows.length ? `<div class="loglist">${rows.map((r) => `<div class="log-i"><div class="d">${esc(fmtLogDate(r.at))}</div><div class="b">${esc(r.body || '')}</div></div>`).join('')}</div>` : ''}`;
}

function viewServers() {
  const list = (D.clients || []).filter((c) => c.server_url);
  return `${backBtn('#/', 'الرئيسية')}
  <h1>🖥️ السيرفرات</h1>
  <p class="sub">${list.length ? `${ar(list.length)} سيرفر — حالة كل واحد وآخر فحص` : 'مفيش سيرفرات متسجلة'}</p>
  ${srvList()}
  <p class="srvnote">لو آخر فحص بقاله أكتر من ٣٠ دقيقة، الحالة بتظهر «مش متأكد» بدل «شغال»، عشان لو الفحص نفسه وقف ما نطمنّكش على الفاضي.</p>
  <button class="btn btn-sm" id="srvrefresh">أعد الفحص</button>`;
}

/* ============ تعديل الصفحة: إخفاء / شيل من الصفحة / ترتيب ============
   كل عنصر على الصفحة (مربع، مشروع، ملف، قسم) ليه صف في hub_page_elements.
   الشيل = removed، الأصل مش بيتمسح. الإخفاء = hidden. الترتيب = sort. */
const EDIT = { on: false };
let LOADED = false;   // أول تحميل خلص
let LOADING = false;  // تحميل شغال دلوقتي — الأرقام تبقى «…» لحد ما يخلص   // لما يخلص أول تحميل، الأرقام تظهر؛ قبل كده «…» مش صفر
const peAll = () => (D.pe || []);
const peRow = (kind, ref) => peAll().find((r) => r.kind === kind && r.ref_id === ref);
const peHidden = (kind, ref) => !!(peRow(kind, ref) || {}).hidden;
const peGone = (kind, ref) => !!(peRow(kind, ref) || {}).removed;
function peVisible(kind, refs) {
  const rows = refs.map((r, i) => ({ r, i, s: ((peRow(kind, r) || {}).sort ?? (i + 1) * 10) }));
  return rows.sort((a, b) => (a.s - b.s) || (a.i - b.i))
    .filter((x) => (EDIT.on ? !peGone(kind, x.r) : (!peGone(kind, x.r) && !peHidden(kind, x.r))))
    .map((x) => x.r);
}
async function peSet(kind, ref, patch) {
  if (SNAPMODE) { snapToast(); return; }
  const r = await sb.from('hub_page_elements').upsert({ id: kind + ':' + ref, kind, ref_id: ref, ...patch }, { onConflict: 'id' });
  if (r && r.error) snapToast(snapErr(r.error.message) || r.error.message);
}
async function peMove(kind, refs, ref, dir) {
  const i = refs.indexOf(ref);
  const j = dir < 0 ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= refs.length) return;
  const arr = refs.slice();
  const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  if (SNAPMODE) { snapToast(); return; }
  const rr = await sb.from('hub_page_elements').upsert(arr.map((r, k) => ({ id: kind + ':' + r, kind, ref_id: r, sort: (k + 1) * 10 })), { onConflict: 'id' });
  if (rr && rr.error) snapToast(snapErr(rr.error.message) || rr.error.message);
}
function peCtl(kind, ref) {
  if (!EDIT.on) return '';
  const h = peHidden(kind, ref);
  const st = 'padding:6px 9px;font-size:11.5px;border-radius:8px;border:1px solid #d9d3c6;background:#fff;font-family:inherit';
  const at = `data-pe="${esc(ref)}" data-pekind="${esc(kind)}"`;
  return `<div style="display:flex;gap:5px;flex-wrap:wrap;margin:6px 0 10px">
    <button class="copybtn" type="button" data-pedo="hide" ${at} style="${st}">${h ? '👁 رجّعه ظاهر' : '👁 إخفاء'}</button>
    <button class="copybtn" type="button" data-pedo="remove" ${at} style="${st}">🗑 شيل من الصفحة</button>
    <button class="copybtn" type="button" data-pedo="up" ${at} style="${st}">↑</button>
    <button class="copybtn" type="button" data-pedo="down" ${at} style="${st}">↓</button>
  </div>`;
}
function blockRef(b, i) {
  const t = String((b && (b.heading || b.kind)) || 'b').trim().replace(/\s+/g, '-').replace(/[^\u0600-\u06FF\w-]/g, '').slice(0, 40);
  return (t || 'b') + '-' + i;
}
function editBar() {
  if (!session) return '';
  const gone = peAll().filter((r) => r.removed).length;
  if (!EDIT.on) {
    return `<div style="margin:10px 0 2px"><button class="btn btn-sm" id="edit-on" type="button" style="width:auto;padding:8px 18px">✏️ تعديل الصفحة</button></div>`;
  }
  return `<div style="border:1px dashed #d9d3c6;border-radius:12px;padding:10px 12px;margin:10px 0 6px;background:#fffdf7">
    <b>وضع التعديل شغال.</b> كل عنصر جنبه إخفاء / شيل / ↑↓. «شيل» بيشيله من الصفحة بس، والأصل مش بيتمسح.
    <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
      <button class="btn btn-sm" id="edit-off" type="button" style="width:auto;padding:8px 18px">خلصت</button>
      <a class="btn btn-sm" href="#/page-edit" style="width:auto;padding:8px 18px;text-decoration:none;display:inline-block">اللي شلته (${ar(gone)})</a>
    </div></div>`;
}
function viewPageEdit() {
  const rows = peAll().filter((r) => r.removed || r.hidden);
  const label = { tile: 'مربع في الرئيسية', project: 'مشروع', file: 'ملف جوه مشروع', block: 'قسم جوه مشروع' };
  const nm = (r) => r.title || r.ref_id;
  return `${backBtn('#/', 'الرئيسية')}
  <h1>🗂️ اللي شلته أو خفيته</h1>
  <p class="sub">${rows.length ? `${ar(rows.length)} عنصر — تقدر ترجّع أي واحد فيهم في أي وقت. الأصل مش بيتمسح.` : 'مفيش حاجة مشالة ولا مخفية'}</p>
  <div class="rows">${rows.map((r) => `<div class="row">
    <div class="row-h"><span class="dot t-${r.removed ? 'bad' : 'mute'}">•</span><span class="row-n">${esc(nm(r))}</span>${r.removed ? pill('bad', 'مشال') : pill('mute', 'مخفي')}</div>
    <p class="solo" style="margin:6px 0 8px">${esc(label[r.kind] || r.kind)}</p>
    <button class="copybtn" type="button" data-perestore="${esc(r.ref_id)}" data-perestore-kind="${esc(r.kind)}" style="padding:6px 10px;font-size:11.5px;border-radius:8px;border:1px solid #d9d3c6;background:#fff;font-family:inherit">↩️ رجّعه للصفحة</button>
  </div>`).join('')}</div>`;
}

function homeTiles() {
  const all = [
    { ref: 'sites', href: '#/sites', icon: '🌐', title: 'المواقع', sub: `${ar(D.sites.length)} موقع` },
    { ref: 'apps', href: '#/apps', icon: '🧩', title: 'البرامج', sub: `${ar(D.programs.length)} برامج` },
    { ref: 'clients', href: '#/clients', icon: '🏢', title: 'العملاء', sub: D.clients.length === 1 ? 'عميل واحد' : ar(D.clients.length) + ' عملاء' },
    { ref: 'media', href: '#/media', icon: '🎬', title: 'الميديا', sub: 'القنوات والأرقام' },
    ...['self', 'work', 'other'].map((k) => ({ ref: 'pj-' + k, href: `#/projects/g/${k}`, icon: PJ_ICON[k], title: PJ[k], sub: `${ar(projectsIn(k).length)} مشروع` })),
    ...(jobsProj() ? [{ ref: 'jobs', href: '#/projects/jobs', icon: '💼', title: 'وظائف لينكد إن', sub: jobsProj().summary || '' }] : []),
    { ref: 'passwords', href: '#/passwords', icon: '🔑', title: 'كلمات السر', sub: `${ar(D.secrets.length)} حساب` },
  ];
  const keep = peVisible('tile', all.map((t) => t.ref));
  return keep.map((r) => all.find((t) => t.ref === r)).filter(Boolean).map((t) => ({ ...t, hidden: peHidden('tile', t.ref) }));
}

function viewHome() {
  return `
  <h1>الرئيسية</h1>
  <p class="sub">كل حاجة في مكان واحد: البرامج، العملاء، الميديا، والمشاريع.</p>
  ${statStrip()}
  <div class="tiles" data-pegroup="tile">
    ${homeTiles().map((t) => `<div data-peitem="${esc(t.ref)}" style="${t.hidden ? 'opacity:.5' : ''}">
      <a class="tile" href="${esc(t.href)}" style="width:100%"><span class="ic">${t.icon}</span><b>${esc(t.title)}</b>${t.sub ? `<small>${esc(t.sub)}</small>` : ''}</a>
      ${t.hidden ? pill('mute', 'مخفي') : ''}${peCtl('tile', t.ref)}</div>`).join('')}
  </div>
  ${srvStrip()}
  ${digestRows()}
  ${foldRow('#/log', '🗒️', 'آخر التعديلات', `${ar(logFor(null).length)} تعديل — الأحدث فوق`)}`;
}

/* ============ سجل التعديلات ============ */
const logFor = (appId) => (D.changelog || [])
  .filter((r) => (r.app_id || null) === (appId || null))
  .sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));

function fmtLogDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d);
  const g = (t) => (p.find((x) => x.type === t) || { value: '' }).value;
  return `${ar(parseInt(g('day'), 10))} ${MONTHS[parseInt(g('month'), 10) - 1]} ${ar(parseInt(g('year'), 10))}`;
}

function logBlock(rows, title, sub, limit) {
  const list = (rows || []).slice(0, limit || 12);
  return `<section class="logsec">
    <h2 class="logh">${esc(title)}</h2>
    ${sub ? `<p class="sub">${esc(sub)}</p>` : ''}
    ${list.length ? `<div class="loglist">${list.map((r) => `
      <div class="log-i"><div class="d">${esc(fmtLogDate(r.at))}</div><div class="b">${esc(r.body || '')}</div></div>`).join('')}</div>`
      : '<div class="empty">مفيش تعديلات متسجلة لسه</div>'}
  </section>`;
}

function viewAppLog(id) {
  const p = programsById()[id];
  if (!p) return `<div class="empty">البرنامج مش موجود</div>${backBtn('#/apps')}`;
  const rows = logFor(id);
  return `${backBtn(`#/apps/${encodeURIComponent(id)}`, p.name)}
  <h1>🗒️ سجل التعديلات — ${esc(p.name)}</h1>
  <p class="sub">${rows.length ? `${ar(rows.length)} تعديل — الأحدث فوق` : 'مفيش تعديلات متسجلة لسه'}</p>
  ${rows.length ? `<div class="loglist">${rows.map((r) => `
    <div class="log-i"><div class="d">${esc(fmtLogDate(r.at))}</div><div class="b">${esc(r.body || '')}</div></div>`).join('')}</div>`
    : '<div class="empty">مفيش تعديلات متسجلة لسه</div>'}`;
}

function shortStamp() {
  return BUILD_STAMP;
}

function statStrip() {
  const items = [
    { ref: 'n-programs', href: '#/apps', num: (LOADED && !LOADING) ? ar(D.programs.length) : '…', label: 'برامج' },
    { ref: 'n-clients', href: '#/clients', num: (LOADED && !LOADING) ? ar(D.clients.length) : '…', label: 'عملاء' },
    { ref: 'n-devices', href: '', num: '<span id="dev-count">…</span>', label: 'أجهزة مفعّلة' },
    { ref: 'n-stamp', href: '#/log', num: esc(shortStamp()), label: 'آخر تحديث للصفحة' },
  ];
  const keep = peVisible('stat', items.map((i) => i.ref));
  return `<div class="stats" data-pegroup="stat">${keep.map((r) => {
    const it = items.find((x) => x.ref === r);
    const hid = peHidden('stat', r);
    return `<div data-peitem="${esc(r)}" style="display:flex;flex-direction:column;min-width:0;${hid ? 'opacity:.5' : ''}">
      ${it.href ? `<a class="stat" href="${esc(it.href)}" style="text-decoration:none;color:inherit;width:100%"><b>${it.num}</b><span>${esc(it.label)}</span></a>` : `<div class="stat"><b>${it.num}</b><span>${esc(it.label)}</span></div>`}
      ${peCtl('stat', r)}</div>`;
  }).join('')}</div>`;
}

async function loadDeviceCount() {
  const el = document.getElementById('dev-count');
  if (!el) return;
  const CK = 'devCountV1';
  try {
    const raw = sessionStorage.getItem(CK);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && o.t && (Date.now() - o.t) < CACHE_MS) { el.textContent = o.v; return; }
    }
  } catch (e) {}
  const linked = D.clients.filter((c) => c.control_key && c.anon_key && c.server_url);
  if (!linked.length) { el.textContent = '—'; return; }
  const res = await Promise.all(linked.map(async (c) => {
    const actApp = c.act_app || 'fingerprint';
    try {
      const data = await clientRpc(c, 'app_client_limit_get', { p_app: actApp, p_key: c.control_key });
      const root = Array.isArray(data) ? (data[0] || {}) : (data || {});
      const usedRaw = devField(root, ['used', 'used_count', 'active', 'count', 'devices_count']);
      const used = usedRaw != null ? parseInt(usedRaw, 10) : devList(data).filter((x) => x && typeof x === 'object' && !devRevoked(x)).length;
      return isNaN(used) ? null : used;
    } catch (e) { return null; }
  }));
  const good = res.filter((x) => x != null);
  const total = good.reduce((a, b) => a + b, 0);
  if (!good.length) { el.textContent = '—'; return; }
  const txt = ar(total) + (good.length < linked.length ? '+' : '');
  el.textContent = txt;
  try { sessionStorage.setItem(CK, JSON.stringify({ t: Date.now(), v: txt })); } catch (e) {}
}

function viewAllClients() {
  const progs = programsById();
  return `${backBtn('#/', 'الرئيسية')}
  <h1>العملاء والسيرفرات</h1>
  <p class="sub">${D.clients.length === 1 ? 'عميل واحد' : ar(D.clients.length) + ' عميل'}</p>
  ${D.clients.length ? `<div class="folders">${D.clients.map((c) => `
    <a class="folder" href="#/apps/${encodeURIComponent(c.program_id)}/clients/${encodeURIComponent(c.id)}">
      <span class="ic">${esc(c.icon || '🏢')}</span>
      <span class="folder-tx"><b>${esc(c.name)}</b><small>${esc((progs[c.program_id] || {}).name || '')}${c.server_status ? ' — ' + esc(c.server_status) : ''}</small></span>
      <span class="chev">›</span></a>`).join('')}</div>` : `<div class="empty">مفيش عملاء مسجلين لسه</div>`}`;
}

const PJ = { self: 'مشاريع شخصيه', work: 'مشاريع الشغل', other: 'مشاريع أخرى' };
const PJ_ICON = { self: '📁', work: '🛠️', other: '📂' };
const projFolder = (p) => (p && (p.folder === 'self' || p.folder === 'work' || p.folder === 'other')) ? p.folder : 'other';
const projectsIn = (k) => (D.projects || []).filter((p) => p.id !== 'jobs' && projFolder(p) === k);
const jobsProj = () => (D.projects || []).find((p) => p.id === 'jobs');

function tile(href, icon, title, sub) {
  return `<a class="tile" href="${href}"><span class="ic">${icon}</span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</a>`;
}

function card(href, icon, title, sub) {
  return `<a class="card" href="${href}"><span class="ic">${icon}</span><span class="card-tx"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="chev">›</span></a>`;
}

/* ============ المواقع ============ */
function viewSites() {
  const rows = (D.sites || []).filter((s) => s && s.url);
  return `${backBtn('#/', 'الرئيسية')}
  <h1>🌐 المواقع</h1>
  <p class="sub">كل المواقع اللي بنشتغل عليها — كل واحد يفتح في تاب جديد.</p>
  ${rows.length ? `<div class="rows">${rows.map((s) => `
    <div class="row">
      <div class="row-h"><span class="dot t-ok">•</span><span class="row-n">${esc(s.icon ? s.icon + ' ' : '')}${esc(s.name || '')}</span></div>
      <p class="solo" style="word-break:break-all;direction:ltr;text-align:start">${esc(s.url)}</p>
      <a class="dl" href="${esc(s.url)}" target="_blank" rel="noopener" style="margin-top:8px"><span class="ic">↗️</span><span class="dl-tx"><b>افتح الموقع</b></span><span class="chev">›</span></a>
    </div>`).join('')}</div>` : '<div class="empty">مفيش مواقع مضافة لسه</div>'}`;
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
      const seen = {};
      fs.forEach((f) => {
        const vi = fileVerInfo(f);
        const v = vi.ver;
        if (!v) return;
        const pl = String(f.platform || '');
        const key = /أندرويد|جوال|موبايل/.test(pl) ? 'أندرويد' : /ويندوز|كمبيوتر|متصفح|ويب/.test(pl) ? 'ويندوز' : pl;
        if (!seen[key]) seen[key] = { v: v, c: vi.code || '' };
      });
      const keys = Object.keys(seen);
      const withCode = (k) => seen[k].c ? `${seen[k].v} (vc${seen[k].c})` : seen[k].v;
      const vals = [...new Set(keys.map(withCode))];
      const sub = keys.length ? (vals.length === 1 ? `الإصدار \u2066${vals[0]}\u2069` : keys.map((k) => `${k} \u2066${withCode(k)}\u2069`).join(' · ')) : 'مفيش ملفات مسجلة';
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
  const clients = D.clients.filter((c) => c.program_id === id);
  return `${backBtn('#/apps', 'البرامج')}
  <h1>${esc(p.icon || '')} ${esc(p.name)}</h1>
  ${p.note ? `<p class="sub">${esc(p.note)}</p>` : ''}
  <div class="folders">
    ${folder(`#/apps/${encodeURIComponent(id)}/releases`, '⬇️', 'الإصدار واللينكات', 'ملفات البرنامج ولينكات التحميل')}
    ${folder(`#/apps/${encodeURIComponent(id)}/clients`, '🏢', 'مشاريع العملاء', clients.length ? `${ar(clients.length)} عميل` : 'مفيش عملاء لسه')}
    ${folder(`#/apps/${encodeURIComponent(id)}/releases#history`, '🗂️', 'سجل الإصدارات', 'آخر ٦ إصدارات والباقي في الأرشيف')}
    ${folder(`#/apps/${encodeURIComponent(id)}/log`, '🗒️', 'سجل التعديلات', (() => { const n = logFor(id).length; return n ? `${ar(n)} تعديل — الأحدث فوق` : 'مفيش تعديلات متسجلة لسه'; })())}
  </div>`;
}

function folder(href, icon, title, sub) {
  return `<a class="folder" href="${href}"><span class="ic">${icon}</span>
    <span class="folder-tx"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="chev">›</span></a>`;
}

/* ---- الإصدار واللينكات + سجل الإصدارات ---- */
const MAN = { owner: null, client: null, err: '', byClient: {}, byFile: {}, fileDate: {} };
/* أرقام المانيفست اللي بتتقرا وقت الفتح — خريطة مستقلة عشان مفيش حاجة تصفّرها */
const MANV = { rows: {} };
const APP_DIST = 'https://jgrkewdoaihetmzihcbu.supabase.co/storage/v1/object/public/app-dist/';

/* ===== appup: المصدر الرسمي لأرقام إصدارات برامج بالم سيتي =====
   بنقرا الجدول من مشروع العميل نفسه. لو القراءة فشلت بنعرض آخر رقم معروف
   وعلامة صغيرة (؟) بتقول إن الرقم مش متأكد — مفيش رقم قديم بيتعرض بصمت. */
const APPUP = { ok: false, tried: false, rows: {}, err: '' };
const APPUP_BASE = 'https://hncgurjzsdaeobtdhoqg.supabase.co';
const APPUP_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhuY2d1cmp6c2RhZW9idGRob3FnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2Nzk2NDYsImV4cCI6MjExMjI1NTY0Nn0.U47vQ3SZn-na6QSmKmbKxfIY-PDXCdTu5oxwv53zZFM';
/* appup بتاع مشروعي كمان — بعض البرامج صفوفها هنا مش عند العميل */
const APPUPM = { ok: false, rows: {}, err: '' };
const APPUPM_BASE = 'https://oukcgyajfvhxkliuaxpm.supabase.co';
const APPUPM_KEY = 'sb_publishable_7FJ4-2DP8PExzT7Ak0tGdg_prLW1yUF';

/* مصدر واحد للرقم: صف appup بتاع نفس البرنامج ونفس النوع (أندرويد/كمبيوتر).
   palm = صفوف مشروع العميل · own = صفوف مشروعي. الآيفون مالوش صف في appup،
   فبيفضل زي الأول (من صف الملف). لو appup مش مقروء، بنرجع لسلوك المانيفست/الصف. */
const APPUP_ROWS = {
  attend: { palm: { and: 'attendance-palm-city', desk: 'attendance-palm-city-desk' }, own: { and: 'attendance', desk: 'attendance-desk' } },
  'attend-palm': { palm: { and: 'attendance-palm-city', desk: 'attendance-palm-city-desk', iphone: 'attendance-palm-city-iphone' } },
  stock: { palm: { and: 'stock-bundle', desk: 'stock-bundle-desk' }, own: { and: 'stock-bundle', desk: 'stock-bundle-desk' } },
  loads: { own: { and: 'cable', desk: 'cable-desk', iphone: 'cable' } },
  panel: { own: { and: 'panel', desk: 'panel-desk' } },
  hvac: { own: { and: 'hvac', desk: 'hvac-desk' } },
  aida: { own: { and: 'aida', desk: 'aida-desk' } },
  battery: { own: { and: 'battery', desk: 'battery-desk' } },
  bundle: { own: { and: 'bundle', desk: 'bundle-desk' } },
};

async function loadAppup() {
  APPUP.tried = true;
  const ids = [];
  Object.keys(APPUP_ROWS).forEach((k) => {
    ['palm', 'own'].forEach((sk) => {
      const g = APPUP_ROWS[k][sk];
      if (!g) return;
      ['and', 'desk'].forEach((pk) => { if (g[pk] && ids.indexOf(g[pk]) < 0) ids.push(g[pk]); });
    });
  });
  try {
    // ممنوع أي باراميتر زيادة على PostgREST — أي باراميتر غريب بيتفسر كفلتر ويرجع 400
    const u = APPUP_BASE + '/rest/v1/appup?select=id,ver,apkvc&id=in.(' + ids.join(',') + ')';
    const r = await tfetch(u, { cache: 'no-store', headers: { apikey: APPUP_KEY, Authorization: 'Bearer ' + APPUP_KEY } }, 4000);
    if (!r || !r.ok) throw new Error('http ' + (r ? r.status : 'timeout'));
    const rows = await r.json();
    const map = {};
    (rows || []).forEach((x) => { if (x && x.id) map[x.id] = x; });
    APPUP.rows = map; APPUP.ok = true; APPUP.err = '';
    /* نفس الحاجة لمشروعي — مفيش صف بيفشل التاني */
    try {
      const u2 = APPUPM_BASE + '/rest/v1/appup?select=id,ver,apkvc';
      const r2 = await tfetch(u2, { cache: 'no-store', headers: { apikey: APPUPM_KEY, Authorization: 'Bearer ' + APPUPM_KEY } }, 4000);
      if (r2 && r2.ok) {
        const rows2 = await r2.json();
        const map2 = {};
        (rows2 || []).forEach((x) => { if (x && x.id) map2[x.id] = x; });
        APPUPM.rows = map2; APPUPM.ok = true;
      }
    } catch (e) { /* مشروعي مش متاح — بنكمل بصفوف العميل */ }
  } catch (e) {
    const a = await snapAppup();
    if (a) { APPUP.rows = a; APPUP.ok = true; APPUP.err = ''; }
    else { APPUP.ok = false; APPUP.err = String((e && e.message) || e); }
  }
  /* محاولة تانية بمهلة أطول — أول طلب appup بعد الدخول ساعات بيتأخر */
  if (!APPUP.ok) {
    try {
      const u3 = APPUP_BASE + '/rest/v1/appup?select=id,ver,apkvc&id=in.(' + ids.join(',') + ')';
      const r3 = await tfetch(u3, { cache: 'no-store', headers: { apikey: APPUP_KEY, Authorization: 'Bearer ' + APPUP_KEY } }, 9000);
      if (r3 && r3.ok) {
        const rows3 = await r3.json();
        const map3 = {};
        (rows3 || []).forEach((x) => { if (x && x.id) map3[x.id] = x; });
        APPUP.rows = map3; APPUP.ok = true; APPUP.err = '';
      }
    } catch (e) { /* بنكمل بالمانيفست/الصف */ }
  }
}

// رقم البرنامج في appup: أعلى إصدار بين صفوفه، وأي علامة عدم تأكد بترجع مع السبب
// appup بتاع سيرفر بالم سيتي بس — أي ملف على مشروع تاني (زي مشروعي) ليه أرقامه هو،
// فمينفعش نعرض عليه أرقام بالم سيتي.
const APPUP_HOST = 'hncgurjzsdaeobtdhoqg.supabase.co';
function appupFor(f) {
  if (!f) return null;
  const plat = /أندرويد|جوال|موبايل/.test(String(f.platform || '')) ? 'and'
    : /ويندوز|كمبيوتر|متصفح|ويب/.test(String(f.platform || '')) ? 'desk'
    : /آيفون|ايفون|iPhone|iOS/i.test(String(f.platform || '')) ? 'iphone' : null;
  if (!plat) return null; /* المنصات اللي مالهاش صف في appup بتفضل على المانيفست/الصف */
  const map = APPUP_ROWS[f.program_id];
  if (!map) return null;
  const href = String(f.href || f.short_href || '').toLowerCase();
  const palm = href.indexOf('hncgurjzsdaeobtdhoqg') >= 0 || href.indexOf('palmcity') >= 0;
  const set = (palm ? map.palm : map.own) || map.own || map.palm;
  const id = set && set[plat];
  if (!id) return null;
  const out = { ver: '', code: '', known: false, why: '' };
  const row = APPUP.rows[id] || APPUPM.rows[id] || null;
  if (!row) {
    out.why = (!APPUP.ok && !APPUPM.ok) ? 'مقدرتش أقرا appup دلوقتي — الرقم المعروض آخر رقم معروف'
      : 'مفيش صف للبرنامج ده في appup — الرقم المعروض آخر رقم معروف';
    return out;
  }
  out.ver = latVer(String(row.ver || ''));
  out.code = row.apkvc == null ? '' : String(row.apkvc);
  out.known = !!out.ver;
  if (!out.known) out.why = 'صف appup مفيهوش رقم إصدار';
  return out;
}



/* ===== مصدر واحد لرقم الإصدار =====
   الترتيب: appup على سيرفر بالم سيتي (المصدر الرسمي) ← ملف الإصدار المنشور جنب الـAPK ←
   آخر رقم مسجل في الصفحة. كل مكان في الصفحة بياخد الرقم من هنا، فمفيش رقمين مختلفين لنفس الملف. */
/* مقارنة أرقام الإصدارات: 7.211 أحدث من 7.203 */
function verCmp(a, b) {
  const pa = String(a == null ? '' : a).split('.').map(function (x) { return parseInt(x, 10) || 0; });
  const pb = String(b == null ? '' : b).split('.').map(function (x) { return parseInt(x, 10) || 0; });
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}

function fileVerInfo(f) {
  const m = f ? manFor(f.href, f.platform) : null;
  let ver = latVer(manVersion(m) || (f && f.ver) || '');
  let code = manCode(m);
  let unsure = '';
  const ap = f ? appupFor(f) : null;
  if (ap && ap.known) {
    // appup هو المصدر الرسمي: رقمه هو المعروض، ومفيش مقارنة ولا علامة شك
    ver = ap.ver;
    if (ap.code) code = ap.code;
  } else if (ap && ver) {
    unsure = ap.why || 'الرقم مش متأكد';
  }
  /* مانيفست الملف اللي بيتولّد مع كل نشر أهم من الصف — لكن لو مش موجود
     أو فشل فحسه، بنفضل على appup/الصف زي الأول. */
  const fm = (f && MANV.rows && MANV.rows[f.id]) || null;
  /* مانيفست أقدم من رقم appup الرسمي مينفعش يقلّب الرقم لورا */
  const manOlder = !!(ap && ap.known && fm && fm.versionName && verCmp(latVer(String(fm.versionName).split('-')[0].trim()), ap.ver) < 0);
  if (fm && fm.versionName && !manOlder) {
    const fv = latVer(String(fm.versionName).split('-')[0].trim());
    if (fv) {
      ver = fv;
      unsure = '';
      if (fm.versionCode != null && String(fm.versionCode) !== '') code = String(fm.versionCode);
    }
  }
  /* رقم الصفحة نفسها آخر كلمة — لأنها الملف اللي اللينك بيفتحه، والمانيفست ممكن يتأخر */
  const pv = (f && PAGEV.rows && PAGEV.rows[f.id]) || null;
  if (pv && pv.versionName) {
    const pvv = latVer(String(pv.versionName).split('-')[0].trim());
    if (pvv) {
      ver = pvv;
      unsure = '';
      if (pv.versionCode != null && String(pv.versionCode) !== '') code = String(pv.versionCode);
      /* الصفحة مبتقولش كود النسخة: ناخده من appup بس لو بنفس الرقم، ومش من مانيفست قديم */
      else if (ap && ap.known && ap.ver === pvv && ap.code) code = ap.code;
      else code = '';
    }
  }
  return { ver, code, unsure, man: m };
}

// أسماء ملف التحديث المحتملة لكل عميل بالترتيب: عمود manifest، ثم اسم ملف الـAPK، ثم اسم البرنامج.
function manNames(c) {
  if (!c) return [];
  const out = [];
  if (c.manifest) out.push(String(c.manifest));
  const apk = String(c.android_href || '').split('?')[0].split('/').pop() || '';
  if (/\.apk$/i.test(apk)) out.push(apk.replace(/\.apk$/i, '.json'));
  if (c.id) out.push('attendance-' + String(c.id) + '.json');
  return out.filter((x, i) => out.indexOf(x) === i);
}

function distUrl(serverUrl, name) {
  const base = String(serverUrl || '').replace(/\/+$/, '');
  if (!base || !name) return '';
  return base + '/storage/v1/object/public/app-dist/' + name;
}

// مانيفست نسخة الكمبيوتر بيتحط في bucket تاني (app-desktop)
function deskUrl(serverUrl, name) {
  const base = String(serverUrl || '').replace(/\/+$/, '');
  if (!base || !name) return '';
  return base + '/storage/v1/object/public/app-desktop/' + name;
}

function deskNames(c) {
  const out = [];
  if (c && c.desk_manifest) out.push(String(c.desk_manifest));
  if (c && c.id) out.push('attendance-' + String(c.id) + '-desk.json');
  return out.filter((x, i) => out.indexOf(x) === i);
}

async function loadManifests() {
  const get = async (url) => {
    if (!url) return null;
    try {
      const r = await tfetch(url + '?cb=' + Date.now(), { cache: 'no-store' }, 4000);
      if (r && r.ok) {
        const j = await r.json();
        SNAP.manRaw[String(url).split('?')[0]] = j;
        return j;
      }
    } catch (e) { /* السيرفر وقع — بنكمّل من اللقطة */ }
    return await snapMan(url);
  };
  /* الاتنين مرة واحدة، وكل العملاء مع بعض — الأول كانوا ورا بعض فالصفحة تقعد ٤–٥ ث مستنية */
  const both = await Promise.all([
    get(distUrl('https://oukcgyajfvhxkliuaxpm.supabase.co', 'attendance.json')),
    get(distUrl('https://oukcgyajfvhxkliuaxpm.supabase.co', 'attendance-client.json')),
  ]);
  MAN.owner = both[0];
  MAN.client = both[1];
  MAN.err = MAN.owner ? '' : 'مقدرتش أقرا ملف التحديث دلوقتي — اللينكات دي احتياطية.';
  MAN.byClient = {};
  await Promise.all((D.clients || []).map(async (c) => {
    const names = manNames(c);
    let man = null;
    let name = '';
    for (const n of names) {
      const got = await get(distUrl(c.server_url, n));
      if (got) { man = got; name = n; break; }
    }
    // مانيفست نسخة الكمبيوتر (لو الناشر عمله) — عشان كارت الكمبيوتر يقرا رقمه منه زي الأندرويد
    let desk = null;
    for (const dn of deskNames(c)) {
      const got = await get(deskUrl(c.server_url, dn));
      if (got) { desk = got; break; }
    }
    MAN.byClient[c.id] = { man, name, desk };
  }));
}

// إصدار المشروع بيتقرا من مانيفست الملف نفسه (مش من نص مكتوب في الداتا).
function fileManUrl(href) {
  const h = String(href || '').split('?')[0];
  const m = h.match(/^(.*\/)([^\/]+)\.apk$/i);
  return m ? m[1] + m[2] + '.json' : '';
}

/* مانيفست الملف: بيتولّد مع كل نشر — app-dist/<app>.json فيه versionName/versionCode
   (نفس اللي بيقراه تحديث البرنامج)، والنسخ المكتبية في mr-desktop.pages.dev/manifests/<name>.json.
   ده المصدر الأول لرقم الإصدار وقت الفتح؛ لو الفحص فشل أو اتمنع (CORS/404)،
   بنرجع لصف appup وبعده لصف الملف زي الأول — مفيش كارت يفضل فاضي. */
/* مانيفست كل نسخة على حدة: أندرويد = app-dist/<app>.json (نفس ملف الـAPK)،
   والديسك/الآيفون = mr-desktop.pages.dev/manifests/<name>.json بشكل {ver,size,sha256,url}.
   الأسماء تحت مربوطة بالصفحة اللي اللينك بيوصلها فعلًا (اتأكدت من التحويل الحقيقي
   لكل لينك، مش من اسم اللينك). أي لينك مش في الخريطة بيرجع لصف الملف زي الأول. */
const VER_MAN = {
  'https://tinyurl.com/attendanceowniphone': 'attendance-own-iphone',
  'https://tinyurl.com/palmattendiphone': 'attendance-iphone',
  'https://tinyurl.com/hvaciphone': 'hvac-iphone',
  'https://tinyurl.com/paneliphone': 'panel-iphone',
  'https://tinyurl.com/upsbatteryiphone': 'battery-iphone',
  'https://tinyurl.com/aidaiphone': 'aida-iphone',
  'https://tinyurl.com/stockiphone': 'stock-iphone',
  'https://tinyurl.com/bundleiphone': 'bundle-iphone',
  'https://tinyurl.com/loadsiphone': 'cable-iphone',
  'https://loads-iphone.pages.dev/': 'cable-iphone',
  'https://mr-desktop.pages.dev/attendance-desk': 'attendance-desk',
  'https://mr-desktop.pages.dev/cable-desk': 'cable-desk',
  'https://mr-desktop.pages.dev/panel-desk': 'panel-desk',
  'https://mr-desktop.pages.dev/hvac-desk': 'hvac-desk',
  'https://mr-desktop.pages.dev/aida-desk': 'aida-desk',
  'https://mr-desktop.pages.dev/battery-desk': 'battery-desk',
  'https://mr-desktop.pages.dev/bundle-desk': 'bundle-desk',
};

function fileManUrl2(f) {
  const h = String((f && f.href) || '').split('?')[0];
  const s = String((f && f.short_href) || '').split('?')[0];
  if (!h) return '';
  if (/\.apk$/i.test(h)) return h.replace(/\.apk$/i, '.json');
  const name = VER_MAN[h] || (s && VER_MAN[s]) || '';
  return name ? 'https://mr-desktop.pages.dev/manifests/' + name + '.json' : '';
}

/* صفحات ويب معروفة إن رقمها بيتكتب جوه الصفحة (APP_VER/APP_VC) ومفيش لها مانيفست محدّث */
const PAGE_VER = {
  'https://palmcity-attendance-iphone.pages.dev/': 1,
  'https://palmcity-attendance-live.pages.dev/': 1,
  'https://mr-desktop.pages.dev/cable-desk': 1,
  'https://loads-iphone.pages.dev/': 1,
};
const TINY_PAGE = {
  'https://tinyurl.com/palmattendiphone': 'https://palmcity-attendance-iphone.pages.dev/',
  'https://tinyurl.com/palmcitydesk-app': 'https://palmcity-attendance-live.pages.dev/',
  'https://tinyurl.com/loadsiphone': 'https://loads-iphone.pages.dev/',
  'https://tinyurl.com/cabledesk': 'https://mr-desktop.pages.dev/cable-desk',
};
function pageVerUrl(f) {
  const h = String((f && f.href) || '').split('?')[0];
  const sh = String((f && f.short_href) || '').split('?')[0];
  const cand = TINY_PAGE[h] || TINY_PAGE[sh] || h;
  return PAGE_VER[cand] ? cand : '';
}
/* بنقرا أول جزء من الصفحة وبنقطع — APP_VER/APP_VC في أول كيلوبايت من الملف */
async function pageAppVer(url) {
  const ctl = new AbortController();
  const t = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 7000);
  try {
    const r = await fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 'cb=' + Date.now(), { cache: 'no-store', signal: ctl.signal });
    if (!r || !r.ok || !r.body || !r.body.getReader) return null;
    const rd = r.body.getReader();
    const dec = new TextDecoder('utf-8');
    let buf = '';
    let chunks = 0;
    while (chunks < 24) {
      const step = await rd.read();
      if (step.done) break;
      chunks++;
      buf += dec.decode(step.value, { stream: true });
      const m = buf.match(/APP_VER\s*=\s*["']([^"']+)["']/);
      if (m) {
        const c = buf.match(/APP_VC\s*=\s*["']?([0-9]+)/);
        try { rd.cancel(); } catch (e) {}
        return { versionName: String(m[1]).trim(), versionCode: c ? String(c[1]) : null };
      }
      if (buf.length > 900000) break;
    }
    try { rd.cancel(); } catch (e) {}
    return null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(t);
  }
}
/* كل أرقام الإصدارات في جولة واحدة، ومحفوظة ١٠ دقايق — مش مع كل فتحة صفحة */
async function loadVersions(force) {
  const haveVers = Object.keys(MANV.rows).length + Object.keys(PAGEV.rows).length;
  if (!force) {
    if (hiddenTab()) return;
    if (haveVers && VERS_AT && Date.now() - VERS_AT < VERS_MS) return;
  }
  await Promise.all([loadManifests(), loadAppup(), loadProjectVersions()]);
  await loadFileManifests();
  await loadPageVers();
  VERS_AT = Date.now();
  cacheWrite();
}

/* رقم الصفحة نفسها بيكسب على أي مانيفست — ده الملف اللي اللينك بيفتحه فعلاً */
const PAGEV = { rows: {} };
async function loadPageVers() {
  const rows = (D.files || []).filter(function (f) { return f && f.id && pageVerUrl(f); });
  await Promise.all(rows.map(async function (f) {
    const got = await pageAppVer(pageVerUrl(f));
    if (got && got.versionName) PAGEV.rows[f.id] = got;
  }));
}

async function loadFileManifests(keep) {
  const got = {};
  const rows = (D.files || []).filter((f) => f && f.href && f.id);
  await Promise.all(rows.map(async (f) => {
    const u = fileManUrl2(f);
    if (!u) return;
    try {
      const r = await tfetch(u + '?cb=' + Date.now(), { cache: 'no-store' }, 5000);
      if (!r || !r.ok) return;
      const j = await r.json();
      const v = String((j && (j.versionName || j.ver)) || '').trim();
      if (!v) return;
      const vc = (j && j.versionCode != null) ? j.versionCode : ((j && j.apkvc != null) ? j.apkvc : null);
      got[f.id] = { versionName: v, versionCode: vc };
    } catch (e) { /* المانيفست مش متاح — بنكمل بالصف */ }
  }));
  /* ممنوع نمسح اللي اتقرا لو الجولة دي رجعت فاضية (الصفحة بتستدعي التحميل أكتر من مرة) */
  if (!keep && Object.keys(got).length) MANV.rows = {};
  Object.assign(MANV.rows, got);
}

async function loadProjectVersions() {
  MAN.byFile = {}; MAN.fileDate = {};
  const need = new Set((D.projects || []).filter((p) => p.app_id).map((p) => p.app_id));
  if (!need.size) return;
  const rows = (D.files || []).filter((f) => need.has(f.program_id));
  await Promise.all(rows.map(async (f) => {
    const u = fileManUrl(f.href);
    if (!u) { MAN.byFile[f.id] = null; return; }
    try {
      const r = await tfetch(u + '?cb=' + Date.now(), { cache: 'no-store' }, 4000);
      MAN.byFile[f.id] = (r && r.ok) ? await r.json() : null;
      if (MAN.byFile[f.id]) SNAP.manRaw[String(u).split('?')[0]] = MAN.byFile[f.id];
    } catch (e) { MAN.byFile[f.id] = null; }
    if (!MAN.byFile[f.id]) MAN.byFile[f.id] = await snapMan(u);
    try {
      const h = await tfetch(String(f.href).split('?')[0], { method: 'HEAD', cache: 'no-store' }, 4000);
      const lm = h ? h.headers.get('last-modified') : null;
      MAN.fileDate[f.id] = lm ? new Date(lm) : null;
    } catch (e) { MAN.fileDate[f.id] = null; }
    if (!MAN.fileDate[f.id] && SNAP.fileDate[f.id]) MAN.fileDate[f.id] = new Date(SNAP.fileDate[f.id]);
  }));
}

function fmtVerDate(d) {
  if (!d || isNaN(d.getTime())) return '';
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).formatToParts(d);
  const g = (t) => (p.find((x) => x.type === t) || { value: '' }).value;
  const day = parseInt(g('day'), 10);
  const mon = parseInt(g('month'), 10) - 1;
  const hr = parseInt(g('hour'), 10);
  const mi = String(g('minute') || '').padStart(2, '0');
  const ap = /p/i.test(g('dayPeriod') || '') ? 'م' : 'ص';
  if (isNaN(day) || isNaN(mon) || isNaN(hr) || mon < 0) return '';
  return `${ar(day)} ${MONTHS[mon]} ${ar(hr)}:${ar(mi)} ${ap}`;
}

// صفوف الإصدار للمشروع: أندرويد من المانيفست، وويندوز من صف الملف.
function projVer(p) {
  if (!p || !p.app_id) return null;
  const rows = (D.files || []).filter((f) => f.program_id === p.app_id);
  const ands = rows.filter((f) => /أندرويد/.test(String(f.platform || '')));
  // ممكن يكون فيه أكتر من صف أندرويد (لينك مباشر ولينك قصير)، فبنختار اللي ليه مانيفست فعلي
  const and = ands.find((f) => MAN.byFile[f.id]) || ands.find((f) => fileManUrl(f.href)) || ands[0] || null;
  const win = rows.find((f) => /ويندوز|كمبيوتر|متصفح|ويب/.test(String(f.platform || '')));
  if (!and && !win) return null;
  return { and: and || null, win: win || null, man: and ? (MAN.byFile[and.id] || null) : null, winVer: win ? latVer(String(win.ver || '').trim()) : '' };
}

function projVerLine(p) {
  const v = projVer(p);
  if (!v) return '';
  const out = [];
  if (v.and) {
    const vi = fileVerInfo(v.and);
    if (!vi.ver && !v.man) return '<span class="vermiss">مقدرتش أقرا ملف الإصدار دلوقتي</span>';
    const kb = (v.man && v.man.size) ? Math.round(Number(v.man.size) / 1024) : 0;
    const dt = fmtVerDate(MAN.fileDate[v.and.id]);
    out.push(`الأندرويد <b>${esc(vi.ver)}</b>${vi.code ? ' · vc' + esc(vi.code) : ''}${kb ? ' · ' + ar(kb) + ' كيلو' : ''}${dt ? ' · نزل ' + dt : ''}`);
  }
  const winV = v.win ? fileVerInfo(v.win).ver : '';
  if (winV) out.push(`الويندوز <b>${esc(winV)}</b>`);
  return out.join(' — ');
}

// مطابقة سجل برنامج بمانيفست: الأولوية لصاحب العميل، وإلا مطابقة اسم ملف الـAPK الفعلي من المانيفستات المحمّلة.
const normUrl = (u) => String(u || '').split('?')[0].replace(/\/+$/, '').toLowerCase();

function manFor(href, platform, cid) {
  if (cid && MAN.byClient[cid] && MAN.byClient[cid].man) return MAN.byClient[cid].man;
  const h = String(href || '').toLowerCase();
  if (!h) return null;
  const all = [MAN.owner, MAN.client]
    .concat(Object.keys(MAN.byClient || {}).map((k) => MAN.byClient[k].man))
    .concat(Object.keys(MAN.byClient || {}).map((k) => MAN.byClient[k].desk))
    .filter(Boolean);
  const hn = normUrl(href);
  for (const m of all) {
    const a = String(m.apk_url || m.url || '').split('?')[0].toLowerCase();
    const base = a.split('/').pop();
    const hb = String(href).split('?')[0].toLowerCase().split('/').pop();
    /* مطابقة باسم الملف بالظبط — قبل كده كان contains، فـ«stock-bundle.apk» كان بيطابق مانيفست «bundle.apk» */
    if (base && hb && base === hb) return m;
    // نسخة الكمبيوتر بتتحط على جذر موقع، فاسم الملف فاضي — بنقارن اللينك نفسه
    if (hn && normUrl(a) && normUrl(a) === hn) return m;
  }
  return null;
}

function manVersion(m) {
  if (!m) return '';
  // للعرض بس: أي لاحقة بعد شرطة في اسم الإصدار بتتشال (1.7.60-palmcity → 1.7.60)
  return String(m.versionName || m.ver || '').split('-')[0].trim();
}

function manCode(m) {
  if (!m) return '';
  const v = m.versionCode != null ? m.versionCode : m.apkvc;
  return v == null ? '' : String(v);
}

function manHref(m, fallback) {
  // لينك الصف نفسه (android_href) هو الأولوية؛ المانيفست fallback بس لما اللينك ناقص أو مش لينك كامل
  const fb = String(fallback || '');
  const manUrl = m && (m.apk_url || m.url) ? String(m.apk_url || m.url) : '';
  const raw = /^https?:\/\//i.test(fb) ? fb : (manUrl || fb);
  if (!raw) return raw;
  if (!/\.apk(\?|$)/i.test(raw)) return raw;
  if (/[?&]download=/.test(raw)) return raw;
  // download= بنضيفها لروابط التخزين بس (سوبابيز بترجع الملف inline)، وغير كده اللينك يفضل زي ما هو
  if (!/supabase\.co\/storage\//i.test(raw)) return raw;
  const name = (raw.split('?')[0].split('/').pop() || 'app.apk');
  return raw + (raw.indexOf('?') >= 0 ? '&' : '?') + 'download=' + encodeURIComponent(name);
}

function normShort(v) {
  const t = String(v || '').trim();
  if (!t) return '';
  return /^https?:\/\//i.test(t) ? t : (/^[a-z0-9.-]+\.[a-z]{2,}\//i.test(t) ? 'https://' + t : '');
}

// اللينك القصير الثابت لملف برنامج، ولو مفيش بيرجع اللينك المباشر
function shortFor(url) {
  const u = String(url || '').trim().split('?')[0];
  if (!u) return '';
  const hit = (D.files || []).find((f) => f.short_href && String(f.href || '').split('?')[0] === u);
  return hit ? normShort(hit.short_href) : '';
}

function fileRow(f) {
  const m = manFor(f.href, f.platform);
  const vi = fileVerInfo(f);
  const ver = vi.ver, code = vi.code, unsure = vi.unsure;
  const rawHref = normShort(f.short_href) || manHref(m, f.href);
  /* كسر الكاش: تخزين سوبابيز وكلاودفلير بيرجّعوا نسخة قديمة لنفس المسار،
     فكل لينك ملف بياخد ?v=<رقم البناء> (أو رقم الإصدار لو مفيش بناء) عشان اللي ينزل يبقى النسخة الصح. */
  const bust = String(code || ver || '')
    .replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)))
    .replace(/٫/g, '.').replace(/[^\d.]/g, '');
  const isFileLink = /\.apk(\?|$)/i.test(rawHref.split('?')[0]) || rawHref.indexOf('/app-dist/') >= 0;
  const href = (bust && isFileLink) ? rawHref + (rawHref.indexOf('?') >= 0 ? '&' : '?') + 'v=' + bust : rawHref;
  const isApk = /\.apk(\?|$)/i.test(href);
  const isDl = isApk || /[?&]download=/i.test(href);
  const icon = isDl ? '⬇️' : '↗️';
  const tgt = isDl ? '' : ' target="_blank" rel="noopener"';
  const small = (code || f.meta) ? `${code ? 'vc' + esc(code) + (f.meta ? ' · ' : '') : ''}${esc(f.meta || '')}` : '';
  const q = unsure ? ` <span class="verq" title="${esc(unsure)}">؟</span>` : '';
  return `<a class="dl" href="${esc(href)}"${tgt}>
    <span class="ic">${icon}</span>
    <span class="dl-tx"><b>${esc(f.platform)}${ver ? ' — الإصدار ' + esc(ver) + q : ''}</b><small>${small}</small></span>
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
  const tone = h.value ? toneOf(h.value) : 'info';
  const head = `<span class="dot t-${tone}">${DOT[tone]}</span><span class="row-n">${esc(latVer(h.label || h.ver || ''))}</span>${h.value ? pill(toneOf(h.value), h.value) : ''}`;
  return h.detail
    ? `<details class="row"><summary class="row-h">${head}<span class="chev">⌄</span></summary><p>${esc(h.detail)}</p></details>`
    : `<div class="row"><div class="row-h">${head}</div></div>`;
}

/* ---- مولّد كود التفعيل (خدمة الناشر على mr-apps) ---- */
const GEN_MAP = { battery: 'battery', panel: 'panel', hvac: 'hvac', loads: 'cable', attendance: 'attendance', stock: 'stock' };
const GEN_API = 'https://mr-apps.pages.dev/api/issue';
function genBox(pid) {
  const app = GEN_MAP[pid];
  if (!app) return '';
  return `<h2>🔑 مولّد كود التفعيل</h2>
  <div class="kv" style="padding:12px 14px">
    <p class="sub" style="margin:0 0 8px">اكتب كود الجهاز اللي البرنامج عرضه، والكود هيتولد على طول.</p>
    <input id="gen-${app}" placeholder="XXXX-XXXX" autocomplete="off" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #cfd6e6;font-family:inherit;direction:ltr;text-align:center;letter-spacing:1px">
    <button type="button" onclick="MR_GEN('${app}')" style="width:100%;margin-top:8px;padding:11px;border:0;border-radius:10px;background:#d9a62e;color:#141821;font-weight:800;font-family:inherit;cursor:pointer">اطلع الكود</button>
    <div id="genmsg-${app}" style="min-height:16px;font-size:12px;color:#b3261e;margin-top:6px"></div>
    <div id="genout-${app}"></div>
  </div>`;
}
window.MR_COPY = function (el) { try { navigator.clipboard.writeText(el.getAttribute('data-code')); el.textContent = 'اتنسخ ✓'; } catch (e) {} };
window.MR_GEN = async function (app) {
  const inp = document.getElementById('gen-' + app), msg = document.getElementById('genmsg-' + app), out = document.getElementById('genout-' + app);
  if (!inp || !out) return;
  const dev = String(inp.value || '').trim();
  out.innerHTML = ''; msg.textContent = '';
  if (!dev) { msg.textContent = 'اكتب كود الجهاز الأول'; return; }
  let tok = '';
  try { const s = await sb.auth.getSession(); tok = (s && s.data && s.data.session && s.data.session.access_token) || ''; } catch (e) {}
  if (!tok) { msg.textContent = 'الجلسة خلصت — اعمل دخول تاني'; return; }
  msg.textContent = '...';
  try {
    const r = await fetch(GEN_API, { method: 'POST', headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ app: app, dev: dev }) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { msg.textContent = 'الجلسة مش مقبولة — اعمل دخول تاني'; return; }
    if (r.status === 403) { msg.textContent = 'الخدمة مش متاحة للنطاق ده'; return; }
    if (!r.ok || !j.ok) { msg.textContent = 'مقدرتش أطلع الكود: ' + (j.error || r.status); return; }
    msg.textContent = '';
    out.innerHTML = '<div style="margin-top:8px;font-family:monospace;font-size:12.5px;word-break:break-all;background:#eef7ef;border:1px solid #b9e0c1;border-radius:10px;padding:10px;direction:ltr;text-align:start">' + j.code + '</div>' +
      '<button type="button" data-code="' + j.code + '" onclick="MR_COPY(this)" style="margin-top:6px;width:100%;padding:9px;border:1px solid #cfd6e6;border-radius:10px;background:#fff;font-family:inherit;cursor:pointer">انسخ الكود</button>';
  } catch (e) { msg.textContent = 'مشكلة في الاتصال: ' + (e.message || e); }
};

function viewReleases(id) {
  const p = programsById()[id];
  if (!p) return `<div class="empty">البرنامج مش موجود</div>${backBtn('#/apps')}`;
  const files = D.files.filter((f) => f.program_id === id);
  const hist = D.history.filter((h) => h.program_id === id);
  // الترتيب بعمود sort (الأحدث فوق) مش بمقارنة الأرقام — لأن ترقيم الإصدارات بيتغير (2.x ← 1.1)
  const ordered = hist.slice().sort((a, b) => {
    const sa = a.sort == null ? 999 : Number(a.sort);
    const sb = b.sort == null ? 999 : Number(b.sort);
    return sa - sb;
  });
  const visible = ordered.slice(0, 6);
  const archived = ordered.slice(6);

  return `${backBtn(`#/apps/${encodeURIComponent(id)}`, p.name)}
  <h1>${esc(p.name)}</h1>
  <h2>⬇️ الإصدار واللينكات</h2>
  ${MAN.err ? `<p class="sub">${esc(MAN.err)}</p>` : ''}
  ${files.length ? `<div class="btns">${files.map(fileRow).join('')}</div>` : `<div class="empty">مفيش ملفات مسجلة لسه</div>`}
  ${genBox(id)}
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
  const clients = D.clients.filter((c) => c.program_id === id);
  return `${backBtn(`#/apps/${encodeURIComponent(id)}`, p.name)}
  <h1>مشاريع العملاء</h1>
  <p class="sub">${esc(p.name)}</p>
  ${clients.length ? `<div class="folders">${clients.map((c) => `
    <a class="folder" href="#/apps/${encodeURIComponent(id)}/clients/${encodeURIComponent(c.id)}">
      <span class="ic">${esc(c.icon || '🏢')}</span>
      <span class="folder-tx"><b>${esc(c.name)}</b><small>${esc(cleanNotes(c.notes))}</small></span>
      <span class="chev">›</span></a>`).join('')}</div>`
    : `<div class="empty">مفيش عملاء لسه</div>`}`;
}

/* لينكات زيادة لعميل معيّن (زي نسخة الآيفون) — بتظهر في نفس قسم «لينك البرنامج» جنب الموبايل والكمبيوتر */
const CLIENT_EXTRA_LINKS = {
  'palm-city-stock': [
    { label: 'آيفون (ويب)', hint: 'نسخة تفتح من متصفح الآيفون — مش تطبيق أندرويد', href: 'https://palmcity-stock-iphone.pages.dev/' },
  ],
};

const CLIENT_SECTIONS = [
  ['link', '🔗', 'لينك البرنامج', 'لينك الموبايل ولينك الكمبيوتر'],
  ['server', '☁️', 'السيرفر', 'الرابط والحالة'],
  ['accounts', '🔑', 'الحسابات والنسخ الاحتياطي', 'الإيميل والدرايف'],
  ['sub', '📅', 'الاشتراك', 'التواريخ والحالة والأيام الباقية'],
  ['license', '📄', 'الترخيص والملاحظات', 'الصلاحية والملاحظات'],
  ['devices', '📲', 'الأجهزة والترخيص', 'حد الأجهزة واللي مفعّل'],
  ['admin', '👤', 'حساب الأدمن', 'اليوزرنيم والباسورد اللي العميل بيدخل بيهم'],
  ['log', '📜', 'سجل العمليات', 'كل عملية اتعملت من الصفحة دي'],
];

// رقم نسخة الكمبيوتر/المتصفح بيتقرا من صف الملفات نفسه (hub_program_files) — مش من عمود مكتوب باليد
function deskVer(p) {
  const pid = p && (p.app_id || p.id);
  const rows = (D.files || []).filter((f) => f.program_id === pid);
  const d = rows.find((f) => /متصفح/.test(String(f.platform || '')))
    || rows.find((f) => /ويندوز|كمبيوتر|متصفح|ويب/.test(String(f.platform || '')))
    || rows.find((f) => /ويب/.test(String(f.platform || '')))
    || rows.find((f) => /كمبيوتر/.test(String(f.platform || '')));
  return d ? fileVerInfo(d).ver : '';
}

function projVerShort(p) {
  const v = projVer(p);
  if (!v) return '';
  const and = v.and ? fileVerInfo(v.and).ver : '';
  const winV = v.win ? fileVerInfo(v.win).ver : '';
  if (and && winV && and !== winV) return `الإصدار ${and} — الويندوز ${winV}`;
  const one = and || winV;
  return one ? `الإصدار ${one}` : '';
}

function viewClient(appId, cid) {
  const p = programsById()[appId];
  const c = clientsById()[cid];
  if (!p || !c) return `<div class="empty">العميل مش موجود</div>${backBtn('#/apps')}`;
  const fromAll = LAST_PATH === '#/clients';
  const cm = MAN.byClient[c.id] || {};
  let v = cm.man ? latVer(manVersion(cm.man)) : '';
  let vc = cm.man ? manCode(cm.man) : '';
  const apC = appupFor({ program_id: p.app_id || p.id });
  if (apC && apC.known) { v = apC.ver; if (apC.code) vc = apC.code; }
  // نسخة الكمبيوتر بتظهر بس لو العميل ده فعلًا بيستخدم نفس صفحة الديسك
  const deskRow = (D.files || []).filter((f) => f.program_id === (p.app_id || p.id) && /متصفح|ويندوز|ويب|كمبيوتر/.test(String(f.platform || '')))[0];
  const hostOf = (u) => { try { return new URL(String(u || '')).host; } catch (e) { return ''; } };
  const dv = (deskRow && hostOf(c.web_href) && hostOf(c.web_href) === hostOf(deskRow.href)) ? latVer(String(deskRow.ver || '').trim()) : '';
  const vt = v ? `الموبايل ${esc(v)}${vc ? ' · vc' + esc(vc) : ''}${dv ? ` — الكمبيوتر ${esc(dv)}` : ''}` : (dv ? `الكمبيوتر ${esc(dv)}` : 'مش قادر أقرا ملف الإصدار دلوقتي');
  return `${backBtn(fromAll ? '#/clients' : `#/apps/${encodeURIComponent(appId)}/clients`, fromAll ? 'العملاء والسيرفرات' : 'مشاريع العملاء')}
  <h1>${esc(c.icon || '🏢')} ${esc(c.name)}</h1>
  <p class="sub">${esc(p.name)}</p>
  <div class="folders">
    ${CLIENT_SECTIONS.map(([k, ic, t, s]) => folder(`#/apps/${encodeURIComponent(appId)}/clients/${encodeURIComponent(cid)}/${k}`, ic, t, s)).join('')}
  </div>
  <div class="folder foldrow" style="margin-top:10px"><span class="ic">🏷️</span><span class="folder-tx"><b>الإصدار الحالي</b><small>${vt}</small></span></div>`;
}

function fullLink(v) {
  const t = String(v || '').trim();
  return /^https?:\/\//i.test(t) ? t : '';
}

function linkRow(label, hint, href, shown) {
  const st = 'display:block;font-weight:400;color:var(--ink2);font-size:11px;margin-top:2px';
  const val = String(shown || href || '');
  if (!href) {
    return `<div class="kv-i"><span>${esc(label)}<small style="${st}">${esc(hint)}</small></span><b>مش متاح</b></div>`;
  }
  // الصف كله لينك (مساحة دوس كبيرة على الموبايل) + زرار نسخ منفصل تحته
  return `<div class="kv-i" style="padding:0;gap:0;overflow:hidden">
    <a href="${esc(href)}" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;gap:10px;padding:12px 14px;text-decoration:none;color:inherit">
      <span style="flex:1;min-width:0;display:block">
        <b style="display:block;font-size:14px;font-weight:600">${esc(label)}</b>
        <small style="${st}">${esc(hint)}</small>
        <span style="display:block;margin-top:6px;font-size:11.5px;color:#1f5f8b;word-break:break-all;direction:ltr;text-align:start">${esc(val)}</span>
      </span>
      <span style="font-size:20px;color:var(--ink2);flex:none">›</span>
    </a>
    <button class="copybtn" type="button" data-copy="${esc(val)}" style="margin:0 14px 12px;padding:7px 12px;font-size:11.5px;border-radius:8px;border:1px solid #d9d3c6;background:#fff;font-family:inherit;cursor:pointer">نسخ اللينك</button>
  </div>`;
}

// مفيش أرقام إصدار مكتوبة باليد في أي نص — بتتشال من الملاحظات وقت العرض
function cleanNotes(v) {
  return String(v || '')
    .replace(/\(?\s*vc\s*\d+\s*\)?/gi, ' ')
    .replace(/\b\d+(\.\d+){1,3}\b/g, ' ')
    .replace(/نسخة\s*:?\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([،,.])/g, '$1')
    .trim();
}

function kvRow(label, value) {
  return `<div class="kv-i"><span>${esc(label)}</span><b>${value ? esc(value) : 'مش محدد'}</b></div>`;
}

/* ============ الأجهزة والترخيص ============ */
function fmtWhen(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (isNaN(d.getTime())) return String(v);
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d);
  const g = (t) => (p.find((x) => x.type === t) || { value: '0' }).value;
  return `${ar(parseInt(g('day'), 10))} ${MONTHS[parseInt(g('month'), 10) - 1]}، ${ar(parseInt(g('hour'), 10) % 24)}:${ar(g('minute'))}`;
}

async function clientRpc(c, name, body) {
  const adm = ADMIN_ACTIONS[name];
  if (adm && !c.control_key) return hubAdmin(c, adm[0], adm[1](body || {}));
  const base = String(c.server_url || '').trim().replace(/\/+$/, '');
  if (!base) throw new Error('مفيش رابط سيرفر مسجل للعميل');
  const key = c.anon_key;
  const res = await fetch(`${base}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify(body || {}),
  });
  const txt = await res.text();
  let data = null;
  try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
  if (!res.ok) {
    const m = (data && (data.message || data.hint || data.details || data.error)) || `خطأ ${res.status}`;
    throw new Error(String(m));
  }
  if (data && typeof data === 'object') {
    const first = Array.isArray(data) ? (data[0] || null) : data;
    if (first && first.ok === false) { const er = new Error(String(first.error || first.err || first.message || 'bad_key')); er.payload = first; throw er; }
  }
  return data;
}


// ——— إدارة العميل من غير ما مفتاح التحكم يعدي على المتصفح ———
// المفتاح متخزن على سيرفر العميل، والصفحة بتنادي دالة إدارة هناك بالتوكن بتاعها.
// التحقق من التوكن بيحصل على سيرفر المشروع، والدالة بترجّع nonce عشوائي صالح ٩٠ ثانية ويستخدم مرة واحدة.
const ADMIN_ACTIONS = {
  app_license_state: ['license_state', () => ({})],
  app_client_license_list: ['license_list', () => ({})],
  app_client_accounts_list: ['accounts_list', () => ({})],
  app_client_limit_get: ['devices_list', () => ({})],
  app_client_limit_set: ['limit_set', (b) => ({ limit: b.p_limit })],
  app_client_act_issue: ['device_issue', (b) => ({ device: b.p_device, restore: b.p_restore, name: b.p_name })],
  app_act_issue_admin: ['device_issue', (b) => ({ device: b.p_device, restore: b.p_restore, name: b.p_name })],
  app_act_verify: ['device_verify', (b) => ({ device: b.p_device, code: b.p_code })],
  app_act_set_name: ['device_name', (b) => ({ device: b.p_device, name: b.p_name })],
  app_client_revoke: ['device_revoke', (b) => ({ device: b.p_device, revoke: b.p_revoke })],
  app_client_device_delete: ['device_purge', (b) => ({ device: b.p_device })],
  app_client_account_save: ['account_save', (b) => b],
  app_client_account_delete: ['account_delete', (b) => b],
  app_client_admin_set: ['admin_set', (b) => b],
  app_client_license_set: ['license_set', (b) => b],
  app_client_expires_set: ['expires_set', (b) => b],
  app_client_extend_days: ['extend_days', (b) => ({ days: b.p_days, note: b.p_note })],
  app_client_log_list: ['log', () => ({})],
};

async function hubAdmin(c, action, args) {
  const base = String(c.server_url || '').trim().replace(/\/+$/, '');
  const key = c.anon_key;
  if (!base || !key) throw new Error('no_server');
  const call = async (fn, body) => {
    const res = await fetch(`${base}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify(body || {}),
    });
    const txt = await res.text();
    let d = null;
    try { d = txt ? JSON.parse(txt) : null; } catch (e) { d = txt; }
    if (!res.ok) throw new Error(String((d && (d.message || d.hint || d.error)) || ('خطأ ' + res.status)));
    return d;
  };
  const ss = await sb.auth.getSession();
  const tok = ss && ss.data && ss.data.session ? ss.data.session.access_token : '';
  if (!tok) throw new Error('no-session');
  const b = await call('hub_admin_begin', { p_jwt: tok });
  if (!b || b.ok === false || !b.nonce) throw new Error(String((b && b.error) || 'no_nonce'));
  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 350));
    const r = await call('hub_admin_call', { p_nonce: b.nonce, p_client: c.id, p_action: action, p_args: args || {} });
    if (r && r.pending) continue;
    if (r && r.ok === false) { const e = new Error(String(r.error || 'failed')); e.payload = r; throw e; }
    return r;
  }
  throw new Error('auth_slow');
}

const devField = (x, names) => {
  for (const n of names) { if (x && x[n] != null) return x[n]; }
  return null;
};
const devList = (d) => {
  if (!d) return [];
  if (Array.isArray(d)) return Array.isArray(d[0]) ? d[0] : d;
  for (const k of ['devices', 'items', 'rows', 'data']) if (Array.isArray(d[k])) return d[k];
  return [];
};
const devRevoked = (x) => {
  const v = devField(x, ['revoked', 'is_revoked', 'p_revoke']);
  if (v != null) return v === true || v === 1 || v === 'true' || v === 't';
  const s = String(devField(x, ['status', 'state']) || '');
  return /revok|ملغ|block|disabled/i.test(s);
};

async function saveClientKeys(cid, patch) {
  if (SNAPMODE) throw new Error(SNAP_MSG);
  const { error } = await sb.from('hub_clients').update(patch).eq('id', cid);
  if (error) throw new Error(snapErr(error.message) || error.message);
  const { data } = await sb.from('hub_clients').select('*').eq('id', cid).single();
  if (data) { const i = D.clients.findIndex((x) => x.id === cid); if (i >= 0) D.clients[i] = data; }
}

function renderLink(box, appId, cid, note, bad) {
  const c = clientsById()[cid] || {};
  // في وضع النسخة المحفوظة المفاتيح بتتشال من الداتا، فالحالة «مش مربوط» مش حقيقية — بنقول للمستخدم يدخل.
  if (SNAPMODE) {
    box.innerHTML = `
    <div class="kv">${kvRow('حالة الربط', 'محتاج دخول')}</div>
    <h2>ربط الترخيص</h2>
    <p class="sub">الصفحة دي مفتوحة من نسخة محفوظة، والمفاتيح مش بتتحفظ في النسخة المحفوظة. اعمل دخول الأول عشان تشوف حالة الربط الحقيقية وتصدر أكواد التفعيل.</p>
    <div style="height:12px"></div>
    <button class="btn" id="lk-login" type="button">دخول</button>
    <div id="lk-msg"></div>`;
    const lb = box.querySelector('#lk-login');
    if (lb) lb.onclick = () => { FORCE_LOGIN = true; render(); };
    return;
  }
  const hasAnon = !!(c.anon_key && String(c.anon_key).trim());
  const hasCk = !!(c.control_key && String(c.control_key).trim());
  const linkState = bad ? 'المفتاح مش مقبول' : ((hasCk && hasAnon && c.server_url) ? 'مربوط' : 'مش مربوط');
  box.innerHTML = `
    <div class="kv">${kvRow('حالة الربط', linkState)}</div>
    <h2>ربط الترخيص</h2>
    <p class="sub">${hasAnon ? 'مفتاح المشروع العام متسجل خلاص. الصق مفتاح التحكم بس.' : 'الصق المفتاحين مرة واحدة. بعد الربط مش هيظهروا تاني في الصفحة.'}</p>
    ${note ? `<div class="err">${esc(note)}</div>` : ''}
    <label class="lbl" for="lk-control">مفتاح التحكم</label>
    <input id="lk-control" type="password" autocomplete="off" spellcheck="false">
    ${hasAnon ? '' : `<label class="lbl" for="lk-anon">مفتاح المشروع العام (anon key)</label>
    <input id="lk-anon" type="password" autocomplete="off" spellcheck="false">`}
    <div style="height:12px"></div>
    <button class="btn" id="lk-save" type="button">ربط</button>
    <div id="lk-msg"></div>`;
  const btn = box.querySelector('#lk-save');
  const msg = box.querySelector('#lk-msg');
  if (!btn) return;
  btn.onclick = async () => {
    const k = (box.querySelector('#lk-control').value || '').trim();
    const anonEl = box.querySelector('#lk-anon');
    const a = anonEl ? (anonEl.value || '').trim() : '';
    if (!k || (!hasAnon && !a)) { msg.innerHTML = `<div class="err">${hasAnon ? 'لازم مفتاح التحكم' : 'لازم المفتاحين الاتنين'}</div>`; return; }
    btn.disabled = true; btn.textContent = 'بيربط…';
    try {
      await saveClientKeys(cid, hasAnon ? { control_key: k } : { control_key: k, anon_key: a });
      box.querySelector('#lk-control').value = '';
      if (anonEl) anonEl.value = '';
      await loadDevices(box, appId, cid);
    } catch (e) {
      msg.innerHTML = `<div class="err">الربط مامشيش: ${esc(safeErr(e))}</div>`;
      btn.disabled = false; btn.textContent = 'ربط';
    }
  };
}

function deriveRef(c) {
  if (c.ref && String(c.ref).trim()) return String(c.ref).trim();
  const m = String(c.server_url || '').match(/^https?:\/\/([a-z0-9]+)\./i);
  return m ? m[1] : '';
}

function licStatusLabel(row) {
  const days = row && row.days_left != null ? Number(row.days_left) : null;
  const state = String((row && row.state) || '').toLowerCase();
  const st = String((row && row.status) || '').toLowerCase();
  if (state === 'expired' || (days != null && !isNaN(days) && days < 0)) return 'منتهي';
  if (st === 'active') return 'نشط';
  if (st === 'suspended') return 'موقوف';
  return row && row.status ? String(row.status) : 'نشط';
}

function licDaysText(row) {
  const days = row && row.days_left != null ? Number(row.days_left) : null;
  if (days == null || isNaN(days)) return 'مش محدد';
  if (days < 0) return `متأخر ${ar(Math.abs(days))} يوم`;
  if (days === 0) return 'بينتهي النهارده';
  return `${ar(days)} يوم باقي`;
}

async function loadAccounts(box, appId, cid) {
  const c = clientsById()[cid];
  if (!c) { box.innerHTML = '<div class="empty">العميل مش موجود</div>'; return; }
  if (!c.control_key && !c.anon_key) {
    box.innerHTML = '<div class="empty">الحسابات بتظهر بعد ربط مفتاح التحكم من قسم «الأجهزة والترخيص».</div>';
    return;
  }
  // دوال الحسابات بتختلف من برنامج لبرنامج: العميل بيحدد البادئة على السيرفر (aida_hub_ مثلًا)
  const AP = c.accounts_fn_prefix || 'app_client_';
  let rows = [];
  try {
    const data = await clientRpc(c, `${AP}accounts_list`, { p_token: c.control_key });
    rows = data && Array.isArray(data.rows) ? data.rows : [];
  } catch (e) {
    box.innerHTML = `<div class="err">مقدرتش أقرا حسابات البرنامج: ${esc(safeErr(e))}</div>`;
    return;
  }
  // أعمدة آمنة بس: مفيش باسورد ولا هاش
  const isOwner = (r) => r.is_owner === true || String(r.role || '').toLowerCase() === 'owner';
  const stInfo = (r) => {
    const v = String(r.status || '').toLowerCase().trim();
    if (!v) return { txt: '', tone: '' };
    if (/active|enabled|^ok$/.test(v)) return { txt: 'نشط', tone: 't-ok' };
    if (/suspended|disabled|inactive|blocked/.test(v)) return { txt: 'موقوف', tone: 't-warn' };
    if (/deleted|removed|archived/.test(v)) return { txt: 'محذوف', tone: '' };
    if (/pending|invited|waiting/.test(v)) return { txt: 'بانتظار التفعيل', tone: 't-info' };
    if (/expired/.test(v)) return { txt: 'منتهي', tone: 't-bad' };
    return { txt: 'غير معروف', tone: '' };
  };
  const live = rows.filter((r) => !/deleted|removed|محذوف/i.test(String((r && r.status) || '')));
  const sorted = live.slice().sort((a, b) => (isOwner(b) ? 1 : 0) - (isOwner(a) ? 1 : 0) || String(a.username || '').localeCompare(String(b.username || '')));
  const list = sorted.map((r) => {
    const si = stInfo(r);
    const st = si.txt;
    const tone = si.tone;
    const last = r.last_login_at ? String(r.last_login_at).slice(0, 10) : '';
    const un = String(r.username || '—');
    return `<div class="row" data-acc="${esc(un)}">
      <div class="row-h"><span class="dot ${tone}">•</span><span class="row-n">${esc(un)}</span>${st ? `<span class="pill ${tone}">${esc(st)}</span>` : ''}</div>
      <p class="solo">${esc(isOwner(r) ? 'مالك' : 'مستخدم')}${r.name ? ' — ' + esc(r.name) : ''}${r.role && !isOwner(r) ? ' · ' + esc(String(r.role)) : ''}${last ? `<br><small>آخر دخول: ${esc(last)}</small>` : ''}</p>
      <div class="row-h" style="padding:0 12px 12px;gap:10px;flex-wrap:wrap">
        <button class="btn-ghost" type="button" data-acc-edit="${esc(un)}">تعديل</button>
        <button class="btn-ghost" type="button" data-acc-del="${esc(un)}">مسح</button>
      </div>
    </div>`;
  }).join('');
  const addCard = `<div class="addacc">
    <h3>➕ إضافة حساب</h3>
    <label class="lbl" for="acc-new-user">اليوزرنيم (٣ حروف على الأقل)</label>
    <input id="acc-new-user" type="text" autocomplete="off" spellcheck="false" dir="ltr" placeholder="username">
    <label class="lbl" for="acc-new-name">الاسم الظاهر (اختياري)</label>
    <input id="acc-new-name" type="text" autocomplete="off" placeholder="مثال: م. سامي">
    <label class="lbl" for="acc-new-role">الدور</label>
    <select id="acc-new-role"><option value="user">مستخدم</option><option value="owner">مالك</option></select>
    <label class="lbl" for="acc-new-pass">كلمة السر (٦ حروف على الأقل)</label>
    <div class="pw-wrap"><input id="acc-new-pass" type="password" autocomplete="new-password" placeholder="كلمة السر"><button class="pw-eye" type="button" data-pw-eye aria-label="إظهار كلمة السر">👁️</button></div>
    <button class="btn" id="acc-new-go" type="button">إضافة الحساب</button>
    <div id="acc-new-msg"></div>
  </div>`;
  box.innerHTML = addCard + (list
    ? `<div class="rows">${list}</div><div id="acc-edit"></div><div id="acc-msg"></div>`
    : '<div class="empty">مفيش حسابات مسجلة على سيرفر العميل</div>');

  const msg = box.querySelector('#acc-msg');
  const addMsg = box.querySelector('#acc-new-msg');
  const addGo = box.querySelector('#acc-new-go');
  if (addGo) addGo.onclick = async () => {
    const u = String((box.querySelector('#acc-new-user') || {}).value || '').trim();
    const nm = String((box.querySelector('#acc-new-name') || {}).value || '').trim();
    const ro = String((box.querySelector('#acc-new-role') || {}).value || 'user');
    const pw = String((box.querySelector('#acc-new-pass') || {}).value || '');
    const say2 = (h) => { if (addMsg) addMsg.innerHTML = h; };
    if (u.length < 3) { say2('<div class="err">اليوزرنيم ٣ حروف على الأقل</div>'); return; }
    if (pw.length < 6) { say2('<div class="err">كلمة السر ٦ حروف على الأقل</div>'); return; }
    addGo.disabled = true; addGo.textContent = 'بيضيف…'; say2('');
    try {
      const r = await clientRpc(c, `${AP}account_create`, { p_app: appKeyAcc, p_key: c.control_key, p_username: u, p_name: nm, p_role: ro, p_password: pw });
      const rr = Array.isArray(r) ? (r[0] || {}) : (r || {});
      if (rr.ok === false) {
        const map = { bad_key: 'المفتاح مش مقبول', bad_username: 'اليوزرنيم قصير', bad_password: 'كلمة السر قصيرة', exists: 'اليوزرنيم موجود بالفعل' };
        throw new Error(map[rr.error] || rr.error || 'السيرفر رفض الإضافة');
      }
      await loadAccounts(box, appId, cid);
      return;
    } catch (e) {
      say2(`<div class="err">الإضافة مامشيتش: ${esc(safeErr(e))}</div>`);
      addGo.disabled = false; addGo.textContent = 'إضافة الحساب';
    }
  };
  const panel = box.querySelector('#acc-edit');
  const appKeyAcc = c.app_key || 'fingerprint';
  const stToAr = (v) => {
    const x = String(v || '').toLowerCase();
    if (/deleted|removed/.test(x)) return 'محذوف';
    if (/suspended|disabled|inactive|blocked/.test(x)) return 'موقوف';
    return 'نشط';
  };
  const arToSt = (v) => (v === 'محذوف' ? 'deleted' : v === 'موقوف' ? 'suspended' : 'active');
  const findRow = (un) => rows.find((r) => String(r.username || '').toLowerCase() === String(un || '').toLowerCase()) || {};

  box.querySelectorAll('[data-acc-edit]').forEach((b) => {
    b.onclick = (ev) => {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      const un = b.getAttribute('data-acc-edit');
      const r = findRow(un);
      const rowEl = b.closest('.row');
      const tgt = rowEl || panel;
      if (!tgt) return;
      tgt.innerHTML = `
        <h2>تعديل حساب ${esc(un)}</h2>
        <label class="lbl" for="acc-name">الاسم</label>
        <input id="acc-name" type="text" value="${esc(String(r.name || ''))}" placeholder="اسم صاحب الحساب">
        <label class="lbl" for="acc-role">الدور</label>
        <input id="acc-role" type="text" dir="ltr" value="${esc(String(r.role || ''))}" placeholder="admin / user">
        <label class="lbl" for="acc-status">الحالة</label>
        <div class="dev-form">
          <select id="acc-status" style="flex:1;min-height:48px;border-radius:12px;border:1px solid var(--hair);padding:0 14px;font:inherit">
            <option>نشط</option><option>موقوف</option><option>محذوف</option>
          </select>
        </div>
        <label class="lbl" for="acc-pass">كلمة سر جديدة (سيبه فاضي لو مش عايز تغيّرها)</label>
        <input id="acc-pass" type="password" autocomplete="new-password" dir="ltr" placeholder="••••••••">
        <div class="dev-form" style="margin-top:14px">
          <button class="btn" id="acc-save" type="button">حفظ التعديل</button>
          <button class="btn-ghost" id="acc-cancel" type="button">إلغاء</button>
        </div>
        <div id="acc-pmsg"></div>`;
      const sel = tgt.querySelector('#acc-status');
      if (sel) sel.value = stToAr(r.status);
      const cancel = tgt.querySelector('#acc-cancel');
      if (cancel) cancel.onclick = () => { panel.innerHTML = ''; };
      const save = tgt.querySelector('#acc-save');
      if (save) save.onclick = async () => {
        const nm = String((tgt.querySelector('#acc-name') || {}).value || '').trim();
        const ro = String((tgt.querySelector('#acc-role') || {}).value || '').trim();
        const sv = arToSt(sel ? sel.value : 'نشط');
        const pw = String((tgt.querySelector('#acc-pass') || {}).value || '');
        const pm = tgt.querySelector('#acc-pmsg');
        save.disabled = true; save.textContent = 'بيحفظ…';
        try {
          const body = { p_app: appKeyAcc, p_key: c.control_key, p_username: un, p_name: nm, p_role: ro, p_status: sv };
          if (pw) body.p_password = pw;
          const res = await clientRpc(c, `${AP}account_save`, body);
          const root2 = Array.isArray(res) ? (res[0] || {}) : (res || {});
          if (root2 && root2.ok === false) throw new Error(root2.error || 'save');
          await loadAccounts(box, appId, cid);
        } catch (e) {
          pm.innerHTML = `<div class="err">الحفظ مامشيش: ${esc(safeErr(e))}</div>`;
          save.disabled = false; save.textContent = 'حفظ التعديل';
        }
      };
      const firstF = tgt.querySelector('#acc-name');
      if (firstF) { try { firstF.focus({ preventScroll: true }); } catch (e) { firstF.focus(); } }
      if (rowEl) { try { rowEl.scrollIntoView({ block: 'center' }); } catch (e) { rowEl.scrollIntoView(); } }
    };
  });

  box.querySelectorAll('[data-acc-del]').forEach((b) => {
    b.onclick = async (ev) => {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      const un = b.getAttribute('data-acc-del');
      if (b.getAttribute('data-armed') !== '1') {
        b.setAttribute('data-armed', '1');
        b.textContent = 'متأكد؟ امسح';
        setTimeout(() => { if (b.getAttribute('data-armed') === '1') { b.removeAttribute('data-armed'); b.textContent = 'مسح'; } }, 4000);
        return;
      }
      b.disabled = true; b.textContent = 'بيمسح…';
      try {
        const res = await clientRpc(c, `${AP}account_delete`, { p_app: appKeyAcc, p_key: c.control_key, p_username: un });
        const root2 = Array.isArray(res) ? (res[0] || {}) : (res || {});
        if (root2 && root2.ok === false) {
          const er = String(root2.error || '');
          if (er === 'last_admin') throw new Error('مش مسموح تمسح آخر admin فعّال — لازم يفضل أدمن واحد على الأقل.');
          throw new Error(er);
        }
        await loadAccounts(box, appId, cid);
      } catch (e) {
        if (msg) msg.innerHTML = `<div class="err">المسح مامشيش: ${esc(safeErr(e))}</div>`;
        b.disabled = false; b.textContent = 'مسح'; b.removeAttribute('data-armed');
      }
    };
  });
}

async function loadAdmin(box, appId, cid, flash) {
  const c = clientsById()[cid];
  if (!c) { box.innerHTML = '<div class="empty">العميل مش موجود</div>'; return; }
  if ((!c.control_key && !c.anon_key) || !c.server_url) {
    box.innerHTML = '<div class="empty">الفورم ده بيشتغل بعد ربط مفتاح التحكم من قسم «الأجهزة والترخيص».</div>';
    return;
  }
  let admin = null; let loadErr = '';
  try {
    const data = await clientRpc(c, `${AP}accounts_list`, { p_token: c.control_key });
    const rows = data && Array.isArray(data.rows) ? data.rows : (Array.isArray(data) ? data : []);
    admin = rows.find((r) => r && (r.is_owner === true || String(r.role || '').toLowerCase() === 'admin')) || null;
  } catch (e) { loadErr = String((e && e.message) || e); }
  const cur = admin ? String(admin.username || '') : '';
  box.innerHTML = `
    ${flash ? `<div class="pill t-ok" style="display:block;text-align:center;margin-bottom:12px">${esc(flash)}</div>` : ''}
    <div class="kv">${kvRow('اليوزرنيم الحالي', cur || (loadErr ? 'مقدرتش أقراه دلوقتي' : 'مفيش حساب أدمن مسجل'))}</div>
    <p class="solo"><b>ده الحساب اللي العميل بيدخل بيه على برنامجه.</b> الحفظ هنا بيغيّر بيانات الدخول الحقيقية على سيرفر العميل، مش إعداد محلي على الصفحة.</p>
    <label class="lbl" for="adm-user">اليوزرنيم</label>
    <input id="adm-user" type="text" dir="ltr" autocomplete="off" spellcheck="false" placeholder="${esc(cur || 'admin')}">
    <p class="solo">حروف إنجليزي صغيرة وأرقام ونقطة أو شرطة أو underscore، ٣ حروف على الأقل، بدون مسافات وبدون حروف كبيرة.</p>
    <label class="lbl" for="adm-pass">الباسورد الأولي</label>
    <input id="adm-pass" type="password" dir="ltr" autocomplete="new-password" spellcheck="false" placeholder="••••••••">
    <p class="solo">٨ حروف على الأقل. الباسورد مش بيتخزن على الصفحة ولا في أي ملف — بيروح لسيرفر العميل على طول، والعميل بيتطلب منه يغيّره أول دخول.</p>
    <button class="btn" id="adm-go" type="button">حفظ على سيرفر العميل</button>
    <div id="adm-msg"></div>`;
  const msg = box.querySelector('#adm-msg');
  const go = box.querySelector('#adm-go');
  if (!go) return;
  const say = (h) => { if (msg) msg.innerHTML = h; };
  go.onclick = async () => {
    const uEl = box.querySelector('#adm-user'); const pEl = box.querySelector('#adm-pass');
    const u = String((uEl && uEl.value) || '').trim();
    const pw = String((pEl && pEl.value) || '');
    const AP = c.accounts_fn_prefix || 'app_client_';
    if (!/^[a-z0-9._-]{3,32}$/.test(u)) { say('<div class="err">اليوزرنيم لازم حروف إنجليزي صغيرة وأرقام ونقطة/شرطة/underscore، ٣ على الأقل، ومفيش مسافات ولا حروف كبيرة.</div>'); return; }
    if (pw.length < 8) { say('<div class="err">الباسورد لازم ٨ حروف على الأقل.</div>'); return; }
    go.disabled = true; go.textContent = 'بيحفظ…'; say('');
    try {
      const res = await clientRpc(c, `${AP}admin_set`, { p_app: c.app_key, p_key: c.control_key, p_username: u, p_password: pw });
      const r = Array.isArray(res) ? (res[0] || {}) : (res || {});
      if (r && r.ok === false) throw new Error(String(r.error || 'السيرفر رفض الحفظ'));
      if (pEl) pEl.value = '';
      await loadAdmin(box, appId, cid, `تم التحديث — اليوزرنيم ${String(r.username || u)}`);
      return;
    } catch (e) {
      say(`<div class="err">الحفظ مامشيش: ${esc(safeErr(e))}</div>`);
      go.disabled = false; go.textContent = 'حفظ على سيرفر العميل';
    }
  };
}

async function loadSubscription(box, appId, cid, flash) {
  const c = clientsById()[cid];
  if (!c) { box.innerHTML = '<div class="empty">العميل مش موجود</div>'; return; }
  if (!c.control_key && !c.anon_key) {
    box.innerHTML = '<div class="empty">الاشتراك بيظهر بعد ربط مفتاح التحكم من قسم «الأجهزة والترخيص».</div>';
    return;
  }
  let st = null;
  try {
    st = await clientRpc(c, 'app_license_state', { p_token: c.control_key });
  } catch (e) {
    box.innerHTML = `<div class="err">مقدرتش أقرا الترخيص من سيرفر العميل: ${esc(licErrMsg(e))}</div>`;
    return;
  }
  let r = {};
  try {
    const data = await clientRpc(c, 'app_client_license_list', { p_token: c.control_key });
    r = data && Array.isArray(data.rows) && data.rows[0] ? data.rows[0] : {};
  } catch (e) { r = {}; }
  const stObj = st || {};
  const exp = stObj.expires_at ? String(stObj.expires_at).slice(0, 10) : '';
  const maxdev = stObj.max_devices != null ? String(stObj.max_devices) : '';
  const stt = String(stObj.status || 'active').toLowerCase() === 'suspended' ? 'suspended' : 'active';
  const days = stObj.days_left != null ? stObj.days_left : null;
  const expired = stObj.expired === true;
  const trial = stObj.is_trial === true;
  const soon = !!exp && !expired && days != null && days >= 0 && days <= 3;
  const stateLabel = expired ? 'منتهي' : (stt === 'suspended' ? 'موقوف' : (trial ? 'تجربة شغالة' : 'نشط'));
  const ref = r.ref || deriveRef(c);
  box.innerHTML = `
    ${flash ? `<div class="pill t-ok" style="display:block;text-align:center;margin-bottom:12px">${esc(flash)}</div>` : ''}
    ${expired ? '<div class="err">الترخيص منتهي على سيرفر العميل — البرنامج بيقف عند التاريخ ده.</div>' : ''}
    ${soon ? `<div class="pill t-warn" style="display:block;text-align:center;margin-bottom:12px">⏰ الاشتراك بيخلص بعد ${ar(days)} ${days === 1 ? 'يوم' : 'أيام'} — ${esc(exp)}</div>` : ''}
    <div class="kv">
      ${kvRow('الشركة', r.company || c.name)}
      ${kvRow('الحالة', stateLabel)}
      ${kvRow('تاريخ الانتهاء', exp || 'مفتوح')}
      ${kvRow('الأيام الباقية', days == null ? '—' : ar(days))}
      ${kvRow('حد الأجهزة (الأقصى)', maxdev || 'مش محدد')}
      ${kvRow('المرجع', ref || 'مش محدد')}
      ${r.note ? kvRow('ملاحظة', r.note) : ''}
    </div>
    <p class="sub">الأرقام دي مقروءة من app_licenses على سيرفر العميل — نفس المصدر اللي بيمنع الشغل.</p>
    <h2>تعديل الترخيص</h2>
    <label class="lbl" for="sub-exp">تاريخ الانتهاء</label>
    <input id="sub-exp" type="date" value="${esc(exp)}">
    <label class="lbl" for="sub-status">الحالة</label>
    <select id="sub-status">
      <option value="active"${stt === 'active' ? ' selected' : ''}>نشط</option>
      <option value="suspended"${stt === 'suspended' ? ' selected' : ''}>موقوف</option>
    </select>
    <label class="lbl" for="sub-maxdev">حد الأجهزة</label>
    <input id="sub-maxdev" type="number" min="1" step="1" value="${esc(maxdev === '' ? 1 : maxdev)}">
    <label class="lbl" for="sub-note">ملاحظة</label>
    <input id="sub-note" type="text" value="${esc(r.note || '')}">
    <div style="height:12px"></div>
    <button class="btn" id="sub-save" type="button">حفظ على سيرفر العميل</button>
    <p class="sub">تاريخ الانتهاء بيتحفظ بدالة app_client_expires_set وبيتحط آخر لحظة من اليوم بتوقيت القاهرة.</p>
    <div id="sub-msg"></div>
    <h2>تجديد سريع</h2>
    <p class="sub">الزيادة بتبدأ من الأبعد بين تاريخ الانتهاء والنهارده بتوقيت القاهرة — مش بتاكل أيام فاضلة.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 14px">
      <button class="btn" type="button" data-add="3" style="flex:1;min-width:90px">+٣ أيام</button>
      <button class="btn" type="button" data-add="7" style="flex:1;min-width:90px">+٧ أيام</button>
      <button class="btn" type="button" data-add="30" style="flex:1;min-width:90px">+٣٠ يوم</button>
    </div>
    <label class="lbl" for="sub-days">أيام حرة</label>
    <div class="dev-form">
      <input id="sub-days" type="number" min="1" max="3650" step="1" inputmode="numeric" placeholder="عدد الأيام">
      <button class="btn btn-sm" id="sub-extend" type="button">جدّد</button>
    </div>
    <label class="lbl" for="sub-note2">ملاحظة على التجديد (بتتحفظ في السجل)</label>
    <input id="sub-note2" type="text" placeholder="مثال: تجديد شهر — دفعة كاش">
    <div id="sub-msg2"></div>`;
  const saveBtn = box.querySelector('#sub-save');
  const msg = box.querySelector('#sub-msg');
  saveBtn.onclick = async () => {
    const expires = (box.querySelector('#sub-exp').value || '').trim();
    const status = box.querySelector('#sub-status').value;
    const maxdevVal = parseInt(box.querySelector('#sub-maxdev').value, 10);
    const note = (box.querySelector('#sub-note').value || '').trim();
    if (!expires) { msg.innerHTML = '<div class="err">اختار تاريخ انتهاء الأول.</div>'; return; }
    if (!maxdevVal || maxdevVal < 1) { msg.innerHTML = '<div class="err">حد الأجهزة لازم ١ أو أكتر</div>'; return; }
    saveBtn.disabled = true; saveBtn.textContent = 'بيحفظ…'; msg.innerHTML = '';
    let serverDate = '';
    try {
      const res1 = await clientRpc(c, 'app_client_license_set', {
        p_token: c.control_key, p_ref: ref, p_company: r.company || c.name,
        p_expires: expires, p_maxdev: maxdevVal, p_status: status, p_note: note,
      });
      if (res1 && res1.ok === false) throw new Error(String(res1.err || res1.error || 'السيرفر رفض التعديل'));
      const res2 = await clientRpc(c, 'app_client_expires_set', {
        p_app: c.app_key || 'fingerprint', p_key: c.control_key, p_expires: expires, p_note: note || null,
      });
      const root2 = Array.isArray(res2) ? (res2[0] || {}) : (res2 || {});
      if (root2 && root2.ok === false) throw new Error(String(root2.err || root2.error || 'السيرفر رفض التاريخ'));
      if (root2 && root2.expires_at) serverDate = String(root2.expires_at).slice(0, 10);
      try { await saveClientKeys(cid, { license_expires: expires, license_devices: maxdevVal }); } catch (e2) {}
      await loadSubscription(box, appId, cid, 'اتحفظ على السيرفر' + (serverDate ? ' — السيرفر رجّع ' + serverDate : ''));
    } catch (e) {
      msg.innerHTML = `<div class="err">الحفظ مامشيش: ${esc(licErrMsg(e))}</div>`;
      saveBtn.disabled = false; saveBtn.textContent = 'حفظ على سيرفر العميل';
    }
  };

  // تجديد الأيام: بيتنادى على سيرفر العميل، والمفتاح مش بيعدي على الصفحة
  const msg2 = box.querySelector('#sub-msg2');
  const doExtend = async (n) => {
    const note = (box.querySelector('#sub-note2').value || '').trim();
    msg2.innerHTML = '';
    box.querySelectorAll('[data-add]').forEach((b) => { b.disabled = true; });
    const extBtn = box.querySelector('#sub-extend');
    if (extBtn) extBtn.disabled = true;
    try {
      const r = await clientRpc(c, 'app_client_extend_days', { p_days: n, p_note: note || null });
      const root = Array.isArray(r) ? (r[0] || {}) : (r || {});
      if (root && root.ok === false) throw new Error(String(root.err || root.error || 'rejected'));
      const got = root && root.expires_at ? String(root.expires_at).slice(0, 10) : '';
      await loadSubscription(box, appId, cid, `اتجدّد ${ar(n)} ${n === 1 ? 'يوم' : 'أيام'}${got ? ' — الانتهاء بقى ' + got : ''}`);
    } catch (e) {
      msg2.innerHTML = `<div class="err">التجديد مامشيش: ${esc(licErrMsg(e))}</div>`;
      box.querySelectorAll('[data-add]').forEach((b) => { b.disabled = false; });
      if (extBtn) extBtn.disabled = false;
    }
  };
  box.querySelectorAll('[data-add]').forEach((b) => { b.onclick = () => doExtend(parseInt(b.getAttribute('data-add'), 10)); });
  const extBtn0 = box.querySelector('#sub-extend');
  if (extBtn0) extBtn0.onclick = () => {
    const v = parseInt(box.querySelector('#sub-days').value, 10);
    if (!v || v < 1) { msg2.innerHTML = '<div class="err">اكتب عدد أيام صحيح (١ أو أكتر)</div>'; return; }
    doExtend(v);
  };
}

// مفيش أي رسالة إنجليزي أو تفاصيل قاعدة بيانات على الشاشة — التفاصيل في الكونسول بس
function safeErr(e) {
  const m = String((e && e.message) || e || '');
  if (/device_active/i.test(m)) return 'الجهاز لسه مفعّل — بيتلغي الأول وبعدين يتمسح. جرّب تاني.';
  if (/no_device/i.test(m)) return 'الجهاز مش موجود على السيرفر — يمكن اتمسح قبل كده. حدّث القايمة.';
  if (/expired_or_invalid/i.test(m)) return 'التحقق من الصلاحية خلص — حدّث الصفحة وجرّب تاني.';
  if (/forbidden/i.test(m)) return 'الحساب اللي داخل مش أدمن على السيرفر.';
  try { console.error('[hub]', m); } catch (x) {}
  if (/bad_key|token|auth|jwt|مفتاح/i.test(m)) return 'المفتاح مش مقبول على سيرفر العميل — اربط مفتاح التحكم تاني من قسم «الأجهزة والترخيص».';
  if (/no unique or exclusion constraint|on conflict/i.test(m)) return 'الحفظ محتاج تعديل في قاعدة البيانات — التفاصيل عندي، مش محتاج تعمل حاجة.';
  if (/permission denied|42501/i.test(m)) return 'السيرفر رفض العملية (صلاحيات) — محتاجة تتفعّل من عندي.';
  if (/failed to fetch|networkerror|load failed|network/i.test(m)) return 'مفيش اتصال بالسيرفر — اتأكد من النت وجرّب تاني.';
  if (/57014|timeout|timed out/i.test(m)) return 'السيرفر اتأخر في الرد — جرّب تاني بعد شوية.';
  if (/schema cache|does not exist|404|function/i.test(m)) return 'العملية دي محتاجة تحديث على سيرفر العميل — مش جاهزة دلوقتي.';
  return 'مامشيت. جرّب تاني، ولو كرر ابعتلي.';
}

function licErrMsg(e) {
  const m = String((e && e.message) || e || '');
  if (/bad_key|auth|token|مفتاح/i.test(m)) return 'المفتاح مش مقبول على سيرفر العميل — اربط مفتاح التحكم تاني من قسم «الأجهزة والترخيص».';
  if (/past_date/i.test(m)) return 'التاريخ فات — لازم تختار تاريخ في المستقبل.';
  if (/bad_expires/i.test(m)) return 'تاريخ الانتهاء مش مفهوم — اختار تاريخ صح.';
  if (/not_admin/i.test(m)) return 'المفتاح مش مقبول كصلاحية إدارة على سيرفر العميل.';
  return safeErr(e);
}

const ISSUE_ERRS = {
  auth: 'المفتاح مش مقبول على سيرفر العميل — اربط مفتاح التحكم تاني من قسم «الأجهزة والترخيص».',
  bad_key: 'المفتاح مش مقبول على سيرفر العميل — اربط مفتاح التحكم تاني من قسم «الأجهزة والترخيص».',
  not_admin: 'المفتاح مش مقبول كصلاحية إدارة على سيرفر العميل.',
  app: 'التطبيق مش معرّف على سيرفر العميل (app_key غلط).',
  bad_app: 'التطبيق مش معرّف على سيرفر العميل (app_key غلط).',
  device: 'كود الجهاز مش صح — لازم ٨ أو ١٢ حرف/رقم.',
  bad_device: 'كود الجهاز مش صح — لازم ٨ أو ١٢ حرف/رقم.',
  device_revoked: 'الجهاز ده ملغي — علّم على «إرجاع جهاز ملفي» وأصدر كود جديد.',
  limit: 'وصلت لحد الأجهزة المسموح على السيرفر.',
  issue: 'السيرفر رفض الإصدار من غير سبب واضح.',
};
function issueErrMsg(e) {
  const raw = String((e && e.message) || e || '').trim();
  const code = raw.toLowerCase();
  const p = (e && e.payload) || {};
  let txt = ISSUE_ERRS[code] || '';
  if (/limit/i.test(code) && p.used != null && p.limit != null) {
    txt = 'وصلت لحد الأجهزة: مستخدم ' + ar(p.used) + ' من ' + ar(p.limit) + '. زوّد الحد أو الغِ جهاز الأول.';
  }
  if (!txt) txt = 'السيرفر رفض الإصدار.';
  return txt + (raw ? ' <span class="solo">(' + esc(raw) + ')</span>' : '');
}

// اسم التطبيق في قسم الترخيص: نص العميل لو متسجل، وإلا اسم برنامجه هو حسب app_key
// (مهم: ممنوع نرجع لاسم برنامج تاني — كان بيرجّع «حضور وغياب» لعميل الرصيد)
const APP_LABELS = { fingerprint: 'حضور وغياب', stock: 'رصيد المخازن', aida: 'برنامج عملاء أستاذة عايدة' };
function appLabel(c) {
  const k = String((c && c.app_key) || 'fingerprint').toLowerCase();
  return (c && c.app_label) || APP_LABELS[k] || 'التطبيق';
}

const LOG_LABELS = {
  license_state: 'قراءة الترخيص', devices_list: 'قراءة الأجهزة', accounts_list: 'قراءة الحسابات',
  extend_days: 'تجديد أيام', device_issue: 'إصدار كود جهاز', device_revoke: 'إلغاء/إرجاع جهاز',
  device_purge: 'مسح جهاز', limit_set: 'تعديل حد الأجهزة', account_save: 'حفظ حساب',
  account_delete: 'حذف حساب', admin_set: 'تغيير حساب الأدمن', license_set: 'تعديل الترخيص',
  expires_set: 'تعديل تاريخ الانتهاء', device_verify: 'تفعيل جهاز بكود', device_name: 'تسمية جهاز',
  whoami: 'تحقق دخول', license_list: 'قراءة تفاصيل الترخيص', log: 'قراءة السجل',
};

async function loadLog(box, appId, cid) {
  const c = clientsById()[cid];
  if (!c) { box.innerHTML = '<div class="empty">العميل مش موجود</div>'; return; }
  box.innerHTML = '<div class="empty">بيتحمّل…</div>';
  let rows = [];
  try {
    const data = await clientRpc(c, 'app_client_log_list', {});
    rows = Array.isArray(data) ? data : (data && Array.isArray(data.rows) ? data.rows : []);
  } catch (e) {
    box.innerHTML = `<div class="err">مقدرتش أقرا السجل: ${esc(safeErr(e))}</div>`;
    return;
  }
  const list = rows.length ? rows.map((r) => {
    const ok = r.ok === true;
    const label = LOG_LABELS[r.action] || r.action || 'عملية';
    const args = r.args && typeof r.args === 'object' ? Object.keys(r.args).filter((k) => r.args[k] != null && r.args[k] !== '').map((k) => `${k}: ${r.args[k]}`).join(' · ') : '';
    return `<div class="row">
      <div class="row-h"><span class="dot ${ok ? 't-ok' : 't-bad'}">•</span><span class="row-n">${esc(label)}</span>${pill(ok ? 'ok' : 'bad', ok ? 'تم' : 'مرفوض')}</div>
      <p class="solo">${esc(fmtWhen(r.at))} · ${esc(r.actor_email || '—')}${args ? ' · ' + esc(args) : ''}${r.error ? ' · ' + esc(String(r.error)) : ''}</p>
    </div>`;
  }).join('') : '<div class="empty">مفيش عمليات مسجلة لسه</div>';
  box.innerHTML = `<div class="rows">${list}</div>
    <p class="sub">السجل ده بيتكتب على سيرفر العميل مع كل نداء من الصفحة — حتى اللي اترفض.</p>`;
}

async function loadDevices(box, appId, cid, flash) {
  const p = programsById()[appId];
  const c = clientsById()[cid];
  if (!p || !c) { box.innerHTML = '<div class="empty">العميل مش موجود</div>'; return; }
  const appKey = c.app_key || 'fingerprint';
  // التطبيقات المنشورة (أندرويد وديسكتوب) بتسأل عن كود التفعيل باسم البرنامج اللي جواها، وهو fingerprint.
  // إصدار الكود والتحقق منه لازم يبقوا بنفس الاسم، غير كده السيرفر مش بيلاقي الكود.
  const actApp = c.act_app || 'fingerprint';
  if (!c.anon_key) { renderLink(box, appId, cid); return; }
  if (!c.server_url) {
    box.innerHTML = `<div class="kv">${kvRow('حالة الربط', 'متربط')}</div><div class="empty">مفيش رابط سيرفر مسجل للعميل — ضيفه من قسم السيرفر الأول</div>`;
    return;
  }
  box.innerHTML = '<div class="empty">بيتحمّل…</div>';
  let data;
  try {
    data = await clientRpc(c, 'app_client_limit_get', { p_app: actApp, p_key: c.control_key });
  } catch (e) {
    const m = String((e && e.message) || e || '');
    if (/bad_key|bad key|invalid|jwt|401|403|مقبول/i.test(m)) {
      box.innerHTML = `<div class="kv">${kvRow('حالة الربط', 'المفتاح مش مقبول')}</div>
        <div class="err">المفتاح مش مقبول من سيرفر العميل</div>
        <div style="height:12px"></div>
        <button class="btn" id="dev-relink" type="button">إعادة الربط</button>`;
      const rb = box.querySelector('#dev-relink');
      if (rb) rb.onclick = () => renderLink(box, appId, cid, 'الصق مفتاحين جداد', true);
      return;
    }
    box.innerHTML = `<div class="err">مش قادر أوصل لسيرفر العميل: ${esc(m)}</div>`;
    return;
  }
  const root = Array.isArray(data) ? (data[0] || {}) : (data || {});
  if (!root || (!devField(root, ['limit', 'device_limit', 'max_devices', 'p_limit']) && !devList(data).length && devField(root, ['used', 'used_count', 'active', 'count', 'devices_count']) == null)) {
    box.innerHTML = `<div class="err">سيرفر العميل رد برد فاضي — يمكن مفتاح التحكم مش متسجل عندهم</div>`;
    return;
  }
  const limitRaw = devField(root, ['limit', 'device_limit', 'max_devices', 'p_limit']);
  const limit = limitRaw == null ? null : parseInt(limitRaw, 10);
  const devices = devList(data).filter((x) => x && typeof x === 'object');
  const usedRaw = devField(root, ['used', 'used_count', 'active', 'count', 'devices_count']);
  const used = usedRaw != null ? parseInt(usedRaw, 10) : devices.filter((x) => !devRevoked(x)).length;
  const ownDev = getOwnDev(cid);
  const rows = devices.length ? devices.map((x) => {
    const code = String(devField(x, ['device', 'device_code', 'code', 'id']) || '—');
    const rev = devRevoked(x);
    const seen = devField(x, ['last_seen', 'last_seen_at', 'seen_at', 'updated_at']);
    const ua = devField(x, ['ua', 'user_agent', 'agent']);
    const custom = devField(x, ['name', 'device_name', 'label']);
    const type = custom ? String(custom) : (devType(ua) || 'جهاز غير معروف');
    const mine = !!ownDev && ownDev === normDev(code);
    return `<div class="row">
      <div class="row-h"><span class="dot ${rev ? 't-bad' : 't-ok'}">•</span><span class="row-n">${esc(type)}${mine ? ` <span class="pill t-info">الجهاز ده</span>` : ''}</span>${pill(rev ? 'bad' : 'ok', rev ? 'ملغي' : 'مفعّل')}</div>
      <p class="solo">${esc(code)} · آخر ظهور: ${esc(fmtWhen(seen))}</p>
      <div class="row-h" style="padding:0 12px 12px;gap:10px;flex-wrap:wrap">
        <button class="btn-ghost" type="button" data-dev="${esc(code)}" data-rev="${rev ? '0' : '1'}">${rev ? 'إرجاع' : 'إلغاء'}</button>
        <button class="btn-ghost" type="button" data-mine="${esc(code)}">${mine ? 'شيل علامة جهازي' : 'ده جهازي'}</button>
        <button class="btn-ghost" type="button" data-devname="${esc(code)}" data-curname="${esc(custom || '')}">تسمية</button>
        <button class="btn-ghost" type="button" data-del="${esc(code)}">امسح</button>
      </div>
    </div>`;
  }).join('') : '<div class="empty">مفيش أجهزة مسجلة</div>';
  // تطبيق عايدة بيتحقق من الكود على الموبايل نفسه، فالصفحة مش بتقدر تصدر الكود بتاعه
  const phoneVerifies = String(c.app_key || '').toLowerCase() === 'aida';
  const actBlock = phoneVerifies
    ? `<h2>الأجهزة والتفعيل</h2>
    <p class="solo">كود التفعيل بيتطلع من برنامج الأكواد اللي معاك — مش من الصفحة دي.</p>`
    : `    <h2>الأجهزة والتفعيل</h2>
    <p class="solo">كل جهاز بيفتح البرنامج أول مرة بيطلب كود تفعيل. من هنا تصدر الكود وتشوف الأجهزة المسجلة وتلغي جهاز من بعيد.</p>
    <label class="lbl" for="dev-code">كود الجهاز (زي ما هو في شاشة التفعيل)</label>
    <input id="dev-code" type="text" dir="ltr" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX">
    <p class="solo">انسخ الكود من شاشة التفعيل زي ما هو: ٨ أو ١٢ حرف/رقم. الشرطات اختيارية وحروف كبيرة أو صغيرة مش بتفرق.</p>
    <label class="lbl" for="dev-name">اسم الجهاز / اسم العميل (يظهر جنب الجهاز بعد التفعيل)</label>
    <input id="dev-name" type="text" autocomplete="off" placeholder="مثال: موبايل أستاذ سامي">
    <label class="chk"><input id="dev-restore" type="checkbox"><span>إرجاع جهاز ملفي (يلغي الإلغاء ويصدر كود جديد)</span></label>
    <button class="btn" id="dev-issue" type="button">إصدار كود</button>
    <div id="dev-out"></div>
    <label class="lbl" for="dev-verify">عندك كود تفعيل جاهز؟ الصقه هنا لتفعيل الجهاز اللي فوق</label>
    <div class="dev-form">
      <input id="dev-verify" type="text" dir="ltr" autocomplete="off" spellcheck="false" placeholder="كود التفعيل">
      <button class="btn btn-sm" id="dev-verify-go" type="button">تفعيل</button>
    </div>
    <div id="dev-msg"></div>`;
  box.innerHTML = `
    ${flash ? `<div class="pill t-ok" style="display:block;text-align:center;margin-bottom:12px">${esc(flash)}</div>` : ''}
    <div class="kv">
      ${kvRow('حالة الربط', 'مربوط')}
      ${kvRow('الأجهزة المفعّلة', (limit == null || limit <= 0) ? String(used) : `${used} من ${limit}`)}
      ${kvRow('المتاح من الحد', (limit == null || limit <= 0) ? 'مش محدد' : String(Math.max(0, limit - used)))}
      ${kvRow('التطبيق', appLabel(c))}
    </div>
    ${actBlock}
    <h2>حد الأجهزة</h2>
    <p class="solo">أقصى عدد أجهزة مفعلة للعميل ده. التغيير بيتحفظ على السيرفر ويسري على إصدار الأكواد الجديد.</p>
    <label class="lbl" for="dev-limit">الحد الأقصى (١ – ٥٠٠)</label>
    <div class="dev-form">
      <input id="dev-limit" type="number" min="1" max="500" step="1" inputmode="numeric" value="${(limit == null || limit <= 0) ? '' : limit}">
      <button class="btn btn-sm" id="dev-save" type="button">حفظ</button>
    </div>
    <h2>الأجهزة</h2>
    <div class="rows">${rows}</div>`;

  const msg = box.querySelector('#dev-msg');
  const out = box.querySelector('#dev-out');
  const codeIn = box.querySelector('#dev-code');
  const nameIn = box.querySelector('#dev-name');
  const restoreIn = box.querySelector('#dev-restore');
  const norm = (v) => String(v || '').toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 12);
  const fmt = (v) => norm(v).replace(/(.{4})(?=.)/g, '$1-');
  // كود التفعيل مش هيكس: فيه كل الحروف والأرقام. بنكبّره ونشيل الشرطات والمسافات بس، من غير قص.
  const normCode = (v) => String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (codeIn) codeIn.oninput = () => { codeIn.value = fmt(codeIn.value); };
  const verifyIn = box.querySelector('#dev-verify');
  if (verifyIn) verifyIn.oninput = () => { const pos = verifyIn.selectionStart; verifyIn.value = normCode(verifyIn.value); try { verifyIn.setSelectionRange(pos, pos); } catch (e) { /* ignore */ } };
  const issueBtn = box.querySelector('#dev-issue');
  if (issueBtn) issueBtn.onclick = async () => {
    const dev = norm(codeIn.value);
    const nm = String(nameIn.value || '').trim();
    if (dev.length !== 8 && dev.length !== 12) { msg.innerHTML = '<div class="err">اكتب كود الجهاز زي ما هو في شاشة التفعيل: ٨ أو ١٢ حرف/رقم.</div>'; return; }
    issueBtn.disabled = true; issueBtn.textContent = 'بيصدر…'; msg.innerHTML = ''; out.innerHTML = '';
    // الإصدار عن طريق app_client_act_issue (بتتحقق بمفتاح التحكم). لو سيرفر العميل لسه مفيهوش الدالة، بنرجع للقديمة.
    const restore = !!(restoreIn && restoreIn.checked);
    const argErr = (e) => /p_name|argument|schema cache|function|404/i.test(String((e && e.message) || e));
    const missingFn = (e) => /PGRST202|not find|does not exist|404/i.test(String((e && e.message) || e));
    let res = null; let note = '';
    try {
      try {
        res = await clientRpc(c, 'app_client_act_issue', { p_app: actApp, p_key: c.control_key, p_device: dev, p_restore: restore, p_name: nm });
      } catch (e1) {
        if (missingFn(e1)) {
          try {
            res = await clientRpc(c, 'app_act_issue_admin', { p_app: actApp, p_token: c.control_key, p_device: dev, p_restore: restore, p_name: nm });
          } catch (e2) {
            if (!argErr(e2)) throw e2;
            res = await clientRpc(c, 'app_act_issue_admin', { p_app: actApp, p_token: c.control_key, p_device: dev, p_restore: restore });
            note = '<p class="solo">الاسم مش هيتحفظ لحد ما يتحدّث سيرفر العميل — الكود صدر عادي.</p>';
          }
        } else if (argErr(e1)) {
          res = await clientRpc(c, 'app_client_act_issue', { p_app: actApp, p_key: c.control_key, p_device: dev, p_restore: restore });
          note = '<p class="solo">الاسم مش هيتحفظ لحد ما يتحدّث سيرفر العميل — الكود صدر عادي.</p>';
        } else throw e1;
      }
      const root2 = Array.isArray(res) ? (res[0] || {}) : (res || {});
      const got = devField(root2, ['code', 'activation_code', 'act_code', 'p_code']);
      out.innerHTML = got
        ? `<div class="kv"><div class="kv-i"><b dir="ltr" style="font-size:20px;letter-spacing:1px">${esc(String(got))}</b><span>كود من السيرفر — بيشتغل في النسخ اللي بتسأل السيرفر. لو التطبيق بيتحقق لوحده، الكود بيطلع من برنامج الأكواد.</span></div></div>${note}`
        : `<p class="solo">${esc(String(JSON.stringify(root2)).slice(0, 240))}</p>${note}`;
    } catch (e) {
      msg.innerHTML = `<div class="err">الإصدار مامشيش: ${issueErrMsg(e)}</div>`;
    } finally {
      issueBtn.disabled = false; issueBtn.textContent = 'إصدار كود';
    }
  };
  const vBtn = box.querySelector('#dev-verify-go');
  if (vBtn) vBtn.onclick = async () => {
    const dev = norm(codeIn.value);
    const code = normCode(verifyIn.value);
    if ((dev.length !== 8 && dev.length !== 12) || code.length < 10) { msg.innerHTML = '<div class="err">محتاج كود الجهاز فوق، وكود التفعيل هنا.</div>'; return; }
    vBtn.disabled = true; vBtn.textContent = 'بيتحقق…'; msg.innerHTML = '';
    try {
      const r = await clientRpc(c, 'app_act_verify', { p_app: actApp, p_device: dev, p_code: code });
      const root3 = Array.isArray(r) ? (r[0] || {}) : (r || {});
      const ok = root3.ok === true && root3.valid === true;
      msg.innerHTML = ok ? '<div class="pill t-ok">الكود صح والجهاز اتفعّل</div>' : `<div class="err">الكود مش مقبول${root3.revoked === true ? ' — الجهاز ملغي من الإدارة' : ''}</div>`;
      if (ok) { setOwnDev(cid, dev); await loadDevices(box, appId, cid, 'الجهاز اتفعّل بالكود'); }
    } catch (e) {
      msg.innerHTML = `<div class="err">التحقق مامشيش: ${esc(safeErr(e))}</div>`;
    } finally {
      vBtn.disabled = false; vBtn.textContent = 'تفعيل';
    }
  };
  const save = box.querySelector('#dev-save');
  const inp = box.querySelector('#dev-limit');
  if (save) save.onclick = async () => {
    const val = parseInt(inp.value, 10);
    if (!(val >= 1 && val <= 500)) { msg.innerHTML = '<div class="err">الحد لازم من ١ لـ ٥٠٠</div>'; return; }
    save.disabled = true; save.textContent = 'بيحفظ…';
    try {
      await clientRpc(c, 'app_client_limit_set', { p_app: actApp, p_key: c.control_key, p_limit: val });
      await loadDevices(box, appId, cid, 'اتحفظ الحد الجديد');
    } catch (e) {
      msg.innerHTML = `<div class="err">الحفظ مامشيش: ${esc(safeErr(e))}</div>`;
      save.disabled = false; save.textContent = 'حفظ';
    }
  };
  box.querySelectorAll('[data-mine]').forEach((b) => {
    b.onclick = async (ev) => {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      const dev = normDev(b.getAttribute('data-mine'));
      const cur = getOwnDev(cid);
      try {
        if (cur && cur === dev) localStorage.removeItem(ownDevKey(cid));
        else localStorage.setItem(ownDevKey(cid), dev);
      } catch (e) { /* storage blocked */ }
      await loadDevices(box, appId, cid);
    };
  });
  box.querySelectorAll('[data-devname]').forEach((b) => {
    b.onclick = (ev) => {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      const dev = b.getAttribute('data-devname');
      const row = b.closest('.row');
      if (!row || row.querySelector('.devname')) return;
      row.insertAdjacentHTML('beforeend', `<div class="devname" style="padding:0 12px 12px;display:flex;gap:8px;flex-wrap:wrap">
        <input type="text" maxlength="60" placeholder="اسم الجهاز — سيبها فاضية يرجع نوعه" style="flex:1;min-width:180px">
        <button class="btn-ghost" type="button" data-devname-save="${esc(dev)}">حفظ الاسم</button>
        <div class="devname-err" style="flex-basis:100%"></div></div>`);
      const i2 = row.querySelector('.devname input');
      if (i2) { i2.value = b.getAttribute('data-curname') || ''; i2.focus(); i2.select(); }
      const sv = row.querySelector('[data-devname-save]');
      if (sv) sv.onclick = (ev) => saveDevName(sv, ev);
    };
  });
  const saveDevName = async (b, ev) => {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      const dev = b.getAttribute('data-devname-save');
      const wrap = b.closest('.devname');
      const val = wrap ? String((wrap.querySelector('input') || {}).value || '').trim() : '';
      b.disabled = true; b.textContent = 'بيحفظ…';
      try {
        const r = await clientRpc(c, 'app_act_set_name', { p_token: c.control_key, p_app: actApp, p_device: dev, p_name: val });
        const rootN = Array.isArray(r) ? (r[0] || {}) : (r || {});
        if (rootN && rootN.ok === false) throw new Error(String(rootN.err || rootN.error || 'رفض الحفظ'));
        await loadDevices(box, appId, cid, val ? 'اسم الجهاز اتحفظ' : 'الاسم اتشال ورجع نوع الجهاز');
      } catch (e) {
        const m = String((e && e.message) || e);
        let human = 'الحفظ مامشيش: ' + m;
        if (/auth|bad_key|مقبول/i.test(m)) human = 'السيرفر رفض الحفظ: مفتاح التحكم مش مقبول — راجع ربط العميل من قسم السيرفر.';
        else if (/not_?found/i.test(m)) human = 'الجهاز ده مش موجود على سيرفر العميل، فمفيش اسم يتحفظ.';
        else if (/404|PGRST202|schema|does not exist|function/i.test(m)) human = 'تسمية الجهاز محتاجة تحديث سيرفر العميل — الدالة app_act_set_name لسه مش موجودة.';
        const html = `<div class="err">${esc(human)}</div>`;
        const eBox = wrap ? wrap.querySelector('.devname-err') : null;
        if (eBox) eBox.innerHTML = html; else msg.innerHTML = html;
        b.disabled = false; b.textContent = 'حفظ الاسم';
      }
  };
  box.querySelectorAll('[data-devname-save]').forEach((b) => { b.onclick = (ev) => saveDevName(b, ev); });
  box.querySelectorAll('[data-dev]').forEach((b) => {
    b.onclick = async (ev) => {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      const dev = b.getAttribute('data-dev');
      const revoke = b.getAttribute('data-rev') === '1';
      b.disabled = true; b.textContent = revoke ? 'بيلغي…' : 'بيرجّع…';
      try {
        await clientRpc(c, 'app_client_revoke', { p_app: appKey, p_key: c.control_key, p_device: dev, p_revoke: revoke });
        await loadDevices(box, appId, cid, revoke ? 'اتلغى الجهاز' : 'الجهاز رجع مفعّل');
      } catch (e) {
        msg.innerHTML = `<div class="err">${revoke ? 'الإلغاء' : 'الإرجاع'} مامشيش: ${esc(safeErr(e))}</div>`;
        b.disabled = false; b.textContent = revoke ? 'إلغاء' : 'إرجاع';
      }
    };
  });
  box.querySelectorAll('[data-del]').forEach((b) => {
    b.onclick = async (ev) => {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      const dev = b.getAttribute('data-del');
      if (b.getAttribute('data-armed') !== '1') {
        b.setAttribute('data-armed', '1');
        b.textContent = 'متأكد؟ امسح';
        setTimeout(() => { if (b.getAttribute('data-armed') === '1') { b.removeAttribute('data-armed'); b.textContent = 'امسح'; } }, 4000);
        return;
      }
      b.disabled = true; b.textContent = 'بيمسح…';
      try {
        try {
          await clientRpc(c, 'app_client_device_delete', { p_app: actApp, p_key: c.control_key, p_device: dev });
        } catch (e0) {
          // السيرفر بيرفض مسح جهاز لسه مفعّل — بنلغيه الأول وبعدين نمسحه
          if (!/device_active/i.test(String((e0 && e0.message) || e0 || ''))) throw e0;
          await clientRpc(c, 'app_client_revoke', { p_app: actApp, p_key: c.control_key, p_device: dev, p_revoke: true });
          await clientRpc(c, 'app_client_device_delete', { p_app: actApp, p_key: c.control_key, p_device: dev });
        }
        await loadDevices(box, appId, cid, 'اتمسح الجهاز');
      } catch (e) {
        msg.innerHTML = `<div class="err">المسح مامشيش: ${esc(safeErr(e))}</div>`;
        b.disabled = false; b.textContent = 'امسح'; b.removeAttribute('data-armed');
      }
    };
  });
}

function viewClientSection(appId, cid, sec) {
  const p = programsById()[appId];
  const c = clientsById()[cid];
  if (!p || !c) return `<div class="empty">العميل مش موجود</div>${backBtn('#/apps')}`;
  const title = (CLIENT_SECTIONS.find((s) => s[0] === sec) || [])[2] || '';
  const head = `${backBtn(`#/apps/${encodeURIComponent(appId)}/clients/${encodeURIComponent(cid)}`, c.name)}<h1>${esc(title)}</h1>`;
  if (sec === 'link') {
    const cm = MAN.byClient[cid] || {};
    // اللينك الكامل اللي في الداتابيز يظهر زي ما هو، والمانيفست بديل بس لو القيمة ناقصة
    const mh = fullLink(c.android_short) || fullLink(c.android_href) || manHref(cm.man, c.android_href);
    const wh = fullLink(c.web_href) || String(c.web_href || '');
    const manN = (manNames(c) || [])[0] || '';
    const manUrl = c.id === 'aida' ? '' : distUrl(c.server_url, manN);
    const supRef = (String(c.server_url || '').match(/^https:\/\/([a-z0-9]{15,})\.supabase\.co/i) || [])[1] || '';
    const mail = String(c.email || '').trim();
    const rows = [];
    const aShort = normShort(c.android_short) || shortFor(mh) || mh;
    const wShort = normShort(c.web_short) || shortFor(wh) || wh;
    rows.push(linkRow('لينك الموبايل — ابعته للعميل', 'تسطيب التطبيق على الموبايل', aShort, aShort));
    rows.push(linkRow('لينك الكمبيوتر — افتح من أي جهاز', 'نسخة تفتح من المتصفح على أي جهاز', wShort, wShort));
    (CLIENT_EXTRA_LINKS[c.id] || []).forEach((x) => rows.push(linkRow(x.label, x.hint || '', x.href, x.href)));
    if (manUrl) rows.push(`<div class="kv-i" style="opacity:.55;padding:8px 14px"><span style="font-size:11px">ملف الإصدار — الصفحة بتقرا منه، مش بيتبعت لحد</span><b style="font-size:10.5px;font-weight:400;word-break:break-all;direction:ltr;text-align:start">${esc(manUrl)}</b></div>`);
    rows.push(linkRow('إيميل الجيميل', 'إيميل المشروع', mail ? 'mailto:' + mail : '', mail));
    // سيرفر عايدة مستني تحديد السيرفر الصح، فمش بنحط لينك تحتها دلوقتي
    rows.push(linkRow('السيرفر', 'سيرفر البيانات اللي البرنامج بيشتغل عليه', c.id === 'aida' ? '' : fullLink(c.server_url)));
    rows.push(linkRow('مجلد الدرايف', 'نسخة احتياطية للمشروع على الدرايف', fullLink(c.drive_url)));
    if (supRef) rows.push(linkRow('لوحة سوبابيز', 'لوحة تحكم سيرفر المشروع — بتفتح بحسابك', 'https://supabase.com/dashboard/project/' + supRef));
    return `${head}<div class="kv">${rows.join('')}</div>`;
  }

  if (sec === 'program') {
    const links = [];
    const am = manFor(c.android_href, 'نسخة العميل', cid);
    const aHref = fullLink(c.android_href) || manHref(am, c.android_href);
    const aVer = latVer(manVersion(am) || c.android_ver || '');
    if (c.android_href) links.push(`<a class="dl" href="${esc(aHref)}"${/[?&]download=/i.test(aHref) ? '' : ' target="_blank" rel="noopener"'}><span class="ic">⬇️</span><span class="dl-tx"><b>${esc(c.android_label || 'نسخة العميل — أندرويد')}${aVer ? ' — الإصدار ' + esc(aVer) : ''}</b><small>${esc(manCode(am) ? 'vc' + manCode(am) : '')}</small></span><span class="chev">›</span></a>`);
    if (c.web_href) links.push(`<a class="dl" href="${esc(c.web_href)}"${/[?&]download=/i.test(c.web_href) ? '' : ' target="_blank" rel="noopener"'}><span class="ic">↗️</span><span class="dl-tx"><b>${esc(c.web_label || 'نسخة الويب')}</b><small>${esc(deskVer(p))}</small></span><span class="chev">›</span></a>`);
    return `${head}${links.length ? `<div class="btns">${links.join('')}</div>` : `<div class="empty">مفيش نسخ مسجلة لسه</div>`}${genBox(c.program_id === 'attend' ? 'attendance' : (c.program_id || ''))}`;
  }

  if (sec === 'server') {
    const rows = [kvRow('حالة السيرفر', c.server_status), kvRow('رابط السيرفر', c.server_url)];
    if (c.server_note) rows.push(kvRow('ملاحظة', c.server_note));
    return `${head}<div class="kv">${rows.join('')}</div>`;
  }

  if (sec === 'accounts') {
    return `${head}
      <div class="kv">${kvRow('إيميل العميل', c.email)}</div>
      <h2>🔑 الحسابات</h2>
      <div id="acc-box"><div class="empty">بيتحمّل…</div></div>
      <h2>💾 النسخ الاحتياطي</h2>
      <div id="bkbox" data-cid="${esc(c.id)}">${backupBlock(c.id)}</div>
      <p class="solo">نسخة تلقائية كل ٣ ساعات على سيرفر العميل</p>
      ${c.drive_url ? `<a class="dl" href="${esc(c.drive_url)}" target="_blank" rel="noopener noreferrer"><span class="ic">📂</span><span class="dl-tx"><b>${esc(c.drive_label || 'افتح مجلد النسخ على درايف')}</b><small>مجلد النسخ الاحتياطي</small></span><span class="chev">›</span></a>` : ''}`;
  }

  if (sec === 'devices') {
    return `${head}<div id="dev-box"><div class="empty">بيتحمّل…</div></div>`;
  }

  if (sec === 'admin') {
    return `${head}<div id="adm-box"><div class="empty">بيتحمّل…</div></div>`;
  }

  if (sec === 'sub') {
    return `${head}<div id="sub-box"><div class="empty">بيتحمّل…</div></div>`;
  }

  if (sec === 'log') {
    return `${head}<div class="kv">${kvRow('السجل', 'كل عملية اتعملت من الصفحة دي — مين، إيه، وامتى')}</div>
      <div id="log-box"><div class="empty">بيتحمّل…</div></div>`;
  }

  if (sec === 'license') {
    return `${head}<div class="kv">
      ${kvRow('الترخيص لحد', c.license_expires || 'مش محدد')}
      ${kvRow('ملاحظات', cleanNotes(c.notes))}
    </div>
    <p class="sub">عدد الأجهزة والتحكم فيها في قسم «الأجهزة والترخيص».</p>`;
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
      ${vv.length ? `<h3>الفيديوهات (${ar(vv.length)})</h3><div class="rows">${vv.map((v) => `<div class="row"><div class="row-h"><span class="dot t-info">•</span><span class="row-n">${v.href ? `<a href="${esc(v.href)}" target="_blank" rel="noopener">${esc(v.title)}</a>` : esc(v.title)}</span>${v.views ? pill('info', v.views) : ''}${v.likes ? pill('mute', '❤️ ' + v.likes) : ''}</div></div>`).join('')}</div>` : ''}
      ${ch.foot ? `<p class="note">${esc(ch.foot)}</p>` : ''}
    </section>`;
  }).join('')}
  ${gaps.length ? `<details class="row"><summary class="row-h"><span class="dot t-mute">•</span><span class="row-n">ملاحظات وحدود الأرقام</span><span class="chev">⌄</span></summary><div style="padding:0 16px 12px"><ul>${gaps.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></div></details>` : ''}
  ${unpub ? `<section class="sect"><h2>⏳ لسه منزلش</h2>${unpub.note ? `<p class="sub">${esc(unpub.note)}</p>` : ''}
    <div class="rows">${(unpub.items || []).map((u) => `<div class="row"><div class="row-h"><span class="dot t-${esc(u.tone || 'mute')}">${DOT[u.tone] || '•'}</span><span class="row-n">${esc(u.name)}${u.channel ? `<br><small style="color:var(--ink2)">${esc(u.channel)}</small>` : ''}</span>${u.status ? pill(u.tone || 'mute', u.status) : ''}</div></div>`).join('')}</div></section>` : ''}`;
}

/* ============ المشاريع ============ */
function viewProjects() {
  return `${backBtn('#/', 'الرئيسية')}
  <h1>المشاريع</h1>
  <div class="folders">
    ${['self', 'work', 'other'].map((k) => folder(`#/projects/g/${k}`, PJ_ICON[k], PJ[k], `${ar(projectsIn(k).length)} مشروع`)).join('')}
  </div>`;
}

function viewProjectGroup(k) {
  const key = PJ[k] ? k : 'other';
  const all = projectsIn(key);
  const keep = peVisible('project', all.map((p) => p.id));
  const list = keep.map((id) => all.find((p) => p.id === id)).filter(Boolean);
  return `${backBtn('#/', 'الرئيسية')}
  <h1>${PJ_ICON[key]} ${esc(PJ[key])}</h1>
  ${list.length ? `<div class="grid" data-pegroup="project">
    ${list.map((p) => `<div data-peitem="${esc(p.id)}" style="${peHidden('project', p.id) ? 'opacity:.5' : ''}">
      <a class="card" href="#/projects/${encodeURIComponent(p.id)}" style="width:100%">
      <span class="ic">${esc(p.icon || '📁')}</span>
      <span class="card-tx"><b>${esc(p.name)}</b>${p.summary ? `<small>${esc(p.summary)}</small>` : ''}</span>
      <span class="chev">›</span></a>
      ${peHidden('project', p.id) ? pill('mute', 'مخفي') : ''}${peCtl('project', p.id)}</div>`).join('')}
  </div>` : '<div class="empty">الفولدر ده فاضي</div>'}`;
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
  if (b.kind === 'jobs') {
    return `<h3>${esc(b.heading || '')}</h3>${b.intro ? `<p class="sub">${esc(b.intro)}</p>` : ''}
      <div class="rows">${(b.items || []).map((j) => `<details class="row"><summary class="row-h"><span class="dot t-info">•</span><span class="row-n">${esc(j.title)}</span><span class="chev">⌄</span></summary>
        <p class="solo" style="white-space:pre-wrap">${esc(j.meta || '')}${j.why ? '\n' + esc(j.why) : ''}${j.gap ? '\n' + esc(j.gap) : ''}</p>
        ${j.url ? `<a class="dl" href="${esc(j.url)}" target="_blank" rel="noopener" style="margin-top:8px"><span class="ic">↗️</span><span class="dl-tx"><b>قدّم على الوظيفة</b><small>${esc(j.co || '')}</small></span><span class="chev">›</span></a>` : ''}
      </details>`).join('')}</div>`;
  }
  if (b.kind === 'callout') {
    return `<div class="hero"><span class="ic">💡</span><div><h2>${esc(b.title)}</h2><p>${esc(b.text)}</p></div></div>`;
  }
  if (b.kind === 'image') {
    return `${b.heading ? `<h3>${esc(b.heading)}</h3>` : ''}<div class="imgph"></div>`;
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

// كل بلوك في المشروع بيبقى فولد مقفول: العنوان والعدد على الصف، والمحتوى جواه
function projBlock(b) {
  if (!b || !b.kind) return '';
  const meta = {
    rows: ['📋', (b.items || []).length, 'بند'],
    links: ['🔗', (b.links || []).length, 'لينك'],
    texts: ['📝', (b.texts || []).length, 'نص'],
    clients: ['🏢', (b.items || []).length, 'عميل'],
    videos: ['🎬', (b.videos || []).length, 'فيديو'],
    jobs: ['💼', (b.items || []).length, 'وظيفة'],
  }[b.kind];
  if (!meta || !meta[1]) return renderBlock(b);
  const sub = `${ar(meta[1])} ${meta[2]} — افتح تشوفهم`;
  return `<details class="pblock"><summary class="folder foldrow"><span class="ic">${meta[0]}</span><span class="folder-tx"><b>${esc(b.heading || '')}</b><small>${esc(sub)}</small></span><span class="chev">›</span></summary><div class="pbody">${renderBlock(b)}</div></details>`;
}

function pfilesFor(pid) {
  return (D.pe || [])
    .filter((r) => r.kind === 'file' && r.parent === pid && !r.removed && (EDIT.on || !r.hidden))
    .sort((x, y) => ((x.sort || 0) - (y.sort || 0)) || String(x.title || '').localeCompare(String(y.title || ''), 'ar'));
}

function pfBlock(pid) {
  const rows = pfilesFor(pid);
  if (!rows.length) return '';
  return `<h3>📁 ملفات المشروع</h3><div class="rows" data-pegroup="file">${rows.map((f) => `<div class="row" data-peitem="${esc(f.ref_id)}" style="${f.hidden ? 'opacity:.5' : ''}">
    <div class="row-h"><span class="dot t-${f.hidden ? 'mute' : 'info'}">•</span><span class="row-n">${esc(f.title || 'ملف')}</span>${f.hidden ? pill('mute', 'مخفي') : ''}</div>
    <p class="solo f-acts" style="margin:6px 0 8px"><button type="button" class="btn-ghost fbtn" data-fopen="${esc(f.href || '')}" data-ftitle="${esc(f.title || '')}">افتح الملف ↗</button><button type="button" class="btn-ghost fbtn fbtn-dl" data-fget="${esc(f.href || '')}" data-ftitle="${esc(f.title || '')}">⤓ نزّل</button><span class="fmsg" data-fmsg="${esc(f.ref_id)}"></span></p>
    ${peCtl('file', f.ref_id)}</div>`).join('')}</div>`;
}

function viewProject(id) {
  const p = D.projects.find((x) => x.id === id);
  if (!p) return `<div class="empty">المشروع مش موجود</div>${backBtn('#/projects')}`;
  const rawBlocks = (p.body && p.body.blocks) || [];
  const bIndex = rawBlocks.map((b, i) => ({ b, i, ref: p.id + ':' + blockRef(b, i) }));
  const bKeep = peVisible('block', bIndex.map((x) => x.ref));
  const blocks = bKeep.map((r) => { const it = bIndex.find((x) => x.ref === r); return it ? it.b : null; }).filter(Boolean);
  const ver = projVerLine(p);
  return `${backBtn('#/projects', 'المشاريع')}
  <h1>${esc(p.icon || '')} ${esc(p.title || p.name)}</h1>
  ${p.summary ? `<div class="hero"><span class="ic">📌</span><div><p>${esc(p.summary)}</p></div></div>` : ''}
  <div data-pegroup="block">${blocks.map((b) => {
    const it = bIndex.find((x) => x.b === b);
    const ref = it ? it.ref : p.id + ':b';
    const hid = peHidden('block', ref);
    return `<div data-peitem="${esc(ref)}" style="${hid ? 'opacity:.5' : ''}">${projBlock(b)}${hid ? pill('mute', 'مخفي') : ''}${peCtl('block', ref)}</div>`;
  }).join('')}</div>
  ${pfBlock(p.id)}
  ${ver ? `<div class="folder foldrow"><span class="ic">🏷️</span><span class="folder-tx"><b>الإصدار الحالي</b><small>${String(ver).replace(/^الإصدار الحالي:?\s*/, '')}</small></span></div>` : (p.badge ? `<div class="folder foldrow"><span class="ic">🏷️</span><span class="folder-tx"><b>الإصدار الحالي</b><small>${esc(p.badge)}</small></span></div>` : '')}`;
}

/* ============ كلمات السر ============ */
function viewPasswords() {
  if (SNAPMODE) return `${backBtn('#/', 'الرئيسية')}<h1>كلمات السر</h1><div class="empty">مش متاح غير لما السيرفر يرجع</div>`;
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
        <p class="solo">${esc(s.detail || 'مش محدد')}${s.note ? `<br><small>${esc(s.note)}</small>` : ''}</p></div>`).join('')}</div></section>`;
  }).join('') : `<div class="empty">مفيش حسابات مسجلة لسه</div>`}`;
}

/* ============ تغيير كلمة السر ============ */
function viewChangePassword() {
  return `${backBtn('#/', 'الرئيسية')}
  <h1>تغيير كلمة السر</h1>
  <p class="sub">أدخل كلمة السر الحالية والجديدة.</p>
  <form id="chpw-form" novalidate>
    <label class="lbl" for="cp-cur">كلمة السر الحالية</label>
    <div class="pw-wrap"><input id="cp-cur" type="password" autocomplete="current-password" required><button class="pw-eye" type="button" data-pw-eye aria-label="إظهار كلمة السر">👁️</button></div>
    <label class="lbl" for="cp-new">كلمة السر الجديدة</label>
    <div class="pw-wrap"><input id="cp-new" type="password" autocomplete="new-password" minlength="8" required><button class="pw-eye" type="button" data-pw-eye aria-label="إظهار كلمة السر">👁️</button></div>
    <label class="lbl" for="cp-new2">تأكيد كلمة السر الجديدة</label>
    <div class="pw-wrap"><input id="cp-new2" type="password" autocomplete="new-password" minlength="8" required><button class="pw-eye" type="button" data-pw-eye aria-label="إظهار كلمة السر">👁️</button></div>
    <div style="height:14px"></div>
    <button class="btn" id="cp-btn" type="submit">حفظ كلمة السر</button>
    <div id="cp-msg" style="margin-top:12px"></div>
  </form>`;
}

function bindChangePassword() {
  const form = document.getElementById('chpw-form');
  if (!form) return;
  const msg = document.getElementById('cp-msg');
  const btn = document.getElementById('cp-btn');
  let busy = false;
  const say = (html) => { if (msg) msg.innerHTML = html; };
  const reset = (label) => { busy = false; if (btn) { btn.disabled = false; btn.textContent = label || 'حفظ كلمة السر'; } };

  const run = async () => {
    if (busy) return;
    const cur = (document.getElementById('cp-cur') || {}).value || '';
    const a = (document.getElementById('cp-new') || {}).value || '';
    const b = (document.getElementById('cp-new2') || {}).value || '';
    if (!cur) { say('<div class="err">اكتب كلمة السر الحالية الأول</div>'); return; }
    if (a.length < 8) { say('<div class="err">كلمة السر الجديدة لازم ٨ حروف على الأقل</div>'); return; }
    if (a !== b) { say('<div class="err">كلمة السر الجديدة والتأكيد مش زي بعض</div>'); return; }
    if (a === cur) { say('<div class="err">الجديدة لازم تكون مختلفة عن الحالية</div>'); return; }
    busy = true;
    if (btn) { btn.disabled = true; btn.textContent = 'بيتحقق…'; }
    say('<div class="pill t-info">بنتحقق من كلمة السر الحالية…</div>');
    const email = (session && session.user && session.user.email) || '';
    try {
      if (!email) { say('<div class="err">الجلسة مش واضحة — اعمل خروج وادخل تاني</div>'); reset(); return; }
      const { error } = await sb.auth.signInWithPassword({ email, password: cur });
      if (error) {
        say('<div class="err">كلمة السر الحالية غلط — جرب تاني</div>');
        reset();
        return;
      }
      if (btn) btn.textContent = 'بيحفظ…';
      say('<div class="pill t-info">بنحفظ كلمة السر الجديدة…</div>');
      const { error: e2 } = await sb.auth.updateUser({ password: a });
      if (e2) {
        say(`<div class="err">مش قادر أغير كلمة السر: ${esc(e2.message)}</div>`);
        reset();
        return;
      }
      const { data: chk } = await sb.auth.getSession();
      session = (chk && chk.session) || session;
      if (!session) {
        say('<div class="pill t-wait">كلمة السر اتغيرت — سجّل الدخول تاني بالباسورد الجديد</div>');
        reset('تم');
        setTimeout(() => { location.hash = '#/'; location.reload(); }, 2200);
        return;
      }
      say('<div class="pill t-ok" style="display:block;text-align:center">تم تغيير كلمة السر — الجلسة شغالة زي ما هي</div>');
      reset('تم');
      setTimeout(() => { go('#/'); }, 2200);
    } catch (e) {
      say(`<div class="err">مفيش اتصال بالسيرفر — اتأكد من النت وجرّب تاني.</div>`);
      reset();
    }
  };

  form.onsubmit = (ev) => { ev.preventDefault(); run(); };
  if (btn) btn.onclick = (ev) => { ev.preventDefault(); run(); };
}

/* ============ ملفات المشروع: روابط موقّعة من bucket خاص ============ */
const FILE_BUCKET = 'hub-files';
const FILE_TTL = 3600; /* ساعة: يفتح الملف، يقراه، ويرجعله تاني */

function fIsUrl(h) { return /^https?:\/\//i.test(String(h || '')); }
function fErr(e) {
  const c = e && e.code;
  if (c === 'snap') return SNAP_MSG;
  if (c === 'no-session') return 'سجّل الدخول تاني';
  if (c === 'missing') return 'الملف مش مرفوع على السيرفر لسه';
  return 'مش قادر أفتح الملف دلوقتي — جرّب تاني';
}
function fSay(ref, txt) {
  if (!ref) return;
  try {
    const el = document.querySelector('[data-fmsg="' + ref.replace(/"/g, '') + '"]');
    if (el) el.textContent = txt || '';
  } catch (e) { /* ignore */ }
}
function fName(title, href) {
  const t = String(title || '').trim().replace(/[\\/:*?"<>|]+/g, '-');
  const m = String(href || '').match(/\.([a-z0-9]{2,5})$/i);
  const ext = m ? m[1] : '';
  return ext ? (t || 'ملف') + '.' + ext : (t || 'ملف');
}
async function fSigned(path) {
  if (SNAPMODE) { const e0 = new Error('snap'); e0.code = 'snap'; throw e0; }
  const s = await sb.auth.getSession();
  const sess = s && s.data ? s.data.session : null;
  if (!sess) { const e = new Error('no-session'); e.code = 'no-session'; throw e; }
  const r = await sb.storage.from(FILE_BUCKET).createSignedUrl(path, FILE_TTL);
  if (r && r.error) {
    const msg = String(r.error.message || '');
    const e = new Error(msg || 'sign');
    e.code = (/not.?found|does not exist|404/i.test(msg)) ? 'missing' : 'sign';
    throw e;
  }
  return r.data.signedUrl;
}
async function fOpen(href, ref) {
  if (!href) { fSay(ref, 'الملف مش مربوط بالصف لسه'); return; }
  if (fIsUrl(href)) { window.open(href, '_blank', 'noopener'); return; }
  fSay(ref, 'بجهّز الملف…');
  try {
    const u = await fSigned(href);
    fSay(ref, '');
    window.open(u, '_blank', 'noopener');
  } catch (e) { fSay(ref, fErr(e)); }
}
async function fDownload(href, ref, title) {
  if (!href) { fSay(ref, 'الملف مش مربوط بالصف لسه'); return; }
  if (fIsUrl(href)) { window.open(href, '_blank', 'noopener'); return; }
  fSay(ref, 'بجهّز التحميل…');
  try {
    const u = await fSigned(href);
    const res = await fetch(u);
    if (!res.ok) { const e = new Error('fetch'); e.code = res.status === 400 || res.status === 404 ? 'missing' : 'sign'; throw e; }
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fName(title, href);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 20000);
    fSay(ref, '');
  } catch (e) { fSay(ref, fErr(e)); }
}

/* ============ تشغيل ============ */
document.addEventListener('click', (ev) => {
  const f = ev.target && ev.target.closest ? ev.target.closest('[data-fopen],[data-fget]') : null;
  if (f) {
    ev.preventDefault(); ev.stopPropagation();
    const row = f.closest('.row');
    const ref = row ? (row.getAttribute('data-peitem') || '') : '';
    const title = f.getAttribute('data-ftitle') || '';
    if (f.hasAttribute('data-fget')) fDownload(f.getAttribute('data-fget') || '', ref, title);
    else fOpen(f.getAttribute('data-fopen') || '', ref);
    return;
  }
  const b = ev.target && ev.target.closest ? ev.target.closest('[data-pw-eye]') : null;
  if (!b) return;
  ev.preventDefault(); ev.stopPropagation();
  const wrap = b.closest('.pw-wrap');
  const inp = wrap ? wrap.querySelector('input') : null;
  if (!inp) return;
  const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  b.textContent = show ? '🙈' : '👁️';
  b.setAttribute('aria-label', show ? 'إخفاء كلمة السر' : 'إظهار كلمة السر');
});

// أخطاء الصلاحية/الجلسة مش خطأ صفحة — بتتعامل في مسار الدخول بدل ما تطلع شريط أحمر.
const isAuthErr = (e) => /42501|permission denied|401|invalid api key|jwt|الجلسة/i.test(String((e && (e.message || e)) || e || ''));

function showJsError(txt) {
  if (isAuthErr(txt)) return;
  try {
    let b = document.getElementById('js-err');
    if (!b) {
      b = document.createElement('div');
      b.id = 'js-err';
      b.style.cssText = 'position:fixed;bottom:0;left:0;right:0;background:#b8433b;color:#fff;padding:10px 12px;font:13px/1.5 system-ui;z-index:99999;direction:rtl;text-align:start';
      document.body.appendChild(b);
    }
    b.textContent = 'خطأ في الصفحة: ' + String(txt || '');
  } catch (e) { /* ignore */ }
}
window.addEventListener('error', (e) => showJsError((e && e.message) || ''));
window.addEventListener('unhandledrejection', (e) => showJsError(((e && e.reason && (e.reason.message || e.reason)) || '')));

async function authLost() {
  try { await sb.auth.signOut(); } catch (e) { /* الجلسة ميتة أصلًا */ }
  session = null;
  try { localStorage.removeItem('sb-oukcgyajfvhxkliuaxpm-auth-token'); } catch (e) { /* ignore */ }
  FORCE_LOGIN = true;
  renderLogin('الجلسة خلصت — اعمل دخول تاني عشان تشوف الداتا الحية. الصفحة كانت بتقرا نسخة محفوظة.');
}

async function boot() {
  const bad = urlAuthError();
  if (bad) { renderLinkError(bad); return; }
  if (TEST_SNAPONLY) {
    if (await loadSnapshot() && applySnapshot()) { render(); return; }
    $root().innerHTML = `<div class="login"><div class="err">مفيش لقطة بيانات على السيرفر</div></div>`;
    return;
  }
  const authRes = await withTimeout(sb.auth.getSession(), 8000, 'auth');
  const data = (authRes && authRes.data) || {};
  session = data.session || null;
  if (session) { try { localStorage.setItem(DEV_KEY, '1'); } catch (e) {} }
  /* جهاز دخل قبل كده: لو مفيش جلسة (السيرفر مقفول) بيفتح من اللقطة للقراءة بس */
  if (!session && !IS_RECOVERY) {
    let known = false;
    try { known = localStorage.getItem(DEV_KEY) === '1'; } catch (e) {}
    if (known && await loadSnapshot() && applySnapshot()) {
      window.addEventListener('hashchange', render);

  /* مفيش أي polling: بنعمل جولة واحدة بس لما التاب يرجع من مخفي لتاني — مش مع أول تحميل */
  let WAS_HIDDEN = false;
  document.addEventListener('visibilitychange', function () {
    if (hiddenTab()) { WAS_HIDDEN = true; return; }
    if (!WAS_HIDDEN) return;
    WAS_HIDDEN = false;
    if (!LOADED) return;
    const srvStale = !SRVS_AT || (Date.now() - SRVS_AT > SRV_MS);
    const versStale = !VERS_AT || (Date.now() - VERS_AT > VERS_MS);
    if (srvStale) { loadServer(); }
    if (srvStale || versStale) { loadBackups(); }
    if (versStale) { loadVersions().then(function () { try { render(); } catch (e) {} }); }
  });
      render();
      return;
    }
  }
  if (IS_RECOVERY && session) { renderSetPassword(); return; }
  if (session) {
    const c = cacheRead();
    if (c) {
      /* نفس الجلسة ولسه في المدة: استخدم اللي معانا بدل ما نسحب ١٢ جدول تاني */
      applyCache(c);
      // نرسم على طول من الكاش، وبعدها نحدّث الأرقام ونرسم تاني — مفيش انتظار
      render();
      // الأرقام بتتقرا من المانيفستات وappup، ومحفوظة ١٠ دقايق زي باقي الكاش
      await loadVersions();
      try { render(); } catch (e) {}
    } else {
      try { await loadAll(); } catch (e) {
        if (isAuthErr(e)) { await authLost(); return; }
        if (!(await loadSnapshot() && applySnapshot())) {
          $root().innerHTML = `<div class="login"><div class="err">مش قادر أقرا البيانات — جرّب تحديث الصفحة، ولو كرر ابعتلي.</div></div>`;
          return;
        }
      }
      if (!SNAPMODE) { DATA_AT = Date.now(); cacheWrite(); }
    }
    loadServer();
    loadBackups();
    /* مفيش interval: الفحص بيحصل عند التحميل، وبعد كده بزر «تحديث» أو «أعد الفحص» */
  }
  render();

  sb.auth.onAuthStateChange(async (event, s) => {
    session = s || null;
    if (event === 'PASSWORD_RECOVERY') { renderSetPassword(); return; }
    if (!session) { if (SNAPMODE && !FORCE_LOGIN) return; renderLogin(); return; }
    FORCE_LOGIN = false;
    if (!D.programs.length) {
      const c2 = cacheRead();
      if (c2) { applyCache(c2); try { render(); } catch (e) {} await loadVersions(); }
      else { try { await loadAll(); } catch (e) { if (isAuthErr(e)) { await authLost(); return; } } }
    }
    loadServer();
    loadBackups();
    render();
  });

  window.addEventListener('hashchange', render);

  // service worker: بس عشان الصفحة تبقى قابلة للتثبيت كتطبيق. مفيش كاش للصفحة نفسها —
  // كل حاجة بتيجي من الشبكة بـ no-store عشان أي تحديث يظهر فورًا.
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const reg = () => { navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {}); };
    if (document.readyState === 'complete') reg();
    else window.addEventListener('load', reg);
  }
}

/* ============ توليد اللقطة: بيتنادى من صفحة الهب نفسها (window.__hubSnap()) ============ */
window.__hubDebug = () => ({ snap: SNAPMODE, loaded: LOADED, loading: LOADING, programs: D.programs.length, clients: D.clients.length, files: D.files.length, secrets: D.secrets.length, manv: Object.keys(MANV.rows).length, pagev: Object.keys(PAGEV.rows).length, clientIds: D.clients.map((c) => c.id) });

window.__hubSnap = () => ({
  built_at: new Date().toISOString(),
  ver: HUB_VER,
  tables: {
    programs: D.programs, files: D.files, history: D.history,
    clients: stripSecrets(D.clients), channels: D.channels, stats: D.stats,
    videos: D.videos, projects: D.projects, pe: D.pe, sites: D.sites,
    changelog: D.changelog, meta: D.meta,
  },
  man: { owner: MAN.owner, client: MAN.client, byClient: MAN.byClient, byFile: MAN.byFile },
  man_raw: SNAP.manRaw,
  file_date: MAN.fileDate,
  appup: { rows: APPUP.rows, ok: APPUP.ok },
});

paintSkeleton();
boot();
