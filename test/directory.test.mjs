import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, readCohorts, validateCohort, verifyArchive } from '../scripts/directory.mjs';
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
  bad.people.splice(
    bad.people.findIndex((p) => p.kind === '录取名册'),
    1,
  );
  assert.throws(() => validateCohort(bad), /名单记录数/);
});
test('班级名册计入校友，独立于正式录取表', () => {
  const y = compile(cohorts).years.find((y) => y.year === 2012);
  assert.equal(y.status, '班级名册');
  assert.equal(y.official, 0);
  assert.equal(get(2012).people.filter((p) => p.kind === '班级名册').length, 39);
});
test('创业榜原图逐项定位，旧档案链接可回查', () => {
  const { people, alumni2017, redirects } = compile();
  assert.equal(alumni2017.length, 107);
  assert.equal(redirects['0-Wen Wang'], '2002-王文');
  const a = structuredClone({ alumni2017, redirects });
  a.alumni2017[4].row = 1;
  assert.throws(() => verifyArchive(a, people), /原图位置/);
  assert.throws(
    () => verifyArchive({ alumni2017, redirects: { '0-王文': '2025-王文' } }, people),
    /无效的旧档案/,
  );
});
test('2023 至 2025 级分别保留 50 条拟录取，三届按同一标准核对履历', () => {
  for (const year of [2023, 2024, 2025]) {
    const y = get(year),
      rows = compile([y]).people;
    assert.equal(rows.length, 50);
    assert.ok(rows.every((p) => p.kind === '拟录取' && p.group === '本科生'));
    const check = get(year);
    check.people[0].kind = '录取公示';
    assert.throws(() => validateCohort(check), /拟录取/);
    const sample = get(year);
    Object.assign(sample.people[0], { org: '无来源职务', status: '名单记录' });
    assert.throws(() => validateCohort(sample), /补充经历/);
  }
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
