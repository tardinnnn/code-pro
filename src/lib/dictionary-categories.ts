/** Categorias oficiais do Dicionário Global. `value` é gravado no campo `type`. */
export const DICT_CATEGORIES = [
  { value: "conceito", label: "Conceitos" },
  { value: "erro", label: "Erros" },
  { value: "tema", label: "Temas" },
  { value: "linguagem", label: "Linguagens" },
  { value: "ferramenta", label: "Ferramentas" },
  { value: "framework", label: "Frameworks & Bibliotecas" },
  { value: "snippet", label: "Snippets & Truques" },
  { value: "banco-de-dados", label: "Bancos de Dados" },
  { value: "testes", label: "Testes & Qualidade" },
  { value: "boas-praticas", label: "Boas Práticas & Padrões" },
  { value: "cheat-sheet", label: "Cheat Sheets" },
  { value: "glossario", label: "Glossário" },
  { value: "caso-de-estudo", label: "Casos de Estudo" },
  { value: "processo", label: "Processos & Metodologias" },
  { value: "carreira", label: "Carreira & Soft Skills" },
] as const;

export type DictCategory = (typeof DICT_CATEGORIES)[number]["value"];

export const DICT_CATEGORY_VALUES = DICT_CATEGORIES.map((c) => c.value) as unknown as [DictCategory, ...DictCategory[]];

export function categoryLabel(value: string) {
  return DICT_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export function normalizeCategory(value: string | undefined): DictCategory {
  const v = (value ?? "").toLowerCase().trim();
  return (DICT_CATEGORIES.find((c) => c.value === v)?.value ?? "conceito") as DictCategory;
}
