import { DatapackConfig, DataPointClass, Score } from "sandstone";
import { LangTemplate as $, Translation } from "../lang";

export default {
  "a": `Hello`,
  "b": (s: number) => $`My score is ${s}`
} satisfies Translation;

