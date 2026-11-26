# 小氧宝（OxyPal）开发进度 · PROGRESS

- **病种**：新生儿持续肺动脉高压（Persistent Pulmonary Hypertension of the Newborn, PPHN · 罕见病 #59 / 350）
- **品牌**：小氧宝 OxyPal · slug：`pphn` · 包名：`@xyb-community/pphn-workbench`
- **认领 Issue**：`xyb-openharness-dsh-plugins/.github#160`
- **当前里程碑**：M0–M6 全周期已完成并装机

| 里程碑 | 状态 | 闸口 | 结论 |
| --- | --- | --- | --- |
| M0 骨架 | ✅ 完成 | — | `xyb-workbench-starter` 初始化、`cordis.patch.yml` 配 `config.root` |
| M1 调研与 SPEC | ✅ 完成 | G1 | 自动签认通过（待晨审追认）：10 主题医学约束 + DIFF-MATRIX 12.5% + HVT X1–X4 |
| M2 原型 | ✅ 完成 | G2 | `probe-pphn-m2` 8/8 路由 + `probe-disease-primer` 10/10 + 4 张实渲截图 |
| M3 数据模型 | ✅ 完成 | G3 | `schema/0001_initial.sql`（17 表，零判读列） |
| M4 临床库 | ✅ 完成 | — | `fetch-pphn-trials-2026.mjs` 真实快照（0 条，24 条通道终态如实记录），`check-trial-snapshot` PASS |
| M5 开发版 | ✅ 完成 | V1 | `npm run build`、`npm run check` 全绿、`npm test` 8/8 PASS |
| M6 装机核验 | ✅ 完成 | V2/V3 | `npm pack` + 装机至 DSH Desktop `profiles/web` + git push origin main |
