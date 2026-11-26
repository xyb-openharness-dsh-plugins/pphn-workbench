/* 35 号 · 临床试验展示层粗筛纯函数（小氧宝 · 新生儿持续肺动脉高压 PPHN）
 * 规则：
 * 1. 可被 Node new Function 直接加载（无 ESM import/export 语法）；
 * 2. 仅从患儿已确认档案字段与试验快照真实字段（title/studyType）对照；
 * 3. 待确认字段按 0 计（不送分），可对照项 < 2 不给百分数（返回 pct: null）；
 * 4. 证据链三态（match / mismatch / unknown），mismatch(✕) 与 unknown(?) 排在前面。
 */
(function (global) {
  'use strict';

  var PPHN_TITLE_RE = /(persistent pulmonary hypertension|pphn\b|pulmonary hypertension of the newborn|inhaled nitric oxide|新生儿持续肺动脉高压|肺动脉高压|一氧化氮)/i;
  var STRICT_PPHN_RE = /(persistent pulmonary hypertension|pphn\b|pulmonary hypertension of the newborn|新生儿持续肺动脉高压)/i;
  var INTERVENTIONAL_RE = /interventional|干预/i;
  var OBSERVATIONAL_RE = /observational|观察/i;

  function normText(v) {
    return String(v == null ? '' : v).trim();
  }

  function statusRank(s) {
    if (s === 'mismatch') return 0;
    if (s === 'unknown') return 1;
    return 2;
  }

  function matchTrial(profileFacts, trial) {
    var facts = profileFacts && typeof profileFacts === 'object' ? profileFacts : {};
    var title = normText(trial && trial.title);
    var studyType = normText(trial && trial.studyType);
    var evidence = [];

    // 1. 疾病范围对照（读 title）
    var conditionNote = normText(facts.conditionNote);
    if (!conditionNote) {
      evidence.push({
        label: '疾病范围对照',
        status: 'unknown',
        patientValue: '档案未填写已确认临床描述（条目无法结构化）',
        requirement: title || '研究标题未标明',
        source: '档案基础字段 · 待确认'
      });
    } else if (STRICT_PPHN_RE.test(title) || (PPHN_TITLE_RE.test(title) && /PPHN|肺动脉高压/i.test(conditionNote))) {
      evidence.push({
        label: '疾病范围对照',
        status: 'match',
        patientValue: conditionNote,
        requirement: '标题命中 PPHN / 新生儿肺血管扩张研究范围',
        source: '已确认 NICU 临床记录'
      });
    } else {
      evidence.push({
        label: '疾病范围对照',
        status: 'mismatch',
        patientValue: conditionNote,
        requirement: title ? ('标题「' + title.slice(0, 48) + '」未见 PPHN 关键词') : '研究标题缺失',
        source: '已确认 NICU 临床记录'
      });
    }

    // 2. 研究类型对照（读 studyType）
    var preferInterventional = facts.preferInterventional;
    if (preferInterventional === undefined || preferInterventional === null || !studyType) {
      evidence.push({
        label: '研究类型对照',
        status: 'unknown',
        patientValue: preferInterventional == null ? '未设定是否优先干预性研究' : String(preferInterventional),
        requirement: studyType || '研究类型字段缺失（条目无法结构化）',
        source: '家长偏好 / 快照 studyType'
      });
    } else if ((preferInterventional && INTERVENTIONAL_RE.test(studyType)) || (!preferInterventional && OBSERVATIONAL_RE.test(studyType))) {
      evidence.push({
        label: '研究类型对照',
        status: 'match',
        patientValue: preferInterventional ? '关注干预性治疗研究' : '关注观察性/随访研究',
        requirement: studyType,
        source: '快照 studyType'
      });
    } else {
      evidence.push({
        label: '研究类型对照',
        status: 'mismatch',
        patientValue: preferInterventional ? '关注干预性治疗研究' : '关注观察性/随访研究',
        requirement: studyType,
        source: '快照 studyType'
      });
    }

    // 3. 超声心动图与分流已确认状态对照
    var echoConfirmed = normText(facts.echoConfirmed);
    if (!echoConfirmed) {
      evidence.push({
        label: '心超与分流记录',
        status: 'unknown',
        patientValue: '待确认（尚未登记已确认超声心动图/分流结果）',
        requirement: '新生儿肺高压研究通常要求超声心动图或氧合参数依据',
        source: '分流与呼吸记录 · 待确认'
      });
    } else if (/已确认|超声|PASP|TRV|分流|PDA|PFO/.test(echoConfirmed)) {
      evidence.push({
        label: '心超与分流记录',
        status: 'match',
        patientValue: echoConfirmed,
        requirement: '具备已确认超声心动图与分流评估记录',
        source: '分流与呼吸记录'
      });
    } else {
      evidence.push({
        label: '心超与分流记录',
        status: 'mismatch',
        patientValue: echoConfirmed,
        requirement: '需明确心超肺动脉压或分流评估依据',
        source: '分流与呼吸记录'
      });
    }

    // 4. iNO / 呼吸支持阶段对照
    var inoStatus = normText(facts.inoStatus);
    if (!inoStatus) {
      evidence.push({
        label: 'iNO 与呼吸支持',
        status: 'unknown',
        patientValue: '待确认（未登记 iNO 或呼吸支持阶段）',
        requirement: '部分 PPHN 研究区分急性期 iNO 治疗与随访期',
        source: '治疗与随访记录 · 待确认'
      });
    } else if (/iNO|一氧化氮|机械通气|撤离|西地那非|波生坦/.test(inoStatus)) {
      evidence.push({
        label: 'iNO 与呼吸支持',
        status: 'match',
        patientValue: inoStatus,
        requirement: '具备呼吸支持与肺血管扩张治疗记录供初筛核对',
        source: '治疗与随访记录'
      });
    } else {
      evidence.push({
        label: 'iNO 与呼吸支持',
        status: 'unknown',
        patientValue: inoStatus,
        requirement: '无法自动匹配具体入排呼吸支持条件（需人工核对方案原文）',
        source: '治疗与随访记录'
      });
    }

    var matched = 0;
    var comparable = 0;
    var unknownCount = 0;
    for (var i = 0; i < evidence.length; i++) {
      if (evidence[i].status === 'match') {
        matched++;
        comparable++;
      } else if (evidence[i].status === 'mismatch') {
        comparable++;
      } else {
        unknownCount++;
      }
    }

    evidence.sort(function (a, b) {
      return statusRank(a.status) - statusRank(b.status);
    });

    var pct = comparable < 2 ? null : Math.round((matched / comparable) * 100);
    var tier = 'insufficient';
    var tierLabel = '待补充';
    if (pct !== null) {
      if (pct >= 75) { tier = 'high'; tierLabel = '字段都对得上'; }
      else if (pct >= 50) { tier = 'medium'; tierLabel = '部分对得上'; }
      else { tier = 'low'; tierLabel = '仅少量对得上'; }
    }

    return {
      pct: pct,
      matched: matched,
      comparable: comparable,
      unknownCount: unknownCount,
      tier: tier,
      tierLabel: tierLabel,
      denomText: matched + ' / ' + comparable + ' 项对得上 · ' + unknownCount + ' 项待确认',
      evidence: evidence,
      disclaimer: '不是入组资格：仅按已登记字段粗筛，未核对完整胎龄/OI入排标准，需问你的医生并核对官方登记原文。'
    };
  }

  global.matchTrial = matchTrial;
})(typeof window !== 'undefined' ? window : globalThis);
