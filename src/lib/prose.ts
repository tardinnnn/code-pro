/**
 * Classes de tipografia compartilhadas para conteúdo em markdown.
 * Centralizadas para que dicionário, pesquisa, questões e análise
 * tenham exatamente o mesmo ritmo de leitura (negrito + espaçamento).
 */

/** Artigos longos: dicionário, pesquisa. */
export const proseArticle = `prose prose-invert max-w-none
  prose-headings:scroll-mt-20 prose-headings:font-bold prose-headings:tracking-tight
  prose-h1:mb-4 prose-h1:text-3xl
  prose-h2:mt-10 prose-h2:mb-4 prose-h2:text-xl prose-h2:border-b prose-h2:border-border prose-h2:pb-2
  prose-h3:mt-9 prose-h3:mb-4 prose-h3:text-lg prose-h3:font-bold prose-h3:text-foreground prose-h3:border-b prose-h3:border-border prose-h3:pb-2
  prose-h4:mt-8 prose-h4:mb-3 prose-h4:text-base prose-h4:font-bold prose-h4:text-foreground
  prose-p:my-5 prose-p:leading-8 prose-p:text-[0.95rem]
  prose-li:my-2 prose-li:leading-8 prose-li:marker:text-primary
  prose-ul:my-5 prose-ol:my-5 prose-ul:space-y-1 prose-ol:space-y-1
  prose-strong:font-bold prose-strong:text-foreground
  prose-em:text-foreground/90
  prose-a:text-primary prose-a:font-medium prose-a:no-underline hover:prose-a:underline
  prose-code:font-semibold prose-code:before:content-none prose-code:after:content-none
  prose-pre:my-5
  prose-blockquote:my-6 prose-blockquote:border-l-primary/60 prose-blockquote:not-italic prose-blockquote:text-muted-foreground
  prose-hr:my-8 prose-hr:border-border first:prose-h2:mt-0`;

/** Blocos curtos: enunciados, explicações, gabaritos. */
export const proseCompact = `prose prose-invert prose-sm max-w-none
  prose-headings:font-bold prose-headings:tracking-tight
  prose-h2:mt-6 prose-h2:mb-3 prose-h2:text-base prose-h2:border-b prose-h2:border-border prose-h2:pb-1.5
  prose-h3:mt-6 prose-h3:mb-3 prose-h3:text-base prose-h3:font-bold prose-h3:text-foreground prose-h3:border-b prose-h3:border-border prose-h3:pb-1.5
  prose-h4:mt-5 prose-h4:mb-2 prose-h4:font-bold prose-h4:text-foreground
  prose-p:my-3 prose-p:leading-7
  prose-li:my-1.5 prose-li:leading-7 prose-li:marker:text-primary
  prose-ul:my-3 prose-ol:my-3
  prose-strong:font-bold prose-strong:text-foreground
  prose-a:text-primary prose-a:no-underline hover:prose-a:underline
  prose-code:font-semibold prose-code:before:content-none prose-code:after:content-none
  prose-pre:my-3`;
