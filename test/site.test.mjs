import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { compile } from '../scripts/directory.mjs';
import { renderPage } from '../scripts/render.mjs';
const data = compile();
const page = renderPage(data);
test('站点离线可用，安全嵌入 JSON', () => {
  assert.doesNotMatch(page, /@@[A-Z]+@@/);
  assert.doesNotMatch(page, /<script[^>]+src=/);
  const sample = structuredClone(data);
  sample.people[0].summary = '</script><test>';
  const html = renderPage(sample);
  assert.ok(!html.includes('</script><test>'));
  assert.ok(html.includes('\\u003c/script>'));
});
test('运行界面逻辑，检查年级筛选、搜索、项目、详情和导出', () => {
  const elements = new Map();
  function get(id) {
    if (!elements.has(id))
      elements.set(id, {
        children: [],
        value: '',
        innerHTML: '',
        textContent: '',
        style: {},
        classList: {
          toggle() {},
          contains() {
            return false;
          },
        },
        addEventListener() {},
        insertAdjacentHTML(_, s) {
          this.innerHTML += s;
        },
        showModal() {
          this.open = true;
        },
        close() {
          this.open = false;
        },
      });
    return elements.get(id);
  }
  get('directory').textContent = page.match(
    /<script id="directory" type="application\/json">([\s\S]*?)<\/script>/,
  )[1];
  const location = { hash: '#year=2025', pathname: '/', search: '' };
  const ctx = vm.createContext({
    location,
    history: {
      replaceState(_state, _title, url) {
        location.hash = url.startsWith('#') ? url : '';
      },
    },
    document: {
      getElementById: get,
      querySelector: get,
      querySelectorAll() {
        return [];
      },
      addEventListener() {},
    },
    window: { scrollTo() {} },
    URLSearchParams,
  });
  const run = (s) => vm.runInContext(s, ctx, { timeout: 5000 });
  run(page.match(/<script>([\s\S]*?)<\/script>/)[1]);
  assert.equal(location.hash, '#year=2025');
  assert.equal(run('results.length'), 50);
  assert.equal(run('shown'), 50);
  assert.ok(run('results.every(p=>p.year===2025)'));
  run('selectYear(-1)');
  assert.equal(location.hash, '');
  assert.equal(run('results.length'), data.people.length);
  run(
    'for(let i=0;i<results.length;i++){profile(i);if(!inside.innerHTML.includes(E(results[i].name))||!inside.innerHTML.includes("github.com/handsomemorgan/ITPers/issues/new"))throw new Error(results[i].id)}',
  );
  run(`
    for (const p of P) {
      for(const [part] of pages(p)){
        openProfile(p,part);
        if (inside.innerHTML.includes('undefined') || inside.innerHTML.includes('[object Object]') || inside.innerHTML.includes('NaN%')) {
          throw new Error(p.id + ' ' + part+' 缺少展示字段');
        }
      }
    }
  `);
  run("q.value='SprintRay'; render()");
  assert.ok(run("results.some(t=>t.name==='金良' && t.interests>0)"));
  run("openProfile(B.get('2004-金良'),'equity')");
  assert.ok(get('inside').innerHTML.includes('母公司'));
  run('reset(); q.value=data.works[0].doi; render()');
  assert.ok(run('results.some(p=>p.id===data.works[0].id)'));
  run("reset();$('mode').value=13;render()");
  assert.equal(run('results.length'), data.investigations.length);
  run('showArchive(0)');
  assert.equal(get('rollcount').textContent, '显示 107 / 107 张');
  run("$('rollq').value='迅实';$('rollq').oninput()");
  assert.ok(get('rollcards').innerHTML.includes('金良'));
  run("$('rollq').value='';$('rolyear').value='2004';$('rolyear').onchange()");
  assert.equal(
    get('rollcount').textContent,
    '显示 ' + data.alumni2017.filter((x) => x.year === 2004).length + ' / 107 张',
  );
  ctx.location.hash = '#p=0-Wen%20Wang';
  run('shared()');
  assert.ok(get('inside').innerHTML.includes('王文'));
  for (const year of [2023, 2024, 2025]) {
    ctx.location.hash = '#year=' + year;
    run('shared()');
    assert.equal(run('results.length'), 50);
    const n = data.people.filter((p) => p.year === year && p.updates?.length).length;
    assert.ok(get('meta').innerHTML.includes('<b>' + n + ' 人</b>'));
    if (n) assert.ok(run('!!results[0].updates.length'));
    const total = [9, 19, 20].map((m) => run('P.filter(p=>inYear(p)&&modes[' + m + '](p)).length'));
    assert.equal(total[0], n);
    assert.equal(
      total.reduce((a, b) => a + b, 0),
      50,
    );
    assert.equal(run('shown'), 50);
    ctx.location.hash = '#year=' + year + '&since=notice';
    run('shared()');
    const later = run('P.filter(p=>p.year===' + year + '&&p.afterNotice>0).length');
    assert.ok(later > 0 && later < n);
    assert.equal(run('results.length'), later);
    assert.ok(run('results.every(p=>p.afterNotice>0)'));
    assert.ok(run('results.every(p=>p.updates.some(t=>t.followUp&&t.kind!=="团队后续"))'));
  }
  run('selectYear(2025)');
  assert.equal(run('results.length'), 50);
  run('selectYear(-1);q.value="烛龙科技";render(q.value)');
  assert.ok(run("['董冬','黄恩浩','钱成铭'].every(name=>results.some(p=>p.name===name))"));
  run("reset();q.value='高进';render()");
  assert.equal(run('results[0].name'), '高进');
  run("reset();$('mode').value=9;render()");
  assert.equal(run('results.length'), data.people.filter((p) => p.updates).length);
  assert.ok(run("resultCSV(results).includes('研究与业务')"));
  assert.equal(run("csvCell('=1+1')"), '"\'=1+1"');
  run('about()');
  assert.ok(get('inside').innerHTML.includes('各年级来源'));
});
