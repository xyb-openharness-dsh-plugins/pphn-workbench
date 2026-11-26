/* 小氧宝（OxyPal）· 新生儿持续肺动脉高压（PPHN）家长工作台 · 唯一演示数据源（合成示例） */
(function (global) {
  'use strict';

  var APP_INFO = {
    slug: 'pphn',
    brandZh: '小氧宝',
    brandEn: 'OxyPal',
    title: '小氧宝 · 新生儿持续肺动脉高压家长工作台',
    version: '0.1.0',
    notice: '以下「合成示例」档案仅供界面演示，不代表真实病例；所有指标参考区间与临床决策均需 NICU 主治医生评估。'
  };

  var METRIC_GROUPS = [
    { key: 'spo2_shunt', title: '导管前后血氧监测', order: 1, desc: '右手（导管前）与下肢（导管后）SpO₂ 及差值 ΔSpO₂，反映经动脉导管分流情况' },
    { key: 'oxygenation_gas', title: '氧合指数与血气指标', order: 2, desc: 'OI = MAP × FiO₂ × 100 / PaO₂，结合动脉血 PaO₂ 与乳酸评估氧合与灌注' },
    { key: 'echo_ino', title: '肺动脉压超声与 iNO 支持', order: 3, desc: '超声估算 PASP 与吸入一氧化氮（iNO）浓度 ppm 阶梯变化' },
    { key: 'caregiver_scores', title: '家长照护负荷自评（离散节点）', order: 4, desc: '主观照护压力仅画离散节点，不作连线插值' }
  ];

  var METRIC_DEFS = [
    { code: 'pre_spo2', title: '导管前 SpO₂（右手）', unit: '%', group: 'spo2_shunt', kind: 'numeric', refRange: '91–95%（目标参考）', formula: '右手脉搏血氧饱和度，代表主动脉弓前脑/心脏供氧' },
    { code: 'post_spo2', title: '导管后 SpO₂（下肢）', unit: '%', group: 'spo2_shunt', kind: 'numeric', refRange: '≥ 88%（对照导管前）', formula: '下肢脉搏血氧饱和度，受经动脉导管分流影响' },
    { code: 'delta_spo2', title: '上下肢 SpO₂ 差值 ΔSpO₂', unit: '%', group: 'spo2_shunt', kind: 'numeric', refRange: '< 5%（≥5–10% 提示右向左分流）', formula: 'ΔSpO₂ = 导管前 SpO₂ − 导管后 SpO₂' },
    { code: 'oi', title: '氧合指数 OI', unit: '指数', group: 'oxygenation_gas', kind: 'numeric', refRange: '< 15（>20–25 iNO参考 · ≥40 ECMO参考）', formula: 'OI = MAP(cmH₂O) × FiO₂ × 100 / PaO₂(mmHg)' },
    { code: 'pao2', title: '动脉血氧分压 PaO₂', unit: 'mmHg', group: 'oxygenation_gas', kind: 'numeric', refRange: '50–80 mmHg（新生儿参考）', formula: '动脉血气分析实测氧分压' },
    { code: 'lactate', title: '动脉血乳酸 Lactate', unit: 'mmol/L', group: 'oxygenation_gas', kind: 'numeric', refRange: '0.5–2.2 mmol/L', formula: '反映组织氧供与外周灌注状态' },
    { code: 'pasp', title: '超声估算 PASP', unit: 'mmHg', group: 'echo_ino', kind: 'numeric', refRange: '< 35 mmHg（随日龄回落）', formula: 'PASP ≈ 4 × TRV² + 右房压估测值' },
    { code: 'ino_ppm', title: 'iNO 吸入浓度', unit: 'ppm', group: 'echo_ino', kind: 'numeric', refRange: '0–20 ppm（阶梯撤离）', formula: '选择性肺血管扩张剂吸入浓度，防骤停反跳' },
    { code: 'care_stress', title: '家长焦虑自评（0–10）', unit: '分', group: 'caregiver_scores', kind: 'categorical', refRange: '0–10 主观', formula: '家长当日探视后主观压力自评（离散节点）' }
  ];

  var PROFILES = {
    'pphn-a': {
      profileKey: 'pphn-a',
      name: '乐乐宝宝（合成示例 · NICU 急性期）',
      tag: '合成示例 · iNO 治疗与撤离中',
      is_demo: 1,
      createdOn: '2026-11-22',
      meta: {
        stageLabel: '出生第 4 天 · NICU iNO 阶梯撤离中（合成示例）',
        subtypeNote: '胎龄 39+2 周，羊水胎粪污染后发绀；当前 HFOV + iNO 10 ppm 维持，导管前/后 SpO₂ 差值正逐步缩小',
        conditionNote: '新生儿持续肺动脉高压（PPHN · 胎粪吸入相关）',
        echoConfirmed: '已确认床旁心超 PASP 56 mmHg，TRV 3.5 m/s，PDA/PFO 双向分流',
        inoStatus: '已启动 iNO 20 ppm 阶梯减量至 10 ppm，联合西地那非过渡评估中',
        preferInterventional: true
      },
      actionPlan: [
        '每日探视记录右手与足部 SpO₂ 数值及 iNO 当前 ppm 档位',
        '关注下一轮床旁心超 TRV 与 PDA/PFO 分流方向是否转为左向右',
        '查房时向医生确认 iNO 从 10 ppm 降至 5 ppm 的观察时间窗'
      ],
      shunts: [
        { id: 'sh-a1', date: '2026-11-22', category: '血氧与分流', title: '生后 6 小时上下肢 SpO₂ 监测', result: '导管前 88% / 导管后 76%，ΔSpO₂ = 12%；OI = 26.4', status: '已确认', source: '示例妇幼 NICU' },
        { id: 'sh-a2', date: '2026-11-23', category: '超声心动图', title: '床旁心脏超声（启动 iNO 后 12h）', result: 'TRV 3.7 m/s，估算 PASP 62 mmHg，PFO 及 PDA 仍见右向左为主分流', status: '已确认', source: '示例妇幼心超室' },
        { id: 'sh-a3', date: '2026-11-25', category: '超声心动图', title: '复查床旁心超（iNO 10 ppm）', result: 'TRV 降至 3.1 m/s，估算 PASP 46 mmHg，PDA 呈双向分流', status: '已确认', source: '示例妇幼心超室' }
      ],
      labs: [
        { id: 'la-1', code: 'pre_spo2', value: 88, unit: '%', date: '2026-11-22', org: '示例妇幼 NICU', method: '脉搏氧饱和度', refRange: '91–95%', source: '生后6h' },
        { id: 'la-2', code: 'pre_spo2', value: 93, unit: '%', date: '2026-11-23', org: '示例妇幼 NICU', method: '脉搏氧饱和度', refRange: '91–95%', source: 'iNO 20ppm' },
        { id: 'la-3', code: 'pre_spo2', value: 95, unit: '%', date: '2026-11-25', org: '示例妇幼 NICU', method: '脉搏氧饱和度', refRange: '91–95%', source: 'iNO 10ppm' },
        { id: 'la-4', code: 'post_spo2', value: 76, unit: '%', date: '2026-11-22', org: '示例妇幼 NICU', method: '脉搏氧饱和度', refRange: '≥ 88%', source: '生后6h' },
        { id: 'la-5', code: 'post_spo2', value: 86, unit: '%', date: '2026-11-23', org: '示例妇幼 NICU', method: '脉搏氧饱和度', refRange: '≥ 88%', source: 'iNO 20ppm' },
        { id: 'la-6', code: 'post_spo2', value: 92, unit: '%', date: '2026-11-25', org: '示例妇幼 NICU', method: '脉搏氧饱和度', refRange: '≥ 88%', source: 'iNO 10ppm' },
        { id: 'la-7', code: 'delta_spo2', value: 12, unit: '%', date: '2026-11-22', org: '示例妇幼 NICU', method: '前-后差值', refRange: '< 5%', source: '生后6h' },
        { id: 'la-8', code: 'delta_spo2', value: 7, unit: '%', date: '2026-11-23', org: '示例妇幼 NICU', method: '前-后差值', refRange: '< 5%', source: 'iNO 20ppm' },
        { id: 'la-9', code: 'delta_spo2', value: 3, unit: '%', date: '2026-11-25', org: '示例妇幼 NICU', method: '前-后差值', refRange: '< 5%', source: 'iNO 10ppm' },
        { id: 'la-10', code: 'oi', value: 26.4, unit: '指数', date: '2026-11-22', org: '示例妇幼 NICU', method: '血气+呼吸机', refRange: '< 15', source: '生后6h' },
        { id: 'la-11', code: 'oi', value: 17.8, unit: '指数', date: '2026-11-23', org: '示例妇幼 NICU', method: '血气+呼吸机', refRange: '< 15', source: 'iNO 20ppm' },
        { id: 'la-12', code: 'oi', value: 11.2, unit: '指数', date: '2026-11-25', org: '示例妇幼 NICU', method: '血气+呼吸机', refRange: '< 15', source: 'iNO 10ppm' },
        { id: 'la-13', code: 'pasp', value: 62, unit: 'mmHg', date: '2026-11-23', org: '示例妇幼心超', method: 'TRV估算', refRange: '< 35 mmHg', source: '床旁心超' },
        { id: 'la-14', code: 'pasp', value: 46, unit: 'mmHg', date: '2026-11-25', org: '示例妇幼心超', method: 'TRV估算', refRange: '< 35 mmHg', source: '复查心超' },
        { id: 'la-15', code: 'ino_ppm', value: 20, unit: 'ppm', date: '2026-11-22', org: '示例妇幼 NICU', method: 'iNO输送仪', refRange: '0–20 ppm', source: '起始浓度' },
        { id: 'la-16', code: 'ino_ppm', value: 15, unit: 'ppm', date: '2026-11-24', org: '示例妇幼 NICU', method: 'iNO输送仪', refRange: '0–20 ppm', source: '第1次减量' },
        { id: 'la-17', code: 'ino_ppm', value: 10, unit: 'ppm', date: '2026-11-25', org: '示例妇幼 NICU', method: 'iNO输送仪', refRange: '0–20 ppm', source: '第2次减量' },
        { id: 'la-18', code: 'pao2', value: 48, unit: 'mmHg', date: '2026-11-22', org: '示例妇幼检验', method: '动脉血气', refRange: '50–80 mmHg', source: '生后6h' },
        { id: 'la-19', code: 'pao2', value: 68, unit: 'mmHg', date: '2026-11-25', org: '示例妇幼检验', method: '动脉血气', refRange: '50–80 mmHg', source: 'iNO 10ppm' },
        { id: 'la-20', code: 'lactate', value: 4.1, unit: 'mmol/L', date: '2026-11-22', org: '示例妇幼检验', method: '动脉血气', refRange: '0.5–2.2', source: '生后6h' },
        { id: 'la-21', code: 'lactate', value: 1.8, unit: 'mmol/L', date: '2026-11-25', org: '示例妇幼检验', method: '动脉血气', refRange: '0.5–2.2', source: 'iNO 10ppm' },
        { id: 'la-22', code: 'care_stress', value: 8, unit: '分', date: '2026-11-22', org: '家长自评', method: 'NRS 0-10', refRange: '0–10', source: '入NICU首日' },
        { id: 'la-23', code: 'care_stress', value: 5, unit: '分', date: '2026-11-25', org: '家长自评', method: 'NRS 0-10', refRange: '0–10', source: '减量稳定后' }
      ],
      treatments: [
        { id: 'ta-1', kind: 'vent', date: '2026-11-22', endDate: '2026-11-24', title: '高频振荡通气（HFOV）+ 肺表面活性物质', category: '呼吸支持事件', detail: '维持肺容积、改善顺应性，MAP 14 cmH₂O，FiO₂ 0.85 逐步下调至 0.50', status: '已完成阶段', org: '示例妇幼 NICU' },
        { id: 'ta-2', kind: 'ino', date: '2026-11-22', endDate: '2026-11-26', title: '吸入一氧化氮（iNO）20 → 10 ppm 阶梯撤离', category: 'iNO 治疗阶段', detail: '生后 6 小时 OI 26.4 启动 iNO 20 ppm，氧合稳定后每 12–24 小时阶梯减量', status: '进行中', org: '示例妇幼 NICU' }
      ],
      questions: [
        { id: 'qa-1', date: '2026-11-25', text: '宝宝目前 iNO 降到 10 ppm 后血氧稳定，接下来往 5 ppm 减量时，需要观察哪些反跳信号？', status: '待问医生', is_private: false },
        { id: 'qa-2', date: '2026-11-25', text: '停用 iNO 前是否会评估加用口服西地那非过渡？', status: '待问医生', is_private: false }
      ],
      hospitals: [
        { id: 'ha-1', name: '示例妇幼保健院（新生儿重症监护室 NICU）', role: '当前救治医院', note: '具备高频通气、iNO 与床旁心超能力，已备 ECMO 转运绿色通道' }
      ],
      reports: [
        { id: 'ra-1', title: '生后 6h 动脉血气及呼吸机参数单', date: '2026-11-22', type: '血气报告', status: '已整理', source: '手工录入（合成示例）' },
        { id: 'ra-2', title: '床旁心脏超声 PASP / 分流复查单', date: '2026-11-25', type: '超声报告', status: '已整理', source: '手工录入（合成示例）' }
      ],
      mind: [
        { id: 'ma-1', kind: 'feel', role: '母亲', date: '2026-11-23', text: '在产后病房没能第一时间抱到宝宝，每次看到监护仪数字跳动都特别揪心。', impact: '产后情绪波动', is_private: false },
        { id: 'ma-2', kind: 'burden', role: '父亲', date: '2026-11-25', text: '每天在医院外等待探视和送母乳，同时要协调 NICU 住院押金与医保新生儿参保手续。', impact: '陪护与医保办理', is_private: false }
      ],
      savedTrials: []
    },
    'pphn-b': {
      profileKey: 'pphn-b',
      name: '安安宝宝（合成示例 · 出院随访期）',
      tag: '合成示例 · 已撤离 iNO 随访',
      is_demo: 1,
      createdOn: '2026-08-10',
      meta: {
        stageLabel: '出生第 108 天 · 已撤离 iNO 出院随访（合成示例）',
        subtypeNote: 'NICU 期曾行 iNO 治疗 5 天后顺利撤离，口服西地那非过渡至 2 月龄停药；当前重点追踪心超肺压、听力与神经发育',
        conditionNote: '新生儿持续肺动脉高压（PPHN · 已撤离 iNO 出院随访期）',
        echoConfirmed: '已确认出院后 3 月龄心超 PASP 26 mmHg，卵圆孔闭合，动脉导管闭合',
        inoStatus: '已顺利撤离 iNO 与西地那非，无创氧饱和度稳定',
        preferInterventional: false
      },
      actionPlan: [
        '按期完成 3 月龄听力脑干诱发电位（ABR）复筛',
        '记录居家喂养奶量、呼吸频率与活动后口周肤色',
        '携带出院后心超与发育量表前往儿童保健/随访门诊'
      ],
      shunts: [
        { id: 'sh-b1', date: '2026-08-12', category: '血氧与分流', title: 'NICU 急性期（出生第 2 天）', result: '导管前 90% / 导管后 81%，ΔSpO₂ = 9%；OI = 22.5，启动 iNO 20 ppm', status: '已确认', source: '示例儿童医院 NICU' },
        { id: 'sh-b2', date: '2026-08-17', category: '超声心动图', title: '撤离 iNO 后出院前心超', result: 'TRV 2.5 m/s，估算 PASP 30 mmHg，PDA 闭合，PFO 少量左向右分流', status: '已确认', source: '示例儿童医院心超室' },
        { id: 'sh-b3', date: '2026-11-18', category: '出院随访心超', title: '生后 3 月龄心脏超声复查', result: '未见明显三尖瓣反流，估算 PASP 26 mmHg（正常范围），心内结构未见异常分流', status: '已确认', source: '示例儿童医院心内科' }
      ],
      labs: [
        { id: 'lb-1', code: 'pre_spo2', value: 90, unit: '%', date: '2026-08-12', org: '示例儿童医院', method: '脉搏氧饱和度', refRange: '91–95%', source: '急性期' },
        { id: 'lb-2', code: 'pre_spo2', value: 96, unit: '%', date: '2026-08-17', org: '示例儿童医院', method: '脉搏氧饱和度', refRange: '91–95%', source: '撤离iNO' },
        { id: 'lb-3', code: 'pre_spo2', value: 98, unit: '%', date: '2026-11-18', org: '示例儿童医院', method: '脉搏氧饱和度', refRange: '95–100%', source: '3月龄随访' },
        { id: 'lb-4', code: 'post_spo2', value: 81, unit: '%', date: '2026-08-12', org: '示例儿童医院', method: '脉搏氧饱和度', refRange: '≥ 88%', source: '急性期' },
        { id: 'lb-5', code: 'post_spo2', value: 95, unit: '%', date: '2026-08-17', org: '示例儿童医院', method: '脉搏氧饱和度', refRange: '≥ 88%', source: '撤离iNO' },
        { id: 'lb-6', code: 'post_spo2', value: 98, unit: '%', date: '2026-11-18', org: '示例儿童医院', method: '脉搏氧饱和度', refRange: '95–100%', source: '3月龄随访' },
        { id: 'lb-7', code: 'delta_spo2', value: 9, unit: '%', date: '2026-08-12', org: '示例儿童医院', method: '前-后差值', refRange: '< 5%', source: '急性期' },
        { id: 'lb-8', code: 'delta_spo2', value: 1, unit: '%', date: '2026-08-17', org: '示例儿童医院', method: '前-后差值', refRange: '< 5%', source: '撤离iNO' },
        { id: 'lb-9', code: 'delta_spo2', value: 0, unit: '%', date: '2026-11-18', org: '示例儿童医院', method: '前-后差值', refRange: '< 5%', source: '3月龄随访' },
        { id: 'lb-10', code: 'oi', value: 22.5, unit: '指数', date: '2026-08-12', org: '示例儿童医院', method: '血气+呼吸机', refRange: '< 15', source: '急性期' },
        { id: 'lb-11', code: 'oi', value: 9.4, unit: '指数', date: '2026-08-15', org: '示例儿童医院', method: '血气+呼吸机', refRange: '< 15', source: '减量期' },
        { id: 'lb-12', code: 'oi', value: 4.8, unit: '指数', date: '2026-08-17', org: '示例儿童医院', method: '血气+呼吸机', refRange: '< 15', source: '撤机前' },
        { id: 'lb-13', code: 'pasp', value: 58, unit: 'mmHg', date: '2026-08-12', org: '示例儿童医院', method: 'TRV估算', refRange: '< 35 mmHg', source: '急性期' },
        { id: 'lb-14', code: 'pasp', value: 30, unit: 'mmHg', date: '2026-08-17', org: '示例儿童医院', method: 'TRV估算', refRange: '< 35 mmHg', source: '出院前' },
        { id: 'lb-15', code: 'pasp', value: 26, unit: 'mmHg', date: '2026-11-18', org: '示例儿童医院', method: 'TRV估算', refRange: '< 35 mmHg', source: '3月龄复查' },
        { id: 'lb-16', code: 'ino_ppm', value: 20, unit: 'ppm', date: '2026-08-12', org: '示例儿童医院', method: 'iNO输送仪', refRange: '0–20 ppm', source: '起始' },
        { id: 'lb-17', code: 'ino_ppm', value: 5, unit: 'ppm', date: '2026-08-15', org: '示例儿童医院', method: 'iNO输送仪', refRange: '0–20 ppm', source: '阶梯减量' },
        { id: 'lb-18', code: 'ino_ppm', value: 0, unit: 'ppm', date: '2026-08-17', org: '示例儿童医院', method: 'iNO输送仪', refRange: '0–20 ppm', source: '已停用' },
        { id: 'lb-19', code: 'care_stress', value: 7, unit: '分', date: '2026-08-12', org: '家长自评', method: 'NRS 0-10', refRange: '0–10', source: 'NICU期间' },
        { id: 'lb-20', code: 'care_stress', value: 2, unit: '分', date: '2026-11-18', org: '家长自评', method: 'NRS 0-10', refRange: '0–10', source: '3月龄随访' }
      ],
      treatments: [
        { id: 'tb-1', kind: 'ino', date: '2026-08-12', endDate: '2026-08-17', title: 'iNO 20 → 0 ppm 阶梯撤离（共 5 天）', category: 'iNO 治疗阶段', detail: '平稳过渡至常频通气及经鼻高流量吸氧', status: '已完成', org: '示例儿童医院 NICU' },
        { id: 'tb-2', kind: 'targeted', date: '2026-08-18', endDate: '2026-10-12', title: '西地那非口服过渡随访', category: '靶向扩血管阶段', detail: '出院后按体重随访心超，2 月龄复查肺压正常后经医生评估停药', status: '已完成', org: '示例儿童医院心内科' },
        { id: 'tb-3', kind: 'followup', date: '2026-10-15', endDate: '2026-11-26', title: '出院后听力、BPD 与神经发育随访', category: '出院多学科随访', detail: '完成 3 月龄心超、听性脑干反应（ABR）及大运动发育评估', status: '进行中', org: '示例儿童医院随访门诊' }
      ],
      questions: [
        { id: 'qb-1', date: '2026-11-18', text: '3 月龄心超和听力筛查都已正常，6 月龄和 1 周岁还需要重点复查哪些神经发育项目？', status: '待问医生', is_private: false }
      ],
      hospitals: [
        { id: 'hb-1', name: '示例儿童医院（NICU 随访门诊 / 心内科）', role: '出院随访主诊医院', note: '已建档高危儿随访手册' }
      ],
      reports: [
        { id: 'rb-1', title: 'NICU 出院小结（含 iNO 撤离记录）', date: '2026-08-24', type: '出院小结', status: '已整理', source: '手工录入（合成示例）' },
        { id: 'rb-2', title: '3 月龄心脏超声及 ABR 听力随访报告', date: '2026-11-18', type: '随访报告', status: '已整理', source: '手工录入（合成示例）' }
      ],
      mind: [
        { id: 'mb-1', kind: 'feel', role: '母亲', date: '2026-11-18', text: '看到宝宝 3 月龄心超恢复正常、能对着人笑，悬了三个月的心终于放下大半。', impact: '情绪明显缓解', is_private: false },
        { id: 'mb-2', kind: 'private', role: '母亲', date: '2026-11-19', text: '【私密备忘】记录自己产后失眠和自责情绪的疏导日记，仅自己可见。', impact: '个人隐私', is_private: true }
      ],
      savedTrials: [
        { trialKey: 'PPHN-FOLLOWUP-01', savedOn: '2026-11-10', state: '准备问' }
      ]
    }
  };

  var TRIAL_SNAPSHOT = [
    {
      trialKey: 'NCT00000001-DEMO',
      registry: 'ClinicalTrials.gov',
      title: 'Inhaled Nitric Oxide and Sildenafil Weaning Protocol in Persistent Pulmonary Hypertension of the Newborn (PPHN)',
      studyType: 'Interventional',
      phase: 'Phase 2/3',
      status: 'Recruiting',
      url: 'https://clinicaltrials.gov/',
      note: '演示占位条目（真实快照见 M4 research/pphn/）'
    }
  ];

  global.PPHN_DEMO_DATA = {
    APP_INFO: APP_INFO,
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    PROFILES: PROFILES,
    TRIAL_SNAPSHOT: TRIAL_SNAPSHOT
  };
})(typeof window !== 'undefined' ? window : globalThis);
