import { _, MCFunction, say, DataVariable, Variable, Score, DataPointClass, tellraw } from "sandstone";
import { LangTemplate as $, Lang, Translation } from "./lang";
import SOURCELANG from './lang/en_us.ts';

const lang = await Lang.get(import.meta.url, SOURCELANG, ['en_us', 'fr_fr']);

MCFunction('test', () => {
  const v = Variable(1)
  lang.load("a", DataVariable("x"));
  lang.load("b", v);
});
