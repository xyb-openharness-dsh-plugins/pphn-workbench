/* 36 号 · 疾病概要数据（小氧宝 · 新生儿持续肺动脉高压 PPHN） */
(function (global) {
  'use strict';

  global.DISEASE_PRIMER = {
    title: '新生儿持续肺动脉高压（PPHN）',
    subtitle: '第 ② 层家长向解释 · 不构成诊断或治疗选择 · 具体方案请以 NICU 主治医生评估为准',
    disclaimer: '本页仅用于帮助家长理解公开医学资料与 NICU 查房沟通背景；「何时撤离 iNO / 是否需要调整药物或评估 ECMO」固定出口：这一句需要问你的医生。',
    sections: [
      {
        id: 'definition',
        title: '定义',
        intro: '新生儿持续肺动脉高压（Persistent Pulmonary Hypertension of the Newborn, PPHN）是指婴儿出生后肺血管阻力未能顺利下降，导致血液继续通过卵圆孔（PFO）或动脉导管（PDA）发生右向左分流，引起严重低氧血症的新生儿急危重症。',
        points: [
          '在国家《第二批罕见病目录》中位列第 59 号（Orphanet 编码 ORPHA:70590），多见于足月儿与晚期早产儿。',
          '典型临床线索包括导管前（右手）与导管后（下肢）脉搏血氧饱和度差值（ΔSpO₂ ≥ 5%–10%），确诊主要依赖床旁超声心动图评估肺动脉压力与分流方向。',
          '本工作台仅记录已确认的监护参数、血气、心超与随访事实，不替代新生儿科医生判断。'
        ],
        sources: [
          {
            org: 'Orphanet',
            doc: 'Persistent pulmonary hypertension of the newborn (ORPHA:70590)',
            version: 'Orphanet 官方罕见病条目',
            url: 'https://www.orpha.net/en/disease/detail/70590',
            entry: true,
            kind: 'hub',
            note: 'Orphanet 官方疾病条目页'
          }
        ]
      },
      {
        id: 'evidence',
        title: '医学资料规范和指南情况',
        intro: '目前国际儿科与心血管学会已发布新生儿及儿童肺动脉高压管理共识，核心围绕呼吸支持优化、氧合指数（OI）动态评估、吸入一氧化氮（iNO）规范应用及出院后长期随访。',
        points: [
          '美国儿科学会（AAP）临床报告（Pediatrics 2015, PMID 25825537）：系统梳理 iNO 在足月与近足月儿低氧性呼吸衰竭及 PPHN 中的启用参考、氧合监测与阶梯撤离原则。',
          'AHA/ATS 儿童肺动脉高压联合指南（Circulation 2015, PMID 26527716）：明确超声心动图（三尖瓣反流速度 TRV、肺动脉收缩压 PASP 及分流方向）在 PPHN 诊断与随访中的核心地位，并涵盖靶向扩血管药物及 ECMO 转运评估框架。',
          '国内新生儿学组诊疗共识：强调区分原发性与继发性病因（如胎粪吸入、新生儿肺炎、败血症、先天性膈疝等），并在出院后开展听力、肺发育与神经发育随访。'
        ],
        sources: [
          {
            org: 'AAP / PubMed',
            doc: 'Use of Inhaled Nitric Oxide in Preterm and Term Infants (Pediatrics 2015)',
            version: 'PMID 25825537（未取得期刊 PDF，据 PubMed 官方题录）',
            url: 'https://pubmed.ncbi.nlm.nih.gov/25825537/',
            original: true,
            kind: 'fulltext',
            note: 'PubMed 官方题录与摘要页'
          },
          {
            org: 'AHA / ATS / PubMed',
            doc: 'Pediatric Pulmonary Hypertension: Guidelines From the AHA and ATS (Circulation 2015)',
            version: 'PMID 26527716（未取得期刊 PDF，据 PubMed 官方题录）',
            secondaryUrl: 'https://pubmed.ncbi.nlm.nih.gov/26527716/',
            original: false,
            note: 'PubMed 官方题录与摘要页'
          }
        ]
      },
      {
        id: 'landscape',
        title: '目前治疗全景概要',
        ordering: {
          mode: 'source-order',
          sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/26527716/',
          rationale: '按 AHA/ATS 指南急性支持至过渡随访临床路径依次呈现，不作方案优劣排序'
        },
        intro: 'NICU 临床管理通常按「基础呼吸与循环稳定 → 选择性肺血管扩张（iNO） → 联合/口服靶向扩血管或 ECMO 评估 → 出院后多学科随访」推进。',
        points: [
          '基础呼吸与循环支持：维持合适肺容积（常频或高频振荡通气）、纠正酸中毒与低血压、保持导管前 SpO₂ 在个体化目标范围，避免过度通气。',
          '吸入一氧化氮（iNO）与阶梯撤离：iNO 是足月/近足月儿 PPHN 常用一线选择性肺血管扩张剂（常从 20 ppm 起步），待氧合指数 OI 与心超指标稳定后按阶梯缓慢减量（如 20→10→5→1 ppm），防止突然停药引起反跳。',
          '靶向扩血管与 ECMO 兜底：对 iNO 反应有限或过渡期仍有残余肺高压的患儿，医生可能评估西地那非、波生坦、米力农等药物；若持续严重低氧（如 OI ≥ 40）则评估 ECMO 支持。以上全景仅列医学常见路径，不代表任何一项适合你，具体「何时减量 / 用哪种药」，这一句需要问你的医生。'
        ],
        table: {
          head: ['照护阶段', '常见公开临床路径（不替代个体评估）'],
          rows: [
            ['NICU 急性抢救期', '呼吸支持优化（常频/HFOV）、氧合指数 OI 监测、iNO 起始与循环维持'],
            ['撤离与过渡期', 'iNO 阶梯减量防反跳、心超复查 PASP/分流、评估口服靶向扩血管药物'],
            ['出院后随访期', '心脏超声肺压追踪、高频听力筛查、支气管肺发育不良（BPD）与神经发育评估']
          ]
        },
        sources: [
          {
            org: 'AHA / ATS / PubMed',
            doc: 'Pediatric Pulmonary Hypertension Management Framework',
            version: 'PMID 26527716',
            url: 'https://pubmed.ncbi.nlm.nih.gov/26527716/',
            entry: true,
            kind: 'hub',
            note: 'PubMed 官方摘要页'
          }
        ]
      },
      {
        id: 'trend',
        title: '发展趋势',
        intro: '以下仅列已发表的公开临床研究与指南关注方向，不作疗效推荐或预后推断。',
        points: [
          '精准撤离与床旁动态监测：越来越多 NICU 采用连续上下肢 SpO₂ 差值监测结合床旁目标导向超声心动图（TnECHO），更精细地把握 iNO 减量与撤离窗口。',
          '多靶点肺血管扩张联合策略：西地那非（PDE5 抑制剂）、波生坦（内皮素受体拮抗剂）与米力农（PDE3 抑制剂）在难治性或资源受限场景下的联合时机与安全性持续受到临床研究关注。',
          '出院后神经发育与远期结局追踪：指南日益强调 PPHN 存活患儿出院后 1–3 年内的听力、肺功能与神经发育里程碑系统随访。'
        ],
        sources: [
          {
            org: 'AAP / PubMed',
            doc: 'Use of Inhaled Nitric Oxide in Preterm and Term Infants',
            version: 'PMID 25825537',
            url: 'https://pubmed.ncbi.nlm.nih.gov/25825537/',
            original: true,
            kind: 'fulltext',
            note: 'PubMed 官方题录与摘要页'
          },
          {
            org: 'Orphanet',
            doc: 'ORPHA:70590 · PPHN',
            version: 'Rare Disease Registry',
            url: 'https://www.orpha.net/en/disease/detail/70590',
            entry: true,
            kind: 'hub',
            note: 'Orphanet 官方罕见病资料页'
          }
        ]
      }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
