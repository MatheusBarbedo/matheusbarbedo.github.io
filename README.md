# matheusbarbedo.github.io

Meu portfólio: <https://matheusbarbedo.github.io>

Site estático em português e inglês, sem framework. As páginas saem de um gerador em Node, e a paisagem do topo é pixel art desenhada no navegador, quadro a quadro: Vitória, de dia no tema claro e de noite no escuro.

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `_fonte/projetos.mjs` | Textos, fatos e blocos de cada projeto |
| `_fonte/textos.mjs` | Textos do resto do site |
| `_fonte/gerar.mjs` | Monta o HTML das páginas |
| `_fonte/og.mjs` | Gera as imagens de compartilhar, em `og/` |
| `js/cena.js` | A paisagem do topo |
| `js/site.js` | Tema, filtro, vídeo e imagem ampliada |
| `img/<projeto>/<nome>-<largura>.webp` | Imagens, cada uma em uma ou duas larguras |

O HTML em `index.html`, `projetos/` e `en/` é gerado: a edição é feita em `_fonte/`.

## Gerar

```bash
node _fonte/gerar.mjs
node _fonte/og.mjs            # precisa do Playwright
```

Para um projeto novo: imagens em `img/<projeto>/`, uma entrada em `_fonte/projetos.mjs` e os dois comandos acima.

A fonte é a [Archivo](https://github.com/Omnibus-Type/Archivo), com a licença em `fontes/OFL.txt`.
