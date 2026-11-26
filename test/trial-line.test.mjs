import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

test('trial-match.js 纯函数：<2 项不给百分数且不送分', () => {
  const code = readFileSync(join(ROOT, 'prototypes/v0.2/trial-match.js'), 'utf8');
  const ctx = { window: {} };
  vm.runInNewContext(code, ctx);
  const matchTrial = ctx.window.matchTrial;
  assert.equal(typeof matchTrial, 'function');

  const sparse = matchTrial({}, { title: 'PPHN iNO Trial', studyType: 'Interventional' });
  assert.equal(sparse.pct, null);
  assert.equal(sparse.comparable, 0);

  const full = matchTrial(
    {
      conditionNote: '新生儿持续肺动脉高压 PPHN',
      preferInterventional: true,
      echoConfirmed: '已确认心超 PASP 52 mmHg',
      inoStatus: '已启动 iNO 20 ppm'
    },
    { title: 'Inhaled Nitric Oxide for PPHN', studyType: 'Interventional' }
  );
  assert.equal(full.pct, 100);
  assert.equal(full.matched, 4);
  assert.equal(full.comparable, 4);
});
