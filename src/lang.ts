import { _, Data, DataPointClass, defaultNamespace, Macro as $, Objective, Score, MCFunction, raw, functionCmd, NBT, NonEmptyString } from "sandstone";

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
const NAMESPACE = defaultNamespace.toString();

type LangFunction = (...args: any[]) => LangStringTemplate;
type Language = typeof LANGUAGES[number];
type LoadArgs<T> = T extends LangFunction ? Parameters<T> : [];

export type Translation = Record<string, string | LangFunction>;

type LangStringTemplate = { strings: TemplateStringsArray, args: any[] }
export function LangTemplate(strings: TemplateStringsArray, ...args: any[]): LangStringTemplate {
  return { strings, args };
}

export class Lang<S extends Translation> {
  private static initialized = false;
  private static st = Data('storage', `${NAMESPACE}:__lib`, 'lang');
  private static dict = this.st.select('dict');
  private static temp = this.st.select('temp');
  private static index = Lang.st.select('index');

  private static langSelected = Objective.create('global.lang', 'dummy', 'Lang Selected', { useDefaultNamespace: false })('@p');

  private translations!: Record<string, Translation>;
  private source: S;
  private languages: readonly Language[];
  private importFn = MCFunction('__lib/lang/import', { runOnLoad: true });

  private constructor(source: S, langauges: readonly Language[], translations: Record<string, Translation>) {
    Lang.initialized = true;
    this.source = source;
    this.languages = langauges;
    this.translations = translations
    this.setIndex();
  }

  private setIndex() {
    MCFunction('__lib/lang/set_index', () => {
      LANGUAGES.forEach((lang, index) => {
        Lang.index.select(index.toString()).set(lang);
      })
    }, { runOnLoad: true });
  }

  private static toFunc(s: string) {
    return s.replace('.', '/');
  }

  /** Put `import.meta.url` in the path field */
  public static async load<S extends Translation>(
    path: string,
    source: S,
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

    return new Lang<S>(source, languages, translations);
  }

  private keyUsage: Record<string, number> = {};

  private out<K extends keyof S & string>(key: K) {
    return Lang.temp.select(`out`).select(key).select(String(this.keyUsage[key]));
  }

  public get<K extends keyof S & string>(key: K, ...args: LoadArgs<S[K]>): DataPointClass {
    if (this.keyUsage[key] !== undefined) this.keyUsage[key] += 1;
    else this.keyUsage[key] = 1;

    if (typeof this.source[key] === 'string') return this.fromString(key);
    else return this.fromFunction(key, ...args);
  }

  private static getLangName(out: DataPointClass) {
    const fn = MCFunction('__lib/lang/name_from_score', () => {
      raw(`$data modify storage ${out.currentTarget} ${out.path} set from storage ${this.index.currentTarget} ${this.index.path}.$(s)`);
    }, { onConflict: 'ignore' });

    this.temp.select('s').set(this.langSelected);
    functionCmd(fn, 'with', this.temp);
    return out;
  }

  private importedString = new Set<keyof S>();
  private fromString<K extends keyof S & string>(key: K): DataPointClass {
    if (!(key in this.importedString)) {
      for (const lang of this.languages) {
        const slot = Lang.dict.select(lang).select(String(key));
        const value = this.translations[lang][key] as string;

        const cmd = () => slot.set(value);
        this.importFn.push(cmd);
      }
    }

    Lang.getLangName(Lang.temp.select('name'));
    const out = this.out(key);
    Lang.temp.select('key').set(String(key));


    const select = MCFunction(`__lib/lang/select/${key}/${this.keyUsage[key]}`, () => {
      raw(`$data modify storage ${out.currentTarget} ${out.path} set from storage ${Lang.dict.currentTarget} ${Lang.dict.path}.$(name).$(key)`);
    });

    functionCmd(select, 'with', Lang.temp);

    return out;
  }

  private importedFn = new Set<keyof S>();
  private fromFunction<K extends keyof S & string>(key: K, ...args: LoadArgs<S[K]>): DataPointClass {
    const out = this.out(key);
    const dynamicDict = `__lib/lang/dynamic_dict/${Lang.toFunc(key)}`;
    const argKeys = args.map((_, i) => `arg_${i}`);

    if (!(key in this.importedFn)) {
      for (const lang of this.languages) {
        MCFunction(`${dynamicDict}/${lang}`, () => {
          const value = (this.translations[lang][key] as LangFunction)(...args);
          const s = Lang.templateToString(value, argKeys);
          raw(`$data modify storage ${out.currentTarget} ${out.path} set value ${s}`);
        });
      }
    }

    const argsDataPoint = Lang.temp.select('args');
    for (let i = 0; i < args.length; i++) {
      argsDataPoint.select(argKeys[i]).set(args[i]);
    }

    Lang.getLangName(Lang.temp.select('name'));
    const run = MCFunction(`__lib/lang/dynamic_run/${key}`, () => {
      raw(`$function ${NAMESPACE}:${dynamicDict}/$(name) with storage ${argsDataPoint.currentTarget} ${argsDataPoint.path}`);
    }, { onConflict: 'ignore' });
    functionCmd(run, 'with', Lang.temp);

    return out;
  }

  private static templateToString(l: LangStringTemplate, argKeys: string[]): string {
    let s = '';

    for (let i = 0; i < l.strings.length; i++) {
      s += l.strings[i];
      if (i < l.args.length) {
        s += `$(${argKeys[i]})`;
      }
    }

    return s;
  }
}