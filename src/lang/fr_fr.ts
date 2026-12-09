import { DataPointClass, Score, Variable } from 'sandstone';
import SOURCELANG from './en_us';
import { LangTemplate as $, } from '../lang';
export default {
  "a": (p: DataPointClass) => $`Bonjour ${p}`,
  "b": (s: Score) => $`Mon score est ${s}!`
} satisfies typeof SOURCELANG;