UPDATE public.dictionary_entries
SET content = replace(content, E'\nDepois resolva os conflitos, se houver, e finalize:\n', E'\n## Depois resolva os conflitos, se houver, e finalize\n')
WHERE content LIKE '%Depois resolva os conflitos, se houver, e finalize:%';