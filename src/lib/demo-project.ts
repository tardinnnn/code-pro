/**
 * Projeto de demonstração: um monorepo real (pnpm workspaces) com app web,
 * pacote compartilhado de UI e um serviço Python. Os arquivos abaixo são
 * processados pelo MESMO analisador estático usado no Raio-X
 * (`buildProjectGraph`), sem IA e sem nenhuma etapa manual — por isso o
 * resultado exibido é reprodutível.
 */
import type { Exclusion, ProjectFile } from "./project-graph";

export const DEMO_FILES: ProjectFile[] = [
  {
    path: "package.json",
    content: JSON.stringify(
      {
        name: "acme-monorepo",
        private: true,
        workspaces: ["apps/*", "packages/*"],
        devDependencies: { turbo: "^1.10.0", typescript: "^5.4.0", eslint: "^8.57.0" },
      },
      null,
      2,
    ),
  },
  {
    path: "pnpm-workspace.yaml",
    content: "packages:\n  - 'apps/*'\n  - 'packages/*'\n",
  },
  {
    path: "turbo.json",
    content: JSON.stringify({ pipeline: { build: { dependsOn: ["^build"] }, test: {} } }, null, 2),
  },
  {
    path: "tsconfig.json",
    content: JSON.stringify(
      { compilerOptions: { strict: true, baseUrl: ".", paths: { "@acme/ui": ["packages/ui/src/index.ts"] } } },
      null,
      2,
    ),
  },
  {
    path: "Dockerfile",
    content: "FROM node:18-alpine\nWORKDIR /app\nCOPY . .\nRUN npm run build\nCMD [\"node\", \"apps/web/dist/server.js\"]\n",
  },
  {
    path: ".github/workflows/ci.yml",
    content: "name: ci\non: [push]\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - run: pnpm build\n",
  },

  // ---------- apps/web ----------
  {
    path: "apps/web/package.json",
    content: JSON.stringify(
      {
        name: "@acme/web",
        dependencies: {
          react: "^17.0.2",
          "react-dom": "^17.0.2",
          axios: "0.21.1",
          "@acme/ui": "workspace:*",
          lodash: "*",
          dayjs: "^1.11.10",
        },
      },
      null,
      2,
    ),
  },
  {
    path: "apps/web/src/main.tsx",
    content: `import React from "react";
import ReactDOM from "react-dom";
import App from "./App";
import "./styles.css";

ReactDOM.render(<App />, document.getElementById("root"));
`,
  },
  {
    path: "apps/web/src/App.tsx",
    content: `import { Button } from "@acme/ui";
import { useUsers } from "./hooks/useUsers";
import Dashboard from "./pages/Dashboard";
import { formatDate } from "./utils/date";

export default function App() {
  const { users } = useUsers();
  return (
    <main>
      <Dashboard users={users} />
      <Button>Atualizado em {formatDate(new Date())}</Button>
    </main>
  );
}
`,
  },
  {
    path: "apps/web/src/hooks/useUsers.ts",
    content: `import axios from "axios";
import { useEffect, useState } from "react";
import { API_URL } from "../config";

export function useUsers() {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    axios.get(API_URL + "/users").then((r) => setUsers(r.data));
  }, []);
  return { users };
}
`,
  },
  {
    path: "apps/web/src/config.ts",
    content: `export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
`,
  },
  {
    path: "apps/web/src/utils/date.ts",
    content: `import dayjs from "dayjs";
export const formatDate = (d: Date) => dayjs(d).format("DD/MM/YYYY");
`,
  },
  {
    path: "apps/web/src/pages/Dashboard.tsx",
    content: `import { Card } from "@acme/ui";
import { formatDate } from "../utils/date";

export default function Dashboard({ users }: { users: Array<{ id: string; name: string }> }) {
  return (
    <section>
      {users.map((u) => (
        <Card key={u.id}>{u.name}</Card>
      ))}
      <footer>{formatDate(new Date())}</footer>
    </section>
  );
}
`,
  },
  {
    path: "apps/web/src/pages/LegacyReport.tsx",
    content: `// Tela antiga: nenhum outro arquivo do projeto importa este módulo.
import { Card } from "@acme/ui";

export default function LegacyReport() {
  return <Card>Relatório descontinuado</Card>;
}
`,
  },
  {
    path: "apps/web/src/services/analytics.ts",
    content: `import { track } from "../../../shared/telemetry";

export const logView = (page: string) => track("view", { page });
`,
  },
  {
    path: "apps/web/src/styles.css",
    content: ":root { color-scheme: dark; }\n",
  },

  // ---------- packages/ui ----------
  {
    path: "packages/ui/package.json",
    content: JSON.stringify(
      { name: "@acme/ui", main: "src/index.ts", dependencies: { react: "^17.0.2", clsx: "^2.1.0" } },
      null,
      2,
    ),
  },
  {
    path: "packages/ui/src/index.ts",
    content: `export { Button } from "./Button";
export { Card } from "./Card";
`,
  },
  {
    path: "packages/ui/src/Button.tsx",
    content: `import clsx from "clsx";
export function Button({ children }: { children: React.ReactNode }) {
  return <button className={clsx("btn")}>{children}</button>;
}
`,
  },
  {
    path: "packages/ui/src/Card.tsx",
    content: `export function Card({ children }: { children: React.ReactNode }) {
  return <div className="card">{children}</div>;
}
`,
  },

  // ---------- services/api (Python) ----------
  {
    path: "services/api/requirements.txt",
    content: "fastapi==0.68.0\nuvicorn==0.15.0\nrequests==2.31.0\npandas==2.2.0\n",
  },
  {
    path: "services/api/main.py",
    content: `from fastapi import FastAPI
from .users import router as users_router

app = FastAPI()
app.include_router(users_router)
`,
  },
  {
    path: "services/api/users.py",
    content: `import requests
from fastapi import APIRouter

router = APIRouter()

@router.get("/users")
def list_users():
    return requests.get("https://example.com/users").json()
`,
  },
];

export const DEMO_EXCLUSIONS: Exclusion[] = [
  { path: "node_modules/", reason: "diretório de dependências instaladas — ignorado na extração" },
  { path: "apps/web/dist/", reason: "artefato de build — não representa código-fonte" },
  { path: "apps/web/.env", reason: "arquivo de segredos — nunca é lido nem enviado" },
  { path: "pnpm-lock.yaml", reason: "lockfile — lido apenas como texto, sem resolver a árvore transitiva" },
  { path: "assets/logo.png", reason: "binário — fora do escopo da análise estática" },
  { path: "coverage/", reason: "relatório gerado por testes" },
];
