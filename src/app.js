'use strict';
const $ = (id) => document.getElementById(id);
const data = JSON.parse($('directory').textContent, (k, v) =>
  v && typeof v === 'object' && '__src' in v ? window.sourceTable[v.__src] : v,
);
const { people: P, years: Y } = data;
const full = !!data.edition;
const pictures = window.itpPictures || {};
const E = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const ext = (url, title) =>
  url && /^https?:\/\//i.test(url)
    ? '<a rel="noopener noreferrer" target="_blank" href="' + E(url) + '">' + E(title) + ' ↗</a>'
    : '<span>' + E(title) + '</span>';
const uniqueRefs = (arr) =>
  Array.from(new Map((arr || []).filter(Boolean).map((s) => [s.url || s.title, s])).values());
const sourceList = (ss) =>
  ss?.length
    ? '<div class="refs">' +
      uniqueRefs(ss)
        .map((s) => ext(s.url, s.title))
        .join('') +
      '</div>'
    : '';
function cites(ss, all = false) {
  const refs = uniqueRefs(ss);
  return !refs.length
    ? ''
    : refs.length < 3 && !all
      ? sourceList(refs)
      : '<details class="cites"><summary>查阅来源（' +
        refs.length +
        '）</summary>' +
        sourceList(refs) +
        '</details>';
}
const yr = (y) => (y ? y + ' 级' : '年级待核'),
  num = (n) => Number(n).toLocaleString('zh-CN', { maximumFractionDigits: 9 }),
  pct = (n) =>
    (100 * n).toLocaleString('zh-CN', {
      maximumFractionDigits: n && Math.abs(n) < 0.001 ? 6 : 4,
      minimumFractionDigits: 2,
    }) + '%';
const description = (p) =>
  p.uncertain ? '校友名册可核实。同名从业者的经历仍缺少交叉证明，未计入个人履历。' : p.summary;
const picture = (p) =>
  '<div class="photo t' +
  (p.name.charCodeAt(0) % 5) +
  '">' +
  (pictures[p.portrait]
    ? '<img src="' +
      pictures[p.portrait] +
      '" alt="' +
      E(p.name) +
      (p.portrait === 'ydz' ? '活动插画' : '照片') +
      '">'
    : E(p.name.slice(0, 1).toUpperCase())) +
  '</div>';
const plain = (x) =>
  String(x ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s/g, '');
const words = (q) => q.trim().normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
const collect = (arr) => arr.flat(Infinity).filter(Boolean).join(' ');
const textOf = (t) =>
  collect([
    t.kind,
    t.title,
    t.date,
    t.text,
    t.match,
    t.a,
    t.relation,
    t.b,
    t.level,
    t.firm,
    t.basis,
    t.holder,
    t.via,
    t.journal,
    t.type,
    t.author,
    t.doi,
    t.number,
    t.application,
    t.inventors,
    t.filing,
    t.otherDocs,
    t.credit,
    t.key,
    t.story,
    t.now,
    t.question,
    t.contest,
    t.award,
    t.note,
    t.link,
    t.period,
    t.scope,
    t.year,
    t.steps?.map((s) => s.b),
    t.stages?.map((s) => [s.lead, s.tutors]),
    t.members?.map((s) => [B.get(s.id)?.name, s.role]),
    t.events?.map((s) => [s.date, s.event, s.code]),
  ]);
const B = new Map(P.map((p) => [p.id, p]));
const publishedCards = data.alumni2017 || [];
const cardOf = new Map(publishedCards.filter((t) => t.id).map((t) => [t.id, t]));
let archiveState = null;
function archiveRows(grade, term) {
  const match = words(term);
  return publishedCards.filter(
    (t) =>
      (!grade || t.year === Number(grade)) &&
      match.every((w) =>
        plain(
          collect([
            t.year,
            t.name,
            t.org,
            t.role,
            t.focus,
            t.action,
            t.note,
            B.get(t.id)?.name,
            B.get(t.id)?.org,
          ]),
        ).includes(w),
      ),
  );
}
function originalLinks(t) {
  return ext(t.sources[1]?.url, '图 ' + t.image + ' · 第 ' + t.row + ' 项');
}
function archiveDetail(t) {
  const issue = ['职务辨析', '年级异文', '核正用字', '异字待核'].includes(t.action);
  const p = B.get(t.id);
  return (
    '<article class="rollrow' +
    (issue ? ' disputed' : '') +
    '"><div class="rollnum">' +
    String(t.no).padStart(3, '0') +
    '</div><div class="rollbody"><div class="rollhead"><strong>' +
    E(t.name) +
    '</strong> <span>' +
    yr(t.year) +
    '</span>' +
    (issue ? ' <em>' + E(t.action) + '</em>' : '') +
    '</div><p>' +
    E(t.org) +
    ' · ' +
    E(t.role) +
    '</p><p class="scope">' +
    E(t.focus) +
    '</p>' +
    (issue || !p ? note(t.note) : '') +
    '<div class="rollfoot">' +
    originalLinks(t) +
    (p
      ? '<button data-person="' +
        E(t.id) +
        '" class="flatlink">查看' +
        (p.name !== t.name || p.year !== t.year ? ' ' + E(p.name) + ' ' + yr(p.year) + ' ' : '') +
        '档案 →</button>'
      : '<span>原图摘录，未关联个人</span>') +
    '</div></div></article>'
  );
}
function archivePanel(t) {
  if (!t) return '';
  return (
    '<section class="block rollpanel"><h3>2017 年创业琅琊榜</h3><p>' +
    E(t.name) +
    '　' +
    yr(t.year) +
    '　' +
    E(t.org) +
    ' · ' +
    E(t.role) +
    '</p><p class="scope">' +
    E(t.focus) +
    '。' +
    E(t.note) +
    '</p><div class="rollfoot">' +
    originalLinks(t) +
    '<button class="flatlink" data-archive="1">对照同榜人物 →</button></div></section>'
  );
}
function showArchive(grade = 0, term = '', scroll = 0) {
  if (!publishedCards.length) return;
  current = null;
  trail = [];
  archiveState = { grade, term };
  const all = publishedCards.length,
    count = cardOf.size;
  const options = Array.from(new Set(publishedCards.map((t) => t.year)))
    .map((v) => '<option value="' + v + '">' + yr(v) + '</option>')
    .join('');
  const intro =
    '<div class="eyebrow">ITP　/　2017.03</div><h2>创业琅琊榜</h2><p class="intro">' +
    ext(publishedCards[0].sources[0].url, '浙江大学管理学院原文') +
    '　' +
    all +
    ' 张人物卡中，' +
    count +
    ' 张已关联档案，' +
    (all - count) +
    ' 张保留原图记录。这里按原图顺序和年级展示，职务仅对应 2017 年 3 月的报道。</p>';
  const controls =
    '<div class="rolltools"><select id="rolyear" aria-label="按原图年级筛选"><option value="0">原图全部年级</option>' +
    options +
    '</select><input id="rollq" type="search" aria-label="查找创业榜" placeholder="姓名、品牌或业务" value="' +
    E(term) +
    '"></div><p id="rollcount" role="status"></p><div id="rollcards"></div>';
  show('2017 创业榜　/　原图核对', intro + controls);
  const input = $('rollq'),
    sel = $('rolyear');
  sel.value = String(grade);
  input.value = term;
  const paint = () => {
    const active = Number(sel.value) || 0;
    archiveState = { grade: active, term: input.value };
    const list = archiveRows(active, input.value);
    $('rollcount').textContent = '显示 ' + list.length + ' / ' + all + ' 张';
    $('rollcards').innerHTML = list.length
      ? list.map(archiveDetail).join('')
      : '<p class="blank">当前条件下没有找到人物。可换个关键词或选择全部年级。</p>';
    if (typeof history !== 'undefined' && typeof location !== 'undefined') {
      const hash = '#roll=2017' + (active ? '&year=' + active : '');
      if (location.hash !== hash)
        try {
          history.replaceState(null, '', hash);
        } catch {}
    }
  };
  sel.onchange = input.oninput = paint;
  paint();
  inside.scrollTop = scroll;
}

const sets = [
  'investigations',
  'relations',
  'projects',
  'circles',
  'works',
  'capital',
  'paths',
  'trails',
  'votes',
  'financials',
  'patents',
];
const owners = (t) => [
  ...new Set(
    [t.id, t.other, ...(t.ids || []), ...(t.members || []).map((s) => s.id)].filter(Boolean),
  ),
];
const uncertainRelation = (t) => /待核|关联推断|待复核/.test(t.level || '');
const ownershipRelation = (t) =>
  /股东|持股|股比|股权|股份|股本|股数|[0-9] 股|投票|表决|出资|融资|入资|增资|参股|换股|领投|跟投|参投|增持|减持|合并报表|并购|收购|母公司|子公司|控股|实际控制|全资|有限合伙人|普通合伙人|执行事务合伙人|分红|资本金|持有.*权益|机构投资|^[^资]*轮投资/.test(
    t.relation,
  );
for (const p of P) p.idx = Object.fromEntries([...sets, 'leads'].map((k) => [k, []]));
for (const k of sets) {
  for (const t of data[k] || [])
    for (const id of owners(t)) {
      const p = B.get(id);
      if (!p) continue;
      if (k === 'relations' && uncertainRelation(t)) p.idx.leads.push(t);
      else p.idx[k].push(t);
    }
}
const verifiedProjects = (data.projects || []).filter((t) => t.members.length);
for (const p of P) {
  const x = p.idx;
  p.case = x.investigations[0];
  x.patents.sort(
    (a, b) =>
      b.filing.localeCompare(a.filing) ||
      a.application.localeCompare(b.application) ||
      a.number.localeCompare(b.number),
  );
  x.works.sort((a, b) => b.date.localeCompare(a.date));
  x.projects.sort((a, b) => b.year - a.year);
  p.network = x.projects.length + x.circles.length + x.relations.length;
  x.disclosures = x.relations.filter(ownershipRelation);
  p.interests =
    x.disclosures.length +
    x.capital.length +
    x.paths.length +
    x.trails.length +
    x.votes.length +
    x.financials.length;
  p.pub = x.works.length + x.patents.length;
  p.unverified =
    (p.uncertain ? 1 : 0) + (p.clue ? 1 : 0) + (p.pending?.length || 0) + x.leads.length;
  const bio = collect([
    p.name,
    p.year,
    p.kind,
    p.major,
    p.group,
    p.note,
    p.history,
    p.old,
    description(p),
    p.aliases,
    p.uncertain
      ? ''
      : [p.org, p.role, p.category, p.tag, p.career, p.education, p.projects, p.life, p.caution],
  ]);
  const pack = (xs) => plain(collect(xs.map(textOf)));
  p.buckets = {
    intro: plain(bio + ' ' + pack(x.investigations)),
    activity: pack(p.updates || []),
    network: pack([...x.projects, ...x.circles, ...x.relations]),
    equity: pack([
      ...x.capital,
      ...x.trails,
      ...x.paths,
      ...x.votes,
      ...x.financials,
      ...x.disclosures,
    ]),
    works: pack([...x.works, ...x.patents]),
  };
  const oldCard = cardOf.get(p.id);
  if (p.firmFile)
    p.buckets.intro += pack((data.firmNotes || []).filter((t) => t.ref === p.firmFile));
  for (const group of x.projects) p.buckets.network += ' ' + pack(projectNotes(group));
  if (oldCard)
    p.buckets.intro += plain(
      collect([oldCard.org, oldCard.name, oldCard.focus, oldCard.role, oldCard.year]),
    );
  p.text = Object.values(p.buckets).join('|');
  p.unverifiedText = plain(
    collect([
      p.clue,
      p.uncertain ? [p.summary, p.org, p.role, p.education, p.career] : '',
      pack([
        ...(p.pending || []),
        ...x.leads,
        ...(data.firmNotes || []).filter((t) =>
          (p.pending || []).some((a) => a.firmFile === t.ref),
        ),
      ]),
    ]),
  );
  if (p.pending?.[0]?.preview) p.unverifiedText += plain(p.pending[0].preview);
}
const countIf = (fn) => P.filter(fn).length;
const stats = {
  bios: countIf((p) => p.status === '人物资料'),
  reports: countIf((p) => p.status === '项目报道'),
  featured: countIf((p) => p.tag),
  unknown: countIf((p) => !p.year),
  events: P.reduce((s, p) => s + (p.updates?.length || 0), 0),
  portraits: countIf((p) => p.portrait),
  total: P.length,
  added: countIf((p) => p.revision === '新增名录'),
};
const tagList = [
  ['全部', () => true],
  ['国际代表', (p) => p.tag.startsWith('国际')],
  ['国内代表', (p) => p.tag === '国内代表'],
  ['创业', (p) => /(^|\/)(校园)?创业($|\/)/.test(p.category)],
  ['投资 / VC', (p) => p.category.includes('投资')],
  [
    '大厂与高管',
    (p) =>
      /(大厂(?!实习)|企业管理)/.test(p.category) ||
      /前董事长秘书|总裁|总经理|执行董事|职工代表董事|副董事长|首席技术官/.test(p.role),
  ],
  ['学术科研', (p) => p.category.includes('科研')],
  [
    '校园与项目',
    (p) =>
      p.idx.projects.length ||
      p.projects?.length ||
      p.category.includes('校园') ||
      p.updates?.some((t) => /项目|创赛/.test(t.kind)),
  ],
];
const modes = [
  (p) => true,
  (p) => p.status === '人物资料',
  (p) => !!p.portrait,
  (p) => !!(p.history || p.old),
  (p) => ['录取公示', '录取名册'].includes(p.kind),
  (p) => p.kind === '拟录取',
  (p) => p.unverified,
  (p) => p.status === '姓名缺字',
  (p) => p.year >= 2014,
  (p) => p.updates?.length,
  (p) =>
    p.interests ||
    p.updates?.some((t) => /企业|创业|投资|产业|职业/.test(t.kind)) ||
    (!p.uncertain && /创业|大厂|投资|企业管理/.test(p.category)),
  (p) =>
    p.idx.projects.length || p.projects?.length || p.updates?.some((t) => /创赛|项目/.test(t.kind)),
  (p) => p.pub || p.updates?.some((t) => /科研|论文|研究|文章|著作/.test(t.kind)),
  (p) => p.case,
  (p) => p.interests,
  (p) => p.network,
  (p) => p.idx.patents.length,
  (p) => p.revision === '新增名录',
  (p) => p.idx.works.length,
  (p) => !p.updates?.length && p.unverified,
  (p) => !p.updates?.length && !p.unverified,
  (p) => p.status === '学业记录',
];
// Public results often predate the ITP announcement. A partial date must fall wholly after the notice.
for (const p of P.filter((r) => r.year >= 2023)) {
  const grade = Y.find((y) => y.year === p.year);
  const start = p.noticeDate || /^20\d\d-\d\d-\d\d(?= 公示拟录取)/.exec(grade?.note || '')?.[0];
  if (!start) continue;
  p.noticeDate = start;
  p.afterNotice = (p.updates || []).filter((t) => {
    const d = /^20\d\d(?:-\d\d(?:-\d\d)?)?/.exec(t.date)?.[0];
    t.followUp = Boolean(
      d && d > start && t.kind !== '团队后续' && !/查阅|查询|检索|访问|截至/.test(t.date),
    );
    return t.followUp;
  }).length;
}
modes[22] = (p) => p.year >= 2023 && p.afterNotice > 0;
const dialog = $('modal'),
  inside = $('inside'),
  q = $('query');
let year = -1,
  tab = 0,
  shown = 36,
  rev = true,
  results = [],
  at = -1,
  current = null,
  view = 'intro',
  circle = null,
  trail = [],
  ys = Y.filter((y) => y.year)
    .reverse()
    .concat(Y.filter((y) => !y.year));
const browse = [
  ['stories', 13, '人物专题'],
  ['network', 15, '合作与交集'],
  ['companies', 14, '股权与财务'],
  ['library', 18, '论文与作品'],
  ['newcomers', 17, '本版补录'],
];
const eventCount = () => P.reduce((n, p) => n + (p.updates?.length || 0), 0);
const inYear = (p) => year < 0 || p.year === year;

function selectYear(y, syncAddress = true) {
  year = Number(y);
  $('yearMobile').value = year;
  [...document.querySelectorAll('.yrow')].forEach((b) => {
    let on = Number(b.dataset.year) === year;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
  });
  let r = Y.find((t) => t.year === year);
  $('title').textContent = r ? yr(r.year) + (r.year ? '人物' : '') : '历届人物';
  $('meta').innerHTML = r
    ? '<strong>' +
      E(r.status) +
      '</strong>　' +
      E(r.note) +
      (r.source
        ? ' ' +
          ext(
            r.source,
            r.year === 2020
              ? '面试公告'
              : r.year === 2015 || r.year === 2014
                ? '原站公告'
                : '查看原文',
          )
        : '') +
      (r.recruit ? ' ' + ext(r.recruit, r.year === 2012 ? '原录取公告' : '招生通知') : '')
    : '收录 ' +
      num(P.length) +
      ' 条名录记录，涵盖 ' +
      Y.filter((y) => y.year).length +
      ' 个年级。可查阅 ' +
      num(stats.events) +
      ' 条经历与项目，职务以资料日期为准。';
  if (year >= 2023) {
    const people = P.filter(inYear),
      done = people.filter((p) => p.updates?.length).length;
    const later = people.filter(modes[22]).length;
    if (later)
      $('meta').innerHTML = $('meta').innerHTML.replace(
        /公示后有明确日期记录的共 \d+ 人。/,
        '<button type="button" class="after-link" data-review="22" aria-pressed="false">其中 ' +
          later +
          ' 人有公示后记录</button>',
      );
    const pending = people.filter((p) => !p.updates?.length && p.unverified).length;
    const open = people.length - done - pending;
    const reviewBtn = (n, m, t) =>
      n
        ? '<button type="button" data-review="' +
          m +
          '" aria-pressed="false"><b>' +
          n +
          ' 人</b>' +
          t +
          '</button>'
        : '';
    $('meta').innerHTML +=
      '<div class="reviewrow">' +
      reviewBtn(done, 9, '有可核经历') +
      reviewBtn(pending, 19, '仅有待核线索') +
      reviewBtn(open, 20, full ? '暂缺材料' : '尚无已核经历') +
      '</div>';
  }
  if (
    syncAddress &&
    typeof history !== 'undefined' &&
    typeof location !== 'undefined' &&
    !dialog.open
  ) {
    const hash = year < 0 ? '' : '#year=' + year;
    if (location.hash !== hash && (!location.hash || location.hash.startsWith('#year=')))
      try {
        history.replaceState(null, '', hash || location.pathname + location.search);
      } catch {}
  }
  for (let [id, m, label] of browse) {
    const n = countIf((p) => inYear(p) && modes[m](p));
    $(id).innerHTML = label + '<b>' + n + '</b>';
    $(id).hidden = !n;
    $(id).onclick = () => {
      circle = null;
      let next = Number($('mode').value) === m ? 0 : m;
      $('mode').value = next;
      tab = 0;
      q.value = '';
      render();
    };
  }
  const rollButton = $('roll2017');
  if (rollButton) {
    const subset =
      year > 0 ? publishedCards.filter((t) => t.year === year) : year === 0 ? [] : publishedCards;
    rollButton.hidden = !subset.length;
    rollButton.innerHTML = '2017 创业榜<b>' + subset.length + '</b>';
    rollButton.onclick = () => showArchive(year > 0 ? year : 0);
  }
  $('browse').hidden = !browse.some(([id]) => !$(id).hidden) && (!rollButton || rollButton.hidden);
  reset();
}
const row = (n, total) =>
  '<button class="yrow" data-year="' +
  n +
  '"><span>' +
  (n < 0 ? '全部年级' : n ? '<b>' + n + '</b> 级' : '年级待核') +
  '</span><small>' +
  total +
  '</small></button>';
function nav() {
  let d = 0;
  $('years').innerHTML = (
    rev
      ? ys
      : ys
          .filter((y) => y.year)
          .reverse()
          .concat(ys.filter((y) => !y.year))
  )
    .map((y) => {
      let j = Math.floor(y.year / 10) * 10,
        h = j && j !== d ? '<div class="epoch">' + j + 's</div>' : '';
      d = j;
      return h + row(y.year, y.total);
    })
    .join('');
  document.querySelectorAll('.yrow').forEach((b) => {
    b.classList.toggle('on', year === Number(b.dataset.year));
    b.setAttribute('aria-pressed', b.classList.contains('on'));
    b.onclick = () => selectYear(b.dataset.year);
  });
}
$('sort').onclick = () => {
  rev = !rev;
  $('sort').classList.toggle('reverse', !rev);
  nav();
  $('years').scrollTop = 0;
};
$('all').innerHTML = row(-1, P.length);
nav();
$('yearMobile').innerHTML =
  '<option value="-1">全部年级</option>' +
  ys.map((y) => '<option value="' + y.year + '">' + yr(y.year) + '</option>').join('');
$('yearMobile').onchange = (e) => selectYear(e.target.value);
$('home').onclick = () => {
  selectYear(-1);
  $('years').scrollTop = 0;
};
$('tabs').innerHTML = tagList
  .map(([t], i) => '<button data-tab="' + i + '">' + t + '</button>')
  .join('');
$('tabs').onclick = (e) => {
  if (e.target.dataset.tab != null) {
    circle = null;
    tab = Number(e.target.dataset.tab);
    render();
  }
};
$('meta').onclick = (e) => {
  const btn = e.target.closest?.('[data-review]');
  if (!btn) return;
  const m = Number(btn.dataset.review);
  if (![9, 19, 20, 22].includes(m)) return;
  q.value = '';
  tab = 0;
  circle = null;
  $('mode').value = Number($('mode').value) === m ? 0 : m;
  render();
};
function reset() {
  circle = null;
  q.value = '';
  tab = 0;
  $('mode').value = 0;
  $('tabs').scrollLeft = 0;
  render();
}
$('reset').onclick = reset;
q.addEventListener('input', () => {
  circle = null;
  render();
});
$('mode').onchange = () => {
  circle = null;
  render();
};
for (const key of ['grid', 'list'])
  $(key).onclick = () => {
    $('cards').classList.toggle('list', key === 'list');
    for (const k of ['grid', 'list']) {
      $(k).classList.toggle('on', k === key);
      $(k).setAttribute('aria-pressed', k === key);
    }
  };
const arrow = '<svg class="arr" viewBox="0 0 24 24"><path d="M3 12h17m-6-6 6 6-6 6"/></svg>';
function card(p, i) {
  let ok = !p.uncertain && (p.org || p.role);
  let a = ok ? p.org || p.role : p.major || p.old || p.group || '创新与创业管理强化班',
    b = ok
      ? p.org
        ? p.role
        : p.category
      : [p.kind, p.major && p.group].filter(Boolean).join(' · ');
  let tags = ok
    ? [p.category.split('/')[0], p.tag || (p.kind === '拟录取' ? '拟录取' : p.status)]
    : [p.status, p.clue || p.pending ? '另有同名线索' : p.kind === '拟录取' ? '入班待核' : ''];
  if (p.year >= 2023) {
    const event = p.updates?.find((t) => t.kind !== '团队后续') || p.updates?.[0];
    if (event && !ok) {
      a = event.title;
      b = [event.date, event.kind].filter(Boolean).join(' · ');
    } else if (!ok && !event) {
      a = p.major || (p.pending?.length ? '同名资料待核' : '在校项目待补');
      b = p.pending?.length
        ? p.pending[0].kind + ' · 未计入履历'
        : p.major
          ? '院系见来源'
          : '暂无可归属的公开经历';
      tags = [p.unverified ? '有待核线索' : '已查 · 待补证', p.kind];
    }
  }
  if (p.updates?.length && !p.tag)
    tags = [p.category.split('/')[0] || p.status, p.updates.length + ' 条动态'];
  if (p.case) tags = [p.tag || p.category.split('/')[0] || '公开资料', '人物专题'];
  if (Number($('mode').value) === 17) tags = [p.category.split('/')[0] || p.kind, '本版补录'];
  if (Number($('mode').value) === 14) tags = ['股权与财务', p.interests + ' 条相关记录'];
  if (Number($('mode').value) === 15) tags = ['团队与交集', p.network + ' 条相关记录'];
  if (Number($('mode').value) === 18) tags = ['论文与作品', p.idx.works.length + ' 条署名'];
  if (Number($('mode').value) === 16) tags = ['专利文件', p.idx.patents.length + ' 份引用'];
  if ([6, 19].includes(Number($('mode').value))) tags = ['待核线索', '未计入履历'];
  let cardText = p.case && Number($('mode').value) === 13 ? p.case.title : description(p);
  if (Number($('mode').value) === 22) {
    const latest = p.updates.find((t) => t.followUp);
    if (latest) {
      a = latest.title;
      b = latest.date + ' · ' + latest.kind;
      cardText = latest.text;
      tags = ['公示后 ' + p.afterNotice + ' 条', p.category.split('/')[0] || '在校记录'];
    }
  }
  if (p.reviewNote && !p.updates?.length) cardText = '复核记录　' + p.reviewNote;
  if (p.year >= 2023 && !p.updates?.length && p.unverified) {
    const kind = p.pending?.[0]?.kind || '竞赛或团队';
    cardText = p.pending?.[0]?.preview
      ? '同名待核　' + p.pending[0].preview
      : kind +
        '中有同名记录。' +
        (p.major
          ? '已核对' + p.major + '，仍缺本人参与的独立证据。'
          : '尚缺能确认年级、院系或团队关系的独立证据。');
    tags = ['待核 ' + p.unverified + ' 条', '未计入履历'];
  }
  const match =
    q.value.trim() && plain(p.name) !== plain(q.value) && !p.buckets.intro.includes(plain(q.value))
      ? preferred(p)
      : 'intro';
  const reasons = {
    activity: '相关经历',
    network: '合作或交集',
    works: '作品或专利',
    equity: '企业披露',
  };
  if (Number($('mode').value) === 0 && reasons[match])
    tags = [reasons[match], p.category.split('/')[0] || p.kind];
  return (
    '<button class="card" data-index="' +
    i +
    '" aria-label="查看 ' +
    E(p.name) +
    ' ' +
    yr(p.year) +
    ' 的资料"><div class="info flex">' +
    picture(p) +
    '<div><h2 class="name">' +
    E(p.name) +
    '</h2><div class="class">' +
    yr(p.year) +
    '</div></div></div><div class="job"><strong title="' +
    E(a) +
    '">' +
    E(a) +
    '</strong><span title="' +
    E(b) +
    '">' +
    E(b) +
    '</span></div><p class="desc">' +
    E(cardText) +
    '</p><div class="foot">' +
    tags
      .filter(Boolean)
      .map((t) => '<span>' + E(t) + '</span>')
      .join('<i class="divide"></i>') +
    arrow +
    '</div></button>'
  );
}
function render() {
  const query = words(q.value),
    m = Number($('mode').value);
  if (
    year >= 2023 &&
    !dialog.open &&
    typeof location !== 'undefined' &&
    typeof history !== 'undefined'
  ) {
    const base = '#year=' + year,
      after = base + '&since=notice',
      hash = m === 22 ? after : base;
    if ((location.hash === base || location.hash === after) && location.hash !== hash)
      try {
        history.replaceState(null, '', hash);
      } catch {}
  }
  results = P.filter(
    (p) =>
      inYear(p) &&
      (!circle || circle.has(p.id)) &&
      (!tab || (!p.uncertain && tagList[tab][1](p))) &&
      modes[m](p) &&
      query.every(
        (w) => p.text.includes(w) || ((m === 6 || m === 19) && p.unverifiedText.includes(w)),
      ),
  );
  const direct = (p) =>
    plain(p.name) === plain(q.value)
      ? 6
      : plain(p.name).includes(plain(q.value))
        ? 4
        : plain(p.org).includes(plain(q.value)) && !p.uncertain
          ? 3
          : plain(p.summary).includes(plain(q.value)) && !p.uncertain
            ? 1
            : 0;
  if (q.value.trim()) results.sort((a, b) => direct(b) - direct(a));
  else if (year >= 2023)
    results.sort((a, b) => Number(!!b.updates?.length) - Number(!!a.updates?.length));
  for (const [id, n] of browse) {
    $(id).classList.toggle('on', m === n);
    $(id).setAttribute?.('aria-pressed', m === n);
  }
  for (const b of document.querySelectorAll('#meta [data-review]'))
    b.setAttribute('aria-pressed', Number(b.dataset.review) === m);
  const exact = q.value.trim() ? results.filter((p) => plain(p.name) === plain(q.value)).length : 0;
  $('count').innerHTML =
    exact && results.length > exact
      ? '<b>' + results.length + '</b> 条，含 ' + exact + ' 条同名'
      : '共 <b>' + results.length + '</b> 条记录';
  $('reset').hidden = !(tab || q.value || m || circle);
  [...$('tabs').children].forEach((b, i) => {
    b.classList.toggle('on', tab === i);
    b.setAttribute('aria-pressed', tab === i);
  });
  $('cards').innerHTML = '';
  shown = 0;
  more();
  window.scrollTo(0, 0);
  if (
    !results.length &&
    m !== 6 &&
    m !== 19 &&
    query.length &&
    P.some(
      (p) =>
        inYear(p) &&
        p.unverified &&
        query.every((w) => p.text.includes(w) || p.unverifiedText.includes(w)),
    )
  ) {
    $('cards').innerHTML =
      '<div class="empty"><h3>在同名线索里找到了相关资料</h3><p>本人身份或具体经历尚待核实，点击可查看出处和核对理由。</p><button class="btn download" id="leadResults">查看待核线索</button></div>';
    return;
  }
  if (!results.length)
    $('cards').innerHTML =
      '<div class="empty"><h3>没有符合条件的记录</h3><p>尝试更短的关键词，或清除当前筛选。</p><button class="btn download" id="moreReset">' +
      (year === -1 ? '清除筛选' : '查看全部年级') +
      '</button></div>';
}
function more() {
  let start = shown;
  shown = Math.min(results.length, shown + (year >= 2023 ? 50 : 36));
  $('cards').insertAdjacentHTML(
    'beforeend',
    results
      .slice(start, shown)
      .map((p, i) => card(p, start + i))
      .join(''),
  );
  $('more').hidden = shown >= results.length;
  $('more').textContent = '继续浏览　' + shown + ' / ' + results.length + '　↓';
}
$('more').onclick = more;
$('cards').onclick = (e) => {
  const el = e.target.closest('button');
  if (!el) return;
  if (el.id === 'leadResults') {
    circle = null;
    tab = 0;
    $('mode').value = 6;
    return render();
  }
  if (el.id === 'moreReset') return selectYear(-1);
  trail = [];
  profile(Number(el.dataset.index));
};
function section(t, s) {
  return s ? '<section class="block"><h3>' + E(t) + '</h3><p>' + E(s) + '</p></section>' : '';
}
function show(title, body, i = -1) {
  if (!title.startsWith('2017 创业榜')) archiveState = null;
  at = i;
  $('mtitle').textContent = title;
  const profileOpen = !!current;
  $('goBack').hidden = !trail.length;
  $('copy').hidden = !profileOpen;
  if (!profileOpen) {
    $('sections').hidden = true;
    $('sections').innerHTML = '';
  }
  inside.innerHTML = body;
  document.querySelector('.dbtm').hidden = i < 0;
  if (i >= 0) {
    $('position').textContent = i + 1 + ' / ' + results.length;
    $('prev').disabled = i === 0;
    $('next').disabled = i === results.length - 1;
  }
  if (!dialog.open) dialog.showModal();
  inside.scrollTop = 0;
  inside.scrollLeft = 0;
}
const titleBox = (title, para = '') =>
  '<div class="folder"><h3>' +
  E(title) +
  '</h3>' +
  (para ? '<p>' + E(para) + '</p>' : '') +
  '</div>';
const rowTitle = (label, note) =>
  '<div class="sub">' + E([label, note].filter(Boolean).join('　/　')) + '</div>';
const note = (txt) => (txt ? '<p class="note">' + E(txt) + '</p>' : '');
const member = (id) => {
  const p = B.get(id);
  return p
    ? '<button class="member" data-person="' +
        E(id) +
        '">' +
        E(p.name) +
        '<span>' +
        yr(p.year) +
        '</span></button>'
    : '';
};
const extra = (label, text) =>
  text ? '<div class="hl"><h3>' + E(label) + '</h3><p>' + E(text) + '</p></div>' : '';
const block = (title, inner) =>
  inner ? '<section class="block"><h3>' + E(title) + '</h3>' + inner + '</section>' : '';
const btn = (label, part) =>
  '<button class="flatlink" data-part="' + E(part) + '">' + E(label) + ' →</button>';
function memberRows(rows, me) {
  return (
    '<ul class="memberlist">' +
    rows
      .map(
        (m) =>
          '<li>' +
          (me && m.id === me.id ? '<b>' + E(me.name) + '</b>　' : member(m.id)) +
          E(m.role) +
          (m.match
            ? '<details><summary>核对说明</summary><p>' + E(m.match) + '</p></details>'
            : '') +
          (m.sources ? cites(m.sources, true) : '') +
          '</li>',
      )
      .join('') +
    '</ul>'
  );
}
function groupLink(t) {
  const kind = t.contest ? 'projects' : 'circles';
  return t.members.length > 1
    ? '<button class="team" data-set="' +
        kind +
        '" data-item="' +
        data[kind].indexOf(t) +
        '">只看这组的 ' +
        t.members.length +
        ' 位成员 →</button>'
    : '';
}
function projectNotes(t) {
  return t.contest
    ? (data.firmNotes || []).filter((n) => n.ref === 'project:' + t.year + ':' + t.title)
    : [];
}
function projectBrief(t) {
  const rows = projectNotes(t);
  if (!rows.length) return '';
  return (
    '<details class="cites teamnote"><summary>项目背景 · 企业与股东资料（' +
    rows.length +
    ' 项）</summary>' +
    note('以下资料沿项目负责人、队友或指导教师展开，不代表每名成员都在企业任职或持股。') +
    rows
      .map(
        (n) =>
          '<article class="entry">' +
          rowTitle(n.date, n.kind) +
          '<div class="sub">' +
          E(n.firm) +
          '</div><h4>' +
          E(n.title) +
          '</h4><p>' +
          E(n.text) +
          '</p>' +
          note(n.scope) +
          cites(n.sources, true) +
          '</article>',
      )
      .join('') +
    '</details>'
  );
}
function groupEntry(t, p) {
  let stages = (t.stages || [])
    .map(
      (u) =>
        '<div class="sub">' +
        ext(
          u.source.url,
          [
            u.award,
            '序号 ' + u.no,
            u.lead ? '负责人 ' + u.lead : '',
            u.tutors ? '指导 ' + u.tutors : '',
          ]
            .filter(Boolean)
            .join('，'),
        ) +
        '</div>',
    )
    .join('');
  let label = t.contest ? [t.year, t.award].join('　') : t.date;
  return (
    '<article class="entry from">' +
    rowTitle(label, t.contest || t.kind) +
    '<h4>' +
    E(t.title) +
    '</h4><p>' +
    E(t.text) +
    '</p>' +
    memberRows(t.members, p) +
    stages +
    note(t.note) +
    projectBrief(t) +
    groupLink(t) +
    cites(t.sources, true) +
    '</article>'
  );
}
function eventsView(arr, p, unchecked = false) {
  return arr
    .map((t) => {
      const team =
        !unchecked && p
          ? p.idx.projects.find((g) => t.title.startsWith(g.title) && g.year === Number(t.date))
          : null;
      return (
        '<article class="entry' +
        (unchecked ? ' candidate' : '') +
        '">' +
        rowTitle(t.date, t.kind + (t.followUp ? ' · 公示后' : '')) +
        '<h4>' +
        E(t.title) +
        '</h4><p>' +
        E(t.text) +
        '</p>' +
        (team ? groupLink(team) : '') +
        '<small>' +
        E(t.match) +
        '</small>' +
        cites(t.sources) +
        '</article>'
      );
    })
    .join('');
}
function relationView(t, p) {
  const other = p.id === t.id ? t.other : t.id;
  return (
    '<article class="entry">' +
    rowTitle(t.date, t.level) +
    '<h4>' +
    E(t.a) +
    '　<span class="fact">' +
    E(t.relation) +
    '</span>　' +
    E(t.b) +
    '</h4><p>' +
    E(t.text) +
    '</p>' +
    (other ? '<div class="other">相关档案 ' + member(other) + '</div>' : '') +
    cites(t.sources, true) +
    '</article>'
  );
}
function coView(p) {
  const x = p.idx;
  return (
    titleBox(
      '合作与交集',
      '分工按个人列示，奖项归团队。同场、同一导师或相同机构只能说明相应交集。点击姓名可联查其他人的档案。',
    ) +
    block('共同经历', x.circles.map((t) => groupEntry(t, p)).join('')) +
    block('项目与团队', x.projects.map((t) => groupEntry(t, p)).join('')) +
    block('机构与人物关系', x.relations.map((t) => relationView(t, p)).join(''))
  );
}
function moneyView(p) {
  const x = p.idx;
  const intro = titleBox(
    '股权与财务',
    '这里列出与本档案有关的企业和参与者。请先看持有人及日期。以下比例按公开的股数或出资额计算，不能直接代表个人控制权、收益权或当前资产。',
  );
  const statements = x.disclosures.map((t) => relationView(t, p)).join('');
  const partial =
    x.disclosures.length &&
    !x.capital.length &&
    !x.paths.length &&
    !x.trails.length &&
    !x.votes.length
      ? note(
          '本档案以原文披露的关系为限。现有资料不足以逐层折算个人持股，融资金额也不能用来推算持股比例。',
        )
      : '';
  const paths = x.paths
    .map(
      (t) =>
        '<article class="entry from"><h4>' +
        E(t.holder) +
        ' <span class="fact">' +
        pct(t.pct) +
        '</span>　' +
        E(t.firm) +
        '</h4><p>' +
        t.parts
          .map((i) => E(data.capital[i].via || '直接') + ' ' + pct(data.capital[i].allPct))
          .join(' ＋ ') +
        '</p>' +
        note(t.note) +
        cites(t.sources, true) +
        '</article>',
    )
    .join('');
  const votes = x.votes
    .map(
      (t) =>
        '<article class="entry">' +
        rowTitle(t.date, t.firm) +
        '<h4>' +
        E(t.holder) +
        '</h4><p class="fact">股数占比 ' +
        pct(t.economic) +
        '　投票权占比 ' +
        pct(t.voting) +
        '</p><p>A 类每股 ' +
        num(t.voteA) +
        ' 票，持有 ' +
        num(t.ownA) +
        ' / ' +
        num(t.classA) +
        ' 股。<br>B 类每股 ' +
        num(t.voteB) +
        ' 票，持有 ' +
        num(t.ownB) +
        ' / ' +
        num(t.classB) +
        ' 股。</p>' +
        note(t.note) +
        cites(t.sources) +
        '</article>',
    )
    .join('');
  const trails = x.trails
    .map(
      (t) =>
        '<article class="entry from">' +
        rowTitle(t.date, t.kind) +
        '<h4>' +
        E(t.holder) +
        '　<span class="fact">' +
        pct(t.pct) +
        '</span></h4><p>' +
        E(t.firm) +
        '</p><ol class="co-list">' +
        t.steps
          .map(
            (s) =>
              '<li>' +
              E(s.a) +
              ' → ' +
              E(s.b) +
              '<small>' +
              num(s.part) +
              ' / ' +
              num(s.total) +
              ' ' +
              E(s.unit) +
              ' = ' +
              pct(s.pct) +
              '　累计 ' +
              pct(s.running) +
              '</small>' +
              cites(s.sources, true) +
              '</li>',
          )
          .join('') +
        '</ol>' +
        note(t.note) +
        '</article>',
    )
    .join('');
  const groups = new Map();
  for (const t of x.capital) {
    const h = [t.firm, t.date, t.basis, t.total].join('|');
    if (!groups.has(h)) groups.set(h, []);
    groups.get(h).push(t);
  }
  const caps = [...groups.values()]
    .map((rows) => {
      let t = rows[0];
      return (
        '<article class="entry from">' +
        rowTitle(t.date, t.basis) +
        '<h4>' +
        E(t.firm) +
        '</h4><div class="sub">计算基数　' +
        num(t.total) +
        ' ' +
        E(t.unit) +
        '</div>' +
        rows
          .map(
            (r) =>
              '<div class="lineitem"><span class="fact">' +
              E(r.holder) +
              '　' +
              pct(r.allPct) +
              '</span><div class="sub">' +
              (r.direct || !r.via
                ? '直接持有 ' +
                  num(r.direct) +
                  ' ' +
                  E(r.unit) +
                  ' / ' +
                  num(r.total) +
                  ' = ' +
                  pct(r.ownPct)
                : '') +
              '</div>' +
              (r.via
                ? '<div class="sub">经 ' +
                  E(r.via) +
                  '　' +
                  pct(r.viaPct) +
                  '</div><div class="sub">平台持有 ' +
                  num(r.stake) +
                  ' / ' +
                  num(r.total) +
                  ' × 平台内份额 ' +
                  num(r.part) +
                  ' / ' +
                  num(r.ptotal) +
                  '</div>'
                : '') +
              (r.other && r.other !== p.id ? member(r.other) : '') +
              '</div>',
          )
          .join('') +
        [...new Set(rows.map((r) => r.note))].map(note).join('') +
        cites(rows.flatMap((r) => r.sources)) +
        '</article>'
      );
    })
    .join('');
  const finances = x.financials
    .map(
      (t) =>
        '<article class="entry">' +
        rowTitle(t.period, t.unit) +
        '<h4>' +
        E(t.firm) +
        '</h4><p class="fact">收入 ' +
        num(t.sales) +
        (t.delta != null ? '　同比 ' + pct(t.delta) : '') +
        '</p><p>利润或结余 ' +
        num(t.profit) +
        '　占收入 ' +
        pct(t.profitRate) +
        '</p><small>' +
        E(t.scope) +
        '</small>' +
        note(t.link + ' ' + t.note) +
        cites(t.sources) +
        '</article>',
    )
    .join('');
  return (
    intro +
    partial +
    block('按人合并的路径', paths) +
    block('股数和表决权', votes) +
    block('分层持股与出资', trails) +
    block('持股与平台明细', caps) +
    block('企业经营数据', finances) +
    block('股东、融资与交易披露', statements)
  );
}

function bibliography(p, term = '', type = '') {
  const matches = (t) => words(term).every((w) => plain(textOf(t)).includes(w));
  const papers = p.idx.works.filter((t) => type !== 'patent' && matches(t));
  const patents = p.idx.patents.filter((t) => type !== 'work' && matches(t));
  let works = papers
    .map(
      (t) =>
        '<article class="entry paper">' +
        rowTitle(t.date, t.type) +
        '<h4>' +
        ext(t.url, t.title) +
        '</h4><p>' +
        E(t.journal) +
        '</p><p>' +
        E(t.author) +
        '　署名顺序 ' +
        t.position +
        ' / ' +
        t.total +
        '</p>' +
        (t.doi ? '<span class="doi">DOI ' + E(t.doi) + '</span>' : '') +
        '<details class="cites"><summary>署名依据与版本</summary><small>' +
        E(t.why) +
        '</small><small>' +
        E(
          [
            t.online ? '在线 ' + t.online : '',
            t.print ? '刊期 ' + t.print : '',
            t.orcid ? 'ORCID ' + t.orcid : '',
          ]
            .filter(Boolean)
            .join('　'),
        ) +
        '</small>' +
        sourceList(t.sources) +
        '</details></article>',
    )
    .join('');
  function describe(t) {
    const ap = [t.application && '申请号 ' + t.application, t.filing && '申请于 ' + t.filing]
      .filter(Boolean)
      .join('　');
    const credits = t.inventors.length
      ? '<p><strong>' +
        (t.number.endsWith('S') ? '设计人' : '发明人') +
        '</strong>　' +
        t.inventors.map((s) => (s === p.name ? '<strong>' + E(s) + '</strong>' : E(s))).join('、') +
        '</p>'
      : '';
    const rel = t.otherDocs.length
      ? '<p>本库同一申请另有 ' + E(t.otherDocs.join('、')) + '</p>'
      : '';
    return (ap ? '<p>' + E(ap) + '</p>' : '') + credits + rel + (t.credit ? note(t.credit) : '');
  }
  let rights = patents
    .map(
      (t) =>
        '<article class="entry paper"><div class="fact">' +
        E(t.number) +
        '</div><h4>' +
        E(t.title) +
        '</h4>' +
        describe(t) +
        (t.events.length
          ? '<details class="rate"><summary>查阅已摘录的 ' +
            t.events.length +
            ' 条法律事件</summary><table class="eventrows"><thead><tr><th>日期</th><th>代码</th><th>摘要</th></tr></thead><tbody>' +
            t.events
              .map(
                (s) =>
                  '<tr><td>' +
                  E(s.date) +
                  '</td><td>' +
                  E(s.code) +
                  '</td><td>' +
                  E(s.event) +
                  '</td></tr>',
              )
              .join('') +
            '</tbody></table></details>'
          : note(
              t.otherDocs.some((n) => p.idx.patents.some((v) => v.number === n && v.events.length))
                ? '法律事件见同一申请的其他文献。'
                : '只列文献，未摘录法律事件。',
            )) +
        (t.ids.length > 1
          ? '<div class="other">同一文件还见于 ' +
            t.ids
              .filter((x) => x !== p.id)
              .map(member)
              .join('') +
            '</div>'
          : '') +
        cites(t.sources) +
        '</article>',
    )
    .join('');
  if (!works && !rights) return '<p class="blank">没有符合当前筛选的作品。</p>';
  return (
    block(
      '专利文件引用　' + patents.length,
      rights
        ? note(
            '文献可用于核对本人署名、团队或公司业务。引文不代表个人发明或持有专利。同一申请的多份文献都保留，日期、代码与摘要相同的事件只列一次。事件摘自 Google Patents。',
          ) + rights
        : '',
    ) +
    block(
      '论文、著作与公开作品　' + papers.length,
      works ? note('按署名和版本列示。共同作者、预印本和正式发表可能分别成行。') + works : '',
    )
  );
}
function firmDetails(arr, confirmed = false) {
  const ids = new Set(arr.map((t) => t.firmFile).filter(Boolean));
  const rows = (data.firmNotes || []).filter((t) => ids.has(t.ref));
  if (!rows.length) return '';
  const summary = !confirmed
    ? '下列材料只用来核对公司。工商记录中的同名人员与本档案的关系仍待核实，企业任职和出资未计入个人履历。'
    : ids.has('lianxin')
      ? '钟智勇的任期按广州汇量披露。杭州合卓后更名为杭州连欣婴童用品有限公司，后来的股东和交易单列。'
      : '供稿人确认人员身份。登记职务和认缴比例见企业资料。上游企业的产品、采购记录单独列出。';
  return (
    '<section class="block"><h3>企业资料核对　' +
    rows.length +
    '</h3>' +
    note(summary) +
    rows
      .map(
        (t) =>
          '<article class="entry">' +
          rowTitle(t.date, t.kind) +
          '<div class="sub">' +
          E(t.firm) +
          '</div><h4>' +
          E(t.title) +
          '</h4><p>' +
          E(t.text) +
          '</p>' +
          note(t.scope) +
          cites(t.sources, true) +
          '</article>',
      )
      .join('') +
    '</section>'
  );
}
function leadView(p) {
  return (
    titleBox('待核线索', '以下材料和本人的对应关系或具体内容仍缺证据，不计入已核实经历。') +
    (p.uncertain
      ? '<article class="entry candidate"><h4>同名职业待核</h4><p>' +
        E([p.org, p.role, p.summary, p.education, p.career, p.asof].filter(Boolean).join('　')) +
        '</p>' +
        cites(p.sources) +
        '</article>'
      : '') +
    (p.clue
      ? '<article class="entry candidate"><h4>竞赛同名</h4><p>' +
        E(p.clue) +
        '</p>' +
        note(p.cluematch) +
        cites(p.cluesrc) +
        '</article>'
      : '') +
    eventsView(p.pending || [], null, true) +
    p.idx.leads.map((t) => relationView(t, p)).join('') +
    firmDetails(p.pending || [])
  );
}
function idView(p) {
  let html =
    '<div class="folder"><h3>ITP 记录</h3><p>' +
    E([yr(p.year), p.kind, p.group, p.major].filter(Boolean).join('　·　')) +
    '</p></div>';
  const visible =
    p.note &&
    p.note !== description(p) &&
    p.note !== p.group + '。' &&
    !p.note.startsWith('录取时单位为')
      ? p.note
      : '';
  if (visible) html += '<p>' + E(visible) + '</p>';
  if (p.old && !visible.includes(p.old) && !description(p).includes(p.old))
    html += '<p>当时单位　' + E(p.old) + '</p>';
  if (p.history && !p.note?.includes(p.history))
    html += '<p>2005 年名册所载去向　' + E(p.history) + '</p>';
  html += '<div class="sub">' + E(p.search || '') + '</div>' + sourceList(p.enroll);
  if (p.portraitBy)
    html += block('头像来源', p.photo ? ext(p.photo, p.portraitBy) : E(p.portraitBy));
  const refs = p.uncertain
    ? []
    : uniqueRefs([...p.sources, ...(p.updates || []).flatMap((t) => t.sources)]).filter(
        (s) => !p.enroll.some((e) => e.url === s.url && s.title === e.title),
      );
  if (refs.length) html += block('人物及事件来源　' + refs.length, sourceList(refs));
  return html;
}
function overview(p) {
  let heading = p.uncertain ? '' : [p.org, p.role].filter(Boolean).join('　');
  let html =
    '<div class="info flex">' +
    picture(p) +
    '<div><div class="kicker">' +
    E([yr(p.year), !p.uncertain && p.category, p.tag].filter(Boolean).join('　·　')) +
    '</div><h2>' +
    E(p.name) +
    '</h2><p>' +
    E(heading || [p.major, p.group, p.kind].filter(Boolean).join(' · ')) +
    '</p></div></div>';
  const pendingOnly = !p.updates?.length && p.pending?.[0]?.preview;
  if (pendingOnly) html += section('同名待核 · 未计入本人履历', p.pending[0].preview);
  else html += '<p class="intro">' + E(description(p)) + '</p>';
  if (p.reviewNote) html += section('本轮核对 · ' + data.edition, p.reviewNote);
  if (p.noticeDate && p.updates?.length)
    html += note(
      '拟录取公示日期为 ' +
        p.noticeDate +
        '。' +
        (p.afterNotice
          ? '可确认在公示之后的记录有 ' + p.afterNotice + ' 条。'
          : '现有记录较早或时间不够具体，暂未核到公示后的确切进展。'),
    );
  if (!p.uncertain) {
    if (p.asof)
      html += rowTitle(
        '简介资料时点　' + p.asof,
        p.status + (p.kind === '拟录取' ? ' · 拟录取' : ''),
      );
    if (p.aliases?.length)
      html += note(
        (p.aliases.some((n) => n.includes('□')) ? '原名单缺字　' : '资料中的其他署名　') +
          p.aliases.join('、'),
      );
    html += archivePanel(cardOf.get(p.id));
    let c = p.case;
    if (c)
      html +=
        '<section class="lead"><div class="byline">人物专题</div><h3>' +
        E(c.title) +
        '</h3><p class="key">' +
        E(c.key) +
        '</p><p>' +
        E(c.story) +
        '</p><p>' +
        E(c.now) +
        '</p>' +
        extra('还需核实', c.question) +
        cites(c.sources, true) +
        '</section>';
    html +=
      section('教育背景', p.education) +
      section('职业与研究经历', p.career) +
      section('校园与公开活动', p.life);
    if (p.projects?.length)
      html += block('项目及分工', p.projects.map((t) => '<p>' + E(t) + '</p>').join(''));
    if (p.updates?.some((t) => t.kind !== '2017 创业榜')) {
      let top =
        p.updates.find((t) => !['2017 创业榜', '团队后续', '队友项目'].includes(t.kind)) ||
        p.updates.find((t) => t.kind !== '2017 创业榜');
      html += block(
        '最新收录的经历',
        eventsView([top], p) +
          (p.updates.length > 1 ? btn('全部 ' + p.updates.length + ' 条经历', 'activity') : ''),
      );
    }
    if (p.idx.circles.length)
      html += block(
        '关联人物',
        p.idx.circles
          .slice(0, 2)
          .map(
            (t) =>
              '<p class="piece">' +
              E(t.title) +
              '</p><div>' +
              t.members
                .filter((m) => m.id !== p.id)
                .slice(0, 6)
                .map((m) => member(m.id))
                .join('') +
              '</div>',
          )
          .join('') + btn('查看共同经历和各自分工', 'network'),
      );
    else if (p.idx.projects?.length) html += block('项目与团队', groupEntry(p.idx.projects[0], p));
    html += extra('核验备注', p.caution);
    if (p.firmFile)
      html +=
        '<details class="cites teamnote"><summary>' +
        (p.firmFile === 'lianxin'
          ? '查阅合卓更名、出资与熙浪股份交易记录'
          : '查阅企业登记、上游股东及采购文件') +
        '</summary>' +
        firmDetails([p], true) +
        '</details>';
    if (p.case && p.idx.projects.some((t) => projectNotes(t).length))
      html += btn('查阅项目的企业与出资资料', 'network');
  }
  if (p.interests)
    html += '<div class="other">' + btn('查阅股东、融资与财务披露', 'equity') + '</div>';
  if (p.pub) html += '<div class="other">' + btn('查阅作品与专利文件', 'works') + '</div>';
  if (p.unverified)
    html +=
      '<div class="other">' +
      btn(
        pendingOnly
          ? '查看 ' + p.unverified + ' 条原始线索与核对理由'
          : '另有 ' + p.unverified + ' 条待核线索',
        'leads',
      ) +
      '</div>';
  if (!p.case && !p.updates?.length && !p.network && !p.pub && !p.interests)
    html += block('班籍来源', idView(p));
  else html += '<div class="other">' + btn('查看 ITP 记录和出处', 'sources') + '</div>';
  return html;
}
function pages(p) {
  let n = p.updates?.length || 0;
  const options = [['intro', '概览', 0]];
  if (n) options.push(['activity', '经历', n]);
  if (p.network) options.push(['network', '合作', p.network]);
  if (p.interests) options.push(['equity', '股权与财务', p.interests]);
  if (p.pub) options.push(['works', '作品', p.pub]);
  if (p.case || n || p.network || p.interests || p.pub) options.push(['sources', '来源', 0]);
  if (p.unverified) options.push(['leads', '待核', p.unverified]);
  return options;
}
function footer(p) {
  const url =
    'https://github.com/handsomemorgan/ITPers/issues/new?template=profile.yml&title=' +
    encodeURIComponent('【资料勘误】' + yr(p.year) + ' ' + p.name);
  return (
    '<div class="inlinefoot"><span>' +
    E([yr(p.year), p.name, p.kind].join('　')) +
    '</span>' +
    ext(url, '补充或更正') +
    '</div>'
  );
}
function preferred(p) {
  let m = Number($('mode').value);
  if (m === 6 || m === 19) return 'leads';
  if (m === 14) return 'equity';
  if (m === 15 || m === 11) return 'network';
  if (m === 16 || m === 18) return 'works';
  if (m === 9 || m === 22) return 'activity';
  const keys = words(q.value).filter((w) => !plain(p.name).includes(w) && String(p.year) !== w);
  if (!keys.length || keys.every((w) => p.buckets.intro.includes(w))) return 'intro';
  for (const k of ['works', 'equity', 'network', 'activity'])
    if (keys.every((w) => p.buckets[k].includes(w))) return k;
  return 'intro';
}

function matchSet(terms, p, arr) {
  const s = words(terms).filter((w) => !plain(p.name).includes(w));
  return s.length && arr.some((t) => s.every((w) => plain(textOf(t)).includes(w)))
    ? s.join(' ')
    : '';
}
const filterInput = (placeholder, value) =>
  '<input class="smallq" id="within" type="search" placeholder="' +
  E(placeholder) +
  '" aria-label="' +
  E(placeholder) +
  '" value="' +
  E(value) +
  '">';
function profile(i, part) {
  if (results[i]) openProfile(results[i], part || preferred(results[i]));
}
function openProfile(p, part = 'intro') {
  current = p;
  const options = pages(p);
  view = options.some((t) => t[0] === part) ? part : 'intro';
  const nav = $('sections');
  nav.hidden = options.length < 2;
  nav.innerHTML = options
    .map(
      ([id, label, n]) =>
        '<button data-part="' +
        id +
        '" aria-pressed="' +
        (id === view) +
        '">' +
        label +
        (n ? '<small>' + n + '</small>' : '') +
        '</button>',
    )
    .join('');
  let body,
    bind = () => {};
  if (view === 'intro') body = overview(p);
  if (view === 'network') body = coView(p);
  if (view === 'equity') body = moneyView(p);
  if (view === 'leads') body = leadView(p);
  if (view === 'sources') body = idView(p);
  if (view === 'activity') {
    const term = matchSet(q.value, p, p.updates);
    const renderActivities = (filter) => {
      const xs = p.updates.filter((t) => words(filter).every((w) => plain(textOf(t)).includes(w)));
      return eventsView(xs, p) || '<p class="blank">没有符合条件的记录。</p>';
    };
    body =
      '<div class="folder"><h3>经历与进展</h3><p>身份、时间和资料来源按事件列示。职务仅对应所列日期。</p>' +
      filterInput('在本人的经历中搜索', term) +
      '</div><div id="entries">' +
      renderActivities(term) +
      '</div>';
    bind = () => {
      $('within').oninput = (e) => ($('entries').innerHTML = renderActivities(e.target.value));
    };
  }
  if (view === 'works') {
    const term = matchSet(q.value, p, [...p.idx.works, ...p.idx.patents]);
    const m = Number($('mode').value),
      type = m === 16 ? 'patent' : m === 18 ? 'work' : '';
    body =
      '<div class="folder"><div class="titleRow"><h3>作品与专利引用</h3><select id="worktype" aria-label="选择作品类型"><option value="">全部类型</option><option value="work">论文与作品</option><option value="patent">专利文件</option></select></div>' +
      filterInput('查题名、期刊、DOI、发明人或申请号', term) +
      '</div><div id="entries">' +
      bibliography(p, term, type) +
      '</div>';
    bind = () => {
      $('worktype').value = type;
      $('worktype').onchange = $('within').oninput = () =>
        ($('entries').innerHTML = bibliography(p, $('within').value, $('worktype').value));
    };
  }
  show(yr(p.year) + '　/　' + p.name, body + footer(p), results.indexOf(p));
  bind();
  if (nav.querySelector)
    nav
      .querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (typeof history !== 'undefined' && typeof location !== 'undefined') {
    const hash = '#p=' + encodeURIComponent(p.id) + (view === 'intro' ? '' : '&part=' + view);
    if (location.hash !== hash)
      try {
        history.replaceState(null, '', hash);
      } catch {}
  }
}
function removeHash() {
  const suffix = year >= 2023 && Number($('mode').value) === 22 ? '&since=notice' : '';
  if (
    typeof history !== 'undefined' &&
    typeof location !== 'undefined' &&
    /^#(?:p=|roll=2017)/.test(location.hash)
  )
    try {
      history.replaceState(
        null,
        '',
        year >= 0 ? '#year=' + year + suffix : location.pathname + location.search,
      );
    } catch {}
}
function shared() {
  if (typeof location === 'undefined' || !location.hash) return;
  const args = new URLSearchParams(location.hash.slice(1));
  if (args.get('roll') === '2017') {
    const grade = Number(args.get('year'));
    showArchive(publishedCards.some((t) => t.year === grade) ? grade : 0);
    return;
  }
  if (args.has('year') && !args.has('p')) {
    const grade = Number(args.get('year'));
    if (Y.some((y) => y.year === grade)) {
      if (dialog.open) dialog.close();
      const later = grade >= 2023 && args.get('since') === 'notice';
      selectYear(grade, !later);
      if (later) {
        $('mode').value = 22;
        render();
      }
    }
    return;
  }
  const pid = args.get('p');
  const p = B.get(pid) || B.get(data.redirects?.[pid]);
  if (p) {
    trail = [];
    openProfile(p, args.get('part') || 'intro');
  }
}
const selectPart = (e) => {
  let t = e.target.closest('[data-part]');
  if (t && current) openProfile(current, t.dataset.part);
};
$('sections').onclick = selectPart;
inside.addEventListener('click', (e) => {
  if (e.target.closest('[data-archive]')) {
    showArchive();
    return;
  }
  let a = e.target.closest('[data-person]'),
    g = e.target.closest('[data-set]');
  if (a) {
    let next = B.get(a.dataset.person);
    if (!next || next === current) return;
    if (current) trail.push({ p: current, view, scroll: inside.scrollTop });
    else if (archiveState) trail.push({ roll: { ...archiveState }, scroll: inside.scrollTop });
    openProfile(next);
    return;
  }
  if (g) {
    let group = data[g.dataset.set]?.[Number(g.dataset.item)];
    if (!group) return;
    dialog.close();
    selectYear(-1);
    circle = new Set(group.members.map((t) => t.id));
    render();
    $('count').innerHTML = '<b>' + circle.size + '</b> 位相关成员　' + E(group.title);
    return;
  }
  selectPart(e);
});
$('goBack').onclick = () => {
  const prev = trail.pop();
  if (!prev) return;
  if (prev.roll) {
    showArchive(prev.roll.grade, prev.roll.term, prev.scroll);
    return;
  }
  openProfile(prev.p, prev.view);
  inside.scrollTop = prev.scroll;
};
$('copy').onclick = async () => {
  if (!current) return;
  const url =
    'https://itpers.morganouyang.cn/#p=' +
    encodeURIComponent(current.id) +
    (view === 'intro' ? '' : '&part=' + view);
  try {
    await navigator.clipboard.writeText(url);
    $('copy').textContent = '已复制';
    setTimeout(() => {
      $('copy').textContent = '复制链接';
    }, 1200);
  } catch {
    window.prompt('复制档案链接', url);
  }
};
function about() {
  current = null;
  trail = [];
  const official = Y.filter((r) => r.official).length;
  const kind = (k) => countIf((p) => p.kind === k);
  let s =
    '<div class="eyebrow">ABOUT THE DIRECTORY</div><h2>收录说明</h2><p class="intro">共 ' +
    num(stats.total) +
    ' 条记录，覆盖 ' +
    Y.filter((t) => t.year).length +
    ' 个年级。其中 ' +
    official +
    ' 个年级有录取或拟录取表，4 个有早期校友名册，2012 级有班级名册。另有 ' +
    stats.unknown +
    ' 条记录的年级仍待核。</p>';
  s += section(
    '名录计数',
    '校方录取公示 ' +
      kind('录取公示') +
      ' 条，录取名册 ' +
      kind('录取名册') +
      ' 条，拟录取 ' +
      kind('拟录取') +
      ' 条，早年校友名册 ' +
      kind('校友名册') +
      ' 条，班级名册 ' +
      kind('班级名册') +
      ' 条。其余来自校友报道、班刊与活动记录。按年级与姓名记一条，跨届同名分开列，原表姓名有乱码时保留缺字说明，补字依据见个人名册记录。名录不能证明本人报到或结业。',
  );
  s += section(
    '创业榜和班级名册',
    '2017 年管理学院创业榜可以查到当时的项目和姓名，未覆盖每位成员。2012 级班级名册按原站招生介绍逐行录入，录取公告人数另计。各届规模随选拔制度变化，未以整十或预计招生名额填充缺失姓名。',
  );
  s += section(
    '2014 至 2025 级',
    '按提供的原件和校方公告核对 667 条名单。另据校方材料补录的校友不计入原公告人数。2018 级两处姓名异文见人员档案。2023 至 2025 级为拟录取。三届各 50 名，班籍与在校项目分开核实。',
  );
  s += section(
    '人物与项目',
    stats.bios +
      ' 条人物资料，' +
      stats.reports +
      ' 条项目报道。选编 ' +
      stats.featured +
      ' 位代表便于查阅，分组有主观性，不是校方评选结果。年级通常早于录取公示时间。企业、学校与研究方向均按资料时点记录。',
  );
  s += section(
    '如何交叉查找',
    '输入多个词可同时匹配姓名、企业、竞赛、课题、DOI 或专利号。人物页可以按项目跳转到同队成员。具体角色按来源记录，共同机构、同场活动和同一老师不代表同时任职或存在商业关系。',
  );
  s += section(
    '企业与权利',
    '股数、平台出资、经营数据及表决票分别计算。跨期折算受材料时点限制，不代表实际控制、当前权益或个人收入。专利文件包括团队及企业的相关引用，未必由本人署名。正式判断请复核原文、股东名册、合伙协议及最新登记。',
  );
  s += section(
    '范围与勘误',
    '目录由校友共创，未经学校认证。部分来源是旧站快照、检索摘录或已核对的历史材料。未覆盖非公开工商文件、全部司法记录和受限数据库。网站每份档案均提供 GitHub 勘误入口。',
  );
  if (full)
    s += section(
      '同名线索与照片',
      '请在资料类型中选择“同名待核”搜索尚未确认的职业、竞赛和企业线索。另有访谈、论坛和筹备名单中的部分人尚缺班籍证明，单列在“班籍线索”。无可靠图像者以姓氏代替，个人经历仅限有公开来源的内容。',
    );
  else
    s += section(
      '共创版',
      '共创数据不含待核个人线索、头像文件及原始名单图片。线上完整版包含 Excel。',
    );
  s +=
    '<section class="block"><h3>各年级来源与缺口</h3><table><thead><tr><th>年级</th><th>记录</th><th>资料与原文</th></tr></thead><tbody>' +
    ys
      .map(
        (t) =>
          '<tr><td>' +
          yr(t.year) +
          '</td><td>' +
          t.total +
          '</td><td>' +
          ext(t.source, t.year === 2020 ? '面试公告' : t.status) +
          '<br>' +
          E(t.note) +
          (t.recruit ? ' ' + ext(t.recruit, t.year === 2012 ? '原录取公告' : '招生通知') : '') +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table></section>';
  show('编录说明　/　ITPers', s);
}
if ($('leads'))
  $('leads').onclick = () => {
    current = null;
    trail = [];
    show(
      '线索库　/　班籍未核',
      titleBox(
        '仍缺班籍证明的 ' + (data.watch || []).length + ' 条线索',
        '曾出席活动或被媒体提及的人员，未计入名录。',
      ) +
        (data.watch || [])
          .map(
            (t) =>
              '<article class="entry candidate">' +
              rowTitle(t.topic, t.org) +
              '<h4>' +
              E(t.name) +
              '</h4><p>' +
              E(t.point) +
              '</p>' +
              note(t.against + ' ' + t.needed) +
              cites(t.sources) +
              '</article>',
          )
          .join(''),
    );
  };

$('prev').onclick = () => {
  trail = [];
  profile(at - 1);
};
$('next').onclick = () => {
  trail = [];
  profile(at + 1);
};
$('about').onclick = about;
$('coverage').onclick = () => {
  about();
  inside.scrollTop = inside.querySelector('table').offsetTop - 100;
};
$('close').onclick = () => dialog.close();
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  removeHash();
  trail = [];
  archiveState = null;
  current = null;
  at = -1;
  inside.innerHTML = '';
  $('sections').hidden = true;
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    let b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      dialog.close();
  }
});
document.addEventListener('keydown', (e) => {
  if (dialog.open) {
    if (e.target.closest('input,select,textarea')) return;
    if (at >= 0 && e.key === 'ArrowRight') $('next').click();
    if (at >= 0 && e.key === 'ArrowLeft') $('prev').click();
    return;
  }
  if (e.key === '/' && document.activeElement !== q && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    q.focus();
  }
});
const csvCell = (value) => {
  let s = String(value ?? '');
  if (/^[\s\uFEFF]*[=+@\-\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
};
function resultCSV(list) {
  const header = [
    '姓名',
    '年级',
    '名单类型',
    '院系或专业',
    '组别',
    '记录类型',
    '简介',
    '机构或项目',
    '身份或职务',
    '资料时点',
    '教育',
    '经历',
    '人物专题',
    '研究与业务',
    '项目分工',
    '作品',
    '班籍依据与资料来源',
    '在线档案',
  ];
  return (
    '\uFEFF' +
    [
      header,
      ...list.map((p) => [
        p.name,
        p.year || '待核',
        p.kind,
        p.major,
        p.group,
        p.status,
        description(p),
        ...[p.org, p.role, p.asof, p.education, p.career].map((v) => (p.uncertain ? '' : v)),
        p.case?.title,
        (p.updates || [])
          .map((t) =>
            [t.date, t.kind, t.title, t.text, ...t.sources.map((s) => s.url || s.title)].join('　'),
          )
          .join('\n'),
        p.idx.projects
          .map((t) => [t.year, t.title, t.members.find((m) => m.id === p.id).role].join('　'))
          .join('\n'),
        p.idx.works.map((t) => [t.date, t.title, t.url].join('　')).join('\n'),
        (p.uncertain ? p.enroll : p.refs).map((s) => s.url || s.title).join('\n'),
        'https://itpers.morganouyang.cn/#p=' + encodeURIComponent(p.id),
      ]),
    ]
      .map((row) => row.map(csvCell).join(','))
      .join('\r\n')
  );
}
$('csv').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([resultCSV(results)], { type: 'text/csv;charset=utf-8' }),
  );
  link.download = 'ITPers-' + results.length + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
};
selectYear(-1, false);
shared();
window.addEventListener?.('hashchange', () => {
  if (!location.hash && dialog.open) dialog.close();
  else shared();
});
