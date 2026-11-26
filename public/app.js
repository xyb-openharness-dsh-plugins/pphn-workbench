/* 小氧宝（OxyPal）· 新生儿持续肺动脉高压（PPHN）家长工作台 · 核心交互应用 */
(function (global) {
  'use strict';

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' };
  var D = global.PPHN_DEMO_DATA;
  var MAX_CHART_METRICS = 3;

  var ROUTES = ['dashboard', 'shunt', 'metrics', 'timeline', 'care', 'clinical', 'mind', 'reports'];
  var ROUTE_LABELS = {
    dashboard: '看板', shunt: '分流与呼吸', metrics: '指标趋势', timeline: '一图秀',
    care: '治疗与随访', clinical: '临床研究', mind: '心理与照护', reports: '报告与设置'
  };

  function cloneData(v) { return JSON.parse(JSON.stringify(v)); }

  var state = {
    page: 'dashboard',
    clinicalSub: 'match',
    reportsSub: 'archive',
    settingsSub: 'datadir',
    mindSub: 'feel',
    activeProfileKey: 'pphn-a',
    profiles: cloneData(D.PROFILES),
    dataDir: '',
    dataDirSource: 'unmounted',
    selectedMetrics: ['pre_spo2', 'oi', 'ino_ppm'],
    showTxLane: true,
    flippedCards: {},
    expandedFolds: {},
    pinnedPoint: null,
    searchKw: '',
    searchType: 'ALL',
    preferInterventionalOnly: false,
    dismissedTrials: {},
    importCandidates: [],
    importConflicts: [],
    lastBatchId: null,
    mineruStatus: null,
    modalOpen: null
  };

  function apiBase() {
    var b = global.PPHN_API_BASE;
    if (b === undefined || b === null) return null;
    return String(b).trim().replace(/\/$/, '');
  }

  async function apiGet(path) {
    var base = apiBase();
    if (base == null) return null;
    try {
      var res = await fetch(base + path, { headers: { Accept: 'application/json' } });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) return { ok: false, status: res.status, error: data.error || ('HTTP ' + res.status) };
      return Object.assign({ ok: true }, data);
    } catch (e) {
      return { ok: false, error: e.message || '网络请求失败' };
    }
  }

  async function apiPost(path, body) {
    var base = apiBase();
    if (base == null) return null;
    try {
      var res = await fetch(base + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body || {})
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) return { ok: false, status: res.status, error: data.error || ('HTTP ' + res.status) };
      return Object.assign({ ok: true }, data);
    } catch (e) {
      return { ok: false, error: e.message || '网络请求失败' };
    }
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast-root');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3200);
  }

  function currentProfile() {
    return state.profiles[state.activeProfileKey] || Object.values(state.profiles)[0];
  }

  function sharedOnly(list) {
    return (list || []).filter(function (x) { return !x.is_private; });
  }

  function openExternalUrl(url) {
    if (!url) return;
    var opened = null;
    try { opened = global.open(url, '_blank', 'noopener'); } catch (_) {}
    if (!opened && global.parent && global.parent !== global) {
      global.parent.postMessage({ type: 'pphn:open-external', url: url }, '*');
    }
  }

  function sendAgentDraft(title, bodyText) {
    var p = currentProfile();
    var payload = {
      type: 'pphn:agent-draft',
      title: title,
      profileKey: p.profileKey,
      profileName: p.name,
      draft: bodyText + '\n\n（注：已按隐私规则自动排除私密记录；以下内容仅作整理草稿，请由家长确认后再发送。）'
    };
    global.dispatchEvent(new CustomEvent('pphn:agent-draft', { detail: payload }));
    if (global.parent && global.parent !== global) {
      global.parent.postMessage(payload, '*');
    }
    toast('已生成「' + title + '」草稿，请核对后手动发送');
  }

  function isUnsafeRootDir(pathStr) {
    var p = String(pathStr || '').trim().replace(/\/+$/, '');
    if (!p) return true;
    if (p === '/' || p === '/tmp' || p === '/private/tmp') return true;
    if (/^\/Users\/[^/]+$/.test(p)) return true;
    if (/^\/Users\/[^/]+\/(Desktop|Downloads)$/i.test(p)) return true;
    if (/^[A-Za-z]:\\(Users\\[^\\]+)?(\\(Desktop|Downloads))?$/i.test(p)) return true;
    return false;
  }

  async function pickDataDir() {
    var picker = (global.uiWorkspace && global.uiWorkspace.pickDirectory) ||
      (global.parent && global.parent.uiWorkspace && global.parent.uiWorkspace.pickDirectory);
    if (typeof picker === 'function') {
      try {
        var chosen = await picker({ title: '选择小氧宝患儿资料目录（勿选桌面/下载根目录/主目录/tmp）' });
        if (!chosen) { toast('已取消目录选择'); return; }
        if (isUnsafeRootDir(chosen)) {
          toast('不可选择主目录、桌面、下载根目录或 /tmp，请新建专用子目录');
          return;
        }
        if (apiBase() != null) {
          var res = await apiPost('/data-dir', { dir: chosen });
          if (!res || !res.ok) {
            toast('目录保存失败：' + ((res && res.error) || '服务端校验未通过'));
            return;
          }
          state.dataDir = res.dir || chosen;
          state.dataDirSource = 'host';
          toast('资料目录已保存到本机数据库：' + state.dataDir);
        } else {
          state.dataDir = chosen;
          state.dataDirSource = 'host';
          toast('演示态已记录目录：' + state.dataDir);
        }
        render();
        return;
      } catch (e) {
        toast('目录选择器异常：' + (e.message || '未知错误'));
        return;
      }
    }

    if (typeof global.showDirectoryPicker === 'function') {
      try {
        var handle = await global.showDirectoryPicker({ mode: 'readwrite' });
        var name = handle && handle.name ? handle.name : '';
        if (isUnsafeRootDir(name) || /^(Desktop|Downloads|tmp)$/i.test(name)) {
          toast('不可选择桌面、下载根目录或临时目录');
          return;
        }
        state.dataDir = name ? ('[浏览器授权] ' + name) : '[浏览器已选目录]';
        state.dataDirSource = 'browser-fallback';
        toast('本原型为示意，目录未真实挂载（浏览器受限路径仅显示目录名）');
        render();
        return;
      } catch (_) {
        toast('已取消目录选择');
        return;
      }
    }

    state.dataDir = '';
    state.dataDirSource = 'fallback-demo';
    toast('本原型为示意，目录未真实挂载（请在 DSH Desktop 宿主中使用真实目录选择器）');
    render();
  }

  function refHintBadge(code, value) {
    if (typeof value !== 'number' || isNaN(value)) return '';
    if (code === 'oi') {
      if (value >= 40) return '对照参考 · OI≥40（需立即问医生）';
      if (value >= 20) return '对照参考 · OI≥20（重度氧合参考）';
      if (value >= 15) return '对照参考 · OI≥15（中度氧合参考）';
    }
    if (code === 'delta_spo2' && value >= 5) {
      return '对照参考 · ΔSpO₂≥5%（提示导管分流）';
    }
    if (code === 'pasp' && value >= 35) {
      return '对照参考 · PASP≥35 mmHg（待临床审核）';
    }
    return '';
  }

  /* Fritsch–Carlson monotone cubic Hermite interpolation */
  function smoothPath(coords) {
    if (!coords || coords.length === 0) return '';
    if (coords.length === 1) return '';
    if (coords.length === 2) {
      return 'M' + coords[0][0].toFixed(1) + ',' + coords[0][1].toFixed(1) +
        'L' + coords[1][0].toFixed(1) + ',' + coords[1][1].toFixed(1);
    }
    var n = coords.length;
    var dx = [], dy = [], m = [], t = [];
    for (var i = 0; i < n - 1; i++) {
      dx[i] = coords[i + 1][0] - coords[i][0];
      dy[i] = coords[i + 1][1] - coords[i][1];
      m[i] = dx[i] !== 0 ? dy[i] / dx[i] : 0;
    }
    t[0] = m[0];
    t[n - 1] = m[n - 2];
    for (var j = 1; j < n - 1; j++) {
      if (m[j - 1] * m[j] <= 0) t[j] = 0;
      else t[j] = (m[j - 1] + m[j]) / 2;
    }
    for (var k = 0; k < n - 1; k++) {
      if (m[k] === 0) { t[k] = 0; t[k + 1] = 0; continue; }
      var a = t[k] / m[k], b = t[k + 1] / m[k];
      var s = a * a + b * b;
      if (s > 9) {
        var tau = 3 / Math.sqrt(s);
        t[k] = tau * a * m[k];
        t[k + 1] = tau * b * m[k];
      }
    }
    var d = 'M' + coords[0][0].toFixed(1) + ',' + coords[0][1].toFixed(1);
    for (var p = 0; p < n - 1; p++) {
      var h = dx[p] / 3;
      var c1x = coords[p][0] + h;
      var c1y = coords[p][1] + t[p] * h;
      var c2x = coords[p + 1][0] - h;
      var c2y = coords[p + 1][1] - t[p + 1] * h;
      d += 'C' + c1x.toFixed(1) + ',' + c1y.toFixed(1) + ' ' +
        c2x.toFixed(1) + ',' + c2y.toFixed(1) + ' ' +
        coords[p + 1][0].toFixed(1) + ',' + coords[p + 1][1].toFixed(1);
    }
    return d;
  }

  var ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10 12 3l9 7M5 9v12h5v-7h4v7h5V9"/></svg>',
    shunt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Z"/><circle cx="12" cy="9" r="2.5"/></svg>',
    metrics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h4l3-8 4 16 3-8h6"/></svg>',
    timeline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 3v17h17M7 14l4-5 4 3 5-7"/></svg>',
    care: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    clinical: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/></svg>',
    mind: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8M10 9H8"/></svg>'
  };

  function renderNav() {
    var nav = document.getElementById('main-nav');
    if (!nav) return;
    nav.innerHTML = ROUTES.map(function (id) {
      var cls = state.page === id ? 'nav-btn active' : 'nav-btn';
      var ariaCur = state.page === id ? ' aria-current="page"' : '';
      return '<button type="button" class="' + cls + '" data-nav="' + id + '"' + ariaCur + '>' +
        (ICONS[id] || '') + '<span>' + esc(ROUTE_LABELS[id] || id) + '</span></button>';
    }).join('');
    var bc = document.getElementById('breadcrumb');
    if (bc) bc.textContent = ROUTE_LABELS[state.page] || state.page;
  }

  function renderTopStatus() {
    var p = currentProfile();
    var el = document.getElementById('top-status');
    var vc = document.getElementById('ver-chip');
    var fv = document.getElementById('footer-ver');
    if (vc) vc.textContent = APP_INFO.version;
    if (fv) fv.textContent = APP_INFO.version;
    var isDirMounted = Boolean(state.dataDir);
    var dot = document.getElementById('dir-dot');
    var dotTxt = document.getElementById('dir-status-text');
    if (dot) dot.className = isDirMounted ? 'dot ok' : 'dot';
    if (dotTxt) dotTxt.textContent = isDirMounted ? '已激活' : '未挂载';

    var av = document.getElementById('profile-avatar');
    var pn = document.getElementById('profile-name');
    var pm = document.getElementById('profile-meta');
    if (av) av.textContent = (p.name || '氧').charAt(0);
    if (pn) pn.textContent = p.name + '的资料';
    if (pm) pm.textContent = (p.meta && p.meta.stageLabel ? p.meta.stageLabel : '档案') + ' · ' + (p.is_demo ? '合成示例' : '自建真实');

    if (!el) return;
    var dirTxt = state.dataDir ? state.dataDir : '未挂载';
    var modeTxt = apiBase() != null ? '本机 SQLite 已连接' : '演示模式';
    el.textContent = '当前档案：' + p.name + ' · 目录：' + dirTxt + ' · ' + modeTxt;
  }

  function renderDashboard(p) {
    var recentDocs = p.reports.slice(0, 4).map(function (r) {
      return '<tr><td>' + esc(r.title) + '</td><td>' + esc(r.date) + '</td><td>' + esc(r.type) + '</td><td><span class="pill ok">' + esc(r.status) + '</span></td><td><button type="button" class="btn sm" data-action="view-report" data-title="' + esc(r.title) + '">查看</button></td></tr>';
    }).join('');
    var plans = p.actionPlan.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('');
    var latestOi = p.labs.filter(function (l) { return l.code === 'oi'; }).slice(-1)[0];
    var latestDelta = p.labs.filter(function (l) { return l.code === 'delta_spo2'; }).slice(-1)[0];
    var latestPasp = p.labs.filter(function (l) { return l.code === 'pasp'; }).slice(-1)[0];
    var latestIno = p.labs.filter(function (l) { return l.code === 'ino_ppm'; }).slice(-1)[0];

    return '<div class="hero">' +
      '<div class="eyebrow">小氧宝 OxyPal · 新生儿持续肺动脉高压（PPHN · 罕见病 #59）</div>' +
      '<h1>' + esc(p.name) + '</h1>' +
      '<p>' + esc(p.meta.subtypeNote) + '</p>' +
      '<div class="hero-actions">' +
        '<button type="button" class="btn primary" data-nav="shunt">分流与呼吸记录</button>' +
        '<button type="button" class="btn" data-nav="timeline">查看一图秀</button>' +
        '<button type="button" class="btn soft" data-action="ask-ai-summary">整理查房/随访提问草稿</button>' +
        '<button type="button" class="btn" data-primer-open>疾病概要 ?</button>' +
      '</div></div>' +
      '<div class="grid three" style="margin-bottom:14px">' +
        '<div class="card accent"><div class="eyebrow">当前照护阶段</div><strong>' + esc(p.meta.stageLabel) + '</strong><p class="muted">' + esc(p.meta.echoConfirmed) + '</p></div>' +
        '<div class="card"><div class="eyebrow">核心监测快照</div>' +
          '<p><strong>OI：</strong>' + (latestOi ? esc(latestOi.value) : '—') + ' · <strong>ΔSpO₂：</strong>' + (latestDelta ? esc(latestDelta.value + '%') : '—') + '</p>' +
          '<p><strong>PASP：</strong>' + (latestPasp ? esc(latestPasp.value + ' mmHg') : '—') + ' · <strong>iNO：</strong>' + (latestIno ? esc(latestIno.value + ' ppm') : '—') + '</p>' +
        '</div>' +
        '<div class="card"><div class="eyebrow">近期照护待办</div><ul style="margin:6px 0 0;padding-left:18px">' + plans + '</ul></div>' +
      '</div>' +
      '<div class="card"><h2>最近归档报告</h2><div class="table-wrap"><table><thead><tr><th>报告名称</th><th>日期</th><th>类型</th><th>状态</th><th>操作</th></tr></thead><tbody>' + recentDocs + '</tbody></table></div></div>' +
      '<div id="style-picker-slot"></div>';
  }

  function renderShunt(p) {
    var rows = (p.shunts || []).map(function (w) {
      return '<tr><td>' + esc(w.date) + '</td><td>' + esc(w.category) + '</td><td><strong>' + esc(w.title) + '</strong></td><td>' + esc(w.result) + '</td><td><span class="pill ' + (w.status === '已确认' ? 'ok' : 'warn') + '">' + esc(w.status) + '</span></td><td>' + esc(w.source) + '</td></tr>';
    }).join('');
    return '<div class="card" style="margin-bottom:14px">' +
      '<h2>分流与呼吸评估台账（PPHN 专属）</h2>' +
      '<p class="muted">记录导管前（右手）/导管后（下肢）SpO₂ 差值、呼吸机参数（MAP/FiO₂）及床旁超声心动图（TRV/PASP/PFO·PDA 分流方向），严禁将待确认推断当成既定结论。</p>' +
      '<div class="table-wrap"><table><thead><tr><th>日期</th><th>类别</th><th>项目</th><th>客观结果</th><th>状态</th><th>来源</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="card"><h3>新增分流 / 超声 / 呼吸记录</h3>' +
      '<form id="form-shunt"><div class="form-row">' +
      '<label class="field">类别<select name="category"><option>血氧与分流</option><option>超声心动图</option><option>呼吸机与血气</option><option>出院随访心超</option></select></label>' +
      '<label class="field">项目名称<input name="title" required placeholder="例如：床旁心超复查（iNO 5 ppm）" /></label>' +
      '<label class="field">日期<input name="date" type="date" value="2026-11-26" required /></label>' +
      '<label class="field">状态<select name="status"><option>已确认</option><option>待确认</option></select></label>' +
      '</div><label class="field" style="margin-bottom:10px">客观结果描述<input name="result" required placeholder="例如：导管前 95% / 导管后 93%，ΔSpO₂ 2%，PASP 38 mmHg" /></label>' +
      '<button type="submit" class="btn primary">保存记录</button></form></div>';
  }

  function renderMetrics(p) {
    var html = '<div class="card" style="margin-bottom:14px">' +
      '<h2>新增监护与检验指标（写库闭环）</h2>' +
      '<form id="form-lab"><div class="form-row">' +
      '<label class="field">指标<select name="code">' + D.METRIC_DEFS.map(function (m) {
        return '<option value="' + esc(m.code) + '">' + esc(m.title) + ' (' + esc(m.unit) + ')</option>';
      }).join('') + '</select></label>' +
      '<label class="field">数值<input name="value" type="number" step="0.01" required /></label>' +
      '<label class="field">日期<input name="date" type="date" value="2026-11-26" required /></label>' +
      '<label class="field">来源/科室<input name="org" value="本院 NICU" required /></label>' +
      '</div><button type="submit" class="btn primary">保存指标记录</button></form></div>';

    D.METRIC_GROUPS.forEach(function (grp) {
      var defs = D.METRIC_DEFS.filter(function (m) { return m.group === grp.key; });
      var cards = defs.map(function (def) {
        var pts = p.labs.filter(function (l) { return l.code === def.code; }).sort(function (a, b) {
          return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0);
        });
        var latest = pts[pts.length - 1];
        var prev = pts.length >= 2 ? pts[pts.length - 2] : null;
        var comparable = prev && latest && prev.org === latest.org && prev.unit === latest.unit;
        var deltaText = !latest ? '暂无记录' : (pts.length === 1 ? '单点样本（不连线）' : (comparable ? ('较上次 ' + ((latest.value - prev.value) >= 0 ? '+' : '') + (latest.value - prev.value).toFixed(1) + ' ' + def.unit) : '机构/位点变化（不可比）'));
        var hint = latest ? refHintBadge(def.code, latest.value) : '';
        var pressed = state.flippedCards[def.code] ? 'true' : 'false';

        var spark = '<div class="muted" style="padding:12px 0">单点或暂无趋势曲线</div>';
        if (pts.length >= 2 && def.kind === 'numeric') {
          var vals = pts.map(function (x) { return x.value; });
          var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
          var span = mx - mn || 1;
          var coords = pts.map(function (x, i) {
            var sx = 8 + (i / (pts.length - 1)) * 164;
            var sy = 52 - ((x.value - mn) / span) * 40;
            return [sx, sy];
          });
          spark = '<svg class="spark" viewBox="0 0 180 64"><path class="sp-line" d="' + smoothPath(coords) + '" />' +
            coords.map(function (c) { return '<circle cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="3" fill="var(--brand)" />'; }).join('') +
            '</svg>';
        }

        return '<button type="button" class="mcard" data-action="flip-card" data-code="' + esc(def.code) + '" aria-pressed="' + pressed + '">' +
          '<div class="mcard-inner">' +
            '<div class="mface front">' +
              '<div><div class="cat">' + esc(grp.title) + '</div><div class="name">' + esc(def.title) + '</div></div>' +
              '<div class="val">' + (latest ? (esc(latest.value) + ' <small style="font-size:13px">' + esc(latest.unit) + '</small>') : '—') + '</div>' +
              '<div><div class="delta">' + esc(deltaText) + '</div>' +
              (hint ? '<div class="pill warn" style="margin-top:4px">' + esc(hint) + '</div>' : '') +
              '<div class="meta">' + (latest ? esc(latest.date + ' · ' + latest.org) : '点击上方表单录入') + '</div></div>' +
            '</div>' +
            '<div class="mface back">' +
              '<div><div class="cat">背面公式与趋势（共 ' + pts.length + ' 次）</div><div class="name">' + esc(def.title) + '</div></div>' +
              spark +
              '<div class="meta">' + esc(def.formula || '') + ' · 参考：' + esc(def.refRange) + '</div>' +
            '</div>' +
          '</div></button>';
      }).join('');

      html += '<section class="metric-group"><div class="metric-group-head"><h3>' + esc(grp.title) + '</h3><span class="muted">' + esc(grp.desc) + '</span></div><div class="metric-grid">' + cards + '</div></section>';
    });
    return html;
  }

  function renderTimeline(p) {
    var COLORS = ['#9c4a32', '#2c6e6a', '#b45309'];
    var CW = 760, CH = 320, ML = 48, MR = 30, MT = 56, MB = 36;
    var PW = CW - ML - MR, PH = CH - MT - MB;

    var selected = state.selectedMetrics.slice(0, MAX_CHART_METRICS);
    var allDates = [];
    selected.forEach(function (code) {
      p.labs.filter(function (l) { return l.code === code; }).forEach(function (l) { allDates.push(l.date); });
    });
    p.treatments.forEach(function (t) { allDates.push(t.date); if (t.endDate) allDates.push(t.endDate); });
    allDates.sort();
    var minTs = allDates.length ? new Date(allDates[0]).getTime() : Date.now() - 86400000 * 7;
    var maxTs = allDates.length ? new Date(allDates[allDates.length - 1]).getTime() : Date.now();
    if (maxTs <= minTs) maxTs = minTs + 86400000 * 3;

    function xAt(dateStr) {
      var ts = new Date(dateStr).getTime();
      return ML + ((ts - minTs) / (maxTs - minTs)) * PW;
    }

    var gridLines = [0, 0.25, 0.5, 0.75, 1].map(function (r) {
      var y = MT + PH * (1 - r);
      return '<line class="grid-line" x1="' + ML + '" y1="' + y.toFixed(1) + '" x2="' + (CW - MR) + '" y2="' + y.toFixed(1) + '" />';
    }).join('');

    var txLayer = '';
    if (state.showTxLane) {
      txLayer = '<g class="tx-lane">' + p.treatments.map(function (t, idx) {
        var x1 = xAt(t.date);
        var x2 = t.endDate ? xAt(t.endDate) : x1;
        var w = Math.max(18, x2 - x1);
        var y = 16 + (idx % 2) * 16;
        return '<rect class="tx-band" x="' + x1.toFixed(1) + '" y="' + y + '" width="' + w.toFixed(1) + '" height="12" rx="4" fill="var(--accent)" />' +
          '<text class="tx-label" x="' + (x1 + 4).toFixed(1) + '" y="' + (y + 10) + '">' + esc(t.title.slice(0, 18)) + '</text>';
      }).join('') + '</g>';
    }

    var placedLabels = [];
    var seriesSvg = selected.map(function (code, idx) {
      var def = D.METRIC_DEFS.find(function (m) { return m.code === code; });
      if (!def) return '';
      var pts = p.labs.filter(function (l) { return l.code === code; }).sort(function (a, b) {
        return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0);
      });
      if (!pts.length) return '';
      var vals = pts.map(function (x) { return x.value; });
      var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
      var span = mx - mn || 1;
      var color = COLORS[idx % COLORS.length];
      var coords = pts.map(function (pt) {
        var x = xAt(pt.date);
        var y = MT + PH - ((pt.value - mn) / span) * (PH - 18) - 9;
        return [x, y, pt];
      });
      var pathEl = (def.kind === 'numeric' && coords.length >= 2)
        ? '<path class="line" data-code="' + esc(code) + '" d="' + smoothPath(coords) + '" stroke="' + color + '" />'
        : '';
      var dots = coords.map(function (c, i) {
        var label = '';
        if (i === coords.length - 1) {
          var lx = Math.min(CW - MR - 64, c[0] + 7);
          var ly = c[1] - 6;
          for (var li = 0; li < placedLabels.length; li++) {
            if (Math.abs(placedLabels[li][0] - lx) < 70 && Math.abs(placedLabels[li][1] - ly) < 14) {
              ly = placedLabels[li][1] - 15;
            }
          }
          placedLabels.push([lx, ly]);
          label = '<text class="delta-tag" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '">' + esc(def.title.split(' ')[0] + ' ' + c[2].value) + '</text>';
        }
        return '<circle class="pt" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="5" fill="' + color + '" data-action="pin-point" data-id="' + esc(c[2].id) + '" />' + label;
      }).join('');
      return pathEl + dots;
    }).join('');

    var checkboxes = D.METRIC_DEFS.map(function (m) {
      var chk = selected.indexOf(m.code) >= 0 ? 'checked' : '';
      return '<label style="display:inline-flex;align-items:center;gap:4px;font-size:12.5px"><input type="checkbox" class="metric-toggle" value="' + esc(m.code) + '" ' + chk + ' />' + esc(m.title) + '</label>';
    }).join('');

    var pinnedHtml = '';
    if (state.pinnedPoint) {
      var pt = p.labs.find(function (l) { return l.id === state.pinnedPoint; });
      if (pt) {
        pinnedHtml = '<div class="card accent" style="margin-top:12px"><strong>已固定节点：</strong>' +
          esc(pt.code.toUpperCase() + ' = ' + pt.value + ' ' + pt.unit + '（' + pt.date + ' · ' + pt.org + ' · 来源：' + pt.source + '）') +
          ' <button type="button" class="btn sm" data-nav="metrics">回源查看指标卡</button></div>';
      }
    }

    return '<div class="card" style="margin-bottom:12px">' +
      '<h2>一图秀 · 氧合/肺压/iNO 撤离多指标时间轴</h2>' +
      '<p class="muted">每条曲线按该指标全期 min/max 独立归一化，仅用于同屏观察变化趋势；单点与自评仅画离散节点，顶部 iNO 撤离泳道独立渲染。</p>' +
      '<div class="chart-controls">' + checkboxes + '</div>' +
      '<label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600">' +
        '<input type="checkbox" id="toggle-tx-lane" ' + (state.showTxLane ? 'checked' : '') + ' /> 显示顶部 iNO 撤离与呼吸支持事件泳道（开关不改变数值曲线坐标）' +
      '</label>' +
      '</div>' +
      '<div class="chart-wrap">' +
        '<svg class="chart" id="timeline-svg" viewBox="0 0 ' + CW + ' ' + CH + '" role="img" aria-label="PPHN 多指标时间轴">' +
          gridLines +
          '<line class="axis" x1="' + ML + '" y1="' + (MT + PH) + '" x2="' + (CW - MR) + '" y2="' + (MT + PH) + '" />' +
          txLayer + seriesSvg +
        '</svg>' +
      '</div>' + pinnedHtml;
  }

  function renderCare(p) {
    var folds = p.treatments.map(function (t) {
      var open = Boolean(state.expandedFolds[t.id]);
      return '<div class="fold-card">' +
        '<button type="button" class="fold-head" data-action="toggle-fold" data-id="' + esc(t.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
          '<span>' + esc(t.date + ' · ' + t.title) + '</span>' +
          '<span class="pill accent">' + esc(t.status) + (open ? ' ▲' : ' ▼') + '</span>' +
        '</button>' +
        '<div class="fold-body" ' + (open ? '' : 'hidden') + '>' +
          '<p><strong>阶段：</strong>' + esc(t.category) + ' · <strong>机构：</strong>' + esc(t.org) + '</p>' +
          '<p>' + esc(t.detail) + '</p>' +
          '<p class="muted">提示：iNO 减量节奏、西地那非/波生坦/米力农调整或 ECMO 评估，这一句需要问你的医生。</p>' +
        '</div>' +
      '</div>';
    }).join('');

    var qRows = sharedOnly(p.questions).map(function (q) {
      return '<li><strong>' + esc(q.date) + '</strong>：' + esc(q.text) + ' <span class="pill">' + esc(q.status) + '</span></li>';
    }).join('');

    return '<div class="grid two">' +
      '<div class="card"><h2>治疗与出院随访折叠卡（32号规范）</h2>' + folds +
        '<form id="form-treatment" style="margin-top:12px">' +
          '<div class="form-row">' +
            '<label class="field">治疗/随访事件<input name="title" required placeholder="例如：iNO 减量至 5 ppm / 听力复筛" /></label>' +
            '<label class="field">开始日期<input name="date" type="date" value="2026-11-26" required /></label>' +
          '</div>' +
          '<label class="field" style="margin-bottom:8px">说明<input name="detail" required placeholder="记录客观呼吸支持、扩血管用药或发育随访内容" /></label>' +
          '<button type="submit" class="btn primary">添加治疗/随访事件</button>' +
        '</form>' +
      '</div>' +
      '<div class="card accent"><h2>查房与随访提问清单</h2><ul>' + qRows + '</ul>' +
        '<form id="form-question" style="margin-top:10px">' +
          '<label class="field" style="margin-bottom:8px">新增待问医生问题<input name="text" required placeholder="例如：停用西地那非前需要复查哪几项心超指标？" /></label>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button type="submit" class="btn primary">保存问题</button>' +
            '<button type="button" class="btn soft" data-action="ask-ai-questions">带入 AI 对话草稿</button>' +
          '</div>' +
        '</form>' +
      '</div>' +
    '</div>';
  }

  function renderClinical(p) {
    var pool = D.TRIAL_SNAPSHOT || [];
    var meta = D.SNAPSHOT_META || {};
    var poolHeader = '<div class="card" style="margin-bottom:12px">' +
      '<h2>临床研究（35号四段链路：建档 → 检索 → 匹配 → 收藏）</h2>' +
      '<p class="muted">本页仅基于已登记字段与公开试验快照粗筛（' + esc(meta.snapshotDate || '演示快照') + ' · 共 ' + pool.length + ' 条），未核对完整入排标准，严禁作入组资格承诺。</p>' +
      '<nav class="subnav" role="tablist" aria-label="临床研究子页面">' +
        [['match', '按宝宝档案粗筛'], ['search', '检索全部试验（0分数）'], ['saved', '收藏与跟进（' + p.savedTrials.length + '）']].map(function (s) {
          var isSel = state.clinicalSub === s[0];
          return '<button type="button" role="tab" aria-selected="' + isSel + '" class="subnav-btn' + (isSel ? ' active' : '') + '" data-clinical-sub="' + s[0] + '">' + s[1] + '</button>';
        }).join('') +
      '</nav></div>';

    if (state.clinicalSub === 'search') {
      var kw = state.searchKw.trim().toLowerCase();
      var filtered = pool.filter(function (t) {
        if (state.searchType !== 'ALL' && (t.studyType || '').indexOf(state.searchType) < 0) return false;
        if (!kw) return true;
        return (t.title + ' ' + t.trialKey + ' ' + t.registry).toLowerCase().indexOf(kw) >= 0;
      });
      var sRows = filtered.map(function (t) {
        return '<div class="card" style="margin-bottom:10px">' +
          '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
            '<strong>' + esc(t.title) + '</strong>' +
            '<span class="pill">' + esc(t.registry + ' · ' + t.trialKey) + '</span>' +
          '</div>' +
          '<p class="muted" style="margin:6px 0">研究类型：' + esc(t.studyType || '未标明') + ' · 状态：' + esc(t.status || '未知') + '</p>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button type="button" class="btn sm primary" data-action="save-trial" data-key="' + esc(t.trialKey) + '">收藏待问医生</button>' +
            (t.url ? '<button type="button" class="btn sm" data-action="open-url" data-url="' + esc(t.url) + '">官方登记原文 ↗</button>' : '') +
          '</div></div>';
      }).join('');
      return poolHeader +
        '<div class="card" style="margin-bottom:12px"><div class="form-row">' +
          '<label class="field">关键词检索<input id="trial-search-kw" value="' + esc(state.searchKw) + '" placeholder="PPHN / nitric oxide / sildenafil" /></label>' +
          '<label class="field">研究类型<select id="trial-search-type"><option value="ALL">全部</option><option value="Interventional">干预性</option><option value="Observational">观察性</option></select></label>' +
        '</div></div>' + (sRows || '<div class="card">当前条件下暂无匹配条目。</div>');
    }

    if (state.clinicalSub === 'saved') {
      var savedCards = p.savedTrials.map(function (s) {
        var t = pool.find(function (x) { return x.trialKey === s.trialKey; }) || { title: s.trialKey, registry: '未知' };
        return '<div class="card" style="margin-bottom:10px">' +
          '<strong>' + esc(t.title) + '</strong>' +
          '<p class="muted">登记号：' + esc(s.trialKey) + ' · 收藏日期：' + esc(s.savedOn) + ' · 状态：' + esc(s.state) + '</p>' +
          '<button type="button" class="btn sm" data-action="remove-saved-trial" data-key="' + esc(s.trialKey) + '">移出收藏</button>' +
        '</div>';
      }).join('');
      return poolHeader + (savedCards || '<div class="card">暂未收藏临床试验条目。</div>');
    }

    var cards = pool.filter(function (t) { return !state.dismissedTrials[t.trialKey]; }).map(function (t) {
      var res = global.matchTrial(p.meta, t);
      var pctText = res.pct === null ? '待补充' : (res.pct + '%');
      var evRows = res.evidence.map(function (ev) {
        var sym = ev.status === 'match' ? '✓' : (ev.status === 'mismatch' ? '✕' : '?');
        return '<li><strong>[' + sym + '] ' + esc(ev.label) + '：</strong>宝宝=' + esc(ev.patientValue) + ' | 试验=' + esc(ev.requirement) + '</li>';
      }).join('');
      return '<div class="card" style="margin-bottom:12px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<strong>' + esc(t.title) + '</strong>' +
          '<span class="pill accent">登记字段符合度：' + esc(res.tierLabel + ' · ' + pctText) + '</span>' +
        '</div>' +
        '<p class="muted" style="margin:6px 0">' + esc(res.denomText) + ' · ' + esc(t.registry + ' ' + t.trialKey) + '</p>' +
        '<ul style="margin:6px 0 10px;padding-left:18px;font-size:12.5px">' + evRows + '</ul>' +
        '<p class="muted" style="font-size:12px">' + esc(res.disclaimer) + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button type="button" class="btn sm primary" data-action="save-trial" data-key="' + esc(t.trialKey) + '">收藏待问医生</button>' +
          '<button type="button" class="btn sm" data-action="dismiss-trial" data-key="' + esc(t.trialKey) + '">暂不显示</button>' +
          (t.url ? '<button type="button" class="btn sm" data-action="open-url" data-url="' + esc(t.url) + '">查看官方登记 ↗</button>' : '') +
        '</div></div>';
    }).join('');
    return poolHeader + (cards || '<div class="card">暂无可展示条目。</div>');
  }

  function renderMind(p) {
    var subtabs = '<nav class="subnav" role="tablist" aria-label="心理与照护子页面">' +
      [['feel', '父母当下感受（双主体）'], ['burden', 'NICU 陪护与家庭负担'], ['private', '个人私密备忘']].map(function (s) {
        var isSel = state.mindSub === s[0];
        return '<button type="button" role="tab" aria-selected="' + isSel + '" class="subnav-btn' + (isSel ? ' active' : '') + '" data-mind-sub="' + s[0] + '">' + s[1] + '</button>';
      }).join('') + '</nav>';
    var list = (p.mind || []).filter(function (m) {
      if (state.mindSub === 'private') return m.is_private;
      return m.kind === state.mindSub && !m.is_private;
    });
    var rows = list.map(function (m, idx) {
      return '<div class="card" style="margin-bottom:10px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
          '<strong>' + esc(m.role + ' · ' + m.date) + '</strong>' +
          '<button type="button" class="btn sm" data-action="toggle-privacy" data-id="' + esc(m.id) + '" data-idx="' + idx + '">' + (m.is_private ? '已设私密（点击公开）' : '设为私密（不进AI/导出）') + '</button>' +
        '</div>' +
        '<p style="margin:6px 0 0">' + esc(m.text) + '</p>' +
      '</div>';
    }).join('');
    return subtabs +
      '<div class="card" style="margin-bottom:12px">' +
        '<form id="form-mind"><div class="form-row">' +
          '<label class="field">记录主体<select name="role"><option>母亲</option><option>父亲</option><option>其他照护家属</option></select></label>' +
          '<label class="field">内容<input name="text" required placeholder="记录 NICU 探视感受、送奶/参保协调或照护压力" /></label>' +
        '</div>' +
        '<label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;margin-right:10px"><input type="checkbox" name="is_private" ' + (state.mindSub === 'private' ? 'checked' : '') + ' /> 设为私密（导出与 AI 草稿默认排除）</label>' +
        '<button type="submit" class="btn primary">保存记录</button></form>' +
      '</div>' + (rows || '<div class="card">当前分类暂无记录。</div>');
  }

  function renderReportsAndSettings(p) {
    var topTabs = '<nav class="subnav" role="tablist" aria-label="报告与设置子页面">' +
      [['archive', '报告归档'], ['import', '导入解析（MinerU）'], ['settings', '全局设置']].map(function (s) {
        var isSel = state.reportsSub === s[0];
        return '<button type="button" role="tab" aria-selected="' + isSel + '" class="subnav-btn' + (isSel ? ' active' : '') + '" data-reports-sub="' + s[0] + '">' + s[1] + '</button>';
      }).join('') + '</nav>';

    if (state.reportsSub === 'archive') {
      var rows = p.reports.map(function (r) {
        return '<tr><td>' + esc(r.title) + '</td><td>' + esc(r.date) + '</td><td>' + esc(r.type) + '</td><td>' + esc(r.status) + '</td><td>' + esc(r.source) + '</td></tr>';
      }).join('');
      return topTabs + '<div class="card"><h2>报告归档</h2><div class="table-wrap"><table><thead><tr><th>名称</th><th>日期</th><th>类型</th><th>状态</th><th>来源</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    }

    if (state.reportsSub === 'import') {
      var candHtml = state.importCandidates.length ? state.importCandidates.map(function (c, i) {
        return '<tr><td><input type="checkbox" class="cand-chk" data-idx="' + i + '" checked /></td><td>' + esc(c.metricCode) + '</td><td>' + esc(c.valueRaw) + '</td><td>' + esc(c.unitRaw || '') + '</td><td>' + esc(c.occurredAt || '') + '</td><td>' + esc(c.channel || 'local') + '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="muted">暂无待核对候选指标，请先选择血气/心超/出院小结抽取。</td></tr>';

      return topTabs + '<div class="card" style="margin-bottom:12px">' +
        '<h2>导入解析（四步指南 · 候选需人工核对才入库）</h2>' +
        '<ol class="mineru-steps"><li>① 选择血气单、心超报告或出院小结文本/PDF/图片</li><li>② 本机文本不出本机；云端仅在点「开始解析」后外发至 mineru.net</li><li>③ 抽取结果先入候选池（in_use=0）</li><li>④ 逐条核对勾选后确认入库（重复项自动进 conflicts）</li></ol>' +
        '<label style="display:block;margin:8px 0;font-size:12.5px"><input type="checkbox" id="mineru-consent" /> 我已阅读知情条款：选择云端 PDF/图片解析时，原件将上传至 mineru.net，点击「开始解析」前不会上传。</label>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
          '<input type="file" id="mineru-file-input" accept=".txt,.md,.csv,.pdf,.png,.jpg,.jpeg" />' +
          '<button type="button" class="btn primary" id="btn-mineru-extract-local">本机文本抽取</button>' +
          '<button type="button" class="btn soft" id="btn-mineru-cloud">开始解析（云端 MinerU）</button>' +
        '</div></div>' +
        '<div class="card"><h3>待核对候选表（in_use=0）</h3>' +
        '<div class="table-wrap"><table><thead><tr><th>采用</th><th>指标编码</th><th>数值</th><th>单位</th><th>日期</th><th>通道</th></tr></thead><tbody>' + candHtml + '</tbody></table></div>' +
        '<button type="button" class="btn primary" id="btn-mineru-verify" style="margin-top:10px">确认勾选入库</button></div>';
    }

    var setTabs = '<nav class="subnav" role="tablist" aria-label="全局设置项">' +
      [['datadir', '数据目录'], ['trials', '临床数据库'], ['mineru', 'MinerU 密钥']].map(function (s) {
        var isSel = state.settingsSub === s[0];
        return '<button type="button" role="tab" aria-selected="' + isSel + '" class="subnav-btn sm' + (isSel ? ' active' : '') + '" data-settings-sub="' + s[0] + '">' + s[1] + '</button>';
      }).join('') + '</nav>';

    if (state.settingsSub === 'datadir') {
      return topTabs + setTabs + '<div class="card"><h2>本机资料目录设置</h2>' +
        '<p>当前目录：<strong>' + esc(state.dataDir || '未挂载') + '</strong>（来源：' + esc(state.dataDirSource) + '）</p>' +
        '<p class="muted">为保护隐私，主目录、桌面、下载根目录及 /tmp 一律拒绝。</p>' +
        '<button type="button" class="btn primary" data-action="pick-data-dir">选择资料目录</button></div>';
    }
    if (state.settingsSub === 'trials') {
      var meta = D.SNAPSHOT_META || {};
      var chRows = (meta.channels || []).map(function (c) {
        return '<li>' + esc(c.sourceId) + '：<strong>' + esc(c.state) + '</strong></li>';
      }).join('');
      return topTabs + setTabs + '<div class="card"><h2>临床试验快照状态</h2>' +
        '<p>快照日期：' + esc(meta.snapshotDate || '演示快照') + ' · 总条数：' + (meta.recordCount || 0) + ' · 相关：' + (meta.relevant || 0) + '</p>' +
        '<ul>' + chRows + '</ul>' +
        '<p class="muted">相关 0 不代表「没有研究」，检索词命中才进池、通道召回有限；FAILED 通道不计入已查过。</p></div>';
    }
    var ms = state.mineruStatus || { configured: false, masked: '未配置', source: 'none', path: '~/.gt-workbench/pphn/mineru-token' };
    return topTabs + setTabs + '<div class="card"><h2>MinerU 解析密钥设置（0600 本机落盘）</h2>' +
      '<p>当前状态：<strong>' + esc(ms.masked || '未配置') + '</strong> · 来源：' + esc(ms.source || 'none') + ' · 路径：<code>' + esc(ms.path || '') + '</code></p>' +
      '<ol class="mineru-steps"><li>① 访问 mineru.net 申请 API Token</li><li>② 在下方粘贴并保存（仅写入本机 0600 密钥文件，不入库不进日志）</li><li>③ 回到「报告与设置 → 导入解析」上传血气/心超单</li><li>④ 逐条核对候选后入库</li></ol>' +
      '<form id="form-mineru-token"><div class="form-row"><label class="field">MinerU API Token<input name="token" type="password" placeholder="粘贴你的 MinerU Token" required /></label></div>' +
      '<button type="submit" class="btn primary">保存 Token 到本机密钥文件</button></form></div>';
  }

  function renderModal() {
    var root = document.getElementById('modal-root');
    if (!root) return;
    if (!state.modalOpen) { root.hidden = true; root.innerHTML = ''; return; }
    root.hidden = false;
    var pList = Object.values(state.profiles).map(function (prof) {
      var active = prof.profileKey === state.activeProfileKey;
      var badge = prof.is_demo ? '<span class="pill warn">合成示例</span>' : '<span class="pill ok">自建档案</span>';
      return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border)">' +
        '<div><strong>' + esc(prof.name) + '</strong> ' + badge + '<div class="muted">' + esc(prof.tag || '') + '</div></div>' +
        '<button type="button" class="btn sm ' + (active ? 'primary' : '') + '" data-action="switch-profile" data-key="' + esc(prof.profileKey) + '">' + (active ? '当前使用' : '切换') + '</button>' +
      '</div>';
    }).join('');

    root.innerHTML = '<div class="modal-backdrop"><div class="modal-card" role="dialog" aria-modal="true" aria-label="档案管理">' +
      '<div class="modal-head"><strong>档案管理（切换或新建宝宝档案）</strong><button type="button" class="btn sm" data-action="close-modal">关闭</button></div>' +
      '<div class="modal-body">' +
        '<div style="margin-bottom:14px">' + pList + '</div>' +
        '<h3>新建我的档案（' + (apiBase() != null ? '写入本机 SQLite 数据库' : '演示态，刷新重置') + '）</h3>' +
        '<form id="form-create-profile">' +
          '<label class="field" style="margin-bottom:8px">宝宝昵称/档案名<input name="name" required placeholder="例如：小禾宝宝" /></label>' +
          '<label class="field" style="margin-bottom:8px">当前阶段标签<input name="tag" placeholder="例如：NICU iNO 撤离中 / 出院随访期" /></label>' +
          '<label class="field" style="margin-bottom:10px">已确认分流/心超与呼吸支持经过<textarea name="conditionNote" rows="2" placeholder="仅填写已确认报告内容"></textarea></label>' +
          '<button type="submit" class="btn primary">创建并切换到新档案</button>' +
        '</form>' +
      '</div></div></div>';
  }

  function render() {
    renderTopStatus();
    renderNav();
    var main = document.getElementById('main');
    if (!main) return;
    var p = currentProfile();
    if (state.page === 'dashboard') main.innerHTML = renderDashboard(p);
    else if (state.page === 'shunt') main.innerHTML = renderShunt(p);
    else if (state.page === 'metrics') main.innerHTML = renderMetrics(p);
    else if (state.page === 'timeline') main.innerHTML = renderTimeline(p);
    else if (state.page === 'care') main.innerHTML = renderCare(p);
    else if (state.page === 'clinical') main.innerHTML = renderClinical(p);
    else if (state.page === 'mind') main.innerHTML = renderMind(p);
    else if (state.page === 'reports') main.innerHTML = renderReportsAndSettings(p);
    renderModal();
    if (global.DiseasePrimer && typeof global.DiseasePrimer.mount === 'function') {
      global.DiseasePrimer.mount();
    }
    if (global.SHOW_STYLE_PICKER && global.StylePicker && typeof global.StylePicker.mount === 'function') {
      var slot = document.getElementById('style-picker-slot');
      if (slot) global.StylePicker.mount(slot);
    }
  }

  document.addEventListener('click', async function (e) {
    var navBtn = e.target.closest('[data-nav]');
    if (navBtn) { state.page = navBtn.getAttribute('data-nav'); render(); return; }
    var cSub = e.target.closest('[data-clinical-sub]');
    if (cSub) { state.clinicalSub = cSub.getAttribute('data-clinical-sub'); render(); return; }
    var rSub = e.target.closest('[data-reports-sub]');
    if (rSub) {
      state.reportsSub = rSub.getAttribute('data-reports-sub');
      if (state.reportsSub === 'settings' && apiBase() != null) {
        var ms = await apiGet('/mineru/status');
        if (ms && ms.ok) state.mineruStatus = ms;
      }
      render();
      return;
    }
    var sSub = e.target.closest('[data-settings-sub]');
    if (sSub) {
      state.settingsSub = sSub.getAttribute('data-settings-sub');
      if (state.settingsSub === 'mineru' && apiBase() != null) {
        var ms2 = await apiGet('/mineru/status');
        if (ms2 && ms2.ok) state.mineruStatus = ms2;
      }
      render();
      return;
    }
    var mSub = e.target.closest('[data-mind-sub]');
    if (mSub) { state.mindSub = mSub.getAttribute('data-mind-sub'); render(); return; }

    var act = e.target.closest('[data-action]');
    if (!act) return;
    var action = act.getAttribute('data-action');
    if (action === 'toggle-font') {
      document.body.classList.toggle('large');
      var pressed = document.body.classList.contains('large');
      act.setAttribute('aria-pressed', pressed ? 'true' : 'false');
      return;
    }
    if (action === 'open-settings') {
      state.page = 'reports';
      state.reportsSub = 'settings';
      render();
      return;
    }
    if (action === 'about') {
      state.page = 'reports';
      state.reportsSub = 'archive';
      render();
      return;
    }
    if (action === 'open-profiles') { state.modalOpen = 'profiles'; renderModal(); return; }
    if (action === 'close-modal') { state.modalOpen = null; renderModal(); return; }
    if (action === 'pick-data-dir') { await pickDataDir(); return; }
    if (action === 'switch-profile') {
      state.activeProfileKey = act.getAttribute('data-key');
      state.modalOpen = null;
      state.pinnedPoint = null;
      state.flippedCards = {};
      render();
      return;
    }
    if (action === 'flip-card') {
      var code = act.getAttribute('data-code');
      state.flippedCards[code] = !state.flippedCards[code];
      render();
      return;
    }
    if (action === 'toggle-fold') {
      var fid = act.getAttribute('data-id');
      state.expandedFolds[fid] = !state.expandedFolds[fid];
      render();
      return;
    }
    if (action === 'pin-point') {
      state.pinnedPoint = act.getAttribute('data-id');
      render();
      return;
    }
    if (action === 'save-trial') {
      var tk = act.getAttribute('data-key');
      var prof = currentProfile();
      if (!prof.savedTrials.some(function (s) { return s.trialKey === tk; })) {
        prof.savedTrials.push({ trialKey: tk, savedOn: new Date().toISOString().slice(0, 10), state: '准备问' });
        toast('已收藏到「收藏与跟进」');
      }
      render();
      return;
    }
    if (action === 'dismiss-trial') {
      state.dismissedTrials[act.getAttribute('data-key')] = true;
      toast('已暂不显示该条目（零副作用）');
      render();
      return;
    }
    if (action === 'remove-saved-trial') {
      var rtk = act.getAttribute('data-key');
      var pr = currentProfile();
      pr.savedTrials = pr.savedTrials.filter(function (s) { return s.trialKey !== rtk; });
      toast('已移出收藏');
      render();
      return;
    }
    if (action === 'open-url') {
      openExternalUrl(act.getAttribute('data-url'));
      return;
    }
    if (action === 'toggle-privacy') {
      var mid = act.getAttribute('data-id');
      var prf = currentProfile();
      var item = (prf.mind || []).find(function (x) { return x.id === mid; });
      if (!item) return;
      var nextVal = !item.is_private;
      item.is_private = nextVal;
      render();
      if (apiBase() != null) {
        var pRes = await apiPost('/privacy', { profileKey: prf.profileKey, kind: 'mind', id: mid, isPrivate: nextVal });
        if (!pRes || !pRes.ok) {
          item.is_private = !nextVal;
          render();
          toast('隐私状态保存失败，已回退');
        } else {
          toast('已更新隐私状态并保存到本机数据库');
        }
      } else {
        toast('演示态，刷新重置');
      }
      return;
    }
    if (action === 'ask-ai-summary') {
      var pSum = currentProfile();
      var nonPrivQ = sharedOnly(pSum.questions).map(function (q) { return '- ' + q.text; }).join('\n');
      sendAgentDraft('查房前病情整理', '档案：' + pSum.name + '\n阶段：' + pSum.meta.stageLabel + '\n待问问题：\n' + (nonPrivQ || '暂无'));
      return;
    }
    if (action === 'ask-ai-questions') {
      var pQ = currentProfile();
      var qs = sharedOnly(pQ.questions).map(function (q) { return '- ' + q.text; }).join('\n');
      sendAgentDraft('NICU / 随访提问清单', qs || '暂无待问问题');
      return;
    }
    if (action === 'view-report') {
      var rTitle = act.getAttribute('data-title') || '报告详情';
      if (typeof global.createPageView === 'function') {
        var pv = global.createPageView({ id: 'report-detail-view' });
        pv.open({
          title: rTitle,
          subtitle: currentProfile().name,
          bodyHtml: '<div class="card"><p>报告名称：<strong>' + esc(rTitle) + '</strong></p><p class="muted">本视图用于查看已归档报告与结构化摘要，如需补录指标请前往「报告与设置 → 导入解析」。</p></div>'
        });
      }
      return;
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'toggle-tx-lane') {
      state.showTxLane = e.target.checked;
      render();
      return;
    }
    if (e.target.classList.contains('metric-toggle')) {
      var val = e.target.value;
      if (e.target.checked) {
        if (state.selectedMetrics.length >= MAX_CHART_METRICS) {
          e.target.checked = false;
          toast('最多同时叠加 ' + MAX_CHART_METRICS + ' 项指标（已自动回弹）');
          return;
        }
        if (state.selectedMetrics.indexOf(val) < 0) state.selectedMetrics.push(val);
      } else {
        state.selectedMetrics = state.selectedMetrics.filter(function (c) { return c !== val; });
      }
      render();
      return;
    }
    if (e.target.id === 'trial-search-type') {
      state.searchType = e.target.value;
      render();
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'trial-search-kw') {
      state.searchKw = e.target.value;
      render();
    }
  });

  document.addEventListener('submit', async function (e) {
    var form = e.target;
    if (form.id === 'form-create-profile') {
      e.preventDefault();
      var fd = new FormData(form);
      var name = String(fd.get('name') || '').trim();
      if (!name) return;
      var tag = String(fd.get('tag') || '自建真实档案').trim();
      var cond = String(fd.get('conditionNote') || '').trim();
      var key = 'user-' + Date.now();
      var newProf = {
        profileKey: key, name: name, tag: tag, is_demo: 0,
        createdOn: new Date().toISOString().slice(0, 10),
        meta: {
          stageLabel: tag, subtypeNote: cond || '家长自建档案',
          conditionNote: cond || '新生儿持续肺动脉高压（PPHN）',
          echoConfirmed: '', inoStatus: '', preferInterventional: true
        },
        actionPlan: ['核对首次录入的血气、心超与 SpO₂ 记录'],
        shunts: [], labs: [], treatments: [], questions: [], hospitals: [], reports: [], mind: [], savedTrials: []
      };
      if (apiBase() != null) {
        var cRes = await apiPost('/profiles', { profileKey: key, name: name, tag: tag, conditionNote: cond });
        if (!cRes || !cRes.ok) { toast('新建档案失败：' + ((cRes && cRes.error) || '请重试')); return; }
        if (cRes.profile) newProf = cRes.profile;
      }
      state.profiles[key] = newProf;
      state.activeProfileKey = key;
      state.modalOpen = null;
      toast('已创建并切换到档案：' + name);
      render();
      return;
    }

    if (form.id === 'form-shunt') {
      e.preventDefault();
      var p = currentProfile();
      var fdS = new FormData(form);
      var item = {
        id: 'sh-' + Date.now(),
        date: String(fdS.get('date') || ''),
        category: String(fdS.get('category') || ''),
        title: String(fdS.get('title') || ''),
        result: String(fdS.get('result') || ''),
        status: String(fdS.get('status') || '已确认'),
        source: '家长手工录入'
      };
      p.shunts.unshift(item);
      if (apiBase() != null) await apiPost('/shunts', Object.assign({ profileKey: p.profileKey }, item));
      toast('已保存分流/呼吸记录');
      render();
      return;
    }

    if (form.id === 'form-lab') {
      e.preventDefault();
      var pL = currentProfile();
      var fdL = new FormData(form);
      var code = String(fdL.get('code') || 'pre_spo2');
      var def = D.METRIC_DEFS.find(function (m) { return m.code === code; }) || D.METRIC_DEFS[0];
      var lab = {
        id: 'lab-' + Date.now(),
        code: code,
        value: Number(fdL.get('value')),
        unit: def.unit,
        date: String(fdL.get('date') || ''),
        org: String(fdL.get('org') || '本院 NICU'),
        method: '手工录入',
        refRange: def.refRange,
        source: '家长录入'
      };
      pL.labs.push(lab);
      if (apiBase() != null) await apiPost('/labs', Object.assign({ profileKey: pL.profileKey }, lab));
      toast('已保存指标：' + def.title + ' = ' + lab.value);
      render();
      return;
    }

    if (form.id === 'form-treatment') {
      e.preventDefault();
      var pT = currentProfile();
      var fdT = new FormData(form);
      var tx = {
        id: 'tx-' + Date.now(),
        kind: 'ino',
        date: String(fdT.get('date') || ''),
        endDate: String(fdT.get('date') || ''),
        title: String(fdT.get('title') || ''),
        category: '治疗与随访',
        detail: String(fdT.get('detail') || ''),
        status: '已记录',
        org: '家长录入'
      };
      pT.treatments.push(tx);
      if (apiBase() != null) await apiPost('/treatments', Object.assign({ profileKey: pT.profileKey }, tx));
      toast('已保存治疗/随访事件');
      render();
      return;
    }

    if (form.id === 'form-question') {
      e.preventDefault();
      var pQ = currentProfile();
      var fdQ = new FormData(form);
      var q = { id: 'q-' + Date.now(), date: new Date().toISOString().slice(0, 10), text: String(fdQ.get('text') || ''), status: '待问医生', is_private: false };
      pQ.questions.push(q);
      if (apiBase() != null) await apiPost('/questions', Object.assign({ profileKey: pQ.profileKey }, q));
      toast('已保存待问医生问题');
      render();
      return;
    }

    if (form.id === 'form-mind') {
      e.preventDefault();
      var pM = currentProfile();
      var fdM = new FormData(form);
      var isPriv = Boolean(fdM.get('is_private'));
      var m = {
        id: 'm-' + Date.now(),
        kind: isPriv ? 'private' : (state.mindSub === 'private' ? 'feel' : state.mindSub),
        role: String(fdM.get('role') || '母亲'),
        date: new Date().toISOString().slice(0, 10),
        text: String(fdM.get('text') || ''),
        impact: isPriv ? '个人隐私' : '照护记录',
        is_private: isPriv
      };
      pM.mind.push(m);
      if (apiBase() != null) await apiPost('/mind', Object.assign({ profileKey: pM.profileKey }, m));
      toast('已保存心理与照护记录');
      render();
      return;
    }

    if (form.id === 'form-mineru-token') {
      e.preventDefault();
      var fdTk = new FormData(form);
      var tok = String(fdTk.get('token') || '').trim();
      if (!tok) return;
      if (apiBase() != null) {
        var rTk = await apiPost('/mineru/token', { token: tok });
        if (rTk && rTk.ok) {
          state.mineruStatus = rTk;
          toast('MinerU Token 已加密落盘（0600）');
          render();
          return;
        }
      }
      toast('演示态无法写入本机 0600 密钥文件，请在 DSH 服务态操作');
    }
  });

  async function initFromBackend() {
    if (apiBase() == null) { render(); return; }
    var boot = await apiGet('/bootstrap');
    if (boot && boot.ok) {
      if (boot.profiles) state.profiles = boot.profiles;
      if (boot.activeProfileKey) state.activeProfileKey = boot.activeProfileKey;
      if (boot.dataDir) { state.dataDir = boot.dataDir; state.dataDirSource = 'host'; }
      if (boot.trials) D.TRIAL_SNAPSHOT = boot.trials;
      if (boot.snapshotMeta) D.SNAPSHOT_META = boot.snapshotMeta;
    }
    render();
  }

  initFromBackend();
})(typeof window !== 'undefined' ? window : globalThis);
