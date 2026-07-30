// Escopo técnico verificável da análise de segurança do Raio-X.
// Fonte única de verdade para /metodologia e para os cards de escopo em /analisar.

export type DetectionKind = "heuristica" | "ia" | "hibrido";

export interface SecurityCategory {
  id: string;
  title: string;
  /** Como o item é detectado: padrão estático determinístico, modelo de linguagem ou ambos. */
  kind: DetectionKind;
  /** O que exatamente é procurado — critério verificável, não promessa vaga. */
  criteria: string[];
  /** O que essa categoria comprovadamente NÃO cobre. */
  notCovered: string;
  /** Risco típico de falso positivo. */
  falsePositive: "baixo" | "medio" | "alto";
  /** Nível de confiança do achado quando a categoria dispara. */
  confidence: "alta" | "media" | "baixa";
  /** Referências públicas usadas como base do critério (CWE / OWASP). */
  references: string[];
  /** Verificações determinísticas (regex/AST) executadas antes do modelo, sem IA. */
  deterministic: string[];

}

export const DETECTION_LABEL: Record<DetectionKind, string> = {
  heuristica: "Heurística estática",
  ia: "Modelo de linguagem",
  hibrido: "Híbrido (estática + IA)",
};

export const AI_MODEL = {
  provider: "Lovable AI Gateway",
  model: "google/gemini-3.1-flash-lite",
  temperature: 0.3,
  output: "JSON estruturado com schema fixo (severidade, título, descrição, linha)",
  contextLimit: "60.000 caracteres de código por análise (arquivos maiores são truncados)",
};

export const SECURITY_CATEGORIES: SecurityCategory[] = [
  {
    id: "segredos",
    title: "Chaves e segredos expostos",
    kind: "hibrido",
    criteria: [
      "Strings com formato de chave conhecida (sk_, pk_, ghp_, AKIA, AIza, eyJ… JWT, service_role).",
      "Credenciais atribuídas literalmente a variáveis (password, secret, token, apiKey).",
      "Segredos de servidor referenciados em código de cliente (prefixos VITE_/NEXT_PUBLIC_ em valores sensíveis).",
      "URLs de conexão com usuário e senha embutidos (postgres://user:pass@…).",
    ],
    notCovered:
      "Não varremos o histórico do Git nem arquivos fora do que você enviou; segredos já commitados no passado não são detectados.",
    falsePositive: "baixo",
    confidence: "alta",
    references: [
      "CWE-798: Use of Hard-coded Credentials",
      "CWE-540: Inclusion of Sensitive Information in Source Code",
      "OWASP Top 10 2021 A07: Identification and Authentication Failures",
      "OWASP ASVS 4.0 V6.4: Secret Management",
    ],
    deterministic: [
      "Regex de prefixos conhecidos: sk_live_, sk_test_, pk_live_, ghp_, gho_, AKIA, AIza, xoxb-, eyJ (JWT).",
      "Regex de atribuição literal: (password|secret|token|api[_-]?key)\\s*[:=]\\s*[\"'].",
      "Regex de URL com credencial: (postgres|mysql|mongodb)://[^:]+:[^@]+@.",
      "Casamento de nome de variável pública (VITE_/NEXT_PUBLIC_) com valor de formato secreto.",
    ],

  },
  {
    id: "cors",
    title: "CORS e exposição de endpoints",
    kind: "hibrido",
    criteria: [
      "Access-Control-Allow-Origin: * combinado com credenciais ou métodos de escrita.",
      "Endpoints públicos sem verificação de token/sessão antes de operações sensíveis.",
      "Webhooks sem validação de assinatura antes de processar o payload.",
    ],
    notCovered:
      "Não testamos a resposta real do servidor: se a configuração de CORS vier de um proxy, CDN ou middleware que não está no código enviado, ela não é avaliada.",
    falsePositive: "medio",
    confidence: "media",
    references: [
      "CWE-942: Permissive Cross-domain Policy with Untrusted Domains",
      "CWE-306: Missing Authentication for Critical Function",
      "CWE-347: Improper Verification of Cryptographic Signature",
      "OWASP Top 10 2021 A05: Security Misconfiguration",
    ],
    deterministic: [
      'Regex de Access-Control-Allow-Origin: "*" e origin: "*" no mesmo bloco de credentials: true.',
      "Handler de webhook sem chamada de HMAC/createHmac/verify antes de processar o corpo.",
      "Rota de escrita (POST/PUT/DELETE) sem middleware de auth declarado no mesmo arquivo.",
    ],

  },
  {
    id: "injecao",
    title: "Injeção (SQL, comando, XSS)",
    kind: "hibrido",
    criteria: [
      "Concatenação de entrada do usuário em SQL sem parâmetros vinculados.",
      "Interpolação em exec/eval/spawn/shell a partir de dados externos.",
      "dangerouslySetInnerHTML, innerHTML ou v-html com conteúdo não sanitizado.",
      "Redirecionamentos e templates montados com valores vindos de query/params.",
    ],
    notCovered:
      "Sem execução: não confirmamos exploração real (nenhum payload é disparado) e não rastreamos o dado através de várias camadas fora dos arquivos enviados.",
    falsePositive: "medio",
    confidence: "alta",
    references: [
      "CWE-89: SQL Injection",
      "CWE-78: OS Command Injection",
      "CWE-79: Cross-site Scripting",
      "OWASP Top 10 2021 A03: Injection",
    ],
    deterministic: [
      "Concatenação/template literal com variável dentro de string que contém SELECT, INSERT, UPDATE ou DELETE.",
      "exec / execSync / spawn / eval / os.system / subprocess com interpolação.",
      "dangerouslySetInnerHTML, innerHTML, v-html e document.write recebendo variável.",
    ],

  },
  {
    id: "authz",
    title: "Autenticação e autorização",
    kind: "ia",
    criteria: [
      "Checagem de papel/permissão feita apenas no cliente.",
      "Papel do usuário lido de dados manipuláveis (localStorage, props, JWT não verificado).",
      "Rotas ou funções de servidor sem verificação de sessão antes de ler/escrever dados de outro usuário.",
    ],
    notCovered:
      "Não temos acesso ao seu banco: políticas de linha (RLS), regras do provedor de auth e permissões de infraestrutura não são verificadas.",
    falsePositive: "alto",
    confidence: "baixa",
    references: [
      "CWE-862: Missing Authorization",
      "CWE-639: Authorization Bypass Through User-Controlled Key",
      "CWE-602: Client-Side Enforcement of Server-Side Security",
      "OWASP Top 10 2021 A01: Broken Access Control",
    ],
    deterministic: [
      "Rota/handler de escrita sem nenhuma chamada de sessão/usuário no mesmo arquivo.",
      "Leitura de papel a partir de localStorage/sessionStorage/props.",
      "Decodificação de JWT sem verificação de assinatura (jwt.decode em vez de jwt.verify).",
    ],

  },
  {
    id: "validacao",
    title: "Validação de entrada e limites",
    kind: "ia",
    criteria: [
      "Payloads consumidos sem schema (tamanho, tipo, faixa de valores).",
      "Uploads sem restrição de extensão/tamanho.",
      "Ausência de tratamento de erro em caminhos que recebem dados externos.",
    ],
    notCovered: "Não avaliamos rate limiting real, WAF, nem proteção de infraestrutura.",
    falsePositive: "medio",
    confidence: "media",
    references: [
      "CWE-20: Improper Input Validation",
      "CWE-434: Unrestricted Upload of File with Dangerous Type",
      "OWASP Top 10 2021 A04: Insecure Design",
      "OWASP ASVS 4.0 V5: Validation, Sanitization and Encoding",
    ],
    deterministic: [
      "Leitura de req.body / request.json() sem passar por schema conhecido (zod, yup, pydantic, joi, class-validator).",
      "Handler de upload sem checagem de extensão, mimetype ou tamanho no mesmo arquivo.",
    ],

  },
  {
    id: "vazamento",
    title: "Vazamento de informação",
    kind: "hibrido",
    criteria: [
      "console.log / print de tokens, senhas, payloads de usuário ou stack traces.",
      "Mensagens de erro devolvendo detalhes internos (schema, caminho de arquivo, query).",
    ],
    notCovered: "Logs de produção e configuração do servidor de logs não são analisados.",
    falsePositive: "baixo",
    confidence: "alta",
    references: [
      "CWE-532: Insertion of Sensitive Information into Log File",
      "CWE-209: Generation of Error Message Containing Sensitive Information",
      "OWASP Top 10 2021 A09: Security Logging and Monitoring Failures",
    ],
    deterministic: [
      "Regex de console.log/print/logger com identificadores sensíveis (token, password, secret, user).",
      "Retorno direto de err.message / err.stack / traceback em resposta HTTP.",
    ],

  },
  {
    id: "qualidade",
    title: "Bugs, loops e imports mortos",
    kind: "hibrido",
    criteria: [
      "Dependências de useEffect/observadores que causam loop de renderização ou requisições em cascata.",
      "Imports e variáveis declarados e nunca usados.",
      "Promises sem await, erros engolidos, condições sempre verdadeiras/falsas.",
      "Consultas dentro de laços (padrão N+1).",
    ],
    notCovered: "Não medimos performance real nem executamos testes; são indícios de leitura estática.",
    falsePositive: "medio",
    confidence: "media",
    references: [
      "CWE-1050: Excessive Platform Resource Consumption within a Loop",
      "CWE-561: Dead Code",
      "CWE-703: Improper Check or Handling of Exceptional Conditions",
    ],
    deterministic: [
      "AST leve: useEffect sem array de dependências ou com dependência que o próprio efeito altera.",
      "Imports declarados e nunca referenciados no arquivo (contagem de identificadores).",
      "Chamada assíncrona sem await/then dentro de bloco síncrono.",
      "Chamada de query/fetch dentro de for/while/map (indício de N+1).",
    ],

  },
];

export const OUT_OF_SCOPE: string[] = [
  "Teste dinâmico (DAST), fuzzing ou pentest — nada é executado nem atacado.",
  "Análise de dependências e CVEs de pacotes (não consultamos bases de vulnerabilidade).",
  "Configuração de infraestrutura, DNS, TLS, contêineres e variáveis do ambiente de produção.",
  "Políticas de banco de dados (RLS/grants) e regras do provedor de autenticação.",
  "Código minificado, ofuscado ou binário; conteúdo além do limite de caracteres da análise.",
  "Conformidade regulatória (LGPD, PCI, SOC 2, ISO) — não emitimos laudo nem certificação.",
];

export const FALSE_POSITIVE_POLICY: Array<{ title: string; body: string }> = [
  {
    title: "Toda descoberta é um indício, não um veredito",
    body:
      "Cada item traz severidade (alta/média/baixa), a linha apontada e a justificativa. Nada é aplicado automaticamente ao seu código: as correções só entram no workspace quando você clica em aplicar.",
  },
  {
    title: "Por que ocorrem",
    body:
      "A leitura é feita sobre o texto enviado. Se a proteção existe fora do arquivo (middleware, gateway, política de banco, sanitização em outra camada), o modelo pode sinalizar como risco algo que já está tratado.",
  },
  {
    title: "Como reduzir",
    body:
      "Envie o projeto em .zip em vez de um trecho isolado, mantenha os arquivos de configuração relevantes e informe o nome do arquivo — mais contexto reduz alarme falso, principalmente em autenticação e CORS.",
  },
  {
    title: "Não publicamos taxa de acurácia",
    body:
      "Não medimos taxa de falsos positivos em benchmark auditado, então não afirmamos nenhum número. Preferimos declarar a limitação a exibir uma métrica que você não pode conferir.",
  },
];

export interface AuditCase {
  id: string;
  stack: string;
  language: string;
  filename: string;
  code: string;
  findings: Array<{
    severity: "alta" | "media" | "baixa";
    category: string;
    line: number;
    title: string;
    why: string;
    fix: string;
  }>;
  /** O que a análise deliberadamente NÃO acha neste mesmo arquivo. */
  misses: string[];
}

export const AUDIT_CASES: AuditCase[] = [
  {
    id: "node",
    stack: "Node.js + Express",
    language: "javascript",
    filename: "server.js",
    code: `const express = require("express");
const cors = require("cors");
const db = require("./db");
const app = express();

const STRIPE_KEY = "sk_live_51NxAbCdEfGhIjKlMnOpQrStU";

app.use(cors({ origin: "*", credentials: true }));

app.get("/users", async (req, res) => {
  const rows = await db.query(
    "SELECT * FROM users WHERE name LIKE '%" + req.query.q + "%'"
  );
  res.json(rows);
});

app.post("/admin/delete", async (req, res) => {
  await db.query("DELETE FROM users WHERE id = $1", [req.body.id]);
  res.json({ ok: true });
});

app.listen(3000);`,
    findings: [
      {
        severity: "alta",
        category: "Chaves e segredos expostos",
        line: 6,
        title: "Chave secreta do Stripe no código-fonte",
        why: "String com prefixo sk_live_ atribuída a uma constante — padrão determinístico de chave privada em produção.",
        fix: "Mover para variável de ambiente (process.env.STRIPE_KEY) e revogar/rotacionar a chave exposta.",
      },
      {
        severity: "alta",
        category: "Injeção (SQL)",
        line: 11,
        title: "SQL montado por concatenação com req.query",
        why: "Entrada do usuário concatenada direto na string da query, sem parâmetro vinculado.",
        fix: "Usar consulta parametrizada: db.query(\"SELECT * FROM users WHERE name LIKE $1\", ['%' + q + '%']).",
      },
      {
        severity: "alta",
        category: "CORS e endpoints",
        line: 8,
        title: "CORS liberado para qualquer origem com credenciais",
        why: "origin: \"*\" combinado com credentials: true permite que qualquer site envie requisições autenticadas.",
        fix: "Definir uma lista explícita de origens confiáveis.",
      },
      {
        severity: "alta",
        category: "Autenticação e autorização",
        line: 18,
        title: "Rota /admin/delete sem verificação de permissão",
        why: "Operação destrutiva exposta sem middleware de sessão ou checagem de papel.",
        fix: "Exigir sessão válida e papel de administrador validado no servidor antes de executar.",
      },
    ],
    misses: [
      "Não sabemos se existe um proxy na frente reescrevendo o CORS — se existir, o item 3 vira falso positivo.",
      "Não verificamos versões vulneráveis de express/cors: análise de dependências está fora do escopo.",
    ],
  },
  {
    id: "python",
    stack: "Python + Flask",
    language: "python",
    filename: "app.py",
    code: `import os, subprocess
from flask import Flask, request, render_template_string

app = Flask(__name__)
app.config["SECRET_KEY"] = "dev-secret-123"

@app.route("/ping")
def ping():
    host = request.args.get("host")
    out = subprocess.check_output("ping -c 1 " + host, shell=True)
    return out

@app.route("/hello")
def hello():
    name = request.args.get("name", "")
    return render_template_string("<h1>Ola " + name + "</h1>")

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0")`,
    findings: [
      {
        severity: "alta",
        category: "Injeção (comando)",
        line: 10,
        title: "Execução de shell com entrada do usuário",
        why: "Parâmetro host concatenado em subprocess com shell=True permite encadear comandos (; rm -rf …).",
        fix: "Usar lista de argumentos sem shell: subprocess.check_output([\"ping\", \"-c\", \"1\", host]) e validar o host.",
      },
      {
        severity: "alta",
        category: "Injeção (SSTI/XSS)",
        line: 16,
        title: "render_template_string com dado do usuário",
        why: "Template montado por concatenação permite injeção de template no servidor e XSS refletido.",
        fix: "Usar template estático com parâmetro: render_template(\"hello.html\", name=name).",
      },
      {
        severity: "media",
        category: "Chaves e segredos / Vazamento",
        line: 5,
        title: "SECRET_KEY fixa e debug=True exposto na rede",
        why: "Chave de sessão previsível em código e o debugger do Flask acessível em 0.0.0.0 revelam stack trace e console.",
        fix: "Carregar SECRET_KEY do ambiente e desligar debug fora do desenvolvimento.",
      },
    ],
    misses: [
      "Não avaliamos como o app é servido em produção (gunicorn, container, firewall).",
      "Se o deploy já força debug=False por variável de ambiente, o terceiro item é falso positivo.",
    ],
  },
  {
    id: "react",
    stack: "React + TypeScript (frontend)",
    language: "typescript",
    filename: "Dashboard.tsx",
    code: `const API_KEY = import.meta.env.VITE_ADMIN_SERVICE_KEY;

export function Dashboard({ user }: { user: User }) {
  const [rows, setRows] = useState<Row[]>([]);
  const isAdmin = localStorage.getItem("role") === "admin";

  useEffect(() => {
    fetch("/api/rows", { headers: { Authorization: API_KEY } })
      .then((r) => r.json())
      .then(setRows);
    console.log("session", user.token);
  }, [rows]);

  return (
    <div dangerouslySetInnerHTML={{ __html: user.bio }} />
  );
}`,
    findings: [
      {
        severity: "alta",
        category: "Chaves e segredos expostos",
        line: 1,
        title: "Chave de serviço administrativa no bundle do cliente",
        why: "Variável com prefixo VITE_ é embutida no JavaScript enviado ao navegador — qualquer visitante pode lê-la.",
        fix: "Mover a chamada para o servidor e nunca expor chaves de serviço com prefixo público.",
      },
      {
        severity: "alta",
        category: "Autenticação e autorização",
        line: 5,
        title: "Papel de administrador lido do localStorage",
        why: "Valor totalmente controlado pelo usuário; basta editar o storage para virar admin no cliente.",
        fix: "Validar o papel no servidor a cada operação sensível; o cliente só decide o que exibir.",
      },
      {
        severity: "alta",
        category: "Injeção (XSS)",
        line: 15,
        title: "dangerouslySetInnerHTML com conteúdo do usuário",
        why: "Campo bio renderizado como HTML bruto permite script injetado por outro usuário.",
        fix: "Renderizar como texto ou sanitizar com DOMPurify antes de injetar.",
      },
      {
        severity: "media",
        category: "Bugs e loops",
        line: 12,
        title: "useEffect com [rows] refazendo o fetch em loop",
        why: "O efeito atualiza rows e depende de rows — cada resposta dispara nova requisição.",
        fix: "Usar array de dependências vazio ou uma chave estável.",
      },
      {
        severity: "media",
        category: "Vazamento de informação",
        line: 11,
        title: "Token de sessão impresso no console",
        why: "console.log do token deixa a credencial visível em qualquer máquina com o DevTools aberto.",
        fix: "Remover o log ou registrar apenas identificadores não sensíveis.",
      },
    ],
    misses: [
      "Não conferimos se /api/rows aplica autorização no servidor — esse arquivo não foi enviado.",
      "Não sabemos se user.bio já vem sanitizado pelo backend; se vier, o item de XSS é falso positivo.",
    ],
  },
  {
    id: "php",
    stack: "PHP (sem framework)",
    language: "php",
    filename: "login.php",
    code: `<?php
$conn = mysqli_connect("localhost", "root", "senha123", "loja");

$user = $_POST["user"];
$pass = $_POST["pass"];

$sql = "SELECT * FROM users WHERE user='$user' AND pass='$pass'";
$res = mysqli_query($conn, $sql);

if (mysqli_num_rows($res) > 0) {
    setcookie("logado", $user, time() + 3600);
    header("Location: " . $_GET["next"]);
} else {
    echo "Erro: " . mysqli_error($conn);
}`,
    findings: [
      {
        severity: "alta",
        category: "Injeção (SQL)",
        line: 7,
        title: "Login vulnerável a SQL injection",
        why: "Usuário e senha interpolados na query permitem autenticação com ' OR '1'='1.",
        fix: "Usar prepared statements com mysqli_prepare/bind_param.",
      },
      {
        severity: "alta",
        category: "Chaves e segredos expostos",
        line: 2,
        title: "Credenciais do banco no código",
        why: "Usuário root e senha literais na conexão.",
        fix: "Carregar de variáveis de ambiente e criar um usuário com privilégio mínimo.",
      },
      {
        severity: "alta",
        category: "Autenticação e autorização",
        line: 11,
        title: "Sessão baseada em cookie não assinado",
        why: "O cookie \"logado\" guarda o nome do usuário em texto puro e pode ser forjado pelo navegador.",
        fix: "Usar sessão do servidor (session_start) ou token assinado, com HttpOnly e Secure.",
      },
      {
        severity: "media",
        category: "Vazamento de informação",
        line: 14,
        title: "Erro do banco devolvido ao usuário",
        why: "mysqli_error revela estrutura interna e ajuda na exploração.",
        fix: "Registrar no log do servidor e devolver mensagem genérica.",
      },
      {
        severity: "media",
        category: "Validação de entrada",
        line: 12,
        title: "Redirecionamento aberto via $_GET[\"next\"]",
        why: "Destino controlado pelo usuário permite phishing a partir do seu domínio.",
        fix: "Aceitar apenas caminhos internos de uma lista permitida.",
      },
    ],
    misses: [
      "Não verificamos hash de senha no cadastro — o arquivo de registro não foi enviado.",
      "Configuração do servidor (HTTPS, headers) está fora do escopo.",
    ],
  },
];

export const SEVERITY_RULES: Array<{ level: "alta" | "media" | "baixa"; when: string }> = [
  {
    level: "alta",
    when: "Exploração direta com impacto em dados ou contas: segredo válido exposto, injeção com entrada não tratada, endpoint sensível sem autorização.",
  },
  {
    level: "media",
    when: "Depende de condição ou contexto adicional: validação ausente, vazamento em log, configuração permissiva sem credencial associada.",
  },
  {
    level: "baixa",
    when: "Boa prática ou endurecimento: mensagem de erro genérica, remoção de código morto, tipagem e tratamento defensivo.",
  },
];

/** Cobertura por linguagem: o que as verificações determinísticas realmente reconhecem. */
export const LANGUAGE_COVERAGE: Array<{
  language: string;
  parsing: "AST leve + regex" | "Regex + heurística de sintaxe" | "Somente regex";
  categories: string;
  depth: "Completa" | "Parcial" | "Básica";
}> = [
  { language: "JavaScript / TypeScript (Node, React, Next.js, Vue)", parsing: "AST leve + regex", categories: "7 de 7", depth: "Completa" },
  { language: "Python (Django, Flask, FastAPI)", parsing: "Regex + heurística de sintaxe", categories: "7 de 7", depth: "Completa" },
  { language: "PHP (Laravel, código legado)", parsing: "Regex + heurística de sintaxe", categories: "6 de 7 (sem loops de render)", depth: "Parcial" },
  { language: "Go", parsing: "Regex + heurística de sintaxe", categories: "6 de 7", depth: "Parcial" },
  { language: "Java / Kotlin (Spring)", parsing: "Regex + heurística de sintaxe", categories: "6 de 7", depth: "Parcial" },
  { language: "Ruby (Rails)", parsing: "Somente regex", categories: "5 de 7", depth: "Básica" },
  { language: "C# (.NET)", parsing: "Somente regex", categories: "5 de 7", depth: "Básica" },
  { language: "SQL e migrações", parsing: "Somente regex", categories: "Injeção, segredos, autorização", depth: "Parcial" },
  { language: "YAML / Dockerfile / .conf", parsing: "Somente regex", categories: "Segredos, configuração, CORS", depth: "Parcial" },
];

/** Como interpretar o nível de confiança exibido em cada categoria. */
export const CONFIDENCE_SCALE: Array<{ level: "alta" | "media" | "baixa"; meaning: string }> = [
  {
    level: "alta",
    meaning:
      "O padrão é determinístico e quase sempre indica o problema real (ex.: chave sk_live_ literal). Trate como verdadeiro até provar o contrário.",
  },
  {
    level: "media",
    meaning:
      "O padrão é reconhecido, mas depende de contexto fora do arquivo (proxy, middleware, sanitização em outra camada). Confira antes de agir.",
  },
  {
    level: "baixa",
    meaning:
      "Depende de interpretação do modelo sobre a intenção do código (ex.: quem deveria poder chamar esta rota). Use como pergunta a investigar, não como veredito.",
  },
];

/** Declaração explícita sobre padrões e ferramentas — o que é e o que não é. */
export const STANDARDS_STATEMENT: Array<{ title: string; body: string }> = [
  {
    title: "Classificação: SAST assistido por IA",
    body:
      "A análise combina verificações estáticas determinísticas (regex e AST leve, executadas no navegador antes de qualquer chamada de IA) com revisão heurística de um modelo de linguagem. Não é DAST, não é pentest e não substitui uma ferramenta certificada como Semgrep, CodeQL, SonarQube ou Snyk.",
  },
  {
    title: "Referências usadas",
    body:
      "Os critérios de cada categoria são mapeados para CWE (Common Weakness Enumeration, MITRE) e OWASP Top 10 2021 / ASVS 4.0. As referências são a base do critério, não um selo de conformidade: não somos certificados por nenhuma dessas organizações.",
  },
  {
    title: "Ferramentas de terceiros",
    body:
      "Nenhuma ferramenta externa de scanning é executada. Não consultamos bases de CVE, não rodamos linters do seu projeto e não usamos os resultados de scanners comerciais.",
  },
  {
    title: "Taxa de falso positivo",
    body:
      "Não publicamos um número porque não medimos em benchmark auditado (OWASP Benchmark, Juliet ou equivalente). Em vez de uma métrica não verificável, cada categoria declara seu risco típico de falso positivo e seu nível de confiança.",
  },
];
