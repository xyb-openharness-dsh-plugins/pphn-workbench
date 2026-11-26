import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Workbench } from '../dsh/workbench.js';

test('data-dir 拒绝危险目录并持久化合法子目录', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pphn-dd-'));
  const wb = new Workbench({ root: dir });
  try {
    const badHome = wb.setDataDir('/Users/qinxiaoqiang');
    assert.equal(badHome.ok, false);
    const badDesktop = wb.setDataDir('/Users/qinxiaoqiang/Desktop');
    assert.equal(badDesktop.ok, false);
    const badTmp = wb.setDataDir('/tmp');
    assert.equal(badTmp.ok, false);

    const safeSub = join(dir, 'pphn-family-records');
    const good = wb.setDataDir(safeSub);
    assert.equal(good.ok, true);
    assert.equal(wb.getDataDir().persisted, true);
  } finally {
    wb.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
