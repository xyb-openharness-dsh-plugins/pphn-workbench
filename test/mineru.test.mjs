import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Workbench } from '../dsh/workbench.js';

test('MinerU 六部件闭环：0600 密钥、导入、本地抽取、核对入库与重复进 conflicts', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'pphn-mineru-'));
  const tokenFile = join(dir, '.secrets', 'mineru-token');
  const wb = new Workbench({ root: dir, tokenFile, env: {} });
  try {
    assert.equal(wb.mineruStatus().configured, false);
    const saved = wb.saveMineruToken('sk-pphn-test-token-1234');
    assert.equal(saved.configured, true);
    assert.equal(saved.masked, '****1234');
    const mode = statSync(tokenFile).mode & 0o777;
    assert.equal(mode, 0o600);

    const imp = wb.mineruImport({ profileKey: 'pphn-a', filename: 'bloodgas.txt', size: 128 });
    assert.equal(imp.ok, true);

    const ext = wb.mineruExtractLocal({
      batchId: imp.batchId,
      profileKey: 'pphn-a',
      text: '报告日期：2026-11-26\n| 项目 | 结果 | 单位 |\n| --- | --- | --- |\n| 氧合指数 OI | 14.5 | 指数 |\n| 血乳酸 | 1.9 | mmol/L |'
    });
    assert.equal(ext.ok, true);
    assert.ok(ext.candidates.length >= 2);
    assert.equal(ext.candidates[0].in_use, 0);

    const ids = ext.candidates.map((c) => c.id);
    const ver1 = wb.mineruVerify({ batchId: imp.batchId, profileKey: 'pphn-a', candidateIds: ids });
    assert.equal(ver1.ok, true);
    assert.equal(ver1.inserted, ids.length);
    assert.equal(ver1.conflicts, 0);

    const imp2 = wb.mineruImport({ profileKey: 'pphn-a', filename: 'bloodgas-dup.txt', size: 128 });
    const ext2 = wb.mineruExtractLocal({
      batchId: imp2.batchId,
      profileKey: 'pphn-a',
      text: '报告日期：2026-11-26\n| 项目 | 结果 | 单位 |\n| --- | --- | --- |\n| 氧合指数 OI | 14.5 | 指数 |'
    });
    const ver2 = wb.mineruVerify({ batchId: imp2.batchId, profileKey: 'pphn-a', candidateIds: ext2.candidates.map((c) => c.id) });
    assert.equal(ver2.conflicts, 1);
  } finally {
    wb.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
