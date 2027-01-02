# Império do Cais

Jogo 3D de negócios em terceira pessoa. Você anda e dirige por uma cidade à beira-mar, com porto, baía, pontes, praia, ilhas e pantanal, aluga um ponto, escolhe entre 22 tipos de negócio, põe nome e cor na fachada, atende no caixa e cresce até ter fábrica, navios e ações dos concorrentes. Funciona no navegador, no computador e no celular, e o progresso fica salvo no próprio aparelho.

## Instalar

- No iPhone: abra https://eschrique.github.io/souzel-altamira/ no Safari, toque em Compartilhar e em Adicionar à Tela de Início.
- No Android, no Windows e no Mac: abra o mesmo endereço no Chrome ou no Edge e use Instalar aplicativo, no menu.

Depois de abrir uma vez com internet, o jogo fica guardado no aparelho e funciona sem ela. O celular começa na qualidade Baixa; se o navegador fechar a página por falta de memória, a próxima abertura desce um degrau sozinha.

## Como jogar

- Na rua: WASD ou setas andam e dirigem, segurar Shift trota e depois dispara, segurar C anda devagar, E usa o que está perto, arrastar olha em volta. No celular, o dedo na esquerda anda e na direita olha.
- M, ou "Mapa", abre o mapa. Toque num lugar para traçar o caminho até ele, que também aparece no radar. "Vista aérea" mostra a cidade de cima; toque num prédio para abrir o painel dele.
- Chegue perto de uma fachada com a placa "Aluga-se" e aperte E para começar.
- No mar: entre andando pela areia para nadar; E mergulha, e debaixo d'água C desce, Espaço sobe e o fôlego aparece na tela. Nos píeres, aperte E para alugar um jet ski; a aba Frota vende um. As pontes têm vão para passar por baixo.
- A aba Casas vende seis imóveis. Quanto melhor a casa, mais energia o sono devolve.
- A energia cai durante o dia: coma num restaurante, café ou mercado, ou durma em casa.
- O cartão de objetivo, no canto, diz o próximo passo.

O dia do jogo dura 8 minutos na velocidade normal. O relógio também comanda o sol, as sombras e as luzes da cidade.

As marcas dos concorrentes são de empresas reais, só pelo nome. Valores, ações, lojas e notícias são inventados, e as empresas não têm ligação com o jogo.

## Rodar no computador

Não há etapa de construção. Precisa de um servidor de arquivos e de um navegador com WebGL 2:

    python3 -m http.server 8000

Depois abra `http://localhost:8000`.

    npm test       # regras da economia e da bolsa, e a lista do sw.js
    npm run sw     # refaz o sw.js; rode sempre que mudar um arquivo do jogo

Parâmetros de endereço para conferir a imagem: `?q=alta|media|baixa|minima` escolhe a qualidade, `?hora=18` trava a hora e `?fixo` desliga o ajuste automático de resolução.

## Onde está cada coisa

| Arquivo | O que faz |
|---|---|
| `js/economia.js` | dinheiro, prédios, estoque, caminhões, navios, níveis e objetivos |
| `js/negocios.js` | os produtos e os tipos de negócio |
| `js/rua.js` | personagem, carro, câmera de rua, pedestres e fregueses |
| `js/materiais.js`, `js/arvores.js` | texturas e objetos escaneados, e as árvores |
| `js/loja.js` | móveis, alimentos e embalagens das lojas, juntos numa malha por loja |
| `js/pessoa.js` | modelos humanos animados, dobrados na placa de vídeo |
| `js/bolsa.js` | ações, concorrentes, ranking e compra de empresas |
| `js/malha.js` | ruas, lotes, rotas e trânsito |
| `js/mapa.js` | o relevo: onde é terra, água, praia, ilha e morro |
| `js/atlas.js` | o mapa de tela cheia, o radar e o caminho marcado |
| `js/orla.js` | guarda-sóis, postos de salva-vidas, barcos e farol |
| `js/ceu.js` | atmosfera, nuvens volumétricas, sol, sombras suaves e luz dos HDRI |
| `js/mar.js` | as ondas, os píeres e a física do jet ski |
| `js/agua.js` | desenho do mar: ondas, reflexo, espuma, rastro e gotas |
| `js/jet.js` | os jet skis do jogador e dos píeres |
| `js/casas.js` | os desenhos das casas |
| `js/efeitos.js` | oclusão de ambiente, luz volumétrica, desfoque de movimento e correção de cor |
| `js/geo.js`, `js/cidade.js`, `js/fachada.js`, `js/predios.js`, `js/interior.js`, `js/veiculos.js` | o que aparece na cidade, desenhado com instanciamento |
| `js/ui.js`, `js/jogo.js` | painéis, câmera, toque e laço do jogo |

Economia, negócios, bolsa, malha, mapa e mar não dependem da parte 3D e rodam no Node.

## Créditos

- [three.js](https://threejs.org), licença MIT (`js/vendor/three-LICENSE.txt`), com `fflate`, licença MIT.
- Pessoas e movimentos: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), licença MIT (`data/gente.LICENCA.txt`), convertidos para um formato menor.
- Tijolo, reboco, concreto, asfalto, calçada, objetos de rua, móveis, alimentos e a rocha do recife (coral_ground_02): [Poly Haven](https://polyhaven.com), CC0, reduzidos. Os rótulos das embalagens são inventados e desenhados para o jogo.
- Árvores: [ez-tree](https://github.com/dgreenheck/ez-tree), licença MIT (`data/arvores.LICENCA.txt`).
- HDRIs de [Poly Haven](https://polyhaven.com), CC0, na versão reduzida do pacote `@pmndrs/assets`.
- Fonte Sofia Sans Semi Condensed, licença SIL OFL 1.1.
- Carros, sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): Sport Sedan (sedã e perua), Grand Tourer, Hot Hatchback e Luxury SUV, de [vinish.dev](https://vinish.dev/free-3d-models/), nas versões adaptadas por [Kerbscope](https://github.com/olaheavy-dev/kerbscope); [American pickup truck](https://sketchfab.com/3d-models/american-pickup-truck-2a3afc6780614a819fb575fee959b3ab), de local.yany.
- Van e partes do SUV, CC0: [White Delivery Van](https://mint.gg/free-3d-models/white-delivery-van) e Compact SUV, da Mint, e [High-Roof Delivery Van](https://tevy.dev/models/delivery-van), da Tevy.
- Barcos, sob CC BY 4.0: [ZEFIRO](https://sketchfab.com/3d-models/zefiro-5c29921a556346f09684eadfbc51a91d) e [motoryacht 35](https://sketchfab.com/3d-models/motoryacht-35-0bdd7a0de7254426890bb5745bb7da6d), de angelo raffaele catalano; [SS Minnow III](https://sketchfab.com/3d-models/ss-minnow-iii-a2aa3f9dc66446a4b2c275b9380fc41e), de gogiart; [Boat](https://sketchfab.com/3d-models/boat-dc676eac5985450a9271f9b31eb47778), de Firdaus Sahak.
- Jet ski, sob CC BY 4.0: [2012 Sea-Doo GTI SE 130](https://sketchfab.com/3d-models/2012-sea-doo-gti-se-130-d7b3e903d7dc43a694720bd347f4fadf), da BoatUS Foundation, obtido pelo projeto [open-water](https://github.com/bob6664569/open-water).
- Carros, barcos e jet ski foram modificados: menos polígonos e cores trocadas.
