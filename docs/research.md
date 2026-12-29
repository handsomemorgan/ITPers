# 补充研究资料

人物名册与活动在 [data/cohorts](../data/cohorts) 中。跨人物、可逐条复核的资料在 [data/research](../data/research) 中。两处以 `年级-姓名` 关联。例如 `2004-金良` 指向 2004 级。年级未明的档案使用 `0-姓名`。修改姓名或核正年级时，请同步更新所有引用以及按年级存放的文件。

每一项都有 `sources` 数组，记录公开出处的标题和网址。标题可写页码、表格序号、披露日期。优先采用校方、赛事、期刊、监管公告、公司披露等原文。来源有分歧时分别说明日期、口径和冲突。本文末列出的程序校验只能检查结构与计算，不能判断同名者是否为同一人。

## 文件和字段

| 数据 | 如何编辑 |
| --- | --- |
| [investigations](../data/research/investigations) | 一人一篇，按年级存放。写明标题 `title`、核心问题 `key`、故事与证据 `story`、有时间依据的进展 `now`、待确认事项 `question` |
| [relations](../data/research/relations) | 按主要档案的年级存放。`a` 和 `b` 为两端，`relation` 写清方向和角色，`level` 写明材料类型，`text` 说明原文边界。另一端有已核档案时填 `other`，否则留空字符串 |
| [circles.json](../data/research/circles.json) | 两人以上有出处的共同经历。`members` 中每人写 `id`、`role` 及本人的 `sources`。在 `note` 写明能否推定合作 |
| [projects.json](../data/research/projects.json) | 项目、赛事、奖项和成员。`members` 只列能核实的成员，写明 `role` 和 `match`。各轮结果写入 `stages`，逐项保留负责人、导师、表格原序号和原始出处 |
| [works](../data/research/works) | 按作者年级存放。题名、期刊、署名、作者顺序、作者总数、发表日期与 `why` 必填。可查到在线和刊期日期时分填 `online`、`print`。无 DOI 或 ORCID 时留空字符串 |
| [patents.json](../data/research/patents.json) | 按公开号或公告号 `number` 索引。关联档案 `ids` 仅说明哪些人物资料引用了这份文件。相同申请号下，日期、代码和概述均相同的事件只保留一次。公开文本和授权公告相互列入 `otherDocs` |

同一人同一作品网址只保留一条。预印本与正式版本应相互注明版本关系。仅参加同一活动、同属一个校友会或由同一导师指导，均不足以证明两人存在投资、雇佣或商业合作。

## 股权、财务和表决权

计算结果以小数保存。例如 0.125 显示为 12.5%。原始份额与平台内份额各用同一单位，数值为零和未披露须分开。若只有股东姓名、没有分母，只在机构关系表中按公开材料原文列示。

| 文件 | 填写与复核方法 |
| --- | --- |
| [capital.json](../data/research/capital.json) | 直接比例为 `direct / total`。平台折算为 `stake / total × part / ptotal`。两项相加为 `allPct`。每项使用唯一的 E 编号 |
| [paths.json](../data/research/paths.json) | 合并同一持有人、同一目标公司的多条独立路径。`parts` 引用 E 编号，`via` 依次列出对应平台。注意剔除重复直持 |
| [trails.json](../data/research/trails.json) | 由上往下填写 `steps`。前一步终点必须与下一步起点一致。每一层的 `part / total` 得到该层份额，逐层相乘保存累计比例 `running`。每层单列来源 |
| [votes.json](../data/research/votes.json) | 按不同类别的总股数和持股数计算经济占比。每类股份乘以对应票数后另算表决占比 |
| [financials.json](../data/research/financials.json) | 用 F 编号区分主体、期间和单位。保留原报告收入 `sales`、利润或结余 `profit` 及口径 `scope`。有匹配的可比期才填写 `prev` 编号并计算 `delta`。缺少可比期时两项均为 `null` |

编号是引用依据，请在文件末尾分配未使用的编号。已有编号不随行号变化。跨期估算必须明确每层的时间。请勿将计算值当作当前权益、控制权、个人收入或投资建议。

## 提交检查

```sh
npm run check
npm test
npm run index
npm run build
```

最后打开 `dist/index.html`，按姓名和企业检索，点击同队成员、股权路径或作品来源。请勿提交导出文件、受限资料、私人联系方式或未确认的同名明细。2023 至 2025 级的名单身份均保留为拟录取。后续项目按原始材料区分推荐、立项、中期、结题和获奖。
