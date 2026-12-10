import { DataPointClass, Score, Variable } from 'sandstone';
import SOURCELANG from './en_us';
import { LangTemplate as $, } from '../lang';
export default {
  "a": `Bonjour`,
  "b": (s: number) => $`Mon score est ${s}!`
} satisfies typeof SOURCELANG;