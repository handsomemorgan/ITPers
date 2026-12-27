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
  const ctx = vm.createContext({
    document: {
      getElementById: get,
      querySelector: get,
      querySelectorAll() {
        return [];
      },
      addEventListener() {},
    },
    window: { scrollTo() {} },
  });
  const run = (s) => vm.runInContext(s, ctx, { timeout: 5000 });
  run(page.match(/<script>([\s\S]*?)<\/script>/)[1]);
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
