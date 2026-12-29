import { shape, link, text, checkSources } from './validate.mjs';
import { readResearch, compileResearch } from './research.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { ok } from 'node:assert/strict';
export const root = fileURLToPath(new URL('../', import.meta.url));
export const rosterKinds = ['录取公示', '录取名册', '拟录取'];
export const hasBio = (p) => ['人物资料', '项目报道'].includes(p.status);
export const fields =
  'name kind status group major history old note summary category org role asof education career life projects caution tag rank enroll sources updates aliases revision'.split(
    ' ',
  );
const metaFields = 'year title source expected status note recruit recruitTitle people'.split(' ');
const eventFields = 'date kind title text match sources'.split(' ');
const statuses = ['名单记录', '人物资料', '项目报道', '历史去向', '校友记录', '姓名缺字'];
const kinds = [
  ...rosterKinds,
  '校园报道',
  '荣誉名单',
  '校友名册',
  '校友会记录',
  '校友报道',
  '校友活动',
  '班刊署名',
  '活动资料',
  '年级待核',
  '署名回忆',
];

function checkEvent(t, where) {
  shape(t, eventFields, where);
  for (const f of eventFields.slice(0, -1)) text(t[f], where + ' ' + f);
  checkSources(t.sources, where, false);
}
export function validateCohort(y) {
  const label = String(y.year || '年级待核');
  shape(y, metaFields, label);
  ok(y.year === 0 || (Number.isInteger(y.year) && y.year >= 1997 && y.year <= 2100), '年级错误');
  text(y.note, label + ' note');
  text(y.status, label + ' status');
  if (y.year || y.source) {
    text(y.title, label + ' title');
    link(y.source, label + ' source');
  }
  if (y.recruit || y.recruitTitle) {
    link(y.recruit, label + ' recruit');
    text(y.recruitTitle, label + ' recruitTitle');
  }
  ok(Array.isArray(y.people) && y.people.length, label + ' 名录为空');
  const seen = new Set();
  for (const p of y.people) {
    const where = label + ' / ' + p.name;
    shape(p, y.year === 2025 ? ['name'] : fields, where);
    text(p.name, where + ' name');
    const norm = p.name.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
    ok(!seen.has(norm), where + ' 同一级姓名重复，请核对后再提交');
    seen.add(norm);
    if (y.year === 2025) continue;
    ok(kinds.includes(p.kind), where + ' 名单类型不正确');
    ok(statuses.includes(p.status), where + ' 状态不正确');
    if (y.status === '拟录取公示') ok(p.kind === '拟录取', where + ' 目前仅有拟录取公示');
    ok(p.name.includes('□') === (p.status === '姓名缺字'), where + ' 姓名缺字标记不符');
    text(p.summary, where + ' summary');
    for (const [f, v] of Object.entries(p)) {
      if (!['enroll', 'sources', 'updates', 'projects', 'aliases', 'rank'].includes(f))
        text(v, where + ' ' + f);
    }
    if ('rank' in p) ok(Number.isInteger(p.rank) && p.rank >= 0, where + ' rank 需为非负整数');
    if ('aliases' in p) {
      ok(Array.isArray(p.aliases) && p.aliases.length, where + ' aliases 应为非空数组');
      for (const a of p.aliases) text(a, where + ' aliases');
    }
    if ('revision' in p)
      ok(['新增名录', '补充核对', '年级核正'].includes(p.revision), where + ' 版本说明错误');
    if ('projects' in p) {
      ok(Array.isArray(p.projects), where + ' projects 应为数组');
      for (const s of p.projects) text(s, where + ' projects');
    }
    for (const f of ['sources', 'enroll']) if (f in p) checkSources(p[f], where + ' ' + f);
    if ('updates' in p) {
      ok(Array.isArray(p.updates) && p.updates.length > 0, where + ' updates 应为非空数组');
      const events = new Set();
      for (const e of p.updates) {
        checkEvent(e, where);
        const id = JSON.stringify([e.kind, e.date, e.title]);
        ok(!events.has(id), where + ' 事件重复');
        events.add(id);
      }
    }
    ok(p.enroll || p.sources || p.updates, where + ' 缺少收录依据');
    if (hasBio(p)) {
      ok(p.sources || p.updates, where + ' 人物经历需有出处');
      text(p.asof, where + ' asof');
    } else if ((p.sources || p.updates) && p.status === '校友记录') {
      ok(!p.tag && !p.projects, where + ' 仅有班级活动，请勿将其标为代表人物或职业履历');
    } else {
      ok(
        ![
          'org',
          'role',
          'career',
          ...(p.status === '名单记录' &&
          (p.sources?.some((s) => s.url) ||
            p.updates?.some((e) => ['学业安排', '学业荣誉', '班级记忆'].includes(e.kind)))
            ? []
            : ['education']),
          ...(p.updates || p.sources ? [] : ['life']),
          'projects',
          'category',
          'tag',
        ].some((k) => k in p),
        where + ' 补充经历时请一起更新状态和出处',
      );
    }
  }
  const n =
    y.year === 2025 ? y.people.length : y.people.filter((p) => rosterKinds.includes(p.kind)).length;
  if (y.expected !== null)
    ok(
      Number.isInteger(y.expected) && n === y.expected,
      label + ' 名单记录数与原名单不符，请检查补录分类',
    );
  if (y.year === 2025)
    ok(y.status === '拟录取公示' && y.expected === 50, '2025 级仅列 50 条拟录取记录');
}
export function readCohorts() {
  const dir = join(root, 'data/cohorts');
  const cohorts = [];
  for (const file of readdirSync(dir).sort()) {
    if (file.startsWith('.')) continue;
    ok(/^(?:\d{4}|unknown)\.json$/.test(file), '年级文件名错误 ' + file);
    const y = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    ok(file === (y.year || 'unknown') + '.json', '年级与文件名不匹配 ' + file);
    validateCohort(y);
    cohorts.push(y);
  }
  for (let year = 1997; year <= 2025; year++)
    ok(
      cohorts.some((c) => c.year === year),
      '缺失 ' + year + ' 级',
    );
  return cohorts;
}
function unique(refs) {
  return [...new Map(refs.map((s) => [s.url || s.title, s])).values()];
}
// When given a subset, callers can supply matching research explicitly.
export function compile(cohorts, research = cohorts ? null : readResearch()) {
  cohorts ??= readCohorts();
  const people = [],
    years = [];
  for (const { people: rows, ...y } of cohorts) {
    const group = rows.map((r) => {
      const p = {
        ...Object.fromEntries(fields.map((k) => [k, ''])),
        rank: 100,
        sources: [],
        enroll: [],
        ...r,
        year: y.year,
        id: y.year + '-' + r.name,
      };
      if (y.year === 2025)
        Object.assign(p, {
          kind: '拟录取',
          status: '名单记录',
          group: '本科生',
          summary: '列入浙江大学竺可桢学院 2025 级创新与创业管理强化班本科生拟录取名单。',
          enroll: [{ url: y.source, title: y.title }],
        });
      p.refs = unique([...p.enroll, ...p.sources, ...(p.updates || []).flatMap((t) => t.sources)]);
      if (!p.aliases) delete p.aliases;
      if (!p.revision) delete p.revision;
      if (!p.updates) delete p.updates;
      if (!p.projects) delete p.projects;
      return p;
    });
    years.push({
      ...y,
      total: group.length,
      official: group.filter((p) => rosterKinds.includes(p.kind)).length,
      bio: group.filter(hasBio).length,
    });
    people.push(...group);
  }
  people.sort((a, b) => a.rank - b.rank || b.year - a.year);
  return { people, years, ...(research ? compileResearch(people, research) : {}) };
}
