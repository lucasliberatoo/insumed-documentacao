# INSUMED 2.0 — Documentação digital

Conversão integral do PDF `Cópia de  INSUMED 2.0 - Documentação TCC (1).pdf` para uma aplicação React/Vite pronta para Vercel.

O objetivo foi preservar **todo o conteúdo acadêmico original**: textos, títulos, numeração, seções, imagens, capturas de tela, diagramas, tabelas, legendas, fontes, códigos, endpoints, referências e observações — na sequência do PDF.

## Executar localmente

```bash
npm install
npm run dev
```

Build de produção:

```bash
npm run build
npm run preview
```

## Reconstruir o conteúdo a partir do PDF

```bash
npm run convert
npm run audit
```

- `npm run convert` gera `src/content/documentation.json`, as imagens em `public/imagens` e o texto bruto em `src/content/pdf_text_raw.txt`.
- `npm run audit` gera `src/content/auditoria.txt`, com conferência página a página e inventário por capítulo.

## Estrutura

- `src/content/documentation.json` — conteúdo convertido em blocos tipados.
- `src/content/auditoria.txt` — relatório de auditoria texto a texto.
- `public/imagens/paginas` — fac-símiles das 123 páginas do PDF.
- `public/imagens/figuras` — imagens originais extraídas do PDF.
- `public/imagens/tabelas` — recortes exatos das 38 tabelas.
- `tools/convert_pdf.py` — pipeline Python com PyMuPDF e Pillow.
- `tools/audit_text.py` — auditoria PDF × JSON.
- `src/pages` — páginas de capítulo e inventário.
- `src/components` — navegação, pesquisa, renderização de blocos e modais.

## Rotas

- `/introducao`
- `/1` a `/15`
- `/referencias`
- `/anexos`
- `/inventario`

A rota `/` redireciona para `/introducao`. Rotas desconhecidas também retornam para a abertura.

## Preservação e auditoria

- 18 entradas de capítulo, 573 blocos, 121 figuras/diagramas e 38 tabelas.
- 120 de 123 páginas não apresentam diferenças de tokens na auditoria textual.
- As três páginas restantes contêm apenas quebras editoriais de URLs no texto bruto do PDF; os endereços estão reconstruídos no JSON e podem ser conferidos pelo fac-símile da página.
- Marcadores 12×12 das páginas 46–47 foram preservados no recorte exato da Tabela 27, sem duplicação como figuras isoladas.
- Nenhum trecho de texto, imagem, tabela, legenda, fonte, código ou referência foi descartado.

## Funcionalidades

- Cabeçalho sticky e navegação lateral expansível por capítulo/seção.
- Índice interno com destaque da seção ativa.
- Pesquisa global com atalho `Ctrl/⌘ + K`.
- Visualização ampliada de figuras, tabelas e páginas originais, com zoom e download.
- Cópia de blocos de código.
- Links externos, responsividade, acessibilidade, metadados SEO e `robots.txt`.

## Deploy na Vercel

O projeto é um Vite estático. O arquivo `vercel.json` inclui o rewrite necessário para as rotas client-side. Use `npm run build` como comando de build e `dist` como diretório de saída.
