import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, readCohorts, validateCohort } from '../scripts/directory.mjs';
const cohorts = readCohorts();
const get = (year) => structuredClone(cohorts.find((y) => y.year === year));
test('同名可以跨届，年级内身份标识唯一', () => {
  const { people, years } = compile(cohorts);
  assert.equal(new Set(people.map((p) => p.id)).size, people.length);
  assert.equal(
    years.reduce((n, y) => n + y.total, 0),
    people.length,
  );
  const y = get(2002);
  y.people.push({ ...y.people[0] });
  assert.throws(() => validateCohort(y), /重复/);
});
test('补录不改变正式名单人数', () => {
  const { years } = compile(cohorts);
  for (const [year, expected] of [
    [2002, 69],
    [2008, 40],
  ]) {
    const y = years.find((r) => r.year === year);
    assert.equal(y.official, expected);
    assert.ok(y.total > expected);
  }
  const bad = get(2014);
  bad.people.pop();
  assert.throws(() => validateCohort(bad), /名单记录数/);
});
test('只按公示列出 2025 级，保留顺序，无个人履历', () => {
  const y = get(2025),
    rows = compile([y]).people;
  assert.deepEqual(
    rows.map((p) => p.name),
    y.people.map((p) => p.name),
  );
  assert.equal(rows.length, 50);
  assert.ok(rows.every((p) => p.kind === '拟录取' && !p.org && !p.updates));
  y.people[0].org = '示例';
  assert.throws(() => validateCohort(y), /未知字段/);
  const q = get(2024);
  q.people[0].kind = '录取公示';
  assert.throws(() => validateCohort(q), /拟录取/);
});
test('人物经历应有核验依据，事件需有可复查的来源', () => {
  for (const key of ['kind', 'match', 'title', 'date', 'text', 'sources']) {
    const y = get(2021);
    const item = y.people.find((p) => p.updates).updates[0];
    delete item[key];
    assert.throws(() => validateCohort(y));
  }
});
test('名单记录可补有出处的学业信息，职业和企业另按人物资料核验', () => {
  const y = get(2024);
  const p = {
    name: y.people[0].name,
    kind: '拟录取',
    status: '名单记录',
    summary: '仅按公开信息核对教育经历。',
    enroll: y.people[0].enroll,
    education: '在读专业示例',
  };
  y.people[0] = p;
  assert.throws(() => validateCohort(y), /状态和出处/);
  const sources = [{ title: '院系公示', url: 'https://example.org/awards' }];
  p.sources = sources;
  validateCohort(y);
  delete p.sources;
  p.updates = [
    {
      kind: '学业荣誉',
      date: '2026',
      title: '学期奖项',
      text: '院系列出获奖记录。',
      match: '学校、姓名、入学年及专业一致。',
      sources,
    },
  ];
  validateCohort(y);
  p.org = '某公司';
  assert.throws(() => validateCohort(y), /状态和出处/);
  delete p.org;
  p.updates[0].kind = '企业任职';
  assert.throws(() => validateCohort(y), /状态和出处/);
});
test('拦截同名待核、联系方式、无效链接和本地文件', () => {
  for (const k of ['pending', 'clue', 'phone', 'portrait', 'email', 'uncertain']) {
    const y = get(2021);
    y.people[0][k] = '测试';
    assert.throws(() => validateCohort(y), /未知字段/);
  }
  for (const url of [
    'file:///private',
    'javascript:void(0)',
    'https://localhost/',
    'https://example.org/item?token=test',
  ]) {
    const y = get(2021);
    y.people[0].enroll[0].url = url;
    assert.throws(() => validateCohort(y));
  }
  const y = get(2021);
  y.people[0].summary = 'example@example.invalid';
  assert.throws(() => validateCohort(y), /私人信息/);
});
