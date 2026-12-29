# ITPers · 浙大 ITP 人物志

[![校验名录与网站](https://github.com/handsomemorgan/ITPers/actions/workflows/check.yml/badge.svg)](https://github.com/handsomemorgan/ITPers/actions/workflows/check.yml)
[![线上人物志](https://img.shields.io/badge/ITPers-在线浏览-94273a)](https://itpers.morganouyang.cn/)

浙江大学创新与创业管理强化班的校友共创名录。按年级找同学，按项目找队友，也可以从一篇论文、一家企业或一场比赛查到相关经历和原始出处。项目由社区整理，未经校方认证。

**[浏览人物志与下载 Excel](https://itpers.morganouyang.cn/)　·　[按年级查资料](docs/years.md)　·　[补充人物或纠错](https://github.com/handsomemorgan/ITPers/issues/new?template=profile.yml)　·　[补充早期名单](https://github.com/handsomemorgan/ITPers/issues/new?template=roster.yml)**

## 第一次来，可以这样参与

| 你手头有什么 | 可以做什么 |
| --- | --- |
| 本届公开名单、旧站链接或姓名异文 | [提交名册线索](https://github.com/handsomemorgan/ITPers/issues/new?template=roster.yml)，写明年份和原文位置 |
| 一段任职、创业经历、论文或创赛项目 | [提交人物资料](https://github.com/handsomemorgan/ITPers/issues/new?template=profile.yml)，附来源、时间和本人分工 |
| 想直接改一处错误 | 在[年级索引](docs/years.md)点开对应文件，搜索姓名，点铅笔图标编辑并提交 Pull Request |
| 搜索、筛选或下载有问题 | [反馈网站问题](https://github.com/handsomemorgan/ITPers/issues/new?template=site.yml)，写明复现步骤 |

不熟悉代码也能提交。一个公开链接和一段能定位到原文的说明就很有帮助。**Issue 和提交历史公开可见，请勿上传内部表格、学号、联系方式、证件、聊天记录或未确认的同名者经历。**

## 已整理到哪里

截至 2026-12-29，名录覆盖 **1997—2025 级**，共 **1,136 条**记录，含 13 条年级待核。跨年同名分开记录。16 个年级有录取或拟录取表，4 个有早期校友名册，另 9 个年级仅掌握部分姓名。公示和结业人数须分别核对。

![各届收录记录数及资料类型](docs/coverage.svg)

[逐年记录、人数及来源索引](docs/years.md) · [收录依据与核验示例](docs/method.md) · [研究资料怎么改](docs/research.md)

| 共创版资料 | 收录范围 |
| --- | --- |
| 人物与近况 | 387 份人物资料，220 份项目报道，302 篇人物专题。732 份档案附 3,689 条研究与业务记录 |
| 机构与团队 | 1580 条有出处的机构与人物关系，67 组共同经历，225 项创赛项目，452 条成员记录 |
| 股权与财务 | 564 条股权明细、103 条分层路径、6 条多路径合并、28 条经营数据，另列双层股权的投票权计算 |
| 论文与专利 | 258 份档案有 2,358 条作品署名，另引 580 份专利文件、1,403 条去重后的事件。多位作者、不同版本或同一申请的不同文件可分别成行 |

这些数字按不同单位统计，同一人可能出现在多行。代表人物按资料选编，分组不代表校方评价。

### 三个查阅示例

- [迅实科技与 SprintRay](https://itpers.morganouyang.cn/#p=2004-金良&part=equity)　对照不同司法辖区的主体、母公司披露和融资稿，查看哪些股比没有公开。
- [炽云科技](https://itpers.morganouyang.cn/#p=2010-王云帆&part=equity)　查看两个平台如何分别折算，为什么需要注明各层的资料年份。
- [烛龙科技](https://itpers.morganouyang.cn/#p=2021-董冬&part=network)　从创赛项目查到其他成员，分别核对技术分工、公司任职和出资记录。

### 优先补齐的资料

1. **早期整届名单**　[2001](data/cohorts/2001.json)、[2003](data/cohorts/2003.json)、[2004](data/cohorts/2004.json)、[2005](data/cohorts/2005.json)、[2006](data/cohorts/2006.json)、[2007](data/cohorts/2007.json)、[2009](data/cohorts/2009.json)、[2010](data/cohorts/2010.json)、[2012](data/cohorts/2012.json)。尤其需要能找回旧公告附件的公开存档。
2. **缺字及异文**　[2011 级](data/cohorts/2011.json)仍有一个姓名缺字，保留「□」。[2018 级](data/cohorts/2018.json)有两处姓名写法不同，需要进一步复核。
3. **年级待核和资料更新**　[年级未明的记录](data/cohorts/unknown.json)需要带年级的可靠出处。过往的企业职务和在校项目欢迎补充后续进展。2025 级统一按公示顺序列出 50 名拟录取本科生，暂不补个人履历。

## 本地浏览和开发

使用 Node.js 20 或更高版本，无需安装第三方依赖。

```sh
git clone https://github.com/handsomemorgan/ITPers.git
cd ITPers
npm run check
npm test
npm run build
```

双击 `dist/index.html` 即可离线浏览、筛选和导出 CSV。`dist/directory.json` 是从年级及研究资料生成的结构化数据。更新数据后执行 `npm run index` 可刷新年级索引与图表。

| 目录 | 内容 |
| --- | --- |
| [data/cohorts](data/cohorts) | 各届可编辑的 JSON，年级待核记录见 `unknown.json` |
| [data/research](data/research) | 人物专题、团队、作品、股权、表决权、经营数据与核验原文 |
| [src](src) | 人物目录、详情、检索与导出界面 |
| [scripts](scripts) | 数据校验、索引生成和单文件网站构建 |
| [test](test) | 数据质量、年级规则与界面逻辑测试 |
| [docs](docs) | 来源、覆盖情况、字段和核验方法 |

## 共创版和线上版

本仓库保留名册、已核资料、来源说明和网站代码。部分历史原件未公开，已注明依据。共创版以姓氏代替照片，不存放原始名单附件、待核同名明细、私有备查表或服务器配置。需要查阅线上版头像、待核区与23 张工作表时，请在[线上人物志](https://itpers.morganouyang.cn/)查看。

GitHub Actions 只检查资料、测试与构建。合并后由维护者复核并另行发布，提交不会直接改动线上站点。引用资料请回到原始出处，第三方文章、图片及商标的权利归原权利人。

欢迎先读 [贡献指南](CONTRIBUTING.md) 和 [数据字段说明](docs/data.md)。
