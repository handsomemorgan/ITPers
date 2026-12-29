import { readFileSync, readdirSync } from 'node:fs';
import { ok, strictEqual as equal } from 'node:assert/strict';
import { shape, link, text, checkSources } from './validate.mjs';

const schema = {
  investigations: 'id title key story now question sources',
  relations: 'id a b relation level date text other sources',
  projects: 'year title contest award members text note stages sources',
  circles: 'title date kind text note members sources',
  works: 'id date online print doi url orcid title author position total journal type why sources',
  capital:
    'code id other firm date holder unit total basis direct via stake part ptotal ownPct viaPct allPct note sources',
  paths: 'id firm holder other via parts pct note sources',
  trails: 'id other holder date firm pct note kind group steps sources',
  votes: 'id firm date holder classA classB ownA ownB voteA voteB economic voting note sources',
  financials: 'code id firm period unit sales profit profitRate prev delta scope link note sources',
  patents: 'number title ids events sources application filing inventors otherDocs credit',
};
const byCohort = ['investigations', 'relations', 'works'];
const root = new URL('../data/research/', import.meta.url);
const read = (url) => JSON.parse(readFileSync(url, 'utf8'));
export function readResearch() {
  const data = {};
  const accepted = new Set(
    Object.keys(schema).map((k) => (byCohort.includes(k) ? k : k + '.json')),
  );
  for (const file of readdirSync(root))
    if (!file.startsWith('.')) ok(accepted.has(file), '未知资料文件 ' + file);
  for (const k of Object.keys(schema)) {
    if (!byCohort.includes(k)) {
      data[k] = read(new URL(k + '.json', root));
      continue;
    }
    const dir = new URL(k + '/', root);
    data[k] = readdirSync(dir)
      .sort()
      .filter((f) => !f.startsWith('.'))
      .flatMap((file) => {
        ok(/^(?:\d{4}|unknown)\.json$/.test(file), '请按档案年级命名 ' + file);
        const prefix = file.slice(0, -5).replace('unknown', '0') + '-';
        const rows = read(new URL(file, dir));
        ok(
          Array.isArray(rows) && rows.every((t) => t.id?.startsWith(prefix)),
          k + '/' + file + ' 年级和档案编号不符',
        );
        return rows;
      });
  }
  return data;
}

function fields(record, keys, label) {
  const required = keys.split(' ');
  shape(record, required, label);
  for (const k of required) ok(k in record, label + ' 缺少 ' + k);
}
function words(row, names, label) {
  for (const k of names.split(' ')) text(row[k], label + ' ' + k);
}
function rows(arr, label, min = 1) {
  ok(Array.isArray(arr) && arr.length >= min, label + ' 数组记录数不足');
}
function finite(value, label) {
  ok(typeof value === 'number' && Number.isFinite(value), label + ' 应为有效数值');
  return value;
}
function ratio(n, d, label) {
  ok(finite(n, label) >= 0 && finite(d, label) > 0 && n <= d, label + ' 比例分子、分母无效');
  return n / d;
}
function near(value, expected, label) {
  ok(
    Math.abs(finite(value, label) - finite(expected, label)) <=
      Math.max(1, Math.abs(expected)) * 1e-10,
    label + ' 计算结果不一致',
  );
}
function unique(values, label) {
  ok(new Set(values).size === values.length, label + ' 有重复项目');
}
function codeIndex(arr, prefix) {
  const index = new Map();
  for (const [i, t] of arr.entries()) {
    ok(new RegExp('^' + prefix + '[0-9]{3,}$').test(t.code), prefix + ' 编号不合规');
    ok(!index.has(t.code), t.code + ' 编号重复');
    index.set(t.code, i);
  }
  return index;
}
export function compileResearch(people, input) {
  shape(input, Object.keys(schema), '研究资料');
  const data = structuredClone(input);
  const allowedIDs = new Set(people.filter((p) => p.year !== 2025).map((p) => p.id));
  const member = (id, label) => {
    ok(allowedIDs.has(id), label + ' 引用了未知档案或仅列名的年级，请核对 ' + id);
  };
  for (const k of Object.keys(schema)) {
    rows(data[k], k, 0);
    for (const [i, t] of data[k].entries()) {
      const label = k + ' 第 ' + (i + 1) + ' 条';
      fields(t, schema[k], label);
      if ('id' in t) member(t.id, label);
      if ('other' in t && t.other !== '') member(t.other, label);
      checkSources(t.sources, label, false);
      for (const [field, value] of Object.entries(t)) {
        if (typeof value === 'string' && value && field !== 'url') text(value, label + ' ' + field);
      }
    }
  }
  unique(
    data.investigations.map((t) => t.id),
    '人物专题',
  );
  for (const t of data.investigations) words(t, 'title key story now question', t.id);
  for (const t of data.relations) {
    words(t, 'a b relation level date text', t.id);
    ok(!/待核|关联推断|待复核/.test(t.level), t.id + ' 请先确认关系再提交');
  }
  for (const k of ['projects', 'circles'])
    for (const t of data[k]) {
      const isProject = k === 'projects';
      words(t, isProject ? 'title contest award text' : 'title kind date text note', k);
      rows(t.members, t.title, isProject ? 1 : 2);
      unique(
        t.members.map((m) => m.id),
        t.title,
      );
      for (const m of t.members) {
        fields(m, isProject ? 'id role match' : 'id role sources', t.title);
        member(m.id, t.title);
        text(m.role, t.title);
        if (isProject) text(m.match, t.title + ' 参赛者核对依据');
        else checkSources(m.sources, t.title, false);
      }
      if (!isProject) continue;
      ok(Number.isInteger(t.year) && t.year >= 1997 && t.year <= 2100, t.title + ' 项目年份无效');
      rows(t.stages, t.title, 0);
      for (const e of t.stages) {
        fields(e, 'award no source lead tutors', t.title);
        words(e, 'award no tutors', t.title);
        if (e.lead) text(e.lead, t.title);
        checkSources([e.source], t.title, false);
      }
    }
  unique(
    data.works.map((t) => t.id + ' ' + t.url),
    '同一作者和作品链接',
  );
  for (const t of data.works) {
    words(t, 'date title author type journal why', t.id);
    link(t.url, t.title);
    ok(!t.doi || /^10\.\d{4,9}\/\S+$/i.test(t.doi), t.title + ' DOI 格式有误');
    ok(!t.orcid || /^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(t.orcid), t.title + ' ORCID 格式有误');
    ok(
      [t.position, t.total].every(Number.isInteger) && t.position > 0 && t.position <= t.total,
      t.title + ' 署名顺序无效',
    );
  }
  unique(
    data.patents.map((t) => t.number),
    '专利号',
  );
  const byApplication = new Map();
  const eventKeys = new Set();
  for (const t of data.patents) {
    if (t.application) {
      if (!byApplication.has(t.application)) byApplication.set(t.application, []);
      byApplication.get(t.application).push(t.number);
    }
  }
  for (const t of data.patents) {
    words(t, 'number title', '专利');
    ok(
      typeof t.credit === 'string' && typeof t.application === 'string',
      t.number + ' 申请号和说明应为文本',
    );
    ok(
      typeof t.filing === 'string' &&
        (!t.filing || /^\d{4}-(0[1-9]|1[0-2])(-[0-3]\d)?$/.test(t.filing)),
      t.number + ' 申请时间无效',
    );
    rows(t.inventors, t.number, 0);
    for (const name of t.inventors) text(name, t.number + ' 署名');
    if (!t.inventors.length || !t.application) text(t.credit, t.number + ' 缺项说明');
    rows(t.otherDocs, t.number, 0);
    unique(t.otherDocs, t.number);
    const same = (byApplication.get(t.application) || []).filter((n) => n !== t.number);
    ok(
      same.length === t.otherDocs.length && same.every((n) => t.otherDocs.includes(n)),
      t.number + ' 同一申请的文献号不匹配',
    );
    rows(t.ids, t.number);
    unique(t.ids, t.number);
    for (const id of t.ids) member(id, t.number);
    rows(t.events, t.number, 0);
    for (const e of t.events) {
      fields(e, 'date code event', t.number);
      words(e, 'date code event', t.number);
      ok(/^\d{4}-\d{2}-\d{2}$/.test(e.date), t.number + ' 事件日期无效');
      const key = JSON.stringify([t.application || t.number, e.date, e.code, e.event]);
      ok(!eventKeys.has(key), t.number + ' 同一申请中重复收录专利事件');
      eventKeys.add(key);
    }
  }

  // Treat codes as stable keys in the editable files, resolving them only at build time.
  const capital = codeIndex(data.capital, 'E');
  for (const t of data.capital) {
    const n = t.code;
    words(t, 'firm date holder unit basis note', n);
    near(t.ownPct, ratio(t.direct, t.total, n), n);
    let indirect = 0;
    if (t.via) indirect = ratio(t.stake, t.total, n) * ratio(t.part, t.ptotal, n);
    else ok(t.stake === 0 && t.part === 0, n + ' 缺少平台名称');
    near(t.viaPct, indirect, n);
    near(t.allPct, t.ownPct + indirect, n);
    ratio(t.allPct, 1, n);
  }
  for (const t of data.paths) {
    const label = t.holder;
    words(t, 'firm holder note', label);
    rows(t.parts, label, 2);
    unique(t.parts, label);
    rows(t.via, label, t.parts.length);
    equal(t.via.length, t.parts.length, label + ' 路径数不符');
    unique(t.via, label + ' 持股平台');
    t.parts = t.parts.map((code, i) => {
      ok(capital.has(code), label + ' 引用未知股权编号 ' + code);
      const j = capital.get(code),
        e = data.capital[j];
      ok(
        e.holder === t.holder && e.firm === t.firm && e.via === t.via[i],
        label + ' 持有人、企业或持股平台不符',
      );
      return j;
    });
    near(
      t.pct,
      t.parts.reduce((n, j) => n + data.capital[j].allPct, 0),
      label,
    );
    ratio(t.pct, 1, label);
  }
  for (const t of data.trails) {
    const n = t.holder + ' → ' + t.firm;
    words(t, 'holder date firm note kind', n);
    rows(t.steps, n, 2);
    let start = t.holder,
      acc = 1;
    for (const s of t.steps) {
      fields(s, 'a b part total unit pct running sources', n);
      words(s, 'a b unit', n);
      checkSources(s.sources, n, false);
      equal(start, s.a, n + ' 上下层不衔接');
      const share = ratio(s.part, s.total, n);
      near(s.pct, share, n);
      acc *= share;
      near(s.running, acc, n);
      start = s.b;
    }
    equal(start, t.firm, n + ' 末端企业不符');
    near(t.pct, acc, n);
  }
  for (const t of data.votes) {
    const n = t.holder;
    words(t, 'firm holder date note', n);
    for (const k of ['classA', 'classB', 'ownA', 'ownB', 'voteA', 'voteB'])
      ok(Number.isSafeInteger(t[k]) && t[k] >= 0, n + ' 股数或票数不合规');
    ok(t.ownA <= t.classA && t.ownB <= t.classB, n + ' 持有股数超过该类股本');
    near(t.economic, ratio(t.ownA + t.ownB, t.classA + t.classB, n), n);
    near(
      t.voting,
      ratio(t.ownA * t.voteA + t.ownB * t.voteB, t.classA * t.voteA + t.classB * t.voteB, n),
      n,
    );
  }
  const financials = codeIndex(data.financials, 'F');
  for (const t of data.financials) {
    const n = t.code;
    words(t, 'firm period unit scope link note', n);
    ok(finite(t.sales, n) > 0, n + ' 收入需大于零');
    near(t.profitRate, finite(t.profit, n) / t.sales, n);
    if (t.prev === null) {
      equal(t.delta, null, n + ' 无前期基数');
      continue;
    }
    ok(financials.has(t.prev), n + ' 可比期编号不存在');
    const i = financials.get(t.prev),
      prior = data.financials[i];
    ok(
      prior.firm === t.firm && prior.unit === t.unit && t.period !== prior.period,
      n + ' 可比期、单位或主体不匹配',
    );
    near(t.delta, t.sales / prior.sales - 1, n);
    t.prev = i;
  }
  return data;
}
