import test from 'node:test';
import assert from 'node:assert/strict';
import { readCohorts, compile } from '../scripts/directory.mjs';
import { readResearch, compileResearch } from '../scripts/research.mjs';
const people = compile(readCohorts()).people;
const raw = readResearch();
function checkChanged(k, change, pattern) {
  const patch = structuredClone(raw[k]);
  change(patch);
  assert.throws(() => compileResearch(people, { ...raw, [k]: patch }), pattern);
}
test('人物专题、项目与论文都必须有可回溯的公开来源', () => {
  const all = compileResearch(people, raw);
  assert.ok(all.investigations.some((t) => t.id === '2004-金良'));
  assert.ok(all.projects.some((t) => t.members.length > 1));
  assert.ok(all.works.some((t) => t.doi && t.orcid));
  checkChanged('investigations', (a) => (a[0].sources = []), /来源/);
  checkChanged('relations', (a) => (a[0].level = '同名待核'), /确认关系/);
  checkChanged('projects', (a) => (a[0].pending = []), /未知字段/);
  checkChanged(
    'circles',
    (a) => (a[0].members[0].sources = [{ title: '旧闻', archival: true }]),
    /HTTP/,
  );
  checkChanged('works', (a) => (a[0].position = a[0].total + 1), /署名顺序/);
  checkChanged('patents', (a) => a[0].events.push({ date: '?', event: '测试', code: 'A' }), /日期/);
});
test('同一申请的公开文本和授权公告只收一次相同事件', () => {
  checkChanged(
    'patents',
    (entries) => {
      const p = entries.find((t) => t.otherDocs.length && t.events.length);
      const q = entries.find((t) => t.number === p.otherDocs[0]);
      q.events.push({ ...p.events[0] });
    },
    /重复收录专利事件/,
  );
});
test('跨档案跳转和研究数据不指向缺失档案及 2025 级', () => {
  const reserved = people.find((p) => p.year === 2025).id;
  checkChanged('relations', (a) => (a[0].other = reserved), /仅列名/);
  checkChanged('circles', (a) => (a[0].members[0].id = reserved), /仅列名/);
  checkChanged('patents', (a) => a[0].ids.push('1999-测试不存在'), /未知档案/);
  checkChanged('projects', (a) => a[0].members.push(a[0].members[0]), /重复/);
});
test('多条路径按稳定编号合并，顺序变化不影响结果', () => {
  const x = compileResearch(people, {
    ...raw,
    capital: [...raw.capital].reverse(),
    financials: [...raw.financials].reverse(),
  });
  for (const t of x.paths) assert.ok(t.parts.every((k) => x.capital[k].holder === t.holder));
  for (const t of x.financials) if (t.prev != null) assert.equal(x.financials[t.prev].firm, t.firm);
  checkChanged('paths', (a) => (a[0].parts[0] = 'E000'), /未知股权编号/);
  checkChanged('capital', (a) => (a[0].direct = a[0].total + 1), /分母/);
  checkChanged('capital', (a) => (a[0].allPct += 0.01), /计算结果/);
  checkChanged('trails', (a) => (a[0].steps[1].a = '无法衔接'), /不衔接/);
  checkChanged('trails', (a) => (a[0].steps[1].running += 0.1), /计算结果/);
  checkChanged('votes', (a) => (a[0].voting += 0.01), /计算结果/);
  checkChanged('financials', (a) => (a.find((t) => t.prev != null).delta += 0.1), /计算结果/);
});
