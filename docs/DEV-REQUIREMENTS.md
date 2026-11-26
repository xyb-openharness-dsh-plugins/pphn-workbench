# 开发需求与可回退默认值 · DEV-REQUIREMENTS

## 一、项目定位
- **产品名称**：小氧宝（OxyPal）· 新生儿持续肺动脉高压（PPHN）家长工作台
- **包名**：`@xyb-community/pphn-workbench`（`slug: pphn`）
- **目标人群**：NICU 患儿父母与出院后照护家属（代记主体）。
- **核心边界**：第 ① 层事实记录 + 第 ② 层家长向解释；**不输出第 ③ 层诊断、预后推断、ECMO 指征判定或调药结论**。所有「下一步如何调整」固定出口为「这一句需要问你的医生」。

## 二、四条不可让步（红线）
1. **配置目录真入口**：顶栏「配置目录」调用 `uiWorkspace.pickDirectory()`（无宿主能力才降级 `showDirectoryPicker`）；客户端与服务端双端硬拒主目录、桌面、下载根目录、`/tmp`；`cordis.patch.yml` 配 `config.root: !!js dshHomePath('pphn')` 且 `dsh/index.js` 真读；选完写入 `app_setting` 重开仍在。
2. **临床试验四段链路完整可用**：建档（仅已确认字段）→ 检索（按条件排不掺分）→ 匹配（`pct = 符合 ÷ 已对照`、待确认按 0 计、`<2` 不给百分数、四档分层）→ 呈现/收藏（`saved_trial`，拒收零副作用）。
3. **demo 之外可新建真实患儿档案并落 SQLite**：档案管理支持「新建我的档案」→ `POST /api/pphn/profiles` → `subjects(..., is_demo=0)`；多档案切换隔离会话、草稿与私密状态；demo 带 `is_demo=1` 不可删改。
4. **模块全量上线，零功能占位**：含 MinerU 六部件（密钥 0600 落盘+掩码 / 导入登记 / 本机抽取+云链实装 / 候选 `in_use=0` / 核对入库+重复进 `conflicts` / 状态回显）全链路打通。

## 三、数据与隐私原则
- 事实与派生分离：OI 区间与 ΔSpO₂ 提示仅在读时对照计算，不落库；不建 `diagnosis`、`risk_level`、`eligible` 等判定列。
- 隐私三出口（导出、摘要、AI 草稿）：代码级默认排除 `is_private=1` 记录。

## 四、患者访谈与临床审核声明
- **患者访谈数**：0（未开展一手患儿父母/家属访谈，所有场景均标明为基于公开指南与 NICU 临床路径的设计假设，演示数据均为合成示例）。
- **临床审核数**：0（未经过新生儿科/儿童心内科医生逐条审核，所有医学阈值与解释文案标注待临床审核）。

## 五、无人值守可回退默认值（待晨审追认）
1. **服务主体**：NICU 患儿父母与出院后照护家属。
2. **病程覆盖**：NICU 急性抢救与 iNO 撤离（Profile A：`pphn-a`）至出院后肺动脉压及神经发育随访（Profile B：`pphn-b`）。
3. **风格默认值**：按钮效果 **C keycap**，色调 **治愈暖纸（warm-paper）**（`SHOW_STYLE_PICKER=true` 仅在原型保留，`migrate-public` 构建期置 `false`）。
4. **MinerU 接入**：全链路接入六部件；无有效云端 Token 时如实标注「云端成功路径未实测」。
5. **品牌命名**：小氧宝 OxyPal（`@xyb-community/pphn-workbench`）。
