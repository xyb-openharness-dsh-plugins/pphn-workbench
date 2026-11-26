# 临床数据与采集口径 · CLINICAL-DATA

## 一、临床试验采集口径（M4 执行）
- **唯一入口**：`unified-trial-mcp`（MCP stdio，`scripts/fetch-pphn-trials-2026.mjs`）
- **四在线通道**：`chinadrugtrials`、`ctv`（ClinicalTrials.gov）、`ictrp`、`chictr_online`
- **检索关键词**：
  1. `persistent pulmonary hypertension of the newborn`
  2. `PPHN`
  3. `inhaled nitric oxide newborn`
  4. `新生儿持续肺动脉高压`
- **相关性判定**：标题或适应症字段命中 `PPHN|persistent pulmonary hypertension|pulmonary hypertension of the newborn|新生儿持续肺动脉高压|一氧化氮` 计入 `relevant`；若某通道 `FAILED`/`TIMEOUT`，严禁计入“已查过”。

## 二、PPHN 核心监测指标与参考口径（仅读时对照，不落库）
- **血氧与分流监测**：
  - 导管前 SpO₂（右手，%）：靶目标通常 91%–95%（需结合主治医嘱）
  - 导管后 SpO₂（下肢，%）：与导管前差值 ΔSpO₂ ≥ 5%–10% 常提示经动脉导管右向左分流
  - 上下肢 SpO₂ 差值 ΔSpO₂（%）
- **氧合与血气**：
  - 氧合指数 OI = `MAP × FiO₂ × 100 / PaO₂`（参考界限：>15 中度、>20–25 重度/iNO 评估参考、≥40 ECMO 评估参考，具体以 NICU 团队评估为准）
  - 动脉血 PaO₂（mmHg）
  - 血乳酸 Lactate（mmol/L）
- **超声心动图与呼吸支持**：
  - 超声估算肺动脉收缩压 PASP（mmHg，基于三尖瓣反流速度 TRV 估算）
  - 吸入一氧化氮 iNO 浓度（ppm，常见起始 20 ppm，随氧合稳定阶梯撤离至 10→5→1→停用）
- **原则**：凡涉及设备差异或个体化胎龄靶目标的项目，仅作趋势展示与读时参考标注，不写入数据库判定列。
