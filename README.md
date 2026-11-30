# INSUMED — Documentação Digital do TCC

Conversão integral do PDF `INSUMED - Documentação TCC.pdf` para uma aplicação React/Vite pronta para Vercel.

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

- `npm run convert` gera `src/content/documentation.json`, aplica os ajustes editoriais controlados e grava as imagens em `public/imagens`.
- `npm run audit` gera `src/content/auditoria.txt`, com conferência página a página e inventário por capítulo.

## Estrutura

- `src/content/documentation.json` — conteúdo convertido em blocos tipados.
- `src/content/auditoria.txt` — relatório de auditoria texto a texto.
- `public/imagens/paginas` — fac-símiles das 123 páginas do PDF.
- `public/imagens/figuras` — imagens originais extraídas do PDF, com máscara de transparência composta sobre branco quando necessário.
- `public/imagens/tabelas` — recortes exatos das 38 tabelas.
- `public/insumed-logo.webp` — logotipo oficial usado no cabeçalho, banners e rodapé.
- `tools/convert_pdf.py` — pipeline Python com PyMuPDF e Pillow.
- `tools/postprocess.py` — ajustes estruturais e editoriais controlados.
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

- 18 entradas de capítulo, 592 blocos, 121 figuras/diagramas, 38 tabelas e 27 referências ABNT.
- As 123 páginas do PDF foram integralmente conferidas na auditoria textual.
- Figuras 6, 7, 36, 41 e 45 tiveram o fundo preto corrigido pela recomposição da máscara de transparência sobre branco.
- Figuras 98 e 99 foram movidas das referências para os anexos.
- Os seis sites citados no Quadro 1 aparecem como nota de rodapé numerada, com links oficiais e retorno ao trecho.
- Marcadores 12×12 das páginas 46–47 foram preservados no recorte exato da Tabela 27, sem duplicação como figuras isoladas.
- Nenhum trecho de texto, imagem, tabela, legenda, fonte, código ou referência foi descartado.

## Funcionalidades

- Cabeçalho sticky e navegação lateral expansível por capítulo/seção, com ícones animados.
- Banners azuis em toda a largura, incluindo a área lateral do sumário.
- Índice interno com destaque da seção ativa e links de âncora corretos.
- Pesquisa global com atalho `Ctrl/⌘ + K`.
- Visualização ampliada de figuras, tabelas e páginas originais, com zoom e download.
- Cópia de blocos de código.
- Rodapé com links oficiais: site, Linktree, Instagram, GitHub, YouTube e canais de WhatsApp.
- Responsividade, acessibilidade, metadados SEO e `robots.txt`.

## Deploy na Vercel

O projeto é um Vite estático. O arquivo `vercel.json` inclui o rewrite necessário para as rotas client-side. Use `npm run build` como comando de build e `dist` como diretório de saída. A branch de produção é `main`.
