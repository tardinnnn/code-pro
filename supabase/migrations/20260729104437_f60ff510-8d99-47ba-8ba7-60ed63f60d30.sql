INSERT INTO public.dictionary_entries (type, title, slug, language, summary, content, tags)
VALUES
('erro', 'fatal: refusing to merge unrelated histories', 'fatal-refusing-to-merge-unrelated-histories', 'git',
 'O Git recusa unir dois repositórios que não compartilham histórico comum.',
 $md$## O que acontece
O Git detectou que os dois branches não têm nenhum commit em comum. Isso costuma ocorrer quando você cria um repositório local e depois conecta a um repositório remoto que já tinha commits (por exemplo, criado com README no GitHub).

## Como resolver
```bash
git pull origin main --allow-unrelated-histories
```

Depois resolva os conflitos, se houver, e finalize:

```bash
git add .
git commit -m "merge historicos"
git push origin main
```

## Como evitar
Clone o repositório remoto antes de começar, em vez de criar um `git init` separado.$md$,
 ARRAY['git','merge','erro']),
('erro', 'npm ERR! code ERESOLVE', 'npm-err-code-eresolve', 'node',
 'Conflito de dependências de peer dependencies ao instalar pacotes.',
 $md$## O que acontece
O npm 7+ passou a validar `peerDependencies`. Quando dois pacotes pedem versões incompatíveis, a instalação falha com `ERESOLVE`.

## Como resolver
Primeiro, tente atualizar os pacotes envolvidos. Se não for possível:

```bash
npm install --legacy-peer-deps
```

## Erros comuns
- Apagar o `package-lock.json` sem entender o motivo do conflito.
- Usar `--force` (mais agressivo e pode instalar árvores quebradas).$md$,
 ARRAY['npm','node','dependencias']),
('conceito', 'Closure em JavaScript', 'closure-em-javascript', 'javascript',
 'Função que lembra o escopo onde foi criada, mesmo depois que ele terminou.',
 $md$## O que é
Uma closure acontece quando uma função interna continua tendo acesso às variáveis da função externa, mesmo após a externa retornar.

## Exemplo de código
```javascript
function contador() {
  let n = 0;              // fica "preso" na closure
  return () => ++n;
}

const proximo = contador();
proximo(); // 1
proximo(); // 2
```

## Quando usar
- Criar estado privado sem classes.
- Memoização e caches.
- Funções de fábrica e currying.

## Erros comuns
Usar `var` dentro de loops e capturar sempre o último valor. Prefira `let`.$md$,
 ARRAY['javascript','funcoes','escopo']),
('conceito', 'async/await na prática', 'async-await-na-pratica', 'javascript',
 'Sintaxe para escrever código assíncrono parecendo código síncrono.',
 $md$## O que é
`async/await` é açúcar sintático sobre Promises. Uma função `async` sempre retorna uma Promise e `await` pausa a execução até a Promise resolver.

## Exemplo de código
```javascript
async function carregarUsuario(id) {
  try {
    const res = await fetch(`/api/users/${id}`);
    if (!res.ok) throw new Error("Falha na requisicao");
    return await res.json();
  } catch (e) {
    console.error(e);
    return null;
  }
}
```

## Erros comuns
- Esquecer o `try/catch` e deixar a Promise rejeitar sem tratamento.
- Usar `await` dentro de loops quando as chamadas poderiam rodar em paralelo com `Promise.all`.$md$,
 ARRAY['javascript','async','promises']),
('conceito', 'Row Level Security (RLS)', 'row-level-security-rls', 'sql',
 'Regras no banco que decidem quais linhas cada usuário pode ler ou alterar.',
 $md$## O que é
RLS é um recurso do Postgres que aplica filtros de segurança direto na tabela. Mesmo que o cliente peça todos os registros, o banco devolve apenas as linhas permitidas pela política.

## Exemplo de código
```sql
alter table public.notas enable row level security;

create policy "cada um ve suas notas"
on public.notas for select
to authenticated
using (auth.uid() = user_id);
```

## Quando usar
Sempre que dados de usuários diferentes convivem na mesma tabela.

## Erros comuns
- Ativar RLS e esquecer de criar políticas (a tabela fica inacessível).
- Criar política com `using (true)` em dados privados.$md$,
 ARRAY['sql','postgres','seguranca']),
('tema', 'Git: rebase x merge', 'git-rebase-x-merge', 'git',
 'Duas formas de integrar branches, com históricos bem diferentes.',
 $md$## O que é
`merge` cria um commit de junção e preserva o histórico real. `rebase` reaplica seus commits em cima de outro branch, gerando um histórico linear.

## Exemplo de código
```bash
# historico linear
git checkout minha-feature
git rebase main

# historico com commit de merge
git checkout main
git merge minha-feature
```

## Quando usar
- **Rebase**: em branches locais, antes de abrir o PR.
- **Merge**: para integrar o PR na branch principal.

## Erros comuns
Fazer rebase de branch já publicado e compartilhado: reescreve o histórico dos outros.$md$,
 ARRAY['git','workflow','branches'])
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.question_sets (topic, slug, language, subject, questions)
VALUES
('Fundamentos de JavaScript', 'fundamentos-de-javascript', 'JavaScript', 'Fundamentos',
 $json$[
  {"kind":"multipla_escolha","question":"Qual a diferenca entre == e === em JavaScript?","options":["Nao ha diferenca","=== compara valor e tipo, == faz conversao de tipo","== e mais rapido","=== so funciona com numeros"],"correct_index":1,"explanation":"O operador === compara valor e tipo sem coercao. O == converte tipos antes de comparar, o que gera surpresas como 0 == \"\" ser verdadeiro.","difficulty":"facil","concept":"Operadores de comparacao"},
  {"kind":"multipla_escolha","question":"O que const garante em JavaScript?","options":["Que o objeto e imutavel","Que a variavel nao pode ser reatribuida","Que o valor e congelado em memoria","Que a variavel e global"],"correct_index":1,"explanation":"const impede reatribuicao do binding, mas o conteudo de objetos e arrays continua mutavel. Use Object.freeze para imutabilidade rasa.","difficulty":"facil","concept":"Declaracao de variaveis"},
  {"kind":"dia_a_dia","question":"Seu codigo faz 3 chamadas fetch independentes em sequencia com await e a tela demora muito. Qual a melhor correcao?","options":["Trocar fetch por XMLHttpRequest","Usar Promise.all para rodar as tres em paralelo","Aumentar o timeout do servidor","Colocar as chamadas dentro de um setTimeout"],"correct_index":1,"explanation":"Chamadas independentes devem rodar em paralelo com Promise.all, reduzindo o tempo total ao da requisicao mais lenta.","difficulty":"media","concept":"Assincronismo"},
  {"kind":"multipla_escolha","question":"O que a funcao map retorna?","options":["O array original modificado","Um novo array com os resultados da funcao","Apenas o primeiro elemento","Um booleano"],"correct_index":1,"explanation":"map cria um novo array do mesmo tamanho, aplicando a funcao a cada item. Nao altera o array original.","difficulty":"facil","concept":"Metodos de array"},
  {"kind":"escrita","question":"Escreva uma funcao que recebe um array de numeros e retorna a soma apenas dos pares.","answer_format":"codigo","code_language":"javascript","expected_answer":"function somaPares(nums) {\n  return nums.filter(n => n % 2 === 0).reduce((a, b) => a + b, 0);\n}","rubric":["Filtra os numeros pares","Soma os valores filtrados","Retorna 0 para array vazio"],"explanation":"filter separa os pares e reduce acumula a soma. O valor inicial 0 evita erro em arrays vazios.","difficulty":"media","concept":"Array e funcoes de ordem superior"}
 ]$json$::jsonb),
('Python para iniciantes', 'python-para-iniciantes', 'Python', 'Fundamentos',
 $json$[
  {"kind":"multipla_escolha","question":"Qual estrutura em Python nao permite itens duplicados?","options":["list","tuple","set","dict (nas chaves e valores)"],"correct_index":2,"explanation":"set armazena apenas valores unicos e nao mantem ordem garantida de insercao logica.","difficulty":"facil","concept":"Estruturas de dados"},
  {"kind":"multipla_escolha","question":"O que list comprehension faz?","options":["Compacta a lista em memoria","Cria uma nova lista a partir de um iteravel em uma linha","Ordena a lista","Converte lista em dicionario"],"correct_index":1,"explanation":"List comprehension e uma sintaxe concisa para construir listas, por exemplo [x*2 for x in nums if x > 0].","difficulty":"facil","concept":"Sintaxe"},
  {"kind":"dia_a_dia","question":"Seu script quebra com KeyError ao ler um dicionario vindo de uma API. Qual a forma mais segura de ler a chave?","options":["dados[\"campo\"]","dados.get(\"campo\", padrao)","try sem except","list(dados)[0]"],"correct_index":1,"explanation":"O metodo get devolve um valor padrao quando a chave nao existe, evitando KeyError em respostas variaveis de API.","difficulty":"media","concept":"Dicionarios"},
  {"kind":"escrita","question":"Escreva uma funcao que conta quantas vezes cada palavra aparece em uma frase.","answer_format":"codigo","code_language":"python","expected_answer":"def contar(frase):\n    contagem = {}\n    for palavra in frase.lower().split():\n        contagem[palavra] = contagem.get(palavra, 0) + 1\n    return contagem","rubric":["Normaliza para minusculas","Separa por espacos","Acumula contagem em dicionario"],"explanation":"Usar get com valor padrao 0 evita checar existencia da chave. collections.Counter tambem resolve.","difficulty":"media","concept":"Dicionarios e strings"},
  {"kind":"multipla_escolha","question":"Para que serve o bloco with ao abrir arquivos?","options":["Deixa a leitura mais rapida","Fecha o arquivo automaticamente ao final","Converte o arquivo em lista","Cria o arquivo se nao existir"],"correct_index":1,"explanation":"O context manager garante o fechamento do arquivo mesmo se ocorrer uma excecao no meio do bloco.","difficulty":"facil","concept":"Arquivos"}
 ]$json$::jsonb),
('Git no dia a dia', 'git-no-dia-a-dia', 'Git', 'Versionamento',
 $json$[
  {"kind":"multipla_escolha","question":"O que git stash faz?","options":["Apaga alteracoes locais","Guarda alteracoes nao commitadas temporariamente","Cria um novo branch","Envia commits para o remoto"],"correct_index":1,"explanation":"git stash guarda as mudancas do diretorio de trabalho em uma pilha, deixando a arvore limpa. Recupere com git stash pop.","difficulty":"facil","concept":"Comandos basicos"},
  {"kind":"dia_a_dia","question":"Voce commitou na main por engano e ainda nao deu push. Qual comando desfaz o commit mantendo as alteracoes?","options":["git reset --hard HEAD~1","git reset --soft HEAD~1","git revert HEAD","git clean -fd"],"correct_index":1,"explanation":"O reset --soft remove o commit mas mantem as alteracoes preparadas. O --hard descartaria tudo.","difficulty":"media","concept":"Reset e revert"},
  {"kind":"multipla_escolha","question":"Qual a diferenca entre git fetch e git pull?","options":["Sao identicos","fetch baixa e nao integra, pull baixa e faz merge","pull so funciona em branches novos","fetch envia commits"],"correct_index":1,"explanation":"fetch atualiza as referencias remotas sem tocar no seu branch. pull e fetch + merge (ou rebase).","difficulty":"facil","concept":"Sincronizacao"},
  {"kind":"dia_a_dia","question":"Voce precisa trazer apenas um commit especifico de outro branch. Qual comando usar?","options":["git merge","git cherry-pick <hash>","git rebase -i","git checkout <hash>"],"correct_index":1,"explanation":"cherry-pick aplica um commit isolado no branch atual, util para hotfixes.","difficulty":"media","concept":"Cherry-pick"},
  {"kind":"escrita","question":"Descreva os comandos para criar um branch de feature, commitar e abrir para revisao no remoto.","answer_format":"texto","expected_answer":"git checkout -b feature/minha-feature; git add .; git commit -m \"feat: descricao\"; git push -u origin feature/minha-feature e entao abrir o Pull Request.","rubric":["Cria o branch a partir da main atualizada","Adiciona e commita as alteracoes","Faz push com -u e abre PR"],"explanation":"O fluxo padrao isola a feature em um branch proprio e usa PR para revisao antes do merge.","difficulty":"facil","concept":"Fluxo de trabalho"}
 ]$json$::jsonb)
ON CONFLICT (slug) DO NOTHING;