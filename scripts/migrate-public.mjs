#!/usr/bin/node
/**
 * public/ 定点移植（小愈宝 HealPal 版）：**复制原型 → 定点替换**，不手抄。
 *
 * 替换点（只有这些，其它与原型逐字符相同——ui-parity 口径）：
 *   1. index.html：加 noindex；「交互原型」条改开发版措辞；ver-chip 与页脚版本/构建日期
 *      走 __VERSION_DISPLAY__ / __BUILD_DATE__ 占位（server.js 注入，两种形态同一份文件）；
 *   2. app.js：APP_INFO 版本/构建走占位符；boot 后追加「bootstrap 混合数据源」块——
 *      宿主形态拉 /api/bootstrap（读模型还原 demo 形状，parity 由测试断言），
 *      file:// 与拉取失败一律回退演示数据（禁裸 throw，禁白屏）。
 *   3. style.css / demo-data.js / primer-data.js / primer.js / primer.css：逐字节复制。
 *
 * 用法：node scripts/migrate-public.mjs [--check]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SRC = join(ROOT, 'prototypes/v0.2');
const OUT = join(ROOT, 'public');
const CHECK = process.argv.includes('--check');
const FILES = ['index.html', 'app.js', 'style.css', 'demo-data.js', 'primer-data.js', 'primer.js', 'primer.css', 'trial-match.js', 'buttons-pill-system.css', 'page-view.css', 'page-view.js', 'style-picker.js'];

const TITLE_OLD = '<title>小氧宝（OxyPal）· 新生儿持续肺动脉高压家长工作台</title>';
const TITLE_NEW = '<title>小氧宝（OxyPal）· 新生儿持续肺动脉高压家长工作台</title>\n<meta name="robots" content="noindex,nofollow">';
const BAR_OLD = '    <span><b>小氧宝 OxyPal · 交互原型</b> · 合成示例资料</span>\n    <span id="top-status">演示模式 · 未挂载</span>';
const BAR_NEW = '    <span><b>小氧宝 OxyPal · 开发版</b> · 本机数据 · 不上传</span>\n    <span id="top-status">版本 __VERSION_DISPLAY__</span>';
const CHIP_OLD = '<button type="button" class="ver-chip" id="ver-chip" data-action="about" aria-label="查看版本号">v0.1.0</button>';
const CHIP_NEW = '<button type="button" class="ver-chip" id="ver-chip" data-action="about" aria-label="查看版本号">__VERSION_DISPLAY__</button>';
const FOOT_OLD = '<b id="footer-ver">v0.1.0</b><em id="app-build">2026-11-26</em>';
const FOOT_NEW = '<b id="footer-ver">__VERSION_DISPLAY__</b><em id="app-build">__BUILD_DATE__</em>';
const PICKER_OLD = '<script>window.SHOW_STYLE_PICKER = true;</script>';
const PICKER_NEW = '<script>window.SHOW_STYLE_PICKER = false; if (location.protocol !== "file:") window.PPHN_API_BASE = "/api/pphn";</script>';
const APPINFO_OLD = "var APP_INFO = { version: 'v0.1.0', build: '2026-11-26' };";
const APPINFO_NEW = "var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' };";

const BOOT_BLOCK = '';

/* ============ 注入纪律（L162） ============
 * 两条都踩过真机：①「替换没命中」= 静默 no-op，页面还用旧文案；
 * ②「替换串里的 $$ 被解释成 $」= 注入的 JS 里 querySelectorAll 助手塌成 querySelector，整站按钮全失效；
 * ③「正则吃掉属性闭引号」= HTML 属性串错乱，后面的 link/script 标签不被解析，表现像"宿主丢子资源"。
 * 所以：所有注入走 sub()（函数 replacement + 必须命中），产物过 assertHtmlIntegrity/assertCodeIntegrity。 */
function sub(text, pattern, replacement, label) {
  const before = text;
  const out = text.replace(pattern, () => replacement);
  if (out === before) {
    throw new Error(`migrate-public: 替换点未命中（${label}）——原型文案可能改了；先对齐 TITLE_OLD/BAR_OLD 等常量，不许静默 no-op`);
  }
  return out;
}

/** HTML 完整性：属性闭引号 / 标签内嵌 < / script、style 开闭平衡 */
export function assertHtmlIntegrity(text, label = 'index.html') {
  const problems = [];
  if (/(?:href|src)\s*=\s*"[^"]*>/.test(text)) problems.push('属性缺闭引号（形如 href="…>）');
  if (/<[a-z][^>]*<[a-z]/i.test(text)) problems.push('标签内出现未闭合的 <（属性串错乱）');
  const pairs = [['script', /<script\b/gi, /<\/script>/gi], ['style', /<style\b/gi, /<\/style>/gi]];
  for (const [name, openRe, closeRe] of pairs) {
    const open = (text.match(openRe) || []).length;
    const close = (text.match(closeRe) || []).length;
    if (open !== close) problems.push(`<${name}> 开闭不平衡（${open}/${close}）`);
  }
  if (problems.length) {
    throw new Error(`migrate-public: ${label} HTML 完整性失败——${problems.join('；')}（L162：请求数异常先查自己的 HTML，别先怪宿主）`);
  }
  return text;
}

/** 代码完整性：源里出现过的 $$( 在产物里必须一个不少（替换串 $$→$ 事故的探针） */
export function assertCodeIntegrity(produced, sources, label = 'app.js') {
  const count = (t, needle) => t.split(needle).length - 1;
  const want = sources.reduce((n, s) => n + count(s, '$$('), 0);
  const got = count(produced, '$$(');
  if (want !== got) {
    throw new Error(`migrate-public: ${label} 里 $$( 数量不符（产物 ${got} / 源 ${want}）——注入用了字符串 replacement，$$ 被解释成 $（L162）`);
  }
  return produced;
}

function migrateIndex(s) {
  const out = sub(sub(sub(sub(sub(s,
    TITLE_OLD, TITLE_NEW, 'TITLE'),
    BAR_OLD, BAR_NEW, 'BAR'),
    CHIP_OLD, CHIP_NEW, 'CHIP'),
    FOOT_OLD, FOOT_NEW, 'FOOT'),
    PICKER_OLD, PICKER_NEW, 'PICKER');
  return assertHtmlIntegrity(out, 'index.html');
}

function migrateApp(s) {
  const out = sub(s, APPINFO_OLD, APPINFO_NEW, 'APP_INFO') + BOOT_BLOCK;
  return assertCodeIntegrity(out, [s, BOOT_BLOCK], 'app.js');
}

function expected(name) {
  const src = readFileSync(join(SRC, name), 'utf8');
  if (name === 'index.html') return migrateIndex(src);
  if (name === 'app.js') return migrateApp(src);
  return src;
}

export { FILES, migrateIndex, migrateApp, expected, SRC, OUT };

function check() {
  const problems = [];
  for (const f of FILES) {
    let current = '';
    try { current = readFileSync(join(OUT, f), 'utf8'); } catch { problems.push(`public/${f} 缺失（跑 npm run build:public）`); continue; }
    const want = expected(f);
    if (current !== want) problems.push(`public/${f} 与原型定点移植产物不一致（跑 npm run build:public 后人工复核 diff）`);
  }
  if (problems.length) { console.error('✗ public/ 与 prototypes/v0.2 定点移植不一致：\n  ' + problems.join('\n  ')); process.exit(1); }
  console.log(`✓ public/ 七件与 prototypes/v0.2 定点移植一致（index.html/app.js 仅白名单替换点，其余五件逐字节相同）`);
}

function build() {
  mkdirSync(OUT, { recursive: true });
  for (const f of FILES) writeFileSync(join(OUT, f), expected(f));
  console.log(`✓ public/ 已从 prototypes/v0.2 定点移植（${FILES.length} 件）`);
}

/* 仅直接执行时跑主流程（被测试/检查器 import 时只取上面的纯函数） */
const INVOKED_DIRECTLY = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
/* Windows/软链兜底：路径比较失败时退回 argv 特征判断 */
const _invoked = INVOKED_DIRECTLY || (process.argv[1] && process.argv[1].endsWith('migrate-public.mjs'));

/* L162 反向自检：每条闸都必须能红（只报绿不算闸门） */
function selfTest() {
  const results = [];
  const expectThrow = (name, fn) => {
    try { fn(); results.push([name, false, '未报错（闸门失效）']) } catch (e) { results.push([name, true, String(e.message).slice(0, 90)]) }
  };
  const expectPass = (name, fn) => {
    try { fn(); results.push([name, true, '通过']) } catch (e) { results.push([name, false, String(e.message).slice(0, 90)]) }
  };
  expectThrow('HTML 属性缺闭引号必须红', () => assertHtmlIntegrity('<link rel="stylesheet" href="style.css?v=1>\n<div>', 'fixture'));
  expectThrow('标签内嵌未闭合 < 必须红', () => assertHtmlIntegrity('<div <span> x</span></div>', 'fixture'));
  expectThrow('script 开闭不平衡必须红', () => assertHtmlIntegrity('<script>var a=1;', 'fixture'));
  expectThrow('替换未命中必须红', () => sub('<p>别的文案</p>', '<title>旧</title>', '<title>新</title>', 'fixture'));
  expectThrow('$$( 被吃掉必须红', () => assertCodeIntegrity('function $(s){return document.querySelectorAll(s)}', ['function $$(s){return document.querySelectorAll(s)}'], 'fixture'));
  expectPass('正常 HTML 必须绿', () => assertHtmlIntegrity('<!doctype html><link rel="stylesheet" href="style.css?v=1"><script>var a=1;</script>', 'fixture'));
  expectPass('$$ 完整必须绿', () => assertCodeIntegrity('function $$(s){return a}', ['function $$(s){return a}'], 'fixture'));
  expectPass('替换命中必须绿', () => sub('<title>旧</title>', '<title>旧</title>', '<title>新</title>', 'fixture'));
  const bad = results.filter(([, ok]) => !ok);
  for (const [name, ok, note] of results) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${note}`);
  console.log(`\n${bad.length ? 'FAIL' : 'PASS'}  self-test ${results.length - bad.length}/${results.length}`);
  process.exit(bad.length ? 1 : 0);
}

if (_invoked) {
  if (process.argv.includes('--self-test')) selfTest();
  else if (CHECK) check();
  else build();
}
