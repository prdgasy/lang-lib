import { _, Data, DataPointClass, defaultNamespace, Macro as $, Objective, Score, MCFunction, raw, functionCmd, NBT } from "sandstone";

export const LANGUAGES = [
  'en_us',
  'fr_fr',
  'ru_ru',
  'es_es',
  'de_de',
  'vi_vn',
  'zh_cn',
  'zh_tw',
  'zh_hk',
  'ko_kr',
  'ja_jp',
] as const;

type LangFunction = (...args: any[]) => unknown;
export type Translation = Record<string, string | LangFunction>
export type Language = typeof LANGUAGES[number];

const NAMESPACE = defaultNamespace.toString();


type LoadArgs<T> =
  T extends LangFunction ? Parameters<T> : [];


export class Lang<S extends Translation> {
  private static initialized = false;
  private static st = Data('storage', `${NAMESPACE}:lib`, 'lang');
  private static dict = this.st.select('dict');
  private static temp = this.st.select('temp');
  private static index = Lang.st.select('index');

  private static langSelected = Objective.create('global.lang', undefined, undefined, { useDefaultNamespace: false })('@p');

  private source: S;
  private path: URL;
  private languages: readonly Language[];
  private data!: Record<string, Translation>;

  private constructor(path: string, sourceLang: S, translations: Record<string, Translation>, languages: readonly Language[]) {
    this.source = sourceLang;
    this.data = translations;
    this.languages = languages;
    this.path = new URL('./lang/', path);
    Lang.initialized = true;
    this.setIndex();
    this.importLang();
  }

  private setIndex() {
    MCFunction('__lib/lang/set_index', () => {
      LANGUAGES.forEach((lang, index) => {
        Lang.index.select(index.toString()).set(lang);
      })

    }, { runOnLoad: true });
  }

  private importLang() {
    MCFunction('__lib/lang/import_lang', () => {
      for (const [lang, translation] of Object.entries(this.data)) {
        Lang.dict.select(lang).set(translation as { [k in string]: any });
      }
    }, { runOnLoad: true });
  }

  /** Put `import.meta.url + 'folder'` in the path field */
  public static async get<S extends Translation>(
    path: string,
    sourceLang: S,
    languages: readonly Language[] = LANGUAGES
  ): Promise<Lang<S>> {
    if (Lang.initialized) throw new Error('Lang.get can only be used one time.');

    const translations: Record<string, Translation> = {};
    for (const l of languages) {
      const { default: lang } = await import(new URL('./lang/', path) + `${l}.ts`);
      const translation = (lang as Translation);
      console.log(translation);
      translations[l] = translation;
    }

    return new Lang<S>(path, sourceLang, translations, languages);
  }

  public load<K extends keyof S>(key: K, ...args: LoadArgs<S[K]>): DataPointClass {
    // if (typeof this.source[key] === 'string') return this.fromString(key);
    // else return this.fromFunction(key, ...args);
    return this.fromString(key);
  }

  private static nameFromScore(out: DataPointClass) {
    const fn = MCFunction('__lib/lang/name_from_score', () => {
      raw(`$data modify storage ${out.currentTarget} ${out.path} set from storage ${this.index.currentTarget} ${this.index.path}.$(s)`);
    }, { onConflict: 'ignore' });

    const s = this.temp.select('s').set(this.langSelected);
    functionCmd(fn, 'with', this.temp);
    return out;
  }


  private fromString(_key: keyof S): DataPointClass {
    const name = Lang.nameFromScore(Lang.temp.select('name'));
    const out = Lang.temp.select('out');
    const key = Lang.temp.select('key').set(String(_key));

    const select = MCFunction(`__lib/lang/select`, () => {
      raw(`$data modify storage ${out.currentTarget} ${out.path} set from storage ${Lang.dict.currentTarget} ${Lang.dict.path}.$(name).$(key)`);
    });

    functionCmd(select, 'with', Lang.temp);

    return out;
  }

  // private fromFunction<K extends keyof S>(key: K, ...args: LoadArgs<S[K]>): DataPointClass {

  // }

}