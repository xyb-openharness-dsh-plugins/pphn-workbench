import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function loadDemoData() {
  const pub = resolve(ROOT, 'public', 'demo-data.js');
  const proto = resolve(ROOT, 'prototypes', 'v0.2', 'demo-data.js');
  const code = readFileSync(existsSync(pub) ? pub : proto, 'utf8');
  const ctx = { window: {} };
  vm.runInNewContext(code, ctx);
  return ctx.window.PPHN_DEMO_DATA;
}

export function seedDemoIfEmpty(db) {
  const count = db.prepare('SELECT COUNT(*) AS n FROM subjects').get().n;
  const D = loadDemoData();

  for (const g of D.METRIC_GROUPS) {
    db.prepare(`INSERT OR IGNORE INTO metric_groups (group_key, title, sort_order, description) VALUES (?, ?, ?, ?)`)
      .run(g.key, g.title, g.order, g.desc || '');
  }
  for (const m of D.METRIC_DEFS) {
    db.prepare(`INSERT OR IGNORE INTO metric_defs (code, title, unit, group_key, kind, ref_range, formula) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(m.code, m.title, m.unit, m.group, m.kind, m.refRange, m.formula || '');
  }

  if (count > 0) return;

  for (const p of Object.values(D.PROFILES)) {
    db.prepare(`INSERT INTO subjects (profile_key, name, tag, meta_json, action_plan_json, is_demo, created_on) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(p.profileKey, p.name, p.tag || '', JSON.stringify(p.meta || {}), JSON.stringify(p.actionPlan || []), p.is_demo ? 1 : 0, p.createdOn || '');

    const meta = p.meta || {};
    for (const fk of ['conditionNote', 'echoConfirmed', 'inoStatus']) {
      if (meta[fk]) {
        db.prepare(`INSERT OR IGNORE INTO profile_facts (profile_key, fact_key, fact_value, confirmed, source) VALUES (?, ?, ?, 1, 'demo')`)
          .run(p.profileKey, fk, String(meta[fk]));
      }
    }
    for (const w of p.shunts || []) {
      db.prepare(`INSERT INTO shunt_records (profile_key, recorded_on, category, title, result_summary, status_label, source, is_private) VALUES (?, ?, ?, ?, ?, ?, ?, 0)`)
        .run(p.profileKey, w.date, w.category, w.title, w.result || '', w.status || '', w.source || '');
    }
    for (const l of p.labs || []) {
      db.prepare(`INSERT INTO lab_results (profile_key, code, value, unit, measured_on, org, method, ref_range, source, is_private) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`)
        .run(p.profileKey, l.code, Number(l.value), l.unit || '', l.date, l.org || '', l.method || '', l.refRange || '', l.source || '');
    }
    for (const t of p.treatments || []) {
      db.prepare(`INSERT INTO treatments (profile_key, kind, start_on, end_on, title, category, detail, status_label, org, is_private) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`)
        .run(p.profileKey, t.kind || 'ino', t.date, t.endDate || '', t.title, t.category || '', t.detail || '', t.status || '', t.org || '');
    }
    for (const q of p.questions || []) {
      db.prepare(`INSERT INTO questions (profile_key, asked_on, body, status_label, is_private) VALUES (?, ?, ?, ?, ?)`)
        .run(p.profileKey, q.date, q.text, q.status || '待问医生', q.is_private ? 1 : 0);
    }
    for (const h of p.hospitals || []) {
      db.prepare(`INSERT INTO hospitals (profile_key, name, role_label, note) VALUES (?, ?, ?, ?)`)
        .run(p.profileKey, h.name, h.role || '', h.note || '');
    }
    for (const r of p.reports || []) {
      db.prepare(`INSERT INTO reports (profile_key, title, reported_on, report_type, status_label, source, is_private) VALUES (?, ?, ?, ?, ?, ?, 0)`)
        .run(p.profileKey, r.title, r.date, r.type || '', r.status || '已整理', r.source || '');
    }
    for (const m of p.mind || []) {
      db.prepare(`INSERT INTO mind_entries (profile_key, kind, author_role, recorded_on, body, impact, is_private) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(p.profileKey, m.kind || 'feel', m.role || '母亲', m.date, m.text, m.impact || '', m.is_private ? 1 : 0);
    }
    for (const s of p.savedTrials || []) {
      db.prepare(`INSERT OR IGNORE INTO saved_trials (profile_key, trial_key, saved_on, state_label) VALUES (?, ?, ?, ?)`)
        .run(p.profileKey, s.trialKey, s.savedOn, s.state || '准备问');
    }
  }
}
