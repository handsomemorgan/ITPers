import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './directory.mjs';
const read = (file) => readFileSync(join(root, 'src', file), 'utf8');
export function renderPage(data) {
  const years = data.years.map((c) => c.year).filter(Boolean);
  const parts = {
    SPAN: Math.min(...years) + '—' + Math.max(...years),
    ICON: 'data:image/svg+xml;base64,' + Buffer.from(read('mark.svg')).toString('base64'),
    CSS: read('style.css'),
    JS: read('app.js'),
    DATA: JSON.stringify(data).replaceAll('<', '\\u003c'),
  };
  return read('index.html').replace(/@@([A-Z]+)@@/g, (_, key) => {
    if (!(key in parts)) throw new Error('未知模板字段 ' + key);
    return parts[key];
  });
}
