# 强约束台账（DEV-REQUIREMENTS-2026-11-26 · pphn-workbench）

1. **配置目录真入口**：顶栏「资料目录」调用 `uiWorkspace.pickDirectory()`，双端硬拒主目录/桌面/下载根目录/tmp，`cordis.patch.yml` 声明 `config.root: !!js dshHomePath('pphn')`。可验证：`node scripts/check-data-dir.mjs .`。
2. **临床研究四段闭环**：建档（仅已确认字段）→ 条件检索 → 登记字段匹配 → 呈现/收藏，快照如实记录通道终态。可验证：`node scripts/check-trial-chain.mjs . && node scripts/check-trial-matching.mjs . && node scripts/check-trial-snapshot.mjs .`。
3. **患者新建与 SQLite 持久化**：支持在 `pphn-a`、`pphn-b` 两组合成档案之外新建真实档案（`is_demo=0`）并落库。可验证：`node scripts/check-patient-create.mjs .` 与 `test/write-api.test.mjs`。
4. **零判读列与禁词**：`schema/0001_initial.sql` 及页面文案不含 `diagnosis`、`risk_level`、`eligible` 等判读列/禁词。可验证：`node scripts/check-schema-words.mjs . && node scripts/check-wording.mjs .`。
5. **CSS 类零缺失与双门禁前置**：`check` 首位为 `check-frontend-syntax.mjs` 与 `check-css-classes.mjs`（未定义类 = 0）。
6. **默认值（待晨审追认）**：服务主体为 NICU 患儿父母与出院随访照护家属；MinerU 六部件全链路接入；品牌为小氧宝 OxyPal。
