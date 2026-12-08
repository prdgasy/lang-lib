import { _, MCFunction, Macro as $, say, DataVariable, Variable, Score, DataPointClass, tellraw } from "sandstone";
import { Lang, Translation } from "./lang";
import SOURCELANG from './lang/en_us.ts';

const lang = await Lang.get(import.meta.url, SOURCELANG, ['en_us', 'fr_fr']);

MCFunction('test', () => {
  const a = lang.load("b");
  tellraw('@p', a);
})