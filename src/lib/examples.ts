/**
 * Amostras reais de entrada e saída do Arsenal Tech.
 * Usadas na demonstração pública (/exemplos e seção da landing) para que
 * qualquer visitante consiga avaliar a qualidade do resultado antes de criar conta.
 */

export type ShowcaseId = "raio-x" | "seguranca" | "pesquisa" | "questoes" | "git-doctor";

export interface ShowcaseExample {
  id: ShowcaseId;
  label: string;
  feature: string;
  /** Rota interna do recurso correspondente. */
  route: string;
  /** O que o usuário digitou/enviou. */
  input: { language: string; filename: string; code: string; note?: string };
  /** O que a plataforma devolveu (markdown, renderizado com a mesma tipografia do produto). */
  output: string;
  /** Metadados verificáveis do resultado. */
  meta: { label: string; value: string }[];
}

export const SHOWCASE_EXAMPLES: ShowcaseExample[] = [
  {
    id: "raio-x",
    label: "Raio-X do código",
    feature: "Explicação linha a linha",
    route: "/analisar",
    input: {
      language: "typescript",
      filename: "useProducts.ts",
      note: "Trecho colado por um usuário que gerou o hook com IA e não entendia o comportamento.",
      code: `export function useProducts(query: string) {
  const [items, setItems] = useState<Product[]>([]);

  useEffect(() => {
    fetch("/api/products?q=" + query)
      .then((r) => r.json())
      .then(setItems);
  });

  return items;
}`,
    },
    output: `## Diagnóstico geral

O hook funciona na primeira renderização, mas tem **dois defeitos estruturais** que só aparecem quando a tela é usada de verdade: um **loop infinito de requisições** e uma **race condition** entre respostas fora de ordem.

## O que acontece

O \`useEffect\` foi declarado **sem array de dependências**. Isso significa que ele roda **depois de toda renderização**. Como o \`setItems\` provoca uma nova renderização, o ciclo se repete indefinidamente:

**render → fetch → setItems → render → fetch → ...**

Além disso, a query é concatenada direto na URL, sem \`encodeURIComponent\`. Um termo como \`c++ & rust\` quebra os parâmetros.

## Como resolver

Declare as dependências, cancele requisições antigas com \`AbortController\` e trate o estado de carregamento:

\`\`\`ts
export function useProducts(query: string) {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetch(\`/api/products?q=\${encodeURIComponent(query)}\`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then(setItems)
      .catch((e) => {
        if (e.name !== "AbortError") console.error(e);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [query]);

  return { items, loading };
}
\`\`\`

## Por que isso importa na sua carreira

Esse é exatamente o tipo de detalhe que aparece em **code review** e em **entrevista técnica**. Saber explicar por que o array de dependências existe — e o que é uma race condition de rede — é a diferença entre "usei IA" e "entendo o que a IA escreveu".`,
    meta: [
      { label: "Stack detectada", value: "TypeScript + React" },
      { label: "Problemas encontrados", value: "3 (1 crítico)" },
      { label: "Tempo de resposta", value: "~12 s" },
    ],
  },
  {
    id: "seguranca",
    label: "Análise de segurança",
    feature: "Achados + severidade",
    route: "/analisar",
    input: {
      language: "javascript",
      filename: "server.js",
      note: "Arquivo enviado dentro de um .zip de projeto Express.",
      code: `const cors = require("cors");
app.use(cors({ origin: "*" }));

const STRIPE_KEY = "sk_live_51Nq...";

app.get("/users/:id", async (req, res) => {
  const rows = await db.query(
    "SELECT * FROM users WHERE id = " + req.params.id
  );
  res.json(rows);
});`,
    },
    output: `## Resumo dos achados

Foram encontrados **3 pontos de atenção**, sendo **2 de severidade alta**. A revisão combina IA com heurísticas de padrões estáticos — é educativa e **não substitui auditoria ou pentest**.

## 1. Chave secreta no código-fonte (alta)

A string \`sk_live_...\` é uma **chave de produção** versionada no repositório. Qualquer pessoa com acesso ao histórico do Git consegue lê-la, mesmo que você a remova depois.

**Como resolver:** rotacione a chave imediatamente no painel do provedor, mova o valor para variável de ambiente do servidor e nunca a exponha no bundle do cliente.

## 2. SQL montado por concatenação (alta)

O parâmetro \`req.params.id\` entra direto na query. Uma requisição para \`/users/1 OR 1=1\` devolve **todos os usuários**.

\`\`\`js
const rows = await db.query(
  "SELECT id, name, email FROM users WHERE id = $1",
  [req.params.id]
);
\`\`\`

Além da consulta parametrizada, **selecione apenas as colunas necessárias** — \`SELECT *\` vaza hash de senha e outros campos internos.

## 3. CORS liberado para qualquer origem (média)

\`origin: "*"\` permite que qualquer site chame sua API pelo navegador. Restrinja a uma lista de domínios conhecidos.

## Limitações desta revisão

A análise é **estática e assistida por IA**: pode gerar **falsos positivos** em padrões que são seguros no contexto do seu projeto, e não cobre falhas de infraestrutura, dependências ou lógica de negócio específica.`,
    meta: [
      { label: "Achados", value: "3 (2 altos, 1 médio)" },
      { label: "Categorias", value: "Segredos, Injeção, CORS" },
      { label: "Método", value: "IA + heurísticas estáticas" },
    ],
  },
  {
    id: "pesquisa",
    label: "Pesquisa dirigida",
    feature: "Estudo publicado na biblioteca",
    route: "/pesquisar",
    input: {
      language: "text",
      filename: "pesquisa.txt",
      note: "Tema digitado no campo de pesquisa.",
      code: `Qual a diferença entre useMemo e useCallback na prática?`,
    },
    output: `## Resposta direta

Os dois **memorizam** algo entre renderizações. A diferença é **o que** eles memorizam: \`useMemo\` guarda o **valor retornado** por uma função; \`useCallback\` guarda a **própria função**.

## Comparação prática

\`\`\`tsx
// Guarda o RESULTADO do cálculo
const total = useMemo(() => items.reduce((a, i) => a + i.price, 0), [items]);

// Guarda a FUNÇÃO em si (mesma referência entre renders)
const onSelect = useCallback((id: string) => setSelected(id), []);
\`\`\`

Na prática, \`useCallback(fn, deps)\` é apenas um atalho para \`useMemo(() => fn, deps)\`.

## Quando usar cada um

**Use \`useMemo\`** quando o cálculo é caro (listas grandes, ordenação, parsing) ou quando o valor é objeto/array passado como prop para um componente memoizado.

**Use \`useCallback\`** quando a função é passada como prop para um filho envolvido em \`React.memo\`, ou quando ela é dependência de outro \`useEffect\`.

## Quando NÃO usar

Memoizar tem custo: o React guarda o valor e compara dependências a cada render. Para um \`a + b\` ou um handler de botão simples, **o remédio custa mais que a doença**. Meça antes com o React DevTools Profiler.

## Como verificar no seu projeto

1. Abra o **Profiler** do React DevTools.
2. Grave uma interação lenta.
3. Procure componentes que renderizam sem que os dados tenham mudado.
4. Só então aplique a memoização no ponto exato do gargalo.`,
    meta: [
      { label: "Formato", value: "Estudo em markdown" },
      { label: "Destino", value: "Biblioteca pública" },
      { label: "Idioma", value: "Português" },
    ],
  },
  {
    id: "questoes",
    label: "Questões e desafios",
    feature: "Quiz com gabarito comentado",
    route: "/questoes",
    input: {
      language: "text",
      filename: "tema.txt",
      note: "Tema informado no gerador de questões.",
      code: `Promises e async/await em JavaScript`,
    },
    output: `## Questão 1

O que este código imprime no console?

\`\`\`js
console.log("A");
setTimeout(() => console.log("B"), 0);
Promise.resolve().then(() => console.log("C"));
console.log("D");
\`\`\`

**a)** A B C D  
**b)** A D C B  
**c)** A D B C  
**d)** A C D B

## Gabarito: b) A D C B

**Por quê:** \`console.log("A")\` e \`console.log("D")\` são síncronos e rodam primeiro. Depois o motor esvazia a **fila de microtasks** (onde vive o \`.then\` da Promise), imprimindo **C**. Só então processa a **fila de macrotasks**, onde está o \`setTimeout\`, imprimindo **B**.

## Questão 2

Qual a diferença entre \`Promise.all\` e \`Promise.allSettled\`?

## Gabarito

\`Promise.all\` **falha rápido**: se qualquer promise rejeitar, o resultado inteiro rejeita e você perde os valores das que deram certo. \`Promise.allSettled\` **sempre resolve**, devolvendo um array com \`{ status, value }\` ou \`{ status, reason }\` para cada item.

Use \`all\` quando todas as chamadas são obrigatórias; use \`allSettled\` em dashboards, onde um widget quebrado não pode derrubar a tela inteira.`,
    meta: [
      { label: "Questões geradas", value: "2 de 5 exibidas" },
      { label: "Inclui", value: "Gabarito comentado" },
      { label: "Acesso", value: "Público, sem conta" },
    ],
  },
  {
    id: "git-doctor",
    label: "Git Doctor",
    feature: "Erro colado → solução passo a passo",
    route: "/github",
    input: {
      language: "bash",
      filename: "terminal",
      note: "Saída de erro colada direto do terminal.",
      code: `$ git pull origin main
fatal: refusing to merge unrelated histories`,
    },
    output: `## O que acontece

O Git encontrou **dois históricos que não têm nenhum commit em comum**. Isso é normal quando você cria o repositório no GitHub com README e, localmente, roda \`git init\` e faz o primeiro commit por conta própria: são duas linhas do tempo independentes.

Por segurança, o Git **se recusa a juntar** históricos sem ancestral comum — ele não sabe qual versão deve prevalecer.

## Como resolver

Autorize explicitamente a junção dos dois históricos:

\`\`\`bash
git pull origin main --allow-unrelated-histories
\`\`\`

## Depois resolva os conflitos, se houver, e finalize

\`\`\`bash
git status              # veja os arquivos em conflito
# edite os arquivos marcados com <<<<<<< e >>>>>>>
git add .
git commit -m "merge: unifica histórico local com o remoto"
git push origin main
\`\`\`

## Como evitar da próxima vez

Crie o repositório no GitHub **vazio** (sem README, .gitignore ou licença) e só então rode \`git remote add origin ...\` e \`git push -u origin main\`. Assim existe apenas um histórico desde o início.`,
    meta: [
      { label: "Entrada", value: "Mensagem de erro bruta" },
      { label: "Saída", value: "Causa + correção + prevenção" },
      { label: "No dicionário", value: "Entrada pública salva" },
    ],
  },
];
