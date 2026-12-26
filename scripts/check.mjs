import { compile, hasBio } from './directory.mjs';
const { people, years } = compile();
console.log(
  years.filter((y) => y.year).length +
    ' 个年级，' +
    people.length +
    ' 条名录记录，' +
    people.filter(hasBio).length +
    ' 条人物与项目记录，' +
    people.flatMap((p) => p.updates || []).length +
    ' 项研究与业务。',
);
