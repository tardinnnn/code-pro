# Code Pro

**🌐 Acesse o Arsenal Tech:** https://codecraft-learning-lab.lovable.app

> Seu laboratório pessoal de código: analise, estude, pesquise e publique no GitHub em um só lugar.

Essa ideia resolve uma das maiores "dores silenciosas" de quem desenvolve usando plataformas AI-first (como Lovable, Base44, v0 ou Bolt): a travessia entre gerar um aplicativo rápido e dominar o código de verdade para evoluí-lo no GitHub.

O que você quer construir não é só um utilitário de Git, mas uma plataforma de aceleração e transição de carreira, onde o código gerado por IA vira a sua principal ferramenta de estudo.

Aqui está a estrutura do seu projeto otimizada e organizada em 4 pilares funcionais, junto com sugestões práticas e perguntas para definirmos o escopo juntos.

Escopo Estruturado do Sistema

1. Conector Git & GitHub Inteligente

Objetivo: Eliminar o "copia e cola" e resolver o caos de erros do Git sem fricção.

Ingestão Simplificada: Opção de colar trechos, subir a pasta do projeto em .zip ou conectar direto com a pasta local.

Git Doctor (Assistente de Erros): Quando ocorrer um erro de Git (merge conflict, detached HEAD, problemas de autenticação SSH/Token), a IA interpreta a mensagem do terminal, explica o que aconteceu em português simples e oferece o comando exato para corrigir (ou faz com 1 clique).

Publicador de Repositórios:

Criação automática do repositório no seu GitHub via API.

Commits Inteligentes: Cria mensagens de commit padronizadas (ex: feat: adiciona autenticação Supabase).

Documentação & Licença com IA:

Geração automática de README.md completo (visão geral, como rodar o projeto, tecnologias usadas, variáveis de ambiente necessárias).

Recomendador de Licenças (explica a diferença entre MIT, Apache, GPL, etc., e aplica a ideal para o seu objetivo).

2. Inspetor de Código & Segurança (Code Reviewer)

Objetivo: Garantir que o código gerado por plataformas externas seja limpo, rápido e seguro antes de ir pro ar.

Scanner de Segurança: Detecta chaves de API vazadas (ex: credenciais OpenAI, Supabase no código), portas expostas e regras de CORS incorretas.

Detector de Gargalos & Bugs: Identifica imports desnecessários, funções que travam a aplicação ou loops infinitos.

Sugestão de Refatoração: Aponta melhorias de padrões de código (clean code) com comparação lado a lado ("Código Atual" vs "Código Otimizado").

3. Leitor Interativo & "Raio-X" da Tecnologia

Objetivo: Ler o código sem medo e entender o papel de cada arquivo/comando.

Explorador com Hover (Tooltip Educativo): Ao passar o mouse sobre uma linha ou função (ex: useEffect, map, async/await), surge um balão explicativo mostrando:

O que aquele comando faz.

Sintaxe básica simplificada.

Por que a plataforma usou esse comando naquele ponto.

Mapa de Ecossistema: Painel com o resumo da arquitetura do projeto (ex: Front-end: React + Vite | Estilização: Tailwind CSS | Banco de Dados: Supabase) e uma explicação simples do papel de cada elemento no ecossistema.

4. Central de Aprendizado (Learning Hub)

Objetivo: Transformar projetos prontos em aulas práticas personalizadas.

Estudo Dirigido de Blocos de Código: Aba dedicada onde você cola um bloco e recebe:

Resumo do conceito.

Passo a passo do fluxo de execução do código.

Exercícios & Questões de Fixação:

Quiz Conceitual: Questões de múltipla escolha sobre o que o código faz.

Desafios Práticos ("Quebra-Cabeça"): Pequenas missões para você alterar o código (ex: "Modifique a linha 12 para alterar a cor do botão quando o usuário passar o mouse").

Sugestões de Melhoria para o seu Projeto

Formato do Sistema (Web App vs. Extensão do VS Code):

Aba Web: Excelente para colar blocos, responder quizzes e estudar.

Extensão do VS Code: Se este sistema for (ou tiver) uma extensão do editor VS Code, ele consegue ler suas pastas locais diretamente, eliminar 100% do copia-e-cola e fazer o recurso de hover no código funcionar de forma muito mais natural dentro do seu próprio ambiente de trabalho.

Histórico de Aprendizado: Criar um painel de progresso que registra quais tecnologias você já analisou e dominou (ex: "Você já praticou 5 projetos com React Hooks").

Gerador de .gitignore Automático: Plataformas como Lovable criam arquivos pesados (como node_modules). O sistema deve criar o .gitignore correto para que seu GitHub não suba arquivos desnecessários.

🏛️ Módulos Detalhados do Sistema

Módulo 1: Conector GitHub & Suporte a Erros

Upload de Projeto: Área para colar trechos ou fazer upload de pastas inteiras compactadas (.zip).

Publicador GitHub via API: Conecta via Token do GitHub para criar o repositório, subir os arquivos e aplicar a licença recomendada pela IA.

Gerador de Documentação: Cria automaticamente um README.md explicativo e um arquivo .gitignore para não subir pastas pesadas (como node_modules).

Diagnóstico de Erros Git: Campo dedicado onde você cola a mensagem de erro do Git e o sistema retorna:

O que significa esse erro em português simples.

Passo a passo com os comandos exatos para resolver.

Módulo 2: Leitor Interativo com Tooltips (Raio-X)

Visualizador de Código: Painel onde o código enviado é formatado com destaque de sintaxe.

Exploração por Hover: Ao passar o mouse sobre palavras-chave, variáveis ou funções, surge um balão explicativo:

Nome/Comando: Ex: useState

O que faz: "Guarda e atualiza uma informação na tela sem precisar recarregar a página."

Por que foi usado aqui: Explicação no contexto do seu projeto específico.

Módulo 3: Central de Aprendizado (Aba Dedicada)

Quando você cola um bloco de código nessa aba, a IA gera um Estudo de Caso dividido em 3 níveis progressivos:

1. Questões Fáceis (Fixação de Conceitos)

Perguntas diretas de múltipla escolha para validar se você entendeu o básico.

Exemplo: "O que a variável isLoading no código acima está controlando?"

A) A cor de fundo do botão

B) O estado de carregamento enquanto os dados são buscados

C) O tamanho do texto na tela

2. Problemas do Dia a Dia (Cenários Reais)

Questões baseadas na rotina real de quem desenvolve sistemas ou atende clientes.

Exemplo: "Um usuário reclamou que clicou no botão de enviar 3 vezes seguidas e o formulário foi enviado 3 vezes. Olhando o código, qual linha precisa ser ajustada para desabilitar o botão após o primeiro clique?"

3. Desafios Práticos (Mão na Massa)

Instruções para você alterar o código e testar na sua máquina antes de enviar para o GitHub.

Exemplo: "Altere a função handleSubmit para que, além de salvar os dados, ela exiba uma mensagem de sucesso na cor verde usando Tailwind CSS."

🎨 Layout Sugerido para a Tela Principal

Para que a experiência seja fluida, a tela da aplicação pode ser dividida em duas colunas principais:

Coluna da Esquerda (Editor & Leitor):

Subir arquivo ou colar código.

Visualizador do código com os hovers educativos ativados.

Botão direto: "Subir para o GitHub".

Coluna da Direita (Painel Didático & Interativo):

Aba 1: Estudo do Código (Análise de segurança, resumo da tecnologia e explicação do erro se houver).

Aba 2: Praticar (Questões Fáceis, Questões do Dia a Dia e Desafios Práticos com validação de respostas).


ADICIONE ESSAS ATUALIZAÇÕES

QUERO QUE CONECTE AO GITHUB, PARA SUBIR DIRETO AO REPOSITÓRIO.

QUERO QUE TENHA UMA ABA PARA FAZER UPLOAD DA PASTA INTEIRA, E NESSA ABA LER TODO O CÓDIGO E FAZER AS ANÁLISES PROFISSIONAIS NECESSÁRIAS.

NÃO QUERO QUE EU PRECISE MENCIONAR A LINGUAGEM QUERO QUE O PRÓPRIO SISTEMA IDENTIFIQUE A LINGUAGEM, A INCLUSÃO DA LINGUAGEM DE FORMA MANUAL SÓ DEVE SER REALIZADA CASO O SISTEMA NÃO CONSIGA IDENTIFICAR MAUALMENTE.

NOS DESAFIOS QUERO QUE ABRA UM AMBIENTE TIPO VS CODE, PARA MIM ESCREVER OS CÓDIGOS. 

QUERO QUE ADICIONE UMA ABA DE PESQUISA, ONDE EU COLOCO O NOME DE DETERMINADO TEMA E ME GERE UM ESTUDO DIRETO E CONCRETO SOBRE O ASSUNTO, E QUE ESSE TEMA FIQUE ARMAZENADO EM UMA BIBLIOTECA/DICIONÁRIO, ONDE QUALQUER PESSOA QUE UTILIZAR O SISTEMA TERÁ ACESSO. 

QUERO TAMBÉM QUE FAÇA O RAIO-X DO CÓDIGO E ESCREVA DETALHADAMENTE SOBRE  ERRO.

CADA ERRO ENCONTRADO TAMBÉM DEVERÁ IR PARA O DICIONÁRIO GLOBAL. 

QUERO QUE TODO ERRO, TODO NOVO CONCITO, TODO CONTEÚDO VÁ PARA O DICIONÁRIO, ELE SERÁ COMO UM ARSENAL TECH.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/03c1b657-b56d-4b53-834c-1074f32a37c1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
