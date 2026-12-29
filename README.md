# Império do Cais

Jogo 3D de administração em que você cuida de um negócio de mercadorias numa cidade portuária. Compre terrenos, construa armazéns e lojas, contrate gente, compre caminhões e navios, exporte, invista na bolsa e compre os concorrentes. Funciona no navegador, no computador e no celular, e o progresso fica salvo no próprio aparelho.

## Como jogar

- Arraste para mover, role ou use a pinça para aproximar, botão direito (ou dois dedos) para girar.
- No teclado: WASD ou setas movem, Q e E giram, R e F inclinam, espaço pausa.
- Toque num terreno para comprar e construir. Toque na corretora, no distribuidor ou no cais para abrir a bolsa, o mercado ou o porto.
- O cartão de objetivo, no canto, diz o próximo passo.

O dia do jogo dura 4 minutos na velocidade normal. O relógio também comanda o sol, as sombras e as luzes da cidade.

## Rodar no computador

Não há etapa de construção. Precisa de um servidor de arquivos e de um navegador com WebGL 2:

    python3 -m http.server 8000

Depois abra `http://localhost:8000`.

    npm test       # regras da economia e da bolsa, e a lista do sw.js
    npm run sw     # refaz o sw.js; rode sempre que mudar um arquivo do jogo

Parâmetros de endereço para conferir a imagem: `?q=alta|media|baixa` escolhe a qualidade, `?hora=18` trava a hora e `?fixo` desliga o ajuste automático de resolução.

## Onde está cada coisa

| Arquivo | O que faz |
|---|---|
| `js/economia.js` | dinheiro, prédios, estoque, caminhões, navios, níveis e objetivos |
| `js/bolsa.js` | ações, concorrentes, ranking e compra de empresas |
| `js/malha.js` | ruas, lotes, rotas e trânsito |
| `js/ceu.js` | atmosfera, nuvens volumétricas, sol, sombras suaves e luz dos HDRI |
| `js/agua.js` | mar com reflexo planar |
| `js/efeitos.js` | oclusão de ambiente, luz volumétrica, desfoque de movimento e correção de cor |
| `js/geo.js`, `js/cidade.js`, `js/predios.js`, `js/veiculos.js` | o que aparece na cidade, desenhado com instanciamento |
| `js/ui.js`, `js/jogo.js` | painéis, câmera, toque e laço do jogo |

Economia, bolsa e malha não dependem da parte 3D e rodam no Node.

## Créditos

- [three.js](https://threejs.org), licença MIT (`js/vendor/three-LICENSE.txt`), com `fflate`, licença MIT.
- HDRIs de [Poly Haven](https://polyhaven.com), CC0, na versão reduzida do pacote `@pmndrs/assets`.
- Fonte Sofia Sans Semi Condensed, licença SIL OFL 1.1.
