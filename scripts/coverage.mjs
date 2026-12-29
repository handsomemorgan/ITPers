import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, compile } from './directory.mjs';
const { years, people } = compile();
const lines = [
  '# 历届资料索引',
  '',
  '点击年级进入对应的 JSON 文件，可在 GitHub 页面内搜索姓名、编辑并提交更改。提交前请先看[核验方法](method.md)和[贡献指南](../CONTRIBUTING.md)。',
  '',
  '“名单”只计录取公示、录取名册或拟录取公示。其他材料补录的记录只计入总数。空缺表示原名单尚未核全。研究与业务按事件统计，一人可能有多项。',
  '',
  '| 年级数据 | 主要资料 | 记录 | 名单 | 人物或项目 | 研究与业务 |',
  '|:--|:--|--:|--:|--:|--:|',
];
for (const y of years) {
  const file = y.year || 'unknown';
  const kind = y.year === 2020 ? '录取名册（链接为面试公告）' : y.status;
  const ref = y.source ? '[' + kind + '](' + y.source + ')' : kind;
  const count = people.filter((p) => p.year === y.year).flatMap((p) => p.updates || []).length;
  lines.push(
    '| [' +
      (y.year || '待核') +
      '](../data/cohorts/' +
      file +
      '.json) | ' +
      ref +
      ' | ' +
      y.total +
      ' | ' +
      (y.official || '—') +
      ' | ' +
      y.bio +
      ' | ' +
      count +
      ' |',
  );
}
lines.push('', '## 各级资料说明', '');
for (const y of years) lines.push('- **' + (y.year || '待核') + '**　' + y.note);
lines.push('', '本页由 npm run index 生成。修改时请编辑对应的年级文件。', '');
writeFileSync(join(root, 'docs/years.md'), lines.join('\n'));
const cohorts = years.filter((y) => y.year);
const width = Math.max(1060, cohorts.length * 34 + 76),
  height = 310;
const step = (width - 76) / cohorts.length;
const top = Math.ceil(Math.max(...cohorts.map((y) => y.total)) / 20) * 20;
const baseline = 240;
const scale = (n) => (n * 150) / top;
const colors = {
  校友名册: '#587785',
  班级名册: '#675C8C',
  部分实名: '#BD782D',
  录取名单: '#236555',
  录取名册: '#236555',
  拟录取公示: '#963D50',
};
const escape = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
    width +
    ' ' +
    height +
    '" role="img" aria-labelledby="name desc">',
  '<title id="name">各年级的名录记录数</title>',
  '<desc id="desc">' +
    cohorts.map((y) => y.year + ' 级 ' + y.total + ' 条').join('，') +
    '。不含年级未明的记录。</desc>',
  '<rect width="100%" height="100%" fill="#FAF9F6" rx="12"/>',
  '<g font-family="system-ui, sans-serif" fill="#28363A" font-size="12">',
  '<text x="30" y="39" font-weight="700" font-size="20">历届收录情况</text>',
  '<text x="30" y="62" fill="#58646B" font-size="13">各届现有记录数，含补录。点击下方年级索引查看出处。</text>',
];
for (const [i, t] of ['校友名册', '班级名册', '部分实名', '录取名单', '拟录取公示'].entries()) {
  const x = width - 585 + i * 112;
  svg.push(
    '<rect x="' +
      x +
      '" y="28" width="12" height="12" rx="2" fill="' +
      colors[t] +
      '"/><text x="' +
      (x + 18) +
      '" y="39" font-size="13">' +
      (t === '录取名单' ? '录取资料' : t) +
      '</text>',
  );
}
for (let n = 0; n <= top; n += 20) {
  const y = baseline - scale(n);
  svg.push(
    '<path d="M43 ' + y + 'H' + (width - 23) + '" stroke="#DEE3DE"/>',
    '<text x="35" y="' + (y + 4) + '" text-anchor="end" fill="#637071">' + n + '</text>',
  );
}
for (const [i, c] of cohorts.entries()) {
  const x = Math.round(47 + (i + 0.5) * step),
    h = scale(c.total);
  svg.push(
    '<g text-anchor="middle"><title>' +
      c.year +
      ' 级 · ' +
      escape(c.status) +
      '</title><rect x="' +
      (x - 10) +
      '" y="' +
      (baseline - h) +
      '" width="20" height="' +
      h +
      '" rx="2" fill="' +
      (colors[c.status] || '#525F66') +
      '"/>',
    '<text x="' + x + '" y="' + (baseline - h - 6) + '" font-weight="600">' + c.total + '</text>',
    '<text x="' + x + '" y="259" font-size="11">' + c.year + '</text></g>',
  );
}
svg.push(
  '<text x="30" y="290" fill="#58646B" font-size="12">部分实名仅表示目前找到的记录。柱高不能用来推算当年招生规模或结业人数。年级待核的记录另列。</text></g></svg>',
);
writeFileSync(join(root, 'docs/coverage.svg'), svg.join('\n') + '\n');
