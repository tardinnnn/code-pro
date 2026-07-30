/**
 * Casos reproduzíveis por stack.
 *
 * Cada caso traz: os arquivos de ENTRADA completos (você pode copiar, zipar e
 * reenviar no Raio-X para obter o mesmo tipo de resultado), os achados
 * verificáveis com arquivo/linha e severidade, e a SAÍDA completa em markdown —
 * exatamente no formato que a plataforma devolve.
 */

export type Severity = "crítico" | "alto" | "médio" | "baixo";

export interface StackFile {
  filename: string;
  language: string;
  code: string;
}

export interface Finding {
  id: string;
  severity: Severity;
  category: string;
  location: string;
  title: string;
  evidence: string;
  fix: string;
}

export interface StackExample {
  id: string;
  label: string;
  stack: string;
  /** Áreas cobertas por este caso (backend, auth, banco, testes, build...). */
  areas: string[];
  summary: string;
  /** Como reproduzir o mesmo resultado na sua conta. */
  reproduce: string[];
  files: StackFile[];
  findings: Finding[];
  output: string;
  meta: { label: string; value: string }[];
}

export const STACK_EXAMPLES: StackExample[] = [
  /* ------------------------------------------------------------------ */
  {
    id: "node-auth-sql",
    label: "Node.js + Express + PostgreSQL",
    stack: "Node 20 · Express 4 · pg 8 · JWT",
    areas: ["Backend", "Autenticação", "Banco de dados", "Segurança"],
    summary:
      "API de login com consulta SQL concatenada, JWT sem expiração e segredo com fallback fixo. Caso clássico de protótipo gerado por IA que sobe para produção.",
    reproduce: [
      "Crie uma pasta com os três arquivos abaixo, mantendo os mesmos caminhos.",
      "Compacte em .zip (o Raio-X ignora node_modules, dist e .env automaticamente).",
      "Envie em Analisar com profundidade Profunda.",
    ],
    files: [
      {
        filename: "src/routes/auth.js",
        language: "javascript",
        code: `const express = require("express");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");

const router = express.Router();

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const result = await pool.query(
    "SELECT * FROM users WHERE email = '" + email + "' AND password = '" + password + "'"
  );

  if (result.rows.length === 0) return res.status(401).json({ error: "invalid" });

  const user = result.rows[0];
  const token = jwt.sign(user, process.env.JWT_SECRET || "dev-secret");

  res.json({ token, user });
});

module.exports = router;`,
      },
      {
        filename: "src/db.js",
        language: "javascript",
        code: `const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false,
});

module.exports = { pool };`,
      },
      {
        filename: "package.json",
        language: "json",
        code: `{
  "name": "api",
  "dependencies": {
    "express": "^4.18.2",
    "jsonwebtoken": "^8.5.1",
    "pg": "^8.11.0"
  }
}`,
      },
    ],
    findings: [
      {
        id: "N1",
        severity: "crítico",
        category: "Injeção",
        location: "src/routes/auth.js:10",
        title: "SQL injection na rota de login",
        evidence: '`"... WHERE email = \'" + email + "\'"` concatena entrada do usuário direto na query.',
        fix: "Usar query parametrizada: `pool.query('SELECT ... WHERE email = $1', [email])`.",
      },
      {
        id: "N2",
        severity: "crítico",
        category: "Autenticação",
        location: "src/routes/auth.js:11",
        title: "Senha comparada em texto puro no banco",
        evidence: "A senha entra na cláusula SQL, o que implica armazenamento sem hash.",
        fix: "Armazenar `bcrypt.hash` e comparar com `bcrypt.compare` fora da query.",
      },
      {
        id: "N3",
        severity: "alto",
        category: "Segredos",
        location: "src/routes/auth.js:16",
        title: "Fallback de segredo fixo em JWT",
        evidence: '`process.env.JWT_SECRET || "dev-secret"` permite assinar tokens válidos se a variável faltar.',
        fix: "Falhar no boot quando `JWT_SECRET` não existir, sem valor padrão.",
      },
      {
        id: "N4",
        severity: "alto",
        category: "Vazamento de dados",
        location: "src/routes/auth.js:16-18",
        title: "Linha inteira do usuário vira payload do token e resposta",
        evidence: "`jwt.sign(user, ...)` e `res.json({ user })` expõem hash, flags internas e colunas sensíveis.",
        fix: "Selecionar colunas explicitamente e assinar apenas `{ sub, role }`.",
      },
      {
        id: "N5",
        severity: "médio",
        category: "Autenticação",
        location: "src/routes/auth.js:16",
        title: "Token sem expiração",
        evidence: "Nenhum `expiresIn` informado — o token vale para sempre.",
        fix: "`jwt.sign(payload, secret, { expiresIn: '15m' })` + refresh token rotacionado.",
      },
      {
        id: "N6",
        severity: "médio",
        category: "Dependências",
        location: "package.json:5",
        title: "jsonwebtoken 8.x desatualizado",
        evidence: "A linha 8 não força algoritmo na verificação; 9.x corrige o comportamento padrão.",
        fix: "Atualizar para `^9.0.2` e verificar com `{ algorithms: ['HS256'] }`.",
      },
      {
        id: "N7",
        severity: "baixo",
        category: "Configuração",
        location: "src/db.js:5",
        title: "`ssl: false` fixo",
        evidence: "Conexão sem TLS mesmo em produção.",
        fix: "Condicionar ao ambiente: `ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false`.",
      },
    ],
    output: `## Diagnóstico geral

A API sobe e o login funciona, mas a rota \`/login\` reúne **quatro falhas encadeadas** que, juntas, permitem autenticar como qualquer usuário sem conhecer a senha. Além disso, o token emitido **nunca expira** e carrega a linha inteira da tabela \`users\`.

## O que acontece

A consulta é montada por **concatenação de strings**. Uma senha como \`' OR '1'='1\` transforma a cláusula em uma condição sempre verdadeira e retorna o primeiro usuário da tabela — normalmente o administrador.

Como a senha aparece dentro do \`WHERE\`, ela está guardada em **texto puro**. Não existe hash, então um vazamento do banco entrega todas as credenciais.

O segredo do JWT tem **valor padrão** (\`dev-secret\`). Se a variável de ambiente não for definida no deploy, qualquer pessoa que conheça esse valor consegue **forjar tokens válidos**.

## Como resolver

Primeiro, parametrize a consulta e separe a verificação de senha:

\`\`\`javascript
const { rows } = await pool.query(
  "SELECT id, email, role, password_hash FROM users WHERE email = $1",
  [email]
);
const user = rows[0];
if (!user || !(await bcrypt.compare(password, user.password_hash))) {
  return res.status(401).json({ error: "invalid_credentials" });
}
\`\`\`

Depois, assine um payload mínimo com expiração e exija o segredo:

\`\`\`javascript
const secret = process.env.JWT_SECRET;
if (!secret) throw new Error("JWT_SECRET ausente");

const token = jwt.sign({ sub: user.id, role: user.role }, secret, {
  expiresIn: "15m",
  algorithm: "HS256",
});

res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
\`\`\`

## Banco de dados

A migração precisa acompanhar a correção: renomeie \`password\` para \`password_hash\`, force \`NOT NULL\` e crie índice único no e-mail.

\`\`\`sql
ALTER TABLE users RENAME COLUMN password TO password_hash;
ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL;
CREATE UNIQUE INDEX users_email_key ON users (lower(email));
\`\`\`

## O que não foi verificado

Não há execução do código nem acesso ao banco real: **não foi possível confirmar** se já existem senhas em texto puro gravadas, nem se há um proxy à frente aplicando rate limit. Ambos precisam de checagem manual.`,
    meta: [
      { label: "Arquivos enviados", value: "3 (1,4 KB)" },
      { label: "Achados", value: "7 (2 críticos)" },
      { label: "Profundidade", value: "Profunda" },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "python-django-orm",
    label: "Python + Django + ORM",
    stack: "Python 3.12 · Django 4.2 · DRF 3.14",
    areas: ["Backend", "Banco de dados", "Autorização", "Performance"],
    summary:
      "Viewset do DRF sem checagem de dono, com N+1 no serializer e `DEBUG` ligado por padrão nas settings.",
    reproduce: [
      "Salve os arquivos com os mesmos caminhos e zipe a pasta.",
      "Envie em Analisar; o motor reconhece `requirements.txt` e o layout Django.",
    ],
    files: [
      {
        filename: "orders/views.py",
        language: "python",
        code: `from rest_framework import viewsets
from .models import Order
from .serializers import OrderSerializer


class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all()
    serializer_class = OrderSerializer

    def get_queryset(self):
        status = self.request.query_params.get("status")
        qs = Order.objects.all()
        if status:
            qs = qs.extra(where=["status = '%s'" % status])
        return qs`,
      },
      {
        filename: "orders/serializers.py",
        language: "python",
        code: `from rest_framework import serializers
from .models import Order


class OrderSerializer(serializers.ModelSerializer):
    customer_email = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = "__all__"

    def get_customer_email(self, obj):
        return obj.customer.email`,
      },
      {
        filename: "config/settings.py",
        language: "python",
        code: `import os

SECRET_KEY = os.getenv("SECRET_KEY", "django-insecure-1234")
DEBUG = os.getenv("DEBUG", "True") == "True"
ALLOWED_HOSTS = ["*"]

REST_FRAMEWORK = {}`,
      },
      {
        filename: "requirements.txt",
        language: "text",
        code: `Django==4.2.7
djangorestframework==3.14.0
psycopg2-binary==2.9.9`,
      },
    ],
    findings: [
      {
        id: "P1",
        severity: "crítico",
        category: "Autorização",
        location: "orders/views.py:6-14",
        title: "Qualquer usuário lista e edita pedidos de todos",
        evidence: "`Order.objects.all()` sem filtro por `request.user` e `REST_FRAMEWORK = {}` sem classe de permissão padrão.",
        fix: "Filtrar por `customer=self.request.user` e definir `DEFAULT_PERMISSION_CLASSES = ['rest_framework.permissions.IsAuthenticated']`.",
      },
      {
        id: "P2",
        severity: "crítico",
        category: "Injeção",
        location: "orders/views.py:13",
        title: "SQL injection via `extra(where=...)`",
        evidence: "`\"status = '%s'\" % status` interpola o parâmetro da querystring no SQL bruto.",
        fix: "Usar `qs.filter(status=status)`; `extra()` está depreciado.",
      },
      {
        id: "P3",
        severity: "alto",
        category: "Vazamento de dados",
        location: "orders/serializers.py:9",
        title: "`fields = \"__all__\"` expõe colunas internas",
        evidence: "Campos como custo, margem e notas internas entram na resposta pública.",
        fix: "Listar explicitamente os campos permitidos.",
      },
      {
        id: "P4",
        severity: "alto",
        category: "Configuração",
        location: "config/settings.py:3-5",
        title: "Segredo padrão, DEBUG default True e hosts abertos",
        evidence: "`DEBUG` só desliga se a env for definida; erros expõem stacktrace e variáveis.",
        fix: "`DEBUG = os.getenv(\"DEBUG\") == \"1\"`, `SECRET_KEY` obrigatório e `ALLOWED_HOSTS` explícito.",
      },
      {
        id: "P5",
        severity: "médio",
        category: "Performance",
        location: "orders/serializers.py:14",
        title: "N+1 no acesso a `obj.customer.email`",
        evidence: "Cada pedido dispara uma consulta extra à tabela de clientes.",
        fix: "`Order.objects.select_related(\"customer\")` no queryset.",
      },
    ],
    output: `## Diagnóstico geral

O viewset expõe **todos os pedidos de todos os clientes** para qualquer requisição autenticada — e, como não há classe de permissão padrão, também para requisições **anônimas**. Há ainda uma injeção de SQL pelo filtro de status.

## O que acontece

O DRF só aplica permissões que você declara. Com \`REST_FRAMEWORK = {}\`, o padrão é \`AllowAny\`. Somado a \`Order.objects.all()\`, qualquer pessoa consegue \`GET /orders/\`, \`PATCH /orders/42/\` e \`DELETE /orders/42/\`.

O filtro usa \`extra(where=[...])\` com interpolação de string. Um parâmetro como \`x' OR '1'='1\` reescreve a cláusula inteira.

## Como resolver

Feche o acesso e substitua o \`extra\`:

\`\`\`python
class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = Order.objects.select_related("customer").filter(customer=self.request.user)
        status = self.request.query_params.get("status")
        return qs.filter(status=status) if status else qs
\`\`\`

E declare o padrão global em \`settings.py\`:

\`\`\`python
REST_FRAMEWORK = {
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework.authentication.SessionAuthentication"],
}
\`\`\`

## Banco e performance

\`select_related(\"customer\")\` elimina o N+1 do serializer: em uma página de 50 pedidos, cai de **51 consultas para 1**.

## O que não foi verificado

Não há execução de migrações nem inspeção do schema: **não foi possível confirmar** índices existentes em \`status\` e \`customer_id\`, nem se há middleware de rate limit no deploy.`,
    meta: [
      { label: "Arquivos enviados", value: "4 (1,1 KB)" },
      { label: "Achados", value: "5 (2 críticos)" },
      { label: "Profundidade", value: "Profunda" },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "go-service",
    label: "Go + net/http",
    stack: "Go 1.22 · database/sql · chi",
    areas: ["Backend", "Concorrência", "Segurança"],
    summary:
      "Serviço HTTP com CORS liberado, erro de banco devolvido cru ao cliente e mapa compartilhado sem mutex.",
    reproduce: [
      "Salve `main.go` e `go.mod` em uma pasta e zipe.",
      "Envie em Analisar — o motor lê `go.mod` para versão e módulos.",
    ],
    files: [
      {
        filename: "main.go",
        language: "go",
        code: `package main

import (
	"database/sql"
	"encoding/json"
	"net/http"
)

var cache = map[string]User{}

func handler(db *sql.DB) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Credentials", "true")

		id := r.URL.Query().Get("id")
		if u, ok := cache[id]; ok {
			json.NewEncoder(w).Encode(u)
			return
		}

		row := db.QueryRow("SELECT id, email FROM users WHERE id = " + id)

		var u User
		if err := row.Scan(&u.ID, &u.Email); err != nil {
			http.Error(w, err.Error(), 500)
			return
		}

		cache[id] = u
		json.NewEncoder(w).Encode(u)
	}
}`,
      },
      {
        filename: "go.mod",
        language: "text",
        code: `module example.com/api

go 1.22

require github.com/lib/pq v1.10.9`,
      },
    ],
    findings: [
      {
        id: "G1",
        severity: "crítico",
        category: "Concorrência",
        location: "main.go:9, 19, 29",
        title: "Mapa global lido e escrito por várias goroutines",
        evidence: "Cada requisição roda em uma goroutine; `cache[id] = u` sem lock causa panic de `concurrent map writes`.",
        fix: "Trocar por `sync.Map` ou proteger com `sync.RWMutex`.",
      },
      {
        id: "G2",
        severity: "crítico",
        category: "Injeção",
        location: "main.go:23",
        title: "Query concatenada com parâmetro da URL",
        evidence: '`"... WHERE id = " + id` aceita qualquer texto vindo do cliente.',
        fix: "`db.QueryRow(\"SELECT id, email FROM users WHERE id = $1\", id)`.",
      },
      {
        id: "G3",
        severity: "alto",
        category: "CORS",
        location: "main.go:13-14",
        title: "`Allow-Origin: *` combinado com `Allow-Credentials: true`",
        evidence: "Combinação inválida e perigosa: navegadores modernos bloqueiam, proxies antigos não.",
        fix: "Listar origens permitidas explicitamente.",
      },
      {
        id: "G4",
        severity: "médio",
        category: "Vazamento de dados",
        location: "main.go:27",
        title: "Erro do banco devolvido ao cliente",
        evidence: "`err.Error()` pode expor nome de tabela, coluna e host.",
        fix: "Logar o erro internamente e responder mensagem genérica.",
      },
    ],
    output: `## Diagnóstico geral

O serviço tem um **race condition garantido** sob carga e uma injeção de SQL na rota principal. O race não aparece em teste local com uma aba aberta — ele derruba o processo inteiro assim que houver duas requisições simultâneas para IDs diferentes.

## O que acontece

Em Go, cada requisição HTTP roda em sua própria goroutine. O mapa \`cache\` é global e recebe **escrita sem sincronização** na linha 29. O runtime detecta isso e mata o processo com \`fatal error: concurrent map writes\` — não é um panic recuperável.

O ID vem da querystring e é concatenado direto na consulta. Um valor como \`1 OR 1=1\` já muda o resultado.

## Como resolver

Proteja o cache e parametrize a consulta:

\`\`\`go
var (
	mu    sync.RWMutex
	cache = map[string]User{}
)

mu.RLock()
u, ok := cache[id]
mu.RUnlock()

row := db.QueryRow("SELECT id, email FROM users WHERE id = $1", id)

mu.Lock()
cache[id] = u
mu.Unlock()
\`\`\`

E feche o CORS:

\`\`\`go
if origin := r.Header.Get("Origin"); allowed[origin] {
	w.Header().Set("Access-Control-Allow-Origin", origin)
	w.Header().Set("Vary", "Origin")
	w.Header().Set("Access-Control-Allow-Credentials", "true")
}
\`\`\`

## O que não foi verificado

Sem executar \`go test -race\` no seu ambiente, **não foi possível confirmar** outros pontos de compartilhamento fora deste arquivo. Rode \`go vet ./...\` e \`go test -race ./...\` para complementar.`,
    meta: [
      { label: "Arquivos enviados", value: "2 (0,8 KB)" },
      { label: "Achados", value: "4 (2 críticos)" },
      { label: "Profundidade", value: "Profunda" },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "java-spring",
    label: "Java + Spring Boot",
    stack: "Java 21 · Spring Boot 3.2 · Spring Security · JPA",
    areas: ["Backend", "Autenticação", "Banco de dados"],
    summary:
      "Configuração de segurança que desabilita CSRF e libera todas as rotas, com repositório JPA usando query nativa concatenada.",
    reproduce: [
      "Recrie os três arquivos em `src/main/java/...` e zipe o projeto.",
      "O motor identifica `pom.xml` e a stack Spring automaticamente.",
    ],
    files: [
      {
        filename: "src/main/java/app/SecurityConfig.java",
        language: "java",
        code: `@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain chain(HttpSecurity http) throws Exception {
        http.csrf(csrf -> csrf.disable())
            .cors(cors -> cors.disable())
            .authorizeHttpRequests(a -> a.anyRequest().permitAll());
        return http.build();
    }

    @Bean
    PasswordEncoder encoder() {
        return NoOpPasswordEncoder.getInstance();
    }
}`,
      },
      {
        filename: "src/main/java/app/UserRepository.java",
        language: "java",
        code: `public interface UserRepository extends JpaRepository<User, Long> {

    @Query(value = "SELECT * FROM users WHERE email = '?1'", nativeQuery = true)
    User findByEmailRaw(String email);
}`,
      },
      {
        filename: "src/main/resources/application.properties",
        language: "text",
        code: `spring.datasource.url=jdbc:postgresql://localhost:5432/app
spring.datasource.username=postgres
spring.datasource.password=postgres
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
management.endpoints.web.exposure.include=*`,
      },
    ],
    findings: [
      {
        id: "J1",
        severity: "crítico",
        category: "Autorização",
        location: "SecurityConfig.java:8",
        title: "`anyRequest().permitAll()` remove toda autenticação",
        evidence: "Nenhuma rota exige login, inclusive endpoints administrativos.",
        fix: "`a.requestMatchers(\"/public/**\").permitAll().anyRequest().authenticated()`.",
      },
      {
        id: "J2",
        severity: "crítico",
        category: "Autenticação",
        location: "SecurityConfig.java:14",
        title: "`NoOpPasswordEncoder` armazena senha em texto puro",
        evidence: "A classe é depreciada e existe apenas para testes.",
        fix: "`return new BCryptPasswordEncoder(12);` e re-hash das senhas existentes.",
      },
      {
        id: "J3",
        severity: "alto",
        category: "Injeção",
        location: "UserRepository.java:3",
        title: "Query nativa com parâmetro entre aspas",
        evidence: "`'?1'` é tratado como literal em alguns drivers e quebra a parametrização.",
        fix: "Usar derived query `findByEmail(String email)` ou `= ?1` sem aspas.",
      },
      {
        id: "J4",
        severity: "alto",
        category: "Configuração",
        location: "application.properties:6",
        title: "Actuator totalmente exposto",
        evidence: "`exposure.include=*` publica `/actuator/env`, com variáveis de ambiente e credenciais.",
        fix: "Expor só `health,info` e proteger o restante.",
      },
      {
        id: "J5",
        severity: "médio",
        category: "Banco de dados",
        location: "application.properties:4",
        title: "`ddl-auto=update` em ambiente compartilhado",
        evidence: "O Hibernate altera o schema em tempo de boot, sem histórico nem rollback.",
        fix: "`validate` + migrações versionadas com Flyway ou Liquibase.",
      },
      {
        id: "J6",
        severity: "médio",
        category: "Segredos",
        location: "application.properties:2-3",
        title: "Credenciais do banco no repositório",
        evidence: "Usuário e senha em texto no arquivo versionado.",
        fix: "Ler de variáveis de ambiente: `${DB_USER}` / `${DB_PASSWORD}`.",
      },
    ],
    output: `## Diagnóstico geral

A configuração desliga **todas as camadas de proteção do Spring Security de uma vez**: sem CSRF, sem CORS, sem autenticação e com senhas em texto puro. Somado ao Actuator aberto, qualquer visitante consegue ler as variáveis de ambiente da aplicação.

## O que acontece

\`permitAll()\` em \`anyRequest()\` é aplicado depois de qualquer regra anterior e libera todo o resto. Como o \`PasswordEncoder\` é \`NoOp\`, a senha comparada é a mesma armazenada.

O endpoint \`/actuator/env\` devolve as propriedades resolvidas — inclusive \`spring.datasource.password\`. Isso transforma o vazamento de configuração em acesso direto ao banco.

## Como resolver

Reescreva a cadeia de filtros mantendo apenas o que é público:

\`\`\`java
http
  .csrf(Customizer.withDefaults())
  .cors(Customizer.withDefaults())
  .authorizeHttpRequests(a -> a
      .requestMatchers("/public/**", "/actuator/health").permitAll()
      .requestMatchers("/actuator/**").hasRole("ADMIN")
      .anyRequest().authenticated())
  .httpBasic(Customizer.withDefaults());
\`\`\`

E troque o encoder, planejando o re-hash no próximo login bem-sucedido:

\`\`\`java
@Bean
PasswordEncoder encoder() {
    return new BCryptPasswordEncoder(12);
}
\`\`\`

## Banco de dados

\`ddl-auto=update\` nunca remove nem renomeia colunas com segurança. Migre para \`validate\` e versione o schema:

\`\`\`properties
spring.jpa.hibernate.ddl-auto=validate
spring.flyway.enabled=true
management.endpoints.web.exposure.include=health,info
\`\`\`

## O que não foi verificado

Sem o \`pom.xml\` completo, **não foi possível confirmar** as versões de Spring Boot e do driver JDBC nem checar CVEs conhecidas dessas versões.`,
    meta: [
      { label: "Arquivos enviados", value: "3 (1,0 KB)" },
      { label: "Achados", value: "6 (2 críticos)" },
      { label: "Profundidade", value: "Profunda" },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "nextjs-fullstack",
    label: "Next.js full-stack (App Router)",
    stack: "Next.js 14 · React 18 · Prisma 5 · TypeScript 5",
    areas: ["Full-stack", "Autenticação", "Banco de dados", "Server Actions"],
    summary:
      "Projeto full-stack com server action sem verificação de sessão, chave de API exposta via `NEXT_PUBLIC_` e Prisma sem paginação.",
    reproduce: [
      "Recrie a árvore `app/` + `lib/` + `.env.example` e zipe.",
      "O motor detecta o App Router, mapeia rotas e liga o grafo de imports entre client e server.",
    ],
    files: [
      {
        filename: "app/admin/actions.ts",
        language: "typescript",
        code: `"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function deleteUser(formData: FormData) {
  const id = formData.get("id") as string;
  await prisma.user.delete({ where: { id } });
  revalidatePath("/admin");
}

export async function listUsers() {
  return prisma.user.findMany({ include: { orders: true, sessions: true } });
}`,
      },
      {
        filename: "app/admin/page.tsx",
        language: "tsx",
        code: `import { listUsers, deleteUser } from "./actions";

export default async function AdminPage() {
  const users = await listUsers();

  return (
    <table>
      <tbody>
        {users.map((u) => (
          <tr key={u.id}>
            <td>{u.email}</td>
            <td>
              <form action={deleteUser}>
                <input type="hidden" name="id" value={u.id} />
                <button>Excluir</button>
              </form>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}`,
      },
      {
        filename: "lib/stripe.ts",
        language: "typescript",
        code: `export const stripeKey = process.env.NEXT_PUBLIC_STRIPE_SECRET_KEY!;

export async function charge(amount: number) {
  return fetch("https://api.stripe.com/v1/charges", {
    method: "POST",
    headers: { Authorization: \`Bearer \${stripeKey}\` },
    body: new URLSearchParams({ amount: String(amount), currency: "brl" }),
  });
}`,
      },
      {
        filename: ".env.example",
        language: "text",
        code: `DATABASE_URL=postgresql://...
NEXT_PUBLIC_STRIPE_SECRET_KEY=sk_live_...`,
      },
    ],
    findings: [
      {
        id: "X1",
        severity: "crítico",
        category: "Segredos",
        location: "lib/stripe.ts:1 · .env.example:2",
        title: "Chave secreta da Stripe com prefixo `NEXT_PUBLIC_`",
        evidence: "Tudo com esse prefixo é embutido no bundle do navegador e fica visível no DevTools.",
        fix: "Renomear para `STRIPE_SECRET_KEY`, usar apenas em código server e rotacionar a chave exposta.",
      },
      {
        id: "X2",
        severity: "crítico",
        category: "Autorização",
        location: "app/admin/actions.ts:6-10",
        title: "Server action de exclusão sem checagem de sessão",
        evidence: "Server actions são endpoints HTTP públicos; qualquer POST com o ID apaga o usuário.",
        fix: "Validar sessão e papel dentro da action antes de qualquer escrita.",
      },
      {
        id: "X3",
        severity: "alto",
        category: "Autorização",
        location: "app/admin/page.tsx:4",
        title: "Página administrativa sem guarda de rota",
        evidence: "Nenhum middleware nem verificação antes de renderizar a lista de usuários.",
        fix: "Adicionar `middleware.ts` protegendo `/admin` e revalidar a sessão no server component.",
      },
      {
        id: "X4",
        severity: "médio",
        category: "Performance",
        location: "app/admin/actions.ts:13",
        title: "`findMany` sem paginação e com dois `include`",
        evidence: "Carrega todos os usuários com todos os pedidos e sessões em memória.",
        fix: "`take`/`cursor` + `select` restrito aos campos exibidos.",
      },
      {
        id: "X5",
        severity: "médio",
        category: "Vazamento de dados",
        location: "app/admin/actions.ts:13",
        title: "`include: { sessions: true }` retorna tokens de sessão",
        evidence: "O objeto serializado é enviado ao cliente junto do RSC payload.",
        fix: "Selecionar apenas `id` e `email`.",
      },
    ],
    output: `## Diagnóstico geral

Dois problemas críticos convivem aqui: uma **chave secreta de pagamento publicada no bundle do navegador** e uma **server action destrutiva sem autenticação**. Nenhum dos dois aparece em teste manual, porque a interface só é vista por quem já está logado — mas a interface não é a barreira.

## O que acontece

No Next.js, o prefixo \`NEXT_PUBLIC_\` instrui o compilador a **substituir a variável pelo valor literal** dentro do JavaScript enviado ao navegador. A chave \`sk_live_...\` fica legível para qualquer visitante.

Server actions com \`"use server"\` viram **endpoints HTTP reais**, com IDs estáveis. Um POST manual para o endpoint de \`deleteUser\` com o campo \`id\` apaga o registro, sem passar pela página.

## Como resolver

Mova a chave para o servidor e rotacione a antiga:

\`\`\`typescript
// lib/stripe.server.ts
const stripeKey = process.env.STRIPE_SECRET_KEY;
if (!stripeKey) throw new Error("STRIPE_SECRET_KEY ausente");
\`\`\`

Autorize **dentro** da action, nunca só na página:

\`\`\`typescript
"use server";

export async function deleteUser(formData: FormData) {
  const session = await auth();
  if (session?.user.role !== "admin") throw new Error("forbidden");

  const id = String(formData.get("id"));
  await prisma.user.delete({ where: { id } });
  revalidatePath("/admin");
}
\`\`\`

## Banco de dados

Restrinja a consulta ao que a tabela realmente mostra:

\`\`\`typescript
prisma.user.findMany({
  select: { id: true, email: true, _count: { select: { orders: true } } },
  orderBy: { createdAt: "desc" },
  take: 50,
});
\`\`\`

## O que não foi verificado

O arquivo \`.env\` real é descartado no upload, então **não foi possível confirmar** se a chave em produção é a mesma do exemplo. Trate como comprometida e rotacione.`,
    meta: [
      { label: "Arquivos enviados", value: "4 (1,6 KB)" },
      { label: "Achados", value: "5 (2 críticos)" },
      { label: "Profundidade", value: "Profunda" },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "tests-ci",
    label: "Testes automatizados + CI/CD",
    stack: "Vitest 1 · Testing Library · GitHub Actions · Docker",
    areas: ["Testes", "Build", "CI/CD", "Cobertura"],
    summary:
      "Suíte que passa sem testar nada útil, pipeline que ignora falhas e Dockerfile rodando como root com segredo em ARG.",
    reproduce: [
      "Recrie os quatro arquivos e zipe (o Raio-X lê workflows em `.github/`).",
      "Escolha profundidade Profunda para incluir a análise de pipeline.",
    ],
    files: [
      {
        filename: "src/cart.test.ts",
        language: "typescript",
        code: `import { describe, it, expect, vi } from "vitest";
import { calcTotal } from "./cart";

describe("calcTotal", () => {
  it("soma itens", () => {
    const total = calcTotal([{ price: 10, qty: 2 }]);
    expect(total).toBeDefined();
  });

  it("aplica desconto", async () => {
    const spy = vi.fn();
    calcTotal([], spy);
    expect(true).toBe(true);
  });
});`,
      },
      {
        filename: "src/cart.ts",
        language: "typescript",
        code: `export function calcTotal(items: { price: number; qty: number }[], onDiscount?: () => void) {
  let total = 0;
  for (const i of items) total += i.price * i.qty;
  if (total > 100) {
    total = total * 0.9;
    onDiscount?.();
  }
  return Number(total.toFixed(2));
}`,
      },
      {
        filename: ".github/workflows/ci.yml",
        language: "yaml",
        code: `name: CI
on: [push]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - run: npm install
      - run: npm test || true
      - run: npm run build
      - run: echo "\${{ secrets.DEPLOY_TOKEN }}" > token.txt
      - run: ./deploy.sh`,
      },
      {
        filename: "Dockerfile",
        language: "dockerfile",
        code: `FROM node:18

ARG NPM_TOKEN
WORKDIR /app
COPY . .
RUN npm install
EXPOSE 3000
CMD ["npm", "start"]`,
      },
    ],
    findings: [
      {
        id: "T1",
        severity: "alto",
        category: "Testes",
        location: "src/cart.test.ts:7, 13",
        title: "Asserções que nunca falham",
        evidence: "`expect(total).toBeDefined()` e `expect(true).toBe(true)` passam mesmo com a função quebrada.",
        fix: "Assertar o valor exato: `expect(calcTotal([{price:10,qty:2}])).toBe(20)`.",
      },
      {
        id: "T2",
        severity: "alto",
        category: "Testes",
        location: "src/cart.ts:4-7",
        title: "Regra de desconto sem cobertura",
        evidence: "Nenhum teste ultrapassa o limite de 100, então o ramo do desconto nunca executa.",
        fix: "Adicionar caso com total 200 esperando 180 e verificando o callback.",
      },
      {
        id: "T3",
        severity: "crítico",
        category: "CI/CD",
        location: ".github/workflows/ci.yml:11",
        title: "`npm test || true` mascara falhas",
        evidence: "O passo sempre retorna sucesso; um teste vermelho não impede o deploy.",
        fix: "Remover `|| true` e usar `npm ci` em vez de `npm install`.",
      },
      {
        id: "T4",
        severity: "crítico",
        category: "Segredos",
        location: ".github/workflows/ci.yml:13",
        title: "Segredo escrito em arquivo dentro do runner",
        evidence: "`token.txt` pode ser capturado por artefatos, cache ou etapa de terceiros.",
        fix: "Passar o segredo por `env:` apenas no passo que o usa.",
      },
      {
        id: "T5",
        severity: "médio",
        category: "Build",
        location: "Dockerfile:1-8",
        title: "Imagem única, root e `ARG` de token",
        evidence: "`ARG NPM_TOKEN` fica no histórico da imagem; o processo roda como root e o build copia tudo.",
        fix: "Multi-stage build, `USER node`, `.dockerignore` e `--mount=type=secret`.",
      },
      {
        id: "T6",
        severity: "baixo",
        category: "Dependências",
        location: ".github/workflows/ci.yml:9",
        title: "`actions/checkout@v2` obsoleto",
        evidence: "Roda em Node 12/16, já fora de suporte no runner.",
        fix: "Atualizar para `actions/checkout@v4`.",
      },
    ],
    output: `## Diagnóstico geral

A suíte tem **2 testes verdes que não validam nada** e o pipeline foi configurado para **nunca falhar**. Na prática, o projeto não tem rede de proteção: a única regra de negócio real — o desconto acima de 100 — não é exercitada por nenhum caso.

## O que acontece

\`expect(total).toBeDefined()\` passa com \`0\`, \`NaN\` ou qualquer retorno. \`expect(true).toBe(true)\` passa sempre, inclusive se \`calcTotal\` lançar antes — não, aqui não lança, mas o teste não observa nada da função.

No workflow, \`npm test || true\` faz o shell devolver código 0 mesmo com testes vermelhos. O passo seguinte roda o build e o deploy normalmente.

## Como resolver

Reescreva os testes cobrindo o ramo do desconto e as bordas:

\`\`\`typescript
it("soma sem desconto abaixo do limite", () => {
  expect(calcTotal([{ price: 10, qty: 2 }])).toBe(20);
});

it("aplica 10% acima de 100 e avisa", () => {
  const onDiscount = vi.fn();
  expect(calcTotal([{ price: 100, qty: 2 }], onDiscount)).toBe(180);
  expect(onDiscount).toHaveBeenCalledOnce();
});

it("não aplica desconto exatamente em 100", () => {
  expect(calcTotal([{ price: 50, qty: 2 }])).toBe(100);
});
\`\`\`

Cobertura dos ramos de \`calcTotal\` passa de **50% para 100%** com esses três casos.

## Pipeline

\`\`\`yaml
- uses: actions/checkout@v4
- uses: actions/setup-node@v4
  with: { node-version: 20, cache: npm }
- run: npm ci
- run: npm test -- --coverage
- run: npm run build
- run: ./deploy.sh
  env:
    DEPLOY_TOKEN: \${{ secrets.DEPLOY_TOKEN }}
\`\`\`

## Build

O \`Dockerfile\` deve separar dependências de runtime e abandonar o root:

\`\`\`dockerfile
FROM node:20-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-slim
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
USER node
CMD ["node", "dist/index.js"]
\`\`\`

## O que não foi verificado

O Raio-X não executa a suíte: os percentuais de cobertura citados vêm da leitura dos ramos do código, não de um relatório real. **Rode \`npm test -- --coverage\`** para confirmar.`,
    meta: [
      { label: "Arquivos enviados", value: "4 (1,3 KB)" },
      { label: "Achados", value: "6 (2 críticos)" },
      { label: "Profundidade", value: "Profunda" },
    ],
  },
];

export const AREA_COVERAGE = [
  { area: "Backend / API", cases: ["Node.js + Express", "Django + DRF", "Go + net/http", "Spring Boot", "Next.js"] },
  { area: "Autenticação e sessão", cases: ["Node.js + Express", "Spring Boot", "Next.js"] },
  { area: "Banco de dados e ORM", cases: ["Node.js + Express", "Django + DRF", "Spring Boot", "Next.js"] },
  { area: "Segurança (injeção, CORS, segredos)", cases: ["Todos os casos"] },
  { area: "Concorrência", cases: ["Go + net/http"] },
  { area: "Testes e cobertura", cases: ["Vitest + CI/CD"] },
  { area: "Build, Docker e pipeline", cases: ["Vitest + CI/CD"] },
];
