# 交互路径与视觉设计规范 · INTERACTION-DESIGN

## 一、布局与家族基线对齐
- **经典两栏架构**：左侧固定 `.sidebar`（品牌图标「氧 · 小氧宝」、可点档案切换卡片带头像、8 个带线性 SVG 图标的垂直导航项、底部家族暖心文案）+ 右侧 `.work-area`（`.topbar` 面包屑 + 资料目录胶囊 + 设置 + 大字 `Aa` + 主题色「AI 对话」+ 版本徽标 + 疾病概要 `?` 按钮）。
- **二级页签规范**：使用 `<nav class="subnav" role="tablist">` 与 `aria-selected`。
- **风格默认值（无人值守）**：按钮效果 **C keycap**，色调母题 **治愈暖纸（warm-paper）**；原型保留 `style-picker.js`（`SHOW_STYLE_PICKER = true`），构建期 `migrate-public.mjs` 置 `false`。

## 二、核心交互组件路径
1. **3D 翻转指标卡（`.flip-card`）**：固定高度 `194px` + `preserve-3d`，正面显示最新数值/单位/日期/趋势，背面显示计算公式（如 `OI = MAP × FiO₂ × 100 / PaO₂`）与指南参考范围及「这一句需要问你的医生」。
2. **一图秀（`<svg class="chart">`）**：全期各指标独立 min/max 归一化 + Fritsch–Carlson 单调三次 `smoothPath` + 白边立体节点 + 末点避让；单点与主观自评仅画离散节点不连线；顶部独立 iNO 撤离/呼吸支持事件泳道，开关泳道时数值曲线 `path[d]` 坐标字节不变。
3. **32 号折叠卡（`.fold-card`）**：用于「治疗与随访」页，支持点击展开/收起，打印模式自动展开。
4. **疾病概要整页（`primer.js` / `primer-data.js` / `primer.css`）**：四段式结构（`overview` / `pathway` / `landscape` / `sources`），`sections` 为数组且 `landscape` 带 `ordering` 口径，外链全部为可核实官方来源。
5. **危险操作与 AI 草稿边界**：删除操作统一使用「不可恢复」二次确认文案；AI 按钮仅触发 `pphn:agent-draft` 填入草稿框，不自动发送。
