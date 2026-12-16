# LIBRIA - BOOK 📚

**Sua biblioteca pessoal de leitura, direto no celular.**

O LIBRIA - BOOK é um aplicativo de leitura feito para guardar seus livros do seu jeito: com estantes personalizadas, livros em 3D e leitura confortável, mesmo sem internet. Seus livros ficam guardados **só no seu aparelho** — nada é enviado para servidor nenhum.

👉 **Usar o aplicativo:** https://claudio41cg-max.github.io/biblioteca-aurora/

## O que dá para fazer

- **Ler seus livros** em PDF, EPUB e TXT, com efeito de folhear páginas, marcadores, notas e retomada de onde você parou.
- **Ouvir audiolivros**, inclusive audiolivro dividido em várias partes.
- **Organizar do seu jeito**: estantes personalizadas, gêneros criados por você e perfis locais separados para cada pessoa da casa.
- **Ver os livros em 3D**, com capa, lombada e contracapa, além de temas e decorações para deixar a estante com a sua cara.
- **Buscar livros em bibliotecas públicas** na internet, como Open Library, Archive.org, LibriVox e Wikisource.
- **Funcionar sem internet** depois de instalado: sua biblioteca abre e lê offline.
- **Fazer backup e restaurar** todo o acervo quando trocar de celular.

## Como instalar no celular

O LIBRIA é um aplicativo web instalável (PWA), não precisa baixar de loja:

1. Abra o endereço do aplicativo no navegador do celular (Chrome ou Samsung Internet): https://claudio41cg-max.github.io/biblioteca-aurora/
2. Toque no botão **“Instalar aplicativo”**, se ele aparecer na tela.
3. Se não aparecer, abra o menu **⋮** do navegador e escolha **“Instalar aplicativo”** ou **“Adicionar à tela inicial”**.
4. Pronto: o ícone do LIBRIA fica na tela inicial, como um aplicativo comum, e funciona sem internet.

## Como importar um livro

1. Na tela inicial, toque no botão **＋ (Importar livros)**.
2. Escolha o formato: **Importar livro PDF**, **Importar livro TXT**, **Importar livro EPUB** ou **Importar audiolivro (uma ou várias partes)**.
3. Selecione o arquivo no seu celular.
4. O livro entra na sua estante e já pode ser lido ou ouvido — o arquivo fica guardado no próprio aparelho.

## Backup: cuide da sua biblioteca ⚠️

Como os livros ficam **só no seu aparelho**, se você perder o celular, trocar de aparelho ou limpar os dados do navegador sem backup, a biblioteca se perde. Por isso, de tempos em tempos:

1. Abra **Configurações** no aplicativo.
2. Na seção **“Proteção do acervo”**, toque em **“Baixar backup do meu acervo”**.
3. Guarde o arquivo de backup num lugar seguro (por exemplo, no seu Google Drive).
4. Para recuperar tudo — livros, progresso de leitura, favoritos, estantes e personalizações — use **“Restaurar backup neste aparelho”** na mesma tela.

## Privacidade

- Livros, progresso, marcadores e perfis ficam **somente no seu aparelho** (armazenamento local do navegador).
- Nenhum livro é enviado para um servidor.
- A busca em bibliotecas públicas só acontece quando você pede, e apenas nos sites públicos permitidos pelo aplicativo.
- Os perfis locais não têm senha: eles servem para separar as bibliotecas de cada pessoa no mesmo aparelho.

---

## Licença

O código do LIBRIA - BOOK é visível para conhecer e estudar, mas **não é livre para uso comercial**: ele está sob a [PolyForm Noncommercial License 1.0.0](LICENSE.md). Na prática, você pode usar, estudar e compartilhar o aplicativo para fins pessoais e não comerciais, mantendo os avisos de copyright e da licença. **Vender o aplicativo, cobrar por ele ou usá-lo comercialmente sem autorização escrita do autor (Claudio Ferreira) é proibido.**

As bibliotecas de terceiros na pasta `vendor/` não são do autor e mantêm suas próprias licenças: Three.js (MIT, `vendor/THREE-LICENSE.md`), PDF.js (Apache License 2.0, `vendor/PDFJS-LICENSE.md`), JSZip (MIT ou GPLv3, `vendor/JSZip-LICENSE.md`) e PageFlip (MIT, `vendor/PAGE-FLIP-LICENSE.md`).

## Histórico de versões

O registro detalhado de cada versão do LIBRIA - BOOK continua abaixo.

## LIBRIA - BOOK v192 — letras maiores no PDF e botão que não esconde o texto

- Letras maiores de verdade no PDF: o leitor mede onde o texto fica nas páginas do miolo e apara só as margens brancas ao redor (com respiração, sem cortar palavra nenhuma; a capa nunca é aparada). Com isso o bloco de texto passa a ocupar quase toda a largura da tela — no modo normal e, principalmente, na tela cheia, onde antes a página ficava pequena no meio do branco.
- Folha virando sem corte: o leitor reserva espaço para a folha durante o folheio, então ela não é mais cortada embaixo ao virar.
- Botão de sair da tela cheia menor e semitransparente, que some sozinho após 2,5 segundos para não esconder o texto; tocar na tela traz o botão de volta sem virar a página.
- Cache PWA: `libria-v192`. Livros, progresso e perfis permanecem no aparelho, sem migração ou exclusão.

## LIBRIA - BOOK v191 — tela cheia de verdade e PDF sem corte

- Tela cheia de verdade: ao tocar no botão ⛶, a folha é reconstruída do tamanho exato da tela do telefone (100dvw x 100dvh), de ponta a ponta, sem faixas marrons em cima/embaixo e sem menus. Ao sair, volta ao tamanho normal sem perder a página. Vale para PDF, EPUB e TXT.
- PDF sem corte lateral: a página inteira fica contida dentro da folha com uma respiração de 1,5% nas bordas, então nenhuma palavra encosta na borda nem some sob a sombra da dobra. No modo normal a folha também ficou maior, usando quase toda a largura do celular.
- Cache PWA: `libria-v191`. Livros, progresso e perfis permanecem no aparelho, sem migração ou exclusão.

## LIBRIA - BOOK v190 — folha do PDF inteira e tela cheia

- A folha do PDF não sai mais cortada: o acabamento decorativo ficou atrás do conteúdo (antes cobria as bordas), a largura reserva espaço para o volume físico e a página usa `object-fit:contain`, inteira como no EPUB.
- Botão de tela cheia (⛶) nos leitores de PDF, EPUB e TXT: a folha ocupa a janela toda sem cortar; toque de novo ou ESC para sair, sem perder a página. Sem Fullscreen API (ex.: iPhone), usa a janela inteira por CSS.
- Cache PWA: `libria-v190`. Livros, progresso e perfis permanecem no aparelho, sem migração ou exclusão.

## LIBRIA - BOOK v189 — remoção do laboratório de desfragmentação

- O laboratório de desfragmentação (botão de teste, páginas `teste-desfragmentacao.html` e `teste-desfragmentacao-offline.html`) foi removido por não ser mais usado.
- A animação real de exclusão de livros continua igual, carregando no tempo ocioso e disponível offline.
- Cache PWA: `libria-v189`. Livros, progresso e perfis permanecem no aparelho, sem migração ou exclusão.

## LIBRIA - BOOK v187 — sincronização do livro 3D completo

- A página do livro grande agora carrega as mesmas revisões atuais do módulo de superfícies (v15) e do motor WebGL (v29) usadas na estante principal.
- O Service Worker e o manifesto passam para `libria-v187`, renovando as páginas e os assets no PWA instalado.
- As páginas EPUB, estantes e leitores que compartilham as superfícies passam a solicitar a revisão atual.
- A atualização altera somente arquivos do aplicativo. Livros, arquivos locais, capas, lombadas, contracapas, marcadores, progresso e perfis permanecem no aparelho, sem migração ou exclusão.

## LIBRIA - BOOK v181 — PageFlip local e diagnóstico do aparelho

- O PageFlip 2.0.7 agora é servido localmente em `vendor/` com licença MIT, sem depender do CDN para abrir PDF/EPUB.
- O cache PWA `libria-v181` inclui a biblioteca local na instalação.
- Configurações ganha painel de saúde somente leitura: IndexedDB, espaço, Service Worker, cache e PageFlip.
- Importações EPUB/audiolivro e backup passam a reduzir cópias grandes de arquivos na memória e fazem pré-verificação de espaço.
- Nenhum livro, progresso, marcador, capa ou perfil é removido ou migrado.

## LIBRIA - BOOK v180 — preparação do leitor PDF para uso offline

- O Service Worker tenta pré-carregar a versão 2.0.7 do PageFlip usada pelos leitores PDF e EPUB.
- A falha do CDN é tratada como opcional e não bloqueia a instalação do aplicativo.
- O novo cache PWA é `libria-v180`; a atualização preserva IndexedDB, arquivos, capas, marcadores e progresso.
- A suíte automatizada inclui verificações do cache PageFlip e da navegação EPUB.

## LIBRIA - BOOK v140 — novas paredes e acabamentos de prateleira

- Adiciona quatro paredes: Cimento queimado, Boiserie esmeralda, Pedra travertino e Linho dourado.
- Adiciona quatro acabamentos de prateleira: Mármore Nero, Ferro forjado, Madeira oliveira e Bambu natural.
- Inclui oito texturas vetoriais SVG locais, leves e disponíveis offline.
- Atualiza o personalizador principal e o editor de estantes 3D, incluindo miniaturas, prévias e combinações de tema.
- Preserva as opções e preferências anteriores já salvas.
- Cache PWA: `libria-v140`.

## LIBRIA - BOOK v139 — gerenciamento de gêneros e criação de estantes

- Na criação da estante, Cancelar, X e Voltar fecham o diálogo sem exigir preenchimento dos campos.
- É possível adicionar um gênero ou uma área de curso sem sair do formulário de criação da estante.
- O gerenciador permite editar gêneros padrão e personalizados sem alterar seus identificadores, livros ou estantes.
- Ao excluir um gênero, livros PDF/EPUB/audiolivros e arquivos TXT são reclassificados para Outros; estantes vinculadas também passam para Outros, preservando nome, decoração, livros e arquivos.
- O gênero Outros é protegido como destino de segurança. Excluir Cursos também transfere suas áreas personalizadas.
- Cache PWA: `libria-v139`.

## LIBRIA - BOOK v138 — retorno à estante de origem

- Ao abrir um livro a partir de uma estante pessoal, o aplicativo transporta o identificador dessa estante até o leitor.
- O botão "Estante" dos leitores EPUB, PDF, audiolivro e online retorna à mesma estante, em vez de abrir o catálogo geral.
- A posição de rolagem da estante é guardada temporariamente na sessão e restaurada no retorno.
- Livros abertos diretamente pelo catálogo geral continuam retornando ao catálogo, sem receber uma estante artificial.
- A navegação de retorno também contempla livros TXT, edições sem capa e livros públicos.
- Cache PWA: `libria-v138`.

## LIBRIA - BOOK v137 — continuidade de sessão e posição de leitura

- O gênero escolhido no menu de importação fica selecionado durante a sessão, inclusive depois de importar PDF, EPUB ou audiolivro e retornar ao catálogo.
- Quando o usuário escolhe Cursos, a área personalizada selecionada também é mantida.
- Ao concluir uma importação, o catálogo restaura o gênero em exibição, pesquisa, filtros, paginação e posição vertical da página.
- Ao adicionar ou retirar livros no Catálogo da estante, a rolagem da página e a posição interna do diálogo são preservadas.
- A seleção de gênero usa sessionStorage, sem gravar essa preferência permanentemente no perfil.
- Cache PWA: `libria-v137`.

## LIBRIA - BOOK v136 — reclassificação com gêneros personalizados

- O seletor de categoria do visor 3D consulta os gêneros ativos no perfil, incluindo gêneros criados pelo usuário.
- Permite mover um livro de "Outros" para uma categoria personalizada, como "Filmes inspirados em livros", sem reimportar o arquivo.
- A reclassificação move o livro entre as categorias do catálogo geral e preserva seus vínculos com estantes pessoais.
- Cache PWA: `libria-v136`.

## LIBRIA - BOOK v135 — seleção de livros de todos os gêneros nas estantes

- O seletor de livros da estante agora mostra o acervo completo, agrupado por gênero, independentemente do gênero principal da estante.
- É possível adicionar à mesma estante livros de Romance, Psicologia, Literatura brasileira, Cursos e categorias personalizadas.
- A inclusão na estante não altera a classificação original do livro no catálogo geral.
- O editor da estante carrega o núcleo atual de gêneros, incluindo categorias e áreas de curso personalizadas do perfil.
- Cache PWA: `libria-v135`.

## LIBRIA - BOOK v134 — gêneros e cursos personalizados\n\n- O catálogo começa com 15 gêneros: Romance, Romance adulto, Drama, Suspense, Terror, Fantasia, Aventura, Ficção, Literatura brasileira, Literatura estrangeira, Desenvolvimento pessoal, Psicologia, Religioso, Cursos e Outros.\n- Cada perfil pode criar seus próprios gêneros, sem uma lista fixa de centenas de cursos.\n- Em Cursos, a pessoa pode cadastrar áreas específicas, como História, Medicina ou Agronomia. Essas áreas aparecem como categorias próprias no catálogo e nas estantes.\n- Categorias personalizadas ficam no armazenamento local do perfil ativo; não são compartilhadas entre perfis do mesmo aparelho.\n- Categorias antigas são normalizadas para os novos nomes, preservando a classificação dos livros existentes.\n- Cache PWA: `libria-v134`.\n\n## LIBRIA - BOOK v133 — caderno de leitura para PDF e EPUB

- Leitores PDF e EPUB/TXT recebem um caderno local por livro e por perfil.
- Salva vários marcadores, uma anotação por página, trechos importantes e cores para organizar os registros.
- Lista anotações e marcadores e permite voltar à página correspondente.
- No PDF, é possível capturar texto selecionado no modo Texto adaptado; no EPUB/TXT, o trecho pode ser colado manualmente.
- O caderno não modifica o arquivo original. Os registros ficam no perfil local e entram no backup existente.
- Cache PWA: `libria-v133`.

## LIBRIA - BOOK v132 — desempenho do catálogo e 3D sob demanda

- O catálogo inicial mantém os cartões dos gêneros próximos da área visível em modo 3D; as demais seções usam espaços reservados leves e só montam capas, faces, eventos de arraste e volumes quando se aproximam da tela.
- Ao pesquisar, trocar gênero ou ordenar, o observador anterior é desconectado e os cartões relevantes são hidratados conforme a posição atual da página.
- Pesquisa e ordenação reutilizam um índice por exemplar (`WeakMap`) e um único `Intl.Collator`, evitando normalizar título/autor e recriar o comparador a cada tecla.
- O motor Three.js/WebGL deixa de ser importado na abertura do catálogo. Um loader local só solicita o módulo quando um livro é selecionado; a prévia especializada `?previa=estante-3d` também continua suportada.
- Enquanto o WebGL carrega ou se não estiver disponível, o livro 3D CSS continua sendo a apresentação de reserva. O service worker inclui o módulo dinâmico no cache para uso offline após a instalação/atualização.
- Em aparelhos reportando até 3 GB de memória, o framebuffer 3D limita a densidade a 1,5×; aparelhos com mais memória mantêm o limite de 2×. Texturas originais e dimensões físicas do livro não são alteradas.
- Cache PWA: `libria-v132`.

## LIBRIA - BOOK v131 — retomada de leitura mais confiável

- O leitor PDF salva o progresso ao virar páginas, quando o app vai para segundo plano e quando a página é encerrada. O registro inclui `lastReadAt`.
- O leitor EPUB salva a posição atual também no evento `visibilitychange`, além de cada virada de página e do encerramento. O registro inclui `lastReadAt`.
- O audiolivro mantém o salvamento periódico e ao pausar, avançar, retroceder, sair ou suspender o app. O registro inclui `lastReadAt`.
- O ponto de leitura continua armazenado no IndexedDB do perfil ativo; a separação de perfis da v130 permanece.
- A mudança não acrescenta botões nem telas à interface.
- Cache PWA: `libria-v131`.

## LIBRIA - BOOK v130 — perfis locais independentes

- O primeiro perfil preserva o acervo já existente no aparelho e continua usando o banco IndexedDB antigo, sem mover nem reprocessar os arquivos dos livros.
- É possível criar e alternar perfis em **Configurações → Perfis neste aparelho**. Cada perfil mantém seus próprios livros PDF/EPUB/audiolivros, progresso, preferências, TXT, vínculos de estantes, decoração e catálogo online.
- O isolamento usa um espaço próprio no `localStorage` e um banco IndexedDB separado por perfil. A troca de perfil recarrega o aplicativo para evitar misturar telas ou dados.
- O backup exporta apenas o perfil ativo. Ao restaurar, os livros e configurações são mesclados no perfil atual, preservando o nome e a identidade do perfil de destino.
- Os perfis são locais e **não têm senha nem sincronização em nuvem**. Em outro celular, crie o perfil da pessoa e use backup/restauração para transferir uma biblioteca quando necessário.
- A tela principal e o menu não ganharam botões novos; a gestão de perfis fica dentro de Configurações.
- Cache PWA: `libria-v130`.

## LIBRIA - BOOK v129 — pesquisa e organização inteligente

- A pesquisa principal mantém a lupa existente. Ao abrir, revela campo de busca, filtro de formato e ordenação; não adiciona ícones nem itens ao menu principal.
- O catálogo pode filtrar PDF, EPUB, audiolivros, TXT, livros online e amostras. A ordenação oferece título A–Z, autor A–Z e data de inclusão mais recente.
- A paginação de 30 livros continua independente por gênero e reinicia quando os filtros mudam.
- A importação de PDF, EPUB e audiolivro calcula uma assinatura SHA-256 quando o navegador permite. Um arquivo idêntico já cadastrado é reconhecido e não é duplicado. Mesmo título/autor com arquivo diferente gera confirmação para permitir outra edição.
- A importação TXT avisa quando o conteúdo exato já está no catálogo. Arquivos com mesmo nome, mas conteúdo diferente, continuam preservados como cópias distintas.
- Nenhum livro existente é apagado, substituído ou reclassificado automaticamente.
- Cache PWA: `libria-v129`.

## LIBRIA - BOOK v128 — backup e restauração do acervo

- A tela Configurações oferece exportação do acervo local para ZIP: livros PDF/EPUB/audiolivros armazenados no IndexedDB, progresso de leitura, TXT, categorias, favoritos, reações, vínculos e decoração das estantes, preferências e dados locais do aplicativo.
- O arquivo é montado no próprio aparelho. O app não envia livros ou preferências para um servidor.
- A restauração valida o formato e mescla os dados do backup com o aparelho: registros com o mesmo ID são atualizados; livros e dados atuais que não constam do backup são mantidos. Não apaga o acervo atual.
- O ZIP contém `libria-backup.json` e os binários originais dos livros importados.
- A página de configurações e seus recursos locais ficam disponíveis offline depois que a versão v128 é instalada e a página é aberta uma vez com conexão.
- Cache PWA: `libria-v128`.

## LIBRIA - BOOK v125 — ações compactas da estante

- O atalho **Adicionar livros** fica na mesma linha visual de **Editar estante** e **Nova estante**, com estilo de link simples, sem fundo, caixa, borda ou bloco bege grande.
- O atalho aparece somente quando a estante tem ao menos uma prateleira e gênero definido; sua ação continua abrindo o catálogo filtrado para adicionar livros.
- Cache PWA: `libria-v125`.

## LIBRIA - BOOK v124 — catálogo 3D e paginação por gênero

- Todos os livros da tela inicial reutilizam o volume 3D já existente: capa, lombada, espessura, páginas, contracapa e rotação por gesto. Ao tocar, o mesmo livro abre no leitor 3D.
- Cada gênero apresenta no máximo 30 livros por lote. O botão **Mostrar mais** carrega os próximos 30 somente daquele gênero, sem alterar a paginação dos demais.
- Na visão **Todos**, cada gênero aparece em sua própria seção; ao selecionar um gênero, a tela mostra somente os livros daquela categoria.
- A entrada continua centralizada: PDF recebe o gênero escolhido, EPUB e audiolivro guardam a categoria escolhida, TXT registra a categoria escolhida e os livros online usam a categoria selecionada. A renderização lê os mesmos registros do acervo, sem cópias.
- Cache PWA: `libria-v124`.

## LIBRIA - BOOK v123 — catálogo inicial

O catálogo geral passa a ser a tela inicial, com três capas por linha, gêneros em faixa horizontal, pesquisa por título ou autor, importação e acesso fixo às estantes. As capas usam o acervo existente e abrem o mesmo leitor 3D. O editor de estantes e o catálogo individual filtrado por gênero são preservados. Não são criadas cópias dos livros.

## LIBRIA - BOOK v122 — catálogo central e estantes por gênero

- O catálogo geral permanece como fonte central de todos os livros e gêneros. Cada estante guarda apenas referências aos livros existentes no catálogo, sem duplicar arquivos nem importar livros diretamente para a estante.
- O botão **Catálogo**, ao lado do nome da estante, abre o seletor de livros filtrado pelo gênero fixo daquela estante. A pessoa pode pesquisar, adicionar ou retirar livros daquele gênero; os demais gêneros não aparecem nessa seleção.
- O botão **Meu catálogo** continua abrindo a visão geral de todos os gêneros e livros.
- PDF, EPUB, audiolivro e TXT exigem a escolha explícita do gênero antes da importação. O livro entra primeiro no catálogo geral.
- A busca online também exige a escolha do gênero. Ela registra uma referência de leitura online; não representa o download do arquivo para o aparelho.
- Os controles antigos de organização, ambiente e leituras permanecem ocultos, com os módulos internos preservados para compatibilidade.
- Cache PWA: `libria-v122`.

## Biblioteca Aurora v117 — fumaça difusa e captura com volume 3D

- A nuvem de fumaça difusa foi ampliada moderadamente (58 elementos na animação cinematográfica, com raios ligeiramente maiores e opacidade suave de 0,07).
- A fumaça é desenhada como nuvens elípticas translúcidas, com leve rotação e deslocamento ascendente; não são bolhas sólidas.
- Os grãos pequenos e o ajuste de 70–100% permanecem preservados; os pedaços sólidos da capa continuam removidos.
- A captura do laboratório agora usa temporariamente uma pose 3/4 (pitch 0,16; yaw 0,72), revelando a lombada, o bloco de páginas e a espessura do volume.
- A função de captura restaura a pose anterior imediatamente após a imagem, sem alterar a posição normal do livro nem a rotina de exclusão real.
- O ajuste de pose é solicitado somente pelo laboratório; a captura normal de exclusão continua com o ângulo atual.
- Cache PWA: `aurora-v117`.

## Biblioteca Aurora v116 — poeira refinada e som CC0

- Os fragmentos sólidos que pareciam pedaços da capa continuam removidos: o motor não gera nem desenha `chunks`.
- Os grãos maiores de poeira foram reduzidos para aproximadamente 70% do raio anterior; os grãos pequenos permanecem praticamente no mesmo tamanho.
- A poeira difusa (haze) também foi reduzida em cerca de 30%, sem retirar a nuvem fina.
- O som anterior de whoosh repetido foi substituído por três arquivos reais da biblioteca SpritePilot: **Spell cast**, **Wind spell** e **Buff**, em volumes baixos e sincronizados com a progressão.
- Fonte: https://spritepilot.com/free-game-assets/sound-effects/magic
- Licença: CC0 1.0, conforme declarada pela biblioteca. Sons externos são opcionais pelo controle do laboratório.
- O controle de poeira fina permanece disponível entre 70% e 100%; o valor inicial preserva os grãos pequenos.
- Cache PWA: `aurora-v116`. O livro de teste continua temporário e não acessa o acervo.

## Refino de desfragmentação v115 — publicação principal

- Remove completamente os fragmentos sólidos recortados da capa (polígonos/pedaços grandes). A erosão orgânica continua igual.
- Preserva a poeira fina e as partículas pequenas; o laboratório permite ajustar seu tamanho de 70% a 100%, com 100% como padrão.
- A quantidade de poeira continua ligeiramente aumentada (+12%) no laboratório.
- Remove o som sintetizado anterior. O efeito passa a usar o arquivo real `swish-whoosh-large.wav` da biblioteca Woven SFX, hospedado em `assets.sfx.woven.video`, licença CC0 1.0. O som é reproduzido em quatro passagens suaves e decrescentes durante a erosão.
- Os controles de som e vibração do laboratório passam diretamente para o mesmo motor de animação usado na exclusão real.
- Se o áudio externo estiver indisponível, a animação e a vibração continuam sem travar.
- Cache PWA isolado: `aurora-v115`.
- Nenhum dado da biblioteca é apagado ou regravado.

## Laboratório integrado de desfragmentação 3D v114

- O botão **Testar desfragmentação 3D** abre um exemplar temporário no mesmo visor WebGL, câmera, iluminação, volume, lombada e perspectiva usados pelos livros reais.
- O livro de demonstração é criado apenas em memória; não é importado nem salvo no acervo.
- A captura usa a mesma função da exclusão normal e o mesmo motor de erosão orgânica.
- O laboratório acrescenta discretamente quadradinhos e poeira (escalas 1,12×), som sintetizado de dissolução e vibração tátil suave no Android.
- O livro de teste não abre leitor, não chama a rotina de exclusão e reaparece ao final de cada animação.
- O laboratório não acessa IndexedDB nem LocalStorage para criar, remover ou alterar livros.
- Cache PWA isolado: `aurora-v114`.
- Testes: `npm run test:catalogo` e `npm run test:desfragmentacao`.

## Laboratório de desfragmentação v113 — baseado no efeito original

- O motor recupera a erosão orgânica e a máscara de dissolução do efeito original v110.
- Não usa a linha dourada de erosão nem a nuvem de centenas de blocos da experiência v112.
- O laboratório acrescenta apenas uma camada discreta de quadradinhos recortados da capa, com tamanho inicial 1,35×, queda curta e rotação moderada.
- A camada de quadradinhos só é ativada quando o laboratório define `snapshot.fragmentScale`; a exclusão normal não recebe esse parâmetro e mantém o comportamento original.
- A página `teste-desfragmentacao.html` e a versão autossuficiente `teste-desfragmentacao-offline.html` continuam separadas do acervo.
- Regressão: `npm run test:desfragmentacao`; catálogo/lombadas: `npm run test:catalogo`.
- Cache PWA de teste: `aurora-v113`. Nenhum dado de livros é apagado.

## Laboratório de desfragmentação v112

- As páginas `teste-desfragmentacao.html` e `teste-desfragmentacao-offline.html` contêm somente um livro cenográfico, fora do acervo real. A segunda é um HTML autossuficiente para abrir localmente no Android, sem depender de outros arquivos.
- O botão **Excluir livro de teste** executa a animação e restaura a mesma demonstração ao terminar. Não chama a rotina de exclusão da Aurora.
- A página não usa IndexedDB, LocalStorage, importação, progresso de leitura ou arquivos do usuário.
- A desfragmentação v112 começa no topo, desce em uma frente irregular e usa blocos maiores recortados da própria arte, com gravidade, rotação, poeira fina e uma linha de erosão iluminada.
- O controle **Tamanho dos blocos** permite comparar a escala dos quadrados antes de aprovar a animação.
- Regressão: `npm run test:desfragmentacao`; regressão de catálogo/lombadas: `npm run test:catalogo`.
- O Service Worker usa cache isolado `aurora-v112`; os dados do acervo continuam em IndexedDB/LocalStorage e não são apagados.
- O laboratório não aparece na navegação normal da biblioteca. O pacote de prévia é gerado no GitHub Actions; a hospedagem HTTPS pode ser ativada depois nas configurações do GitHub Pages, se necessário.

## Prévia isolada v111

- A regressão focada é executada por `npm run test:catalogo`; `npm test` continua disponível para a suíte completa.
- Após os testes, o GitHub Actions empacota os arquivos estáticos da branch em um artefato de prévia com retenção de 7 dias.
- O pacote é código estático, não uma URL hospedada. Para testar instalação PWA no Android, ele precisa ser servido por HTTPS; abrir o HTML diretamente como arquivo não valida o Service Worker.
- O cache PWA da v112 usa `aurora-v112`. Os dados dos livros permanecem em IndexedDB/localStorage; o Service Worker só renova Cache Storage.

## Atualização v111 — identificação da origem das lombadas no catálogo (24/11/2026)

- O catálogo agora diferencia lombada original extraída do arquivo, lombada reconstruída a partir da capa, aproximação visual da capa e ausência de arte original.
- A reconstrução continua sendo exibida no volume 3D do catálogo, mas recebe identificação explícita e não é apresentada como fotografia da edição.
- A etiqueta é atualizada quando a estante termina de preparar a textura da lombada.
- Alteração restrita ao catálogo e à identificação da arte. Não modifica o modelo 3D principal, os leitores, os arquivos importados, o IndexedDB ou o localStorage.
- Testes focados de catálogo, lombadas e preservação: `npm run test:catalogo`.
- Suíte completa do repositório: `npm test`. No primeiro diagnóstico da v111, ela executou 66 testes: 26 passaram, 23 falharam e 17 foram ignorados. Há expectativas antigas de versões anteriores e falhas de outras áreas; esse passivo permanece visível e precisa de triagem própria.

## Atualização v89 — instalação PWA no Android (21/11/2026)

- Corrigida a instalação inicial: o Service Worker é registrado imediatamente, sem aguardar todos os recursos da página terminarem de carregar.
- O cache obrigatório inicial foi reduzido de dezenas de versões e arquivos para a página principal e um pequeno conjunto de recursos do PWA. Os leitores e imagens continuam sendo guardados em cache sob demanda.
- Manifesto versionado e ícones declarados explicitamente para os usos normal e maskable, além de favicon para a aba.
- Sem alterações em livros 3D, leitor PDF, EPUB, audiolivro, dados importados, IndexedDB ou localStorage.
- Verificação final da instalação deve ser feita no Chrome do Samsung S24 FE.

## Atualização v88 — Biblioteca Aurora instalável como PWA (21/11/2026)

- A estante principal registra o Service Worker, que já existia, para permitir instalação e reutilização offline de recursos visitados.
- Manifesto com identificação estável, nome, abertura na estante e ícones PNG 192/512 px, incluindo ícone seguro para máscara no Android.
- Botão **Instalar aplicativo** no celular: usa o diálogo nativo quando disponível e orienta pelo menu do navegador nos demais casos.
- Tela inicial em modo standalone, sem Play Store. Recursos externos (busca online, bibliotecas CDN ainda não carregadas) continuam dependendo de conexão.
- Nenhum dado de localStorage ou IndexedDB é apagado. Livro 3D, folheio PDF, leitor EPUB, audiolivros e personalizações não foram alterados.

# Biblioteca Aurora

## Atualização v87 — personalização por categorias na nova estante

- O editor de nova estante agora separa Estantes, Flores, Vasos, Velas, Decoração, Fotos, Iluminação e Camadas, seguindo as ferramentas do vídeo.
- Foram integrados PNGs transparentes de jiboia em vaso marfim, par de velas e globo vintage. Os objetos podem ser arrastados, redimensionados, girados, removidos e recuperados com Desfazer.
- A categoria Foto permite adicionar uma imagem do aparelho de até 900 KB. A montagem fica salva no próprio dispositivo.
- A estrutura de madeira, as seções, o armazenamento de estantes e os recursos existentes da Biblioteca Aurora foram preservados.

## Atualização v65 — piloto isolado do Atlas veterinário (18/11/2026)

- Nova categoria **Medicina Veterinária**, inicialmente vazia, e atalho **Testar Atlas veterinário** em **Importar livros**. O atalho seleciona a categoria e abre o seletor de PDF do próprio aparelho.
- O PDF é importado somente quando o usuário seleciona um arquivo que já possui. Nenhum livro de terceiros é incluído no repositório, transferido para servidor ou redistribuído pelo aplicativo.
- Após importar, o mesmo leitor PDF e livro 3D da Aurora são usados, com a capa extraída da primeira página e o arquivo guardado localmente no navegador. O livro aparece na categoria veterinária.
- Não foram alterados os componentes de folheio, as páginas, as animações, o exemplar piloto **Razão e Sensibilidade** ou os arquivos das outras categorias.
- Backup do GitHub: `backup-aurora-antes-piloto-veterinaria-20261118`.

# Biblioteca Aurora

## Atualização v64 — dobra do PDF sem encurtar as pontas

- Em **Razão e Sensibilidade**, a v63 ainda deixava a página dobrada com um retângulo mais curto que o livro. O defeito vinha do deslocamento **vertical residual** do StPageFlip durante cada quadro da virada; a tela parada já estava correta.
- A ponta superior/inferior agora percorre a animação a menos de um pixel da borda da folha, tanto por botão quanto por arraste. A coordenada horizontal e os 900 ms não mudaram. Um afastamento mínimo protege os cálculos geométricos do motor.
- A aparência estática, a proporção original do PDF, os três temas, os controles, o progresso, o livro 3D e os outros arquivos continuam intactos. Testar a virada no S24 FE antes de estender o efeito.
- Backup para retorno: `backup-aurora-v63-antes-corrigir-altura-folheio-20261117`.

## Atualização v63 — bordas da folha na virada do PDF

- Em **Razão e Sensibilidade**, o recorte superior/inferior observado durante a dobra vinha da trajetória vertical de dez por cento da altura usada pelo próprio StPageFlip, e não do tamanho da imagem do PDF. O trajeto vertical da ponta agora é suavizado para aproximar a folha das bordas do volume enquanto ela gira.
- Não alteramos o PDF, nem o movimento horizontal da página, nem o motor StPageFlip e seus 900 ms. Os modos claro, sépia e noturno, as sombras, os marcadores, o progresso e o 3D permanecem.
- Apenas o piloto PDF no celular utiliza esse ajuste. EPUB, TXT, audiolivros e os outros PDFs não foram modificados.
- Backup: `backup-aurora-v62-antes-ajuste-dobra-pdf-20261117`.

## Atualização v62 — folha e livro físico sem molduras desiguais

- No piloto **Razão e Sensibilidade**, corrigida a diferença de cor que deixava o PDF branco parecendo menor que a folha sépia: o fundo do papel é uniforme do início ao fim, sem deformar o texto ou as ilustrações originais.
- A capa e o miolo 3D continuam visíveis ao fundo, com menos sobra nas bordas superior e inferior. As fibras do corte lateral, a curvatura esquerda e a perspectiva permanecem.
- A correção acompanha a folha durante o movimento original do StPageFlip e preserva seus 900 ms, o modo claro/noturno, os marcadores e o progresso. Outros livros não foram alterados.
- Backup para restaurar a versão anterior: `backup-aurora-v61-antes-ajuste-folha-serpia-20261117`.

## Atualização v61 — superfície da folha com altura integral

- No livro piloto **Razão e Sensibilidade**, cada página do PDF agora é desenhada numa folha digital com a mesma proporção da página física do StPageFlip. PDFs com páginas de formatos diferentes deixam de gerar faixas visíveis em cima ou embaixo quando a folha gira.
- O desenho da página mantém suas proporções, centralizado na folha. A tonalidade claro/sépia/escuro é aplicada à superfície completa, inclusive aos cantos e às margens.
- As faixas de encadernação esquerda e de corte de folhas direita acompanham toda a altura do livro, sem vazios nas pontas.
- Preservados o livro 3D, a largura original do leitor, a virada de 900 ms, o texto, os marcadores e o progresso de leitura. Os outros livros continuam sem essa alteração piloto.
- Backup reversível: `backup-aurora-v60-antes-correcao-altura-folheio-20261117`.


## Atualização v60 — página inteira e acabamento 3D só nas margens

- No exemplar piloto **Razão e Sensibilidade**, restaurada a largura original do PDF no celular: antes o acabamento reservava 54 pixels e diminuía as letras e imagens.
- Nova folha esquerda discretamente curva e sombra progressiva no encontro da encadernação, limitada à margem sem escrita.
- Na borda direita, corte de folhas mais nítido com textura compartilhada do livro 3D, relevo e faixa da capa original no fundo. O acabamento inferior fica restrito aos últimos três pixels.
- Nenhuma camada toca o texto central ou altera o motor StPageFlip, a duração de 900 ms, o progresso ou os marcadores. As demais obras permanecem como antes.
- Backup para retorno: `backup-aurora-v59-antes-pagina-integral-curvatura-20261117`.


## Atualização v59 — livro aberto sem cobrir as letras

- Exemplar piloto: **Razão e Sensibilidade**. A curva artificial que ficava sobre o texto durante o folheio foi removida. A porção esquerda agora é uma folha física atrás da página de leitura, visível apenas na margem.
- Mais profundidade no canto externo direito, com a contracapa original ao fundo e as fibras dos cortes de páginas na resolução adequada para celulares de alta densidade.
- Preservados o PDF original, o gesto e os 900 ms da virada de folhas, os ajustes de leitura, marcadores e progresso; os demais livros permanecem iguais.
- Backup reversível: `backup-aurora-v58-antes-miolo-aberto-sem-sobreposicao-20261117`.


## Atualização v53 — catálogo com livros 3D

- Os cartões de todos os catálogos exibem um volume físico inclinado, com capa original preservada, lombada, corte vertical de folhas e reflexos suaves. No celular, a grade passa a duas colunas para aumentar as capas sem cortes.
- Arraste horizontalmente a capa para girar o volume e ver a contracapa; toque curto para pegar exatamente o mesmo livro 3D que já está na estante. As setas esquerda/direita também giram o volume com o cartão em foco.
- A contracapa original guardada no EPUB ou PDF tem prioridade. Caso não exista, a Aurora usa a contracapa ilustrativa da mesma rotina do visor 3D, devidamente identificada.
- As imagens são usadas na resolução disponível, sem esticar ou cortar títulos. A contracapa é preparada apenas quando alguém começa a virar o volume, preservando a fluidez nos celulares.
- A estante, os arquivos no aparelho, o folheio, o leitor, o progresso, o WebGL e os catálogos por categoria permanecem preservados.
- Backup: `backup-aurora-v52-antes-catalogo-3d-20261117`.

## Atualização v52 — capa real de “É assim que acaba”

- A prioridade permanece com a imagem real embutida no EPUB. A extração também reconhece imagens de capa com tipo MIME incompleto e arquivos de capa inequívocos dentro do ZIP mesmo fora do índice.
- Se o EPUB de **É assim que acaba**, de **Colleen Hoover**, realmente não fornecer uma capa utilizável, o aplicativo pode recuperar a capa tradicional brasileira do ISBN **9788501112514** em alta resolução, com alternativa na Open Library. A imagem é armazenada localmente para o livro 3D, a lombada e o catálogo funcionarem offline.
- A recuperação é aplicada a livros recém-importados e aos já guardados neste aparelho que ainda tinham capa ilustrativa; livros com capa original permanecem intocados.
- Se a capa online não puder ser obtida, a ilustração anterior é preservada e haverá nova tentativa numa visita posterior apenas para esse título.
- Foi normalizada a navegação da raiz no service worker, atualizada para a versão 52. O folheio, as estantes, o leitor EPUB/PDF e os dados de leitura continuam preservados.
- Backup de retorno: `backup-aurora-v51-antes-capa-hoover-20261117`.

## Atualização v51 — nova estante e Romance hot

- A categoria **Romances picantes** passa a se chamar **Romance hot**, preservando todos os livros já guardados no identificador interno `adulto`.
- Nova categoria **Filmes inspirado em livros**, inicialmente vazia e com o mesmo acabamento físico das demais. Livros PDF, EPUB, TXT, audiolivros e outros suportados podem ser guardados nela.
- A nova categoria aparece no menu de importação, no seletor de categoria do livro 3D e no botão Catálogos da prateleira.
- Foram mantidos o leitor, o folheio, a capa/lombada original, a organização, os catálogos, o progresso e as demais personalizações.
- Backup de retorno: `backup-aurora-v50-antes-nova-estante-20261117`.

## Atualização v50 — lombadas com detalhes reais das capas em todas as estantes

- As estantes compartilham o mesmo acabamento premium, independentemente da categoria. Cada volume conserva largura, altura, inclinação e capa próprias.
- Quando a edição tem capa, a lombada ilustrada preserva as cores **e incorpora uma faixa suavizada da arte da capa original**, acrescentando detalhes específicos sem esticar toda a fotografia nem sacrificar a leitura do título.
- Lombadas reais fornecidas pelo exemplar nunca são substituídas. Capas provisórias permanecem identificadas como ilustrativas e não imitam uma edição específica.
- O leitor de EPUB agora reconhece também uma capa incorporada na primeira página XHTML sem sinalização de capa no índice do arquivo. O aplicativo tenta recuperar automaticamente as capas antigas em segundo plano uma vez na versão 50.
- Não são realizadas pesquisas externas pelos títulos da biblioteca. Livros sem imagem de capa no arquivo permanecem com a ilustração individual até receberem uma fotografia verdadeira.
- Visor 3D WebGL, folheio, leitura, progresso e catálogos continuam inalterados.
- Backup de retorno: `backup-aurora-v49-antes-unificacao-visual-20261116`.

## Atualização v49 — cores autênticas nas lombadas e capas recuperadas

- A lombada gerada agora examina **toda a capa original**, dando peso às cores da ilustração, mesmo quando as margens são pretas ou brancas. Não troca mais o matiz por cinza/preto/creme para tentar forçar contraste de texto.
- Quando uma imagem de outro domínio não permite leitura de pixels (CORS), a lombada exibe um fragmento da **própria imagem da capa**, em vez de escolher tecido genérico pelo título.
- EPUBs antigos com capa ilustrativa ou sem capa passam por uma tentativa de recuperar a arte **embutida no arquivo original**, em segundo plano, sem precisar abrir o livro. A tentativa é marcada no aparelho para evitar reprocessamentos em cada visita.
- Se o EPUB não contiver imagem de capa, a ilustração é identificada como provisória e passa a usar uma paleta particular por exemplar, sem fingir ser a capa original. Uma edição só ganha capa original se seus arquivos realmente a contiverem ou se for fornecida a imagem.
- Preservados: capas e lombadas originais, dimensões e ângulos, demais estantes, catálogos, livro 3D, leitores e progresso.
- Backup anterior à alteração: ramo `backup-aurora-v48-antes-cores-lombadas-20261116`.

## Atualização v48 — acabamento realista em todas as estantes

- O acabamento antes exclusivo de **Romances** agora acompanha todas as categorias: madeira iluminada, reflexos sutis, sombras reduzidas e volumes apoiados com perspectivas naturais.
- Cada livro conserva altura, largura, espessura, inclinação e capa próprias, calculadas a partir de seus dados e identificador. Não há uma capa genérica aplicada sobre edições importadas.
- As lombadas reais prevalecem sobre as geradas. As lombadas ilustrativas de alta resolução (v47) continuam funcionando em qualquer prateleira, com título legível.
- Livros on-line e outros formatos que já trazem capa ou lombada também mostram sua face física original na estante, sem alterar o leitor correspondente.
- Categorias, catálogos, organização, toque para retirar o livro, livro WebGL 3D, folheio e progresso permanecem intactos.
- Backup de retorno: ramo `backup-aurora-v47-antes-estantes-unificadas-20261116`.

## Atualização v47 — lombadas mais nítidas na estante

- Livros importados sem fotografia da lombada recebem uma textura própria desenhada em canvas, em alta resolução, baseada nas cores da capa. Acabamentos variam entre filetes, faixas, losangos e estrelas.
- Títulos são impressos na textura para reduzir borrões e serrilhados. A acessibilidade mantém o nome completo no botão do livro.
- Capas e fotos originais de lombada não são substituídas. Se a imagem remota não permitir leitura de pixels, usamos uma cor de tecido determinada pelo título, sem deformar a capa.
- Desenho preparado em pequenos grupos e com cache limitado para preservar o desempenho do celular.
- O modo offline guarda a página principal antes da ativação, tolera falhas de arquivos secundários e permite recuperar a biblioteca do cache após seis segundos sem resposta da rede.
- A versão anterior pode ser restaurada do ramo `backup-aurora-v46-antes-lombadas-20261116`.

## Atualização v46 — acabamento de estúdio no livro 3D

- O visor físico usa mapeamento de tons neutro para reproduzir as cores das capas com mais fidelidade, iluminação suave com reflexos largos e sombra difusa discreta. Aparelhos com pouca memória mantêm a iluminação convencional.
- Contracapas ilustrativas e lombadas geradas recebem texturas em resolução dobrada; fotos originais de frente, verso e lombada continuam tendo prioridade, sem copiar a capa da frente para o verso.
- O livro gira com inércia curta, limitada e independente da taxa de atualização da tela. A animação de abertura é mais suave e respeita a preferência por movimento reduzido.
- Mantidas as fibras verticais do corte das páginas, o visor CSS de compatibilidade, os arquivos importados, leitores de PDF/EPUB/TXT, catálogos e progresso.
- Backup anterior à alteração: ramo `backup-aurora-v45-antes-realismo-3d-20261116` no GitHub. A versão 45 permanece intacta para eventual restauração.

## Atualização v45 — corte natural das folhas e contracapas EPUB

- O livro físico 3D mostra microfiletes **verticais** no corte das páginas, com fibras, pequenos riscos, manchas discretas perto da encadernação e luz nas bordas. As superfícies de cima e de baixo continuam com orientação própria. O mesmo acabamento funciona no WebGL e no visor CSS de compatibilidade.
- Contracapas originais de PDF continuam sendo recuperadas somente quando a própria edição as oferece. Agora EPUBs também procuram imagens expressamente identificadas como `backcover`, `contracapa` ou equivalente, sem confundir uma página do texto com a contracapa.
- Os novos EPUBs guardam a imagem original do verso no mesmo registro do livro. EPUBs antigos procuram essa imagem ao serem abertos pela primeira vez, sem duplicar o arquivo no telefone.
- Quando não há contracapa identificável, permanece a **contracapa ilustrativa**, marcada como tal; não é apresentada como arte original.
- Preservados os livros, capas, catalogação por categoria, rotação 3D, toque para abrir, leitura e progresso.

## Atualização v44 — catálogos por prateleira

- Ao lado do título de **cada** categoria há a ação **Catálogos**, substituindo a linha decorativa e o botão antigo **Ver original** na primeira prateleira.
- O catálogo abre na própria Aurora, exibe as capas em uma galeria de três colunas no celular e oferece **Mais capas** quando há muitos livros.
- As capas mostradas são as **mesmas dos arquivos importados** da prateleira, sem copiar livros nem ocupar espaço adicional com outros arquivos. Para livros sem capa, aparece a capa identificada como ilustrativa, nunca como original.
- O catálogo lê diretamente as lombadas da categoria, incluindo PDFs, EPUBs, TXT, áudios e livros on-line; quando algum livro entra, sai ou muda de prateleira, a galeria acompanha a mudança.
- Tocar numa capa equivale a pegar o mesmo livro na estante: preservados o voo até o visor 3D, a rotação, a descrição, a leitura e o progresso.

## Atualização v43 — acabamento de livro físico e iluminação delicada

- No visor 3D de todos os livros, o corte lateral das páginas ganhou filetes **verticais**, como folhas vistas de pé. O topo e a base usam outra orientação de textura para continuar naturais.
- Quando a edição não contém contracapa, ela passa a ter uma versão ilustrativa com título, autor, texto da edição quando disponível e um **código de barras apenas decorativo**, sem ISBN inventado. Contracapas originais têm prioridade.
- A sala do livro tem fundo creme ligeiramente mais luminoso e sombras mais suaves, inclusive no modo CSS de compatibilidade.
- A primeira prateleira experimental ficou mais iluminada, com sombras menos carregadas e inclinações individuais discretas. O botão para comparar com o visual original continua funcionando.
- Mantidos: capa original, capa real do verso quando houver, livro 3D giratório, abertura, todos os leitores e arquivos importados.

## Atualização v42 — comparação de uma prateleira mais realista

- Apenas **Romances**, a primeira prateleira, recebeu um visual experimental com iluminação de madeira, sombreamento mais profundo, volumes com alturas e espessuras distintas, detalhes finos nas lombadas e capas reais preservadas.
- O botão **Ver original / Ver realista** no cabeçalho de Romances permite comparar os dois estilos imediatamente. A preferência fica salva somente no navegador do usuário; o teste começa ativado.
- As outras prateleiras, todos os livros importados, capas originais, interação de pegar e girar em 3D, página de leitura e sistema de organização continuam como estavam. A biblioteca pode voltar ao visual original sem perder dados.

## Atualização v41 — sala creme e sinopse à vista

- As duas apresentações do livro 3D usam o mesmo fundo creme quente, mais próximo da madeira e dos detalhes dourados da biblioteca. Os textos são marrom-escuro para manter a leitura confortável.
- Títulos, autores, comandos e sinopses receberam tipografia de inspiração editorial, em famílias serifadas elegantes. Os comandos continuam sem molduras.
- A descrição abre automaticamente ao pegar qualquer livro no visor 3D, tanto no visor principal quanto no de PDF, e pode ser fechada ao tocar no título da descrição.
- As capas, a movimentação 3D, a navegação de páginas, os ajustes de leitura e os livros já importados foram preservados.

Biblioteca pessoal PWA, hospedada no GitHub Pages, com estante realista, livros por categoria, PDF e TXT e visualização 3D.

## Edição 40: um mesmo padrão para PDF, EPUB e TXT

- O visor 3D da estante principal e o visor 3D interno dos PDFs agora têm fundo **off-white**, letras escuras e detalhes dourados discretos. Os controles Estante, categoria e Descrição ficam sem moldura, inclusive ao voltar da leitura.
- Para evitar as folhas transparentes, o EPUB/TXT passou do renderizador HTML do St.PageFlip para o **renderizador Canvas** (`loadFromImages`): o texto e as ilustrações são primeiro pintados em folhas JPEG sem canal alfa, e o próprio motor faz a dobra, as sombras e o brilho. O PDF preserva seu folheio original que já funcionava.
- Os leitores PDF, EPUB e TXT oferecem botões inferiores com **↶ / ↷**, contagem central, marcador no topo e painel Aa com o mesmo modelo de fonte, tamanho, entrelinha, papel Claro/Sépia/Noturno, som e narração. O EPUB não mostra mais os controles de capítulos; ao terminar uma parte, Próxima avança para a seguinte.
- As preferências visuais passam a ser compartilhadas via `aurora-reading-preferences-v2` no mesmo aparelho. Opções especiais do PDF (zoom, texto adaptado e página direta) ficam recolhidas em "Opções adicionais do PDF". As fontes e entrelinhas alteram PDFs somente quando o arquivo permite **Texto adaptado**; páginas digitalizadas conservam a aparência original e zoom.
- Os livros importados não foram alterados, nem os capítulos, as capas originais, as descrições e as informações de progresso salvas.

## Uso no celular

### EPUB: páginas e capítulos completos

**Correção de capítulos ilustrados (edição 36):** alguns EPUBs apresentavam a frase “Este capítulo não contém texto selecionável” porque o extrator antigo descartava as imagens dos capítulos. `aurora-formatos.js` agora lê textos, legendas e imagens do próprio EPUB na ordem correta; o leitor apresenta ilustrações em folhas físicas separadas, sem carregar endereços externos. Capítulos realmente vazios de navegação ou frontispício são ignorados ao avançar ou voltar, sem interromper o livro em uma página falsa. Também foi corrigido o gesto de deslizar, que antes ficava preso ao elemento de página removido durante a reconstrução do livro. Imagens de capas e EPUBs previamente importados continuam armazenados no aparelho; não é necessário baixar novamente. Arquivos específicos com DRM, estrutura fora do padrão ou desenhos SVG especiais ainda podem exigir análise do próprio EPUB.

**Leitura aprimorada (edição 35, 15/11/2026):** o EPUB mantém o mesmo visor 3D do PDF, mas agora também aproxima o visual do leitor: folhas maiores e centralizadas, papel com sombras, número da página, barra compacta de progresso, tipografia clássica e opções de fonte, tamanho, espaçamento e tema. Corrigido um defeito de reconstrução do componente PageFlip que podia fazer um capítulo EPUB aparecer vazio após a primeira mudança de página ou capítulo. A medição da paginação respeita as quebras de linha reais e reserva espaço para a numeração. Os leitores continuam independentes porque o PDF preserva a diagramação fixa original e o EPUB adapta o texto à tela.

**Som de folhas:** `aurora-som-folhas.js` sintetiza dois ruídos muito suaves de papel no próprio aparelho, sem rede e sem arquivos de som. O áudio é iniciado mediante gesto do usuário, durante o folheio de PDF ou EPUB e nas trocas de páginas TXT. Em PDF, EPUB e TXT no leitor unificado, pode ser desativado em **Aa → Som suave de folhas ao virar**; a preferência é compartilhada. Os botões **Estante** e **Romances** do visor 3D usam letra clássica inclinada sem caixa nem contorno (edição 39). PDFs existentes, seu folheio físico e os livros já importados não são convertidos nem apagados.

**Entrada 3D unificada (edição 34, refinada na 39):** toda lombada adicionada à estante deve passar pelo mesmo volume físico e animação antes de abrir seu leitor. Isso inclui PDF e EPUB locais, TXT importado e referências de livros online. Ao abrir a capa de um TXT, a Aurora usa o mesmo leitor de papel opaco do EPUB; ao abrir a capa de uma obra online, segue para `ler-online.html`, mantendo os arquivos na fonte original. Audiolivros com capa também seguem o visor. Livros demonstrativos sem conteúdo integral apresentam uma capa explicitamente identificada como **DEMONSTRAÇÃO**, sem afirmar que a obra completa foi instalada.

O visor gera capas ilustrativas para edições sem imagens e, se uma capa remota não carregar, preserva a entrada 3D usando uma capa local. A seleção de categoria de livros TXT ou online atualiza respectivamente `aurora-txt-categories` e `aurora-online-books-v1`; PDFs e EPUBs continuam utilizando IndexedDB. Os leitores de PDF, EPUB, TXT e online permanecem com suas características individuais; apenas a retirada, rotação e abertura do livro foram padronizadas.

**EPUB também passa pela estante 3D:** ao tocar em um EPUB importado, a Aurora usa o mesmo voo até o centro da tela, a rotação e a abertura do livro que já existiam para PDF. Quando o EPUB traz uma capa embutida, ela é usada no volume 3D. Para versões que não declaram a capa corretamente, o importador procura também imagens identificadas como `cover`/`capa` e referências `guide` de EPUB 2. Se realmente não houver capa, cria uma arte tipográfica identificada **CAPA ILUSTRATIVA • EPUB**; ela não finge ser a capa original de uma edição física.

EPUBs importados antes dessa atualização **não precisam ser baixados novamente**: ao tocar em um deles sem imagem, a Aurora tenta recuperar a capa do arquivo que já está no IndexedDB, salva a correção e abre o mesmo visor físico. Isso não modifica os PDFs existentes nem o conteúdo do EPUB. O leitor de capítulos `ler-epub.html` continua separado, iniciado ao abrir a capa 3D.

O leitor `ler-epub.html` tem controles **‹ Anterior / Próxima ›** que passam pelas páginas e avançam automaticamente ao próximo capítulo quando o atual termina. As setas do teclado e o gesto lateral também funcionam; se a biblioteca de animação externa estiver indisponível, os controles continuam funcionando no modo de leitura simples. O efeito de folhear é mantido quando o PageFlip carrega.

Os EPUBs são percorridos na ordem `spine` do pacote, com leitura de parágrafos e blocos XHTML. Para arquivos grandes, apenas 24 folhas opacas são montadas no visualizador de cada vez, evitando sobrecarregar o celular. Arquivos continuam locais no IndexedDB e o progresso salvo segue sendo recuperado. O service worker também permite reabrir a URL do leitor com `?livro=...` offline, depois de os recursos terem sido instalados em cache.

EPUBs compostos somente por fotografias das páginas, com DRM ou estrutura corrompida podem precisar de um tratamento próprio e de um arquivo de teste do usuário. Não alteramos o leitor PDF, o exemplar 3D nem as páginas físicas existentes.

### Minha biblioteca particular (Notion)

Na estante e em **Explorar livros**, o botão **Minha biblioteca particular** abre `minha-biblioteca-privada.html`. O proprietário pode informar o endereço HTTPS do seu Notion Site e salvá-lo **somente no armazenamento local do navegador** (`aurora-private-notion-link-v1`), ou abrir um link pessoal de conexão usando o fragmento `#conectar=<URL codificada>`. Esse fragmento é removido imediatamente da barra de endereço depois de ser lido. **Não inclua o endereço de uma biblioteca paga no código público nem no service worker.** Outros leitores não recebem a configuração.

A página salva um atalho particular para abrir o Notion Site e usar a própria busca do catálogo, sem tentar ler a tabela via API, contornar login ou copiar PDFs e EPUBs. O catálogo testado recusou a incorporação em iframe, portanto não se deve exibir um quadro vazio ou erro de conexão; o botão abre diretamente o Notion em uma aba. Consulta integrada pela mesma caixa de pesquisa da Aurora só será possível com acesso autorizado da integração à base do Notion e hospedagem segura dos tokens, ou código oficial de incorporação fornecido por quem administra o site. Quem compartilha apenas um link de visualização de um workspace externo não concede acesso à API do banco de dados.

### Explorar livros online (sem baixar automaticamente)

Na página principal, **⌕ Buscar livros** abre `explorar-livros.html`. A pesquisa consulta, em paralelo, até quatro acervos de livros (Wikisource, Open Library, Wikilivros e obras do Project Gutenberg catalogadas pelo Internet Archive). Para audiolivros, consulta o LibriVox e, caso falhe, o catálogo de gravações do Internet Archive. Resultados aparecem dentro da Aurora, sem links externos visíveis na busca. As APIs externas podem estar indisponíveis ou sujeitas a bloqueios de CORS no navegador. É possível escolher português ou todos os idiomas.

A pesquisa começa em **Português** e só muda para outros idiomas se o leitor escolher. Edições que não declaram português nos metadados não são exibidas no filtro português. As miniaturas das edições digitalizadas vêm do catálogo oficial da origem, quando existem; obras textuais sem imagem usam uma capa tipográfica que **não é apresentada como capa original**. O leitor de texto oferece tamanho de letra, papel claro, sépia e modo noite, com preferências salvas no navegador e gesto horizontal para mudar de página.

**Baixe Livros (`www.baixelivros.com.br`)**: o site oferece edições em português, mas não disponibiliza uma API pública de integração confirmada nem autorização genérica para embutir seus PDFs em aplicativos de terceiros. Em especial, a tradução de *Persuasão* de Vitória Gomes Menezes (Baixe Livros, 2026) tem direitos próprios e distribuição autorizada na plataforma de origem. Até existir autorização expressa, **não copiar, incorporar, baixar em massa nem redirecionar de modo disfarçado** esses exemplares pela Aurora. A inclusão do acervo como uma fonte integrada precisa ser negociada com os titulares; o pedido do proprietário da Aurora é manter o usuário dentro do aplicativo.

Ao tocar em **Ler na Aurora** ou **Ouvir na Aurora**, abre-se `ler-online.html`: textos livres do Wikisource/Wikilivros são apresentados em folhas navegáveis; digitalizações públicas do Internet Archive/Open Library usam o leitor incorporado disponibilizado pelo próprio acervo; audiolivros usam o player incorporado ou as faixas do LibriVox. O usuário continua no endereço da Aurora. A incorporação de livros digitalizados ainda pode mostrar marcas do leitor original e algumas edições podem exigir acesso específico. O botão **Adicionar à estante** guarda **apenas metadados e identificação do acervo** no `localStorage` (`aurora-online-books-v1`), sem baixar automaticamente PDF, EPUB, MP3 ou imagens. O livro aparece com a etiqueta **ONLINE**, e a lombada abre o leitor da Aurora. **Organizar livros → Excluir** remove a referência.

O livro 3D existente e seu folheio permanecem para PDFs e EPUBs importados. As referências online não substituem o livro 3D nem ficam offline automaticamente. O projeto não incorpora páginas do site Project Gutenberg; usa apenas digitalizações permitidas pelo Internet Archive. As fontes exigem atribuição, condições de reprodução ou verificação de domínio público conforme o caso. Há uma área **Fonte e direitos desta edição** dentro do leitor. No Wikisource, o botão **Baixar somente este capítulo (TXT)** permite um download manual opcional; o livro completo não é baixado sozinho.

1. O aplicativo abre diretamente na **estante principal**. Toque em **Importar livros** nela, sem passar por outra estante.
2. Escolha a categoria e o formato **PDF** ou **TXT**.
3. O livro importado aparece na prateleira correspondente, ao lado dos demais.
4. Para um PDF, toque na lombada e veja o exemplar 3D com a capa da própria edição, título e autor. Arraste horizontalmente para girar ou toque no livro para abrir o leitor. A página, o marcador e o tempo de leitura são preservados. Rolar a página não muda a escala do modelo.
5. Para mudar a categoria do PDF, use o seletor **Romances** ao lado do botão **Estante**, no alto da vitrine.
6. **Descrição do livro** começa fechada, abaixo do exemplar. Toque para mostrar autor, origem, data de primeira publicação e uma apresentação da história. Clássicos reconhecidos recebem dados editoriais, e outros PDFs mostram apenas os metadados presentes no arquivo, sem inventar fatos.
7. Na página principal, use **Organizar livros** para mover os volumes dentro da categoria. Eles ficam sempre em pé.
8. Use **Meu ambiente** para mudar a iluminação, o tema e as plantas e **Minhas leituras** para acompanhar os livros e sua meta. Esses painéis e a organização têm um botão pequeno **← Estante** para voltar ao acervo.

### Fidelidade a uma edição real

A primeira página do PDF é usada como imagem inicial da capa. Nas importações antigas sem capa salva, a vitrine tenta recuperá-la diretamente do PDF já guardado, sem perder o arquivo nem o progresso de leitura. A imagem original do PDF fica visível no livro CSS até a textura WebGL estar realmente carregada e renderizada. Se a textura WebGL falhar, o livro compatível mantém a imagem; se a capa salva estiver inválida, o app tenta reconstruí-la a partir do PDF. Nenhuma capa marrom genérica substitui a capa original durante o carregamento. Para a **contracapa**, o importador verifica se a última página do PDF parece conter a imagem da edição, e o visor faz a mesma verificação nos PDFs já salvos. Ele ignora finais de romance em texto ou PDFs digitalizados em que não há como reconhecer a contracapa com segurança. Um PDF não informa necessariamente como são a lombada, a contracapa ou o acabamento da edição à venda. Por isso, a reprodução **exata** dessas partes requer fotografias da **mesma edição física**. Fotos de livros já cadastradas na versão anterior são preservadas; o painel para adicionar novas fotos foi retirado da vitrine conforme solicitado. Quando não existem fotos, a lombada e a contracapa exibem uma aproximação neutra, sem simular que são originais.

A estante mantém os volumes na vertical. O 3D em WebGL modela capas, miolo, lombada e verso como faces distintas, evitando espelhar a arte da frente quando o livro gira. Em navegadores sem suporte a WebGL, há um modo 3D por CSS com as mesmas imagens.

### Etapa 1: livros individuais na estante

Os PDFs importados agora têm volumes próprios na estante principal, com altura e largura calculadas por exemplar, espessura aproximada pelo total de páginas, sombras de contato com a madeira, topo do miolo e uma face de capa que usa a imagem **original do arquivo**. Em computadores, passar o ponteiro ou focar o livro o destaca e revela sua capa física; no celular, tocar abre o exemplar como antes. A foto da lombada, quando já cadastrada, continua tendo prioridade. Na ausência dessa foto, exibimos somente uma faixa derivada da borda da capa original, sem afirmar que ela seja a lombada comercial da mesma edição.

Esta é a primeira etapa da evolução visual. As próximas são a transição animada da prateleira para a vitrine 3D e os refinamentos físicos do leitor, em incrementos independentes.

Os quatro gêneros são Romances, Romances picantes, Ficção e aventuras e Autores brasileiros. Os títulos pré-instalados são apenas demonstrações visuais, não arquivos completos.

## Onde ficam os arquivos

- PDFs, capas, fotografias e metadados das edições: IndexedDB `aurora-pdf-library`, nas stores `books` e `progress`, mantendo a versão 2.
- TXT importados: `localStorage` em `aurora-books`; categorias em `aurora-txt-categories`.
- Páginas do leitor TXT: chave `aurora-page-v2:` seguida do título; o progresso salvo na antiga chave `aurora-page:` é migrado ao abrir o livro.
- Anotações antigas (preservadas, mas sem painel na vitrine): chave `aurora-notes:` por livro; preferências em `aurora-room-v1` e `aurora-shelf-order-v1`.
- Nenhum PDF importado é enviado ao GitHub ou para outro servidor. É necessário abrir **o mesmo endereço no mesmo navegador e aparelho** para acessar os livros locais.

Para ler PDF e renderizar o volume 3D pela primeira vez, é preciso estar conectado à internet para carregar as bibliotecas PDF.js, PageFlip e Three.js. O service worker guarda recursos acessados para uso posterior quando disponíveis.

### Edição 37: folhas maiores em todos os leitores

O percurso estante → exemplar 3D → leitura é mantido para PDF, EPUB e TXT importados, e para os títulos online adicionados à estante. O PDF conserva suas páginas físicas e o leitor existente. No EPUB, o painel **Aa** reúne capítulos, voz, fonte e tema; a folha usa a altura livre e mantém o folheio com som. No TXT, o celular exibe **uma folha larga por vez** (duas no computador), com fonte, tema e voz no botão **Aa**, além do som de páginas. Para textos Wikisource/Wikilivros, a folha ocupa mais da tela, as opções ficam recolhidas e a passagem de página também emite som.

Audiolivros continuam com seus controles de reprodução. Digitalizações de fontes externas incorporadas por iframe mantêm o visual próprio do serviço de origem, que a Aurora não consegue modificar. Nenhuma importação antiga precisa ser repetida para receber os novos controles.

### Edição 38: acabamento do EPUB e títulos legíveis

Os três temas do EPUB (Claro, Sépia e Noturno) agora apresentam **exatamente um botão selecionado** e são aplicados às folhas sem remover classes que o motor de folheio usa. A sombra da folha foi reduzida para evitar aspecto acinzentado e excessivamente translúcido durante o giro. O ruído de virar página ganhou ataque e encerramento mais suaves, com dois movimentos de fricção filtrados, sem arquivo ou serviço externo; a mudança também alcança o leitor PDF e TXT.

As lombadas e os títulos apresentados no 3D e no leitor deixam de mostrar caudas de propaganda, editora, ISBN e códigos, como no nome longo de **A Hipótese do Amor**. Os dados originais ficam preservados no armazenamento do usuário. Capas originais não são alteradas; apenas capas **ilustrativas geradas pela Aurora** podem ser recriadas com o título limpo.

## Desenvolvimento e segurança

Execute `npm run dev -- --host 0.0.0.0 --port 4173 --strictPort` e abra a prévia local.

Antes da etapa de livros físicos foi salva a ramificação `backup-antes-livros-fisicos-2026-11-13`. Ela permite recuperar o código anterior sem alterar PDFs e TXT já guardados nos aparelhos.

Para a correção específica da capa original no 3D, foi salva também `backup-antes-correcao-capas-pdf-2026-11-13`.

Para a unificação da entrada na estante, importação de PDF diretamente da página principal, recuperação de contracapas e botões de volta, foi salva `backup-antes-unificar-estante-2026-11-13`.
# Edição 39: folhas opacas e descrição dos livros

- EPUB e TXT importados usam o mesmo leitor com folhas desenhadas em canvas opaco que o PDF. Isso evita que o texto ou outra folha apareçam através da dobra, mantendo o efeito de curvatura e sombra do St.PageFlip.
- Paginação e pintura compartilham as mesmas métricas de fonte e espaçamento. As ilustrações do EPUB também aparecem sobre papel opaco. A leitura é repartida em grupos de até 24 páginas para controlar a memória do celular.
- A sala 3D continua mostrando os livros antes da leitura. Os controles Estante, categoria e Descrição do livro agora têm escrita serifada sem contornos ou caixas.
- A identificação do título é refeita quando o navegador Android restaura a tela usando Voltar; os nomes extensos de arquivo deixam de reaparecer acima da capa.
- Descrições de obras reconhecidas incluem autor, país, ano, sinopse e referência de páginas quando verificada. Outros arquivos informam formato e paginação disponível; quando faltam dados, o EPUB/TXT apresenta um trecho inicial claramente identificado, sem inventar sinopses.
- A versão 39 renova os arquivos em cache preservando os livros já importados e o progresso de leitura.



### v54 — Catálogos com livros mais encorpados

Os livros do catálogo agora têm espessura de 18 a 26 pixels, calculada proporcionalmente à largura do exemplar (antes 8 a 15 pixels). O ângulo inicial passou de 16° para 22° para mostrar melhor a lombada. O giro por arraste, a contracapa original ou ilustrativa, as capas originais, a abertura da leitura e as duas colunas em celulares foram preservados. Backup: `backup-aurora-v53-antes-livros-mais-grossos-20261117`.


### v55 — Ensaio de abertura interna de Razão e Sensibilidade

Apenas na edição **Razão e Sensibilidade**, o livro WebGL exibe ao abrir uma guarda interna fina com ex-líbris da Biblioteca Aurora no verso da capa esquerda e uma folha de rosto creme com título, autora e ornamento no bloco direito. As texturas de alta resolução são criadas por Canvas 2D e aplicadas às faces internas do modelo. Outros livros permanecem com a abertura anterior. Não houve alteração em `playOpen`, na duração original de 670 ms, na emissão de `aurora:open-book`, no folheio ou no leitor. Backup: `backup-aurora-v54-antes-abertura-razao-20261117`.


### v56 — Folha com curva física no leitor PDF (teste isolado)

Somente o PDF **Razão e Sensibilidade** exibe, no celular, uma faixa estreita e curvada junto à borda esquerda de cada página, sugerindo o verso da folha já virada. A página atual continua ocupando praticamente toda a tela: não se cria um segundo painel nem um livro dividido ao meio. A textura e as sombras do filete seguem os modos **Claro, Sépia e Escuro**. Nenhuma alteração no StPageFlip, na velocidade de virada (900 ms), no progresso salvo, nos marcadores, no áudio ou nas configurações. Os demais livros mantêm o visual anterior. Backup de segurança: `backup-aurora-v55-antes-folha-curvada-20261117`. Após Cláudio validar no aparelho, o acabamento pode ser ajustado ou estendido às demais obras.


### v57 — Profundidade da folha, ensaio em Razão e Sensibilidade

A prova v56 foi refinada no leitor PDF **somente de Razão e Sensibilidade**: a dobra esquerda ficou maior, com a mesma cor do papel e sem as falsas listras; o sombreado é gradual. Um miolo fino mostra o corte das folhas à direita, e a borda da capa original aparece discretamente por baixo. A versão móvel reserva somente uma pequena margem para esse volume, sem dividir a folha de leitura em duas. A geometria do acabamento acompanha zoom, rolagem e orientação; o movimento do StPageFlip permanece com 900 ms e os mesmos comandos. Ao iniciar uma virada, as páginas vizinhas são solicitadas antecipadamente para reduzir a possibilidade de folha sem conteúdo ao final. Os temas claro, sépia e escuro, marcadores, progresso e demais livros foram preservados. Backup: `backup-aurora-v56-antes-curvatura-profunda-20261117`.


### v58 — Acabamento do leitor reaproveitando o livro 3D real

O ensaio de **Razão e Sensibilidade** não desenha mais falsos filetes horizontais em CSS: agora as bordas direita e inferior recebem recortes da própria função `AuroraEditionSurfaces.paperEdgeCanvas('vertical'/'horizontal')`, que já gera as fibras finíssimas do volume WebGL. A base do miolo é lisa e opaca, e a curva esquerda usa sombra suave, papel no mesmo tom da página e uma dobra mais larga. Quando disponível, a capa de trás real do exemplar é usada por baixo do miolo; na ausência dela, mantém-se a capa original. Apenas este PDF em telefone recebe a experiência. StPageFlip, tempo de 900 ms, marcadores, progresso e demais formatos não foram alterados. O código compartilhado é carregado antes do leitor. Backup: `backup-aurora-v57-antes-miolo-3d-compartilhado-20261117`.


## Integração Pages
O laboratório integrado v114 e os refinamentos de poeira v116/v117 estão incorporados à publicação principal `main`.
