import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Workbench } from '../dsh/workbench.js';

test('写库闭环：新建自建档案 + 新增分流/指标 + 隐私三出口过滤', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pphn-write-'));
  const wb = new Workbench({ root: dir });
  try {
    const created = wb.createProfile({ name: '小禾宝宝', tag: 'NICU 急性期', conditionNote: 'PPHN 待撤离 iNO' });
    assert.equal(created.ok, true);
    assert.equal(created.is_demo, 0);

    const sh = wb.addEntry(created.profileKey, 'shunt', {
      date: '2026-11-26',
      category: '血氧与分流',
      title: '导管前后 SpO2',
      result: '94% / 90%, Δ4%'
    });
    assert.equal(sh.ok, true);

    const lab = wb.addEntry(created.profileKey, 'lab', { code: 'oi', value: 16.2, date: '2026-11-26' });
    assert.equal(lab.ok, true);

    const privMind = wb.addEntry(created.profileKey, 'mind', {
      kind: 'private',
      role: '母亲',
      text: '私密焦虑记录不应出现在导出',
      is_private: true
    });
    assert.equal(privMind.ok, true);

    const exported = wb.exportProfile(created.profileKey);
    assert.equal(exported.shunts.length, 1);
    assert.equal(exported.labs.length, 1);
    assert.equal(exported.mind.length, 0);
  } finally {
    wb.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
