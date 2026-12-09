import { DatapackConfig, DataPointClass, Score } from "sandstone";
import { LangTemplate as $, Translation } from "../lang";

export default {
  "a": (p: DataPointClass) => $`Hello ${p}`,
  "b": (s: Score) => $`My score is ${s}`
} satisfies Translation;

