import { ok } from 'node:assert/strict';
export function shape(obj, allowed, where) {
  ok(obj && typeof obj === 'object' && !Array.isArray(obj), where + ' 应为对象');
  for (const key of Object.keys(obj)) ok(allowed.includes(key), where + ' 未知字段 ' + key);
}
export function text(s, where) {
  ok(typeof s === 'string' && s.trim(), where + ' 缺少文本');
  ok(
    !/(?:\/Users\/|\/home\/|file:\/\/|[a-z]:\\Users\\|[\w.-]+@[\w.-]+\.[a-z]{2,}|(?<!\d)1[3-9]\d{9}(?!\d)|\b(?:ghp_|github_pat_|AKIA)[a-z0-9_]{10,})/i.test(
      s,
    ),
    where + ' 疑似私人信息或本地路径，请核查',
  );
}
export function link(s, where) {
  ok(typeof s === 'string' && /^https?:\/\/[^\s]+$/i.test(s), where + ' 缺少 HTTP(S) 原文链接');
  const url = new URL(s);
  ok(
    !url.username && !url.password && !/^(localhost|127\.|0\.0\.0\.0|\[::1\])/i.test(url.hostname),
    where + ' 非公开地址',
  );
  ok(
    ![...url.searchParams.keys()].some((k) =>
      /^(?:access_token|token|secret|password|key|signature|x-amz-signature)$/i.test(k),
    ),
    where + ' 请删除链接中的凭据',
  );
  ok(
    !/\.(?:rar|zip|7z|exe|dmg|pkg|tar|gz)$/i.test(url.pathname),
    where + ' 改用出处页，不直接链接压缩包或程序',
  );
}
export function checkSources(refs, where, allowArchive = true) {
  ok(Array.isArray(refs) && refs.length, where + ' 请提供来源');
  for (const ref of refs) {
    shape(ref, ['url', 'title', 'archival'], where);
    text(ref.title, where + ' 来源标题');
    if (ref.archival === true && allowArchive) ok(!('url' in ref), where + ' 存档说明不带网址');
    else link(ref.url, where);
  }
}
