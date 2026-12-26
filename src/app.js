'use strict';
const { people: P, years: Y } = JSON.parse(document.getElementById('directory').textContent);
const events = P.flatMap((p) => p.updates || []);
const stats = {
  years: Y.filter((y) => y.year).length,
  featured: P.filter((p) => p.tag).length,
  bios: P.filter((p) => p.status === '人物资料').length,
  projects: P.filter((p) => p.status === '项目报道').length,
};
const $ = (id) => document.getElementById(id);
const E = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const ext = (url, title) =>
  url && /^https?:\/\//i.test(url)
    ? '<a rel="noopener noreferrer" target="_blank" href="' + E(url) + '">' + E(title) + ' ↗</a>'
    : '<span>' + E(title) + '</span>';
const sourceList = (s) =>
  s?.length ? '<div class="refs">' + s.map((b) => ext(b.url, b.title)).join('') + '</div>' : '';
const yr = (y) => (y ? y + ' 级' : '年级待核');
const picture = (p) =>
  '<div class="photo t' + (p.name.charCodeAt(0) % 5) + '">' + E(p.name.slice(0, 1)) + '</div>';
const tagList = [
  ['全部', (p) => true],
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
      !!p.projects ||
      p.category.includes('校园') ||
      p.updates?.some((t) => t.kind === '项目' || t.kind === '创赛'),
  ],
];
const modes = [
  (p) => true,
  (p) => p.status === '人物资料',
  null,
  (p) => !!(p.history || p.old),
  (p) => ['录取公示', '录取名册'].includes(p.kind),
  (p) => p.kind === '拟录取',
  null,
  (p) => p.status === '姓名缺字',
  (p) => p.year >= 2014,
  (p) => p.updates?.length,
  (p) =>
    p.updates?.some((t) => /企业|创业|投资|产业|职业/.test(t.kind)) ||
    /创业|大厂|投资|企业管理/.test(p.category),
  (p) => p.projects?.length || p.updates?.some((t) => /创赛|项目/.test(t.kind)),
  (p) => p.updates?.some((t) => /科研|论文|研究|文章|著作/.test(t.kind)),
];
let year = -1,
  tab = 0,
  shown = 36,
  rev = true,
  results = [],
  at = -1;
let ys = Y.filter((y) => y.year)
  .reverse()
  .concat(Y.filter((y) => !y.year));
const dialog = $('modal'),
  inside = $('inside'),
  q = $('query');
const plain = (x) =>
  String(x ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s/g, '');
const evText = (t) => [t.kind, t.date, t.title, t.text, ...t.sources.map((s) => s.title)].join(' ');
for (let p of P)
  p.text = plain(
    [
      ...(p.updates || []).map(evText),
      p.name,
      p.year,
      p.kind,
      p.major,
      p.group,
      p.note,
      p.history,
      p.old,
      p.summary,
      [p.org, p.role, p.category, p.tag, p.career, p.education, p.projects, p.life, p.caution].join(
        ' ',
      ),
    ].join(' '),
  );
function selectYear(y) {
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
      (r.recruit ? ' ' + ext(r.recruit, '招生通知') : '')
    : '覆盖 ' +
      stats.years +
      ' 个年级，收录 ' +
      P.length.toLocaleString('en-US') +
      ' 条记录、' +
      events.length +
      ' 条研究与业务动态。职务以资料日期为准。';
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
    tab = Number(e.target.dataset.tab);
    render();
  }
};
function reset() {
  q.value = '';
  tab = 0;
  $('mode').value = 0;
  $('tabs').scrollLeft = 0;
  render();
}
$('reset').onclick = reset;
q.addEventListener('input', () => render());
$('mode').onchange = () => render();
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
  let ok = p.org || p.role;
  let a = ok ? p.org || p.role : p.major || p.old || p.group || '创新与创业管理强化班',
    b = ok
      ? p.org
        ? p.role
        : p.category
      : [p.kind, p.major && p.group].filter(Boolean).join(' · ');
  let tags = ok
    ? [p.category.split('/')[0], p.tag || (p.kind === '拟录取' ? '拟录取' : p.status)]
    : [p.status, p.kind === '拟录取' ? '入班待核' : ''];
  if (p.updates?.length && !p.tag) tags = [p.category.split('/')[0], p.updates.length + ' 条动态'];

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
    E(p.summary) +
    '</p><div class="foot">' +
    tags
      .filter(Boolean)
      .map((t) => '<span>' + E(t) + '</span>')
      .join('<i class="divide"></i>') +
    arrow +
    '</div></button>'
  );
}
function render(team) {
  const query = q.value.trim().normalize('NFKC').toLowerCase().split(/\s+/),
    m = Number($('mode').value);
  results = P.filter(
    (p) =>
      (!team || p.updates?.some((t) => t.kind === '创赛' && t.title === team)) &&
      (year < 0 || p.year === year) &&
      (!tab || tagList[tab][1](p)) &&
      modes[m](p) &&
      query.every((w) => p.text.includes(w)),
  );
  if (q.value.trim())
    results.sort(
      (a, b) => Number(plain(b.name) === plain(q.value)) - Number(plain(a.name) === plain(q.value)),
    );
  $('count').innerHTML = '共 <b>' + results.length + '</b> 条记录';
  $('reset').hidden = !(tab || q.value || m);
  [...$('tabs').children].forEach((b, i) => {
    b.classList.toggle('on', tab === i);
    b.setAttribute('aria-pressed', tab === i);
  });
  $('cards').innerHTML = '';
  shown = 0;
  more();
  window.scrollTo(0, 0);
  if (!results.length)
    $('cards').innerHTML =
      '<div class="empty"><h3>没有符合条件的记录</h3><p>尝试更短的关键词，或清除当前筛选。</p><button class="btn download" id="moreReset">' +
      (year === -1 ? '清除筛选' : '查看全部年级') +
      '</button></div>';
}
function more() {
  let start = shown;
  shown = Math.min(results.length, shown + 36);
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
  if (el.id === 'moreReset') return selectYear(-1);
  profile(Number(el.dataset.index));
};
function section(t, s) {
  return s ? '<section class="block"><h3>' + E(t) + '</h3><p>' + E(s) + '</p></section>' : '';
}
function show(title, body, i = -1) {
  at = i;
  $('mtitle').textContent = title;
  inside.innerHTML = body;
  document.querySelector('.dbtm').hidden = i === -1;
  if (i !== -1) {
    $('position').textContent = i + 1 + ' / ' + results.length;
    $('prev').disabled = i === 0;
    $('next').disabled = i === results.length - 1;
  }
  if (!dialog.open) dialog.showModal();
  inside.scrollTop = 0;
}
function eventList(arr) {
  return arr
    .map((t) => {
      let rel =
          t.kind === '创赛'
            ? P.filter((r) => r.updates?.some((v) => v.title === t.title && v.kind === t.kind))
            : [],
        team =
          rel.length > 1
            ? '<button class="team" data-team="' +
              E(t.title) +
              '">查看同项目的 ' +
              rel.length +
              ' 位成员 →</button>'
            : '';
      return (
        '<article class="entry"><div class="sub">' +
        E(t.date) +
        '　/　' +
        E(t.kind) +
        '</div><h4>' +
        E(t.title) +
        '</h4><p>' +
        E(t.text) +
        '</p>' +
        team +
        '<small>' +
        E(t.match) +
        '</small>' +
        sourceList(t.sources) +
        '</article>'
      );
    })
    .join('');
}
inside.addEventListener('click', (e) => {
  let b = e.target.closest('[data-team]');
  if (!b) return;
  dialog.close();
  selectYear(-1);
  q.value = b.dataset.team;
  render(b.dataset.team);
});
function profile(i) {
  let p = results[i];
  if (!p) return;
  let identity = [yr(p.year), p.category, p.tag].filter(Boolean).join('　·　');
  let heading = [p.org, p.role].filter(Boolean).join('　');
  let html =
    '<div class="info flex">' +
    picture(p) +
    '<div><div class="kicker">' +
    E(identity) +
    '</div><h2>' +
    E(p.name) +
    '</h2><p>' +
    E(heading || [p.major, p.group, p.kind].filter(Boolean).join(' · ')) +
    '</p></div></div>';
  html += '<p class="intro">' + E(p.summary) + '</p>';

  if (p.asof)
    html +=
      '<div class="sub">简介资料时点　' +
      E(p.asof) +
      '　 · 　' +
      E(p.status) +
      (p.kind === '拟录取' ? '　 · 　拟录取' : '') +
      '</div>';
  html +=
    section('教育背景', p.education) +
    section('职业与研究经历', p.career) +
    section('校园与公开活动', p.life);
  if (p.projects?.length)
    html +=
      '<section class="block"><h3>项目及分工</h3>' +
      p.projects.map((x) => '<p>' + E(x) + '</p>').join('') +
      '</section>';
  if (p.updates?.length)
    html +=
      '<section class="block"><h3>研究与业务　·　' +
      p.updates.length +
      '</h3>' +
      eventList(p.updates) +
      '</section>';
  if (p.caution)
    html += '<section class="hl"><h3>核验备注</h3><p>' + E(p.caution) + '</p></section>';
  html +=
    '<section class="block"><h3>ITP 记录</h3><p>' +
    E([yr(p.year), p.kind, p.group, p.major].filter(Boolean).join(' · ')) +
    '</p>';
  const visibleNote =
    p.note &&
    p.note !== p.summary &&
    p.note !== p.group + '。' &&
    !p.note.startsWith('录取时单位为')
      ? p.note
      : '';
  if (visibleNote) html += '<p>' + E(visibleNote) + '</p>';
  if (p.old && !visibleNote.includes(p.old) && !p.summary.includes(p.old))
    html += '<p>当时单位　' + E(p.old) + '</p>';
  if (p.history && !p.note.includes(p.history))
    html += '<p>2005 年名册所载去向　' + E(p.history) + '</p>';
  html += '</section>';
  if (p.refs.length)
    html += '<section class="block"><h3>资料来源</h3>' + sourceList(p.refs) + '</section>';
  const template = p.year === 2025 ? 'roster' : 'profile';
  const url =
    'https://github.com/handsomemorgan/ITPers/issues/new?template=' +
    template +
    '.yml&title=' +
    encodeURIComponent('【资料勘误】' + yr(p.year) + ' ' + p.name);
  html +=
    '<a class="contribute" href="' +
    E(url) +
    '" target="_blank" rel="noreferrer">补充或更正这条记录 ↗</a>';
  show(yr(p.year) + '　/　' + p.name, html, i);
}
function about() {
  let s =
    '<div class="eyebrow">ITPERS / COMMUNITY</div><h2>收录说明</h2><p class="intro">校友共创资料，收录不代表已报到或结业。年级按学员所属年级归档，可能早于公示时间。</p>';
  s += section(
    '资料范围',
    '按年级和姓名收录 ' +
      P.length +
      ' 条记录，其中 ' +
      stats.bios +
      ' 条有人物资料，另有 ' +
      stats.projects +
      ' 条核到项目报道。跨年同名分列。缺字保留 □。',
  );
  s += section(
    '核对方法',
    '请对照原文的院系、年级和任职时间。项目参赛、团队分工与企业职务分别核对。既往去向只对应原文时点。历史材料缺乏公开链接时，以文字标注来源。',
  );
  s += section(
    '如何参与',
    '人物页末尾可提交更正。请只提供有据可查的公开事实。共创版使用姓氏代替头像，不附待核线索。2025 级统一按拟录取公示列名。',
  );
  s += section(
    '代表人物',
    '选编 ' + stats.featured + ' 位，仅方便查阅，不代表学校评选或声望排名。',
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
          (t.recruit ? ' ' + ext(t.recruit, '招生通知') : '') +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table></section>';
  show('编录说明　/　ITPers', s);
}
$('prev').onclick = () => profile(at - 1);
$('next').onclick = () => profile(at + 1);
$('about').onclick = about;
$('coverage').onclick = () => {
  about();
  inside.scrollTop = inside.querySelector('table').offsetTop - 100;
};
$('close').onclick = () => dialog.close();
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    let b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      dialog.close();
  }
});
document.addEventListener('keydown', (e) => {
  if (dialog.open) {
    if (at >= 0 && e.key === 'ArrowRight') profile(at + 1);
    if (at >= 0 && e.key === 'ArrowLeft') profile(at - 1);
    return;
  }
  if (e.key === '/' && document.activeElement !== q && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    q.focus();
  }
});
selectYear(-1);

// Prefix formula-like cells before the CSV is opened in a spreadsheet.
function csvCell(v) {
  let s = String(v ?? '');
  if (/^[\s\uFEFF]*[=+\-@]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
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
    '身份',
    '简介资料时点',
    '教育',
    '经历',
    '项目分工',
    '研究与业务',
    '资料来源',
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
        p.summary,
        p.org,
        p.role,
        p.asof,
        p.education,
        p.career,
        p.projects?.join('\n'),
        p.updates
          ?.map((t) => [t.date, t.kind, t.title, t.text, ...t.sources.map((s) => s.url)].join('　'))
          .join('\n'),
        p.refs.map((s) => s.url || s.title).join('\n'),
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
