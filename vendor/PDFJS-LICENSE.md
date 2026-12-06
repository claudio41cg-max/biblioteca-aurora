# PDF.js — licença e proveniência

- Biblioteca: PDF.js 3.11.174 (build UMD)
- Arquivos: `pdf.min.js` e `pdf.worker.min.js`
- Origem: Mozilla Foundation, distribuição pdfjs-dist 3.11.174
- Licença: Apache License 2.0
- Código-fonte: https://github.com/mozilla/pdf.js/tree/v3.11.174
- Distribuição verificada: Loupe-tools/Loupe, arquivo VENDORED.md

Hashes SHA-256 publicados para os arquivos de origem:
- `pdf.min.js`: `5b5799e6f8c680663207ac5b42ee14eed2a406fa7af48f50c154f0c0b1566946`
- `pdf.worker.min.js`: `feabdf309770ed24bba31a5467836cdc8cf639c705af27d52b585b041bb8527b`

A biblioteca e o worker devem permanecer na mesma versão. O worker é servido
pela própria origem do LIBRIA-BOOK e incluído no cache do PWA para evitar
dependência de CDN durante a importação e leitura de PDFs.
