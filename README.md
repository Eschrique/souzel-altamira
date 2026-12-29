# Império do Cais

Jogo 3D de negócios em terceira pessoa. Você anda e dirige por uma cidade portuária, aluga um ponto, escolhe entre 22 tipos de negócio, põe nome e cor na fachada, atende no caixa e cresce até ter fábrica, navios e ações dos concorrentes. Funciona no navegador, no computador e no celular, e o progresso fica salvo no próprio aparelho.

## Como jogar

- Na rua: WASD ou setas andam e dirigem, Shift corre, E usa o que está perto, arrastar olha em volta. No celular, o dedo na esquerda anda e na direita olha.
- M, ou "Ver a cidade", mostra a cidade de cima. Toque num prédio para abrir o painel dele.
- Chegue perto de uma fachada com a placa "Aluga-se" e aperte E para começar.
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

Parâmetros de endereço para conferir a imagem: `?q=alta|media|baixa` escolhe a qualidade, `?hora=18` trava a hora e `?fixo` desliga o ajuste automático de resolução.

## Onde está cada coisa

| Arquivo | O que faz |
|---|---|
| `js/economia.js` | dinheiro, prédios, estoque, caminhões, navios, níveis e objetivos |
| `js/negocios.js` | os produtos e os tipos de negócio |
| `js/rua.js` | personagem, carro, câmera de rua, pedestres e fregueses |
| `js/materiais.js`, `js/arvores.js` | texturas e objetos escaneados, e as árvores |
| `js/pessoa.js` | modelos humanos animados, dobrados na placa de vídeo |
| `js/bolsa.js` | ações, concorrentes, ranking e compra de empresas |
| `js/malha.js` | ruas, lotes, rotas e trânsito |
| `js/ceu.js` | atmosfera, nuvens volumétricas, sol, sombras suaves e luz dos HDRI |
| `js/agua.js` | mar com reflexo planar |
| `js/efeitos.js` | oclusão de ambiente, luz volumétrica, desfoque de movimento e correção de cor |
| `js/geo.js`, `js/cidade.js`, `js/fachada.js`, `js/predios.js`, `js/interior.js`, `js/veiculos.js` | o que aparece na cidade, desenhado com instanciamento |
| `js/ui.js`, `js/jogo.js` | painéis, câmera, toque e laço do jogo |

Economia, negócios, bolsa e malha não dependem da parte 3D e rodam no Node.

## Créditos

- [three.js](https://threejs.org), licença MIT (`js/vendor/three-LICENSE.txt`), com `fflate`, licença MIT.
- Pessoas e movimentos: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), licença MIT (`data/gente.LICENCA.txt`), convertidos para um formato menor.
- Tijolo, reboco, concreto, asfalto, calçada e objetos de rua: [Poly Haven](https://polyhaven.com), CC0, reduzidos.
- Árvores: [ez-tree](https://github.com/dgreenheck/ez-tree), licença MIT (`data/arvores.LICENCA.txt`).
- HDRIs de [Poly Haven](https://polyhaven.com), CC0, na versão reduzida do pacote `@pmndrs/assets`.
- Fonte Sofia Sans Semi Condensed, licença SIL OFL 1.1.
