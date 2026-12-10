import { _, MCFunction, say, DataVariable, Variable, Score, DataPointClass, tellraw } from "sandstone";
import { LangTemplate as $, Lang, Translation } from "./lang";
import SOURCELANG from './lang/en_us.ts';

const lang = await Lang.load(import.meta.url, SOURCELANG, ['en_us', 'fr_fr']);

MCFunction('test', () => {
  const a = lang.get("a");
  const b = lang.get("a");

  tellraw('@p', [a, b]);
});
