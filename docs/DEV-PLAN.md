# 开发计划（DEV-PLAN · pphn-workbench）

## 1. 选定理由与认领
- **病种**：新生儿持续肺动脉高压（PPHN · 罕见病 #59 / 350 · 小氧宝 OxyPal）
- **认领 Issue**：`xyb-openharness-dsh-plugins/.github#160`（已带 `claim` + `claimed` 标签）
- **选定原因**：R3 罕见新生儿危重症，NICU 期导管前后血氧差、氧合指数 OI、iNO 阶梯撤离及出院后发育随访天然结构化，家长面对高危术语信息差极高。

## 2. 里程碑规划（M0–M9）
- M0 骨架与基线 check
- M1 医学约束调研、用户研究（诚实标注 0 访谈/0 审核）、SPEC 与 G1 签认
- M2 交互原型（两套合成档案 `pphn-a`/`pphn-b`、两栏导航、3D 指标卡、一图秀 iNO 泳道、疾病概要整页）与 G2 签认
- M3 17 表 SQLite Schema 冻结与 G3 签认
- M4 `unified-trial-mcp` 临床试验快照采集与通道终态诚实记录
- M5 全栈 `dsh/` 双形态、MinerU 六部件、14 条自定义 AI 面板契约、8 项单测与 V1
- M6 实渲截图验收、npm pack 与本机 DSH Desktop profile 装机
