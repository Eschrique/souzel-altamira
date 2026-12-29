// O que existe para vender e para abrir. Só dados.
export const PRODUTOS = {
  arroz: { nome: 'Alimentos', custo: 40, giro: 7.5, nivel: 1, cor: '#c9b98a' },
  cafe: { nome: 'Café', custo: 70, giro: 6, nivel: 1, cor: '#6f4326' },
  bebida: { nome: 'Bebidas', custo: 55, giro: 6.5, nivel: 1, cor: '#8c2f39' },
  livro: { nome: 'Livros e papelaria', custo: 90, giro: 5, nivel: 1, cor: '#5b6f8c' },
  racao: { nome: 'Ração e pets', custo: 110, giro: 4.75, nivel: 2, cor: '#a9793a' },
  cosmetico: { nome: 'Cosméticos', custo: 120, giro: 4.5, nivel: 2, cor: '#b0647f' },
  tecido: { nome: 'Roupas', custo: 130, giro: 4.75, nivel: 2, cor: '#3f6fa3' },
  remedio: { nome: 'Remédios', custo: 150, giro: 4.25, nivel: 2, cor: '#4f9d8b' },
  brinquedo: { nome: 'Brinquedos', custo: 160, giro: 3.5, nivel: 2, cor: '#d08a2c' },
  ferramenta: { nome: 'Ferramentas', custo: 240, giro: 3.2, nivel: 3, cor: '#a8462e' },
  peca: { nome: 'Autopeças', custo: 300, giro: 2.7, nivel: 3, cor: '#6a6f73' },
  movel: { nome: 'Móveis', custo: 420, giro: 2.3, nivel: 4, cor: '#8a6a45' },
  eletronico: { nome: 'Eletrônicos', custo: 900, giro: 1.4, nivel: 5, cor: '#4b5a63' },
};
export const IDS = Object.keys(PRODUTOS);

// classe: loja (vende produto), servico (vende trabalho), renda (aluguel), fabrica, armazem
// prods: quanto cada produto gira em relação ao normal; margem: preço de venda sobre o custo; hora: abre e fecha
export const OBRAS = {
  mercado: { nome: 'Mercado', sigla: 'MER', classe: 'loja', nivel: 1, custo: 32000, cargo: 'Caixas', salario: 200, manut: 140, prods: { arroz: 1.3, bebida: 1, cafe: 0.6 }, margem: 1.55, texto: 'Alimentos, bebidas e café. Vende muito com margem pequena' },
  cafeteria: { nome: 'Cafeteria', sigla: 'CAF', classe: 'loja', nivel: 1, custo: 27000, cargo: 'Baristas', salario: 210, manut: 120, prods: { cafe: 1, bebida: 0.4 }, margem: 1.95, texto: 'Pouco produto e margem alta' },
  livraria: { nome: 'Livraria e papelaria', sigla: 'LIV', classe: 'loja', nivel: 1, custo: 28000, cargo: 'Vendedores', salario: 200, manut: 110, prods: { livro: 0.85, brinquedo: 0.7 }, margem: 1.7, texto: 'Livros e papelaria, e depois brinquedos' },
  salao: { nome: 'Salão de beleza', sigla: 'SAL', classe: 'servico', nivel: 1, custo: 24000, cargo: 'Cabeleireiros', salario: 230, manut: 100, cliente: 75, fluxo: 2.6, texto: 'Não precisa de estoque. Quem atende é a equipe' },
  armazem: { nome: 'Armazém', sigla: 'ARM', classe: 'armazem', nivel: 1, custo: 38000, cargo: 'Estoquistas', salario: 180, manut: 160, texto: 'Compra no atacado sem taxa de entrega e abriga 2 caminhões por tamanho' },
  restaurante: { nome: 'Restaurante', sigla: 'RES', classe: 'loja', nivel: 2, custo: 56000, cargo: 'Cozinha e salão', salario: 240, manut: 220, prods: { arroz: 1.5, bebida: 0.8 }, margem: 2.1, hora: [10, 24], texto: 'Compra alimentos e vende refeições até meia-noite' },
  farmacia: { nome: 'Farmácia', sigla: 'FAR', classe: 'loja', nivel: 2, custo: 48000, cargo: 'Balconistas', salario: 230, manut: 160, prods: { remedio: 1, cosmetico: 0.6 }, margem: 1.55, hora: [7, 24], texto: 'Remédios e cosméticos, aberta até meia-noite' },
  roupas: { nome: 'Loja de roupas', sigla: 'ROU', classe: 'loja', nivel: 2, custo: 46000, cargo: 'Vendedores', salario: 220, manut: 150, prods: { tecido: 1.25, cosmetico: 0.3 }, margem: 1.7, texto: 'Roupas, com margem boa' },
  petshop: { nome: 'Pet shop', sigla: 'PET', classe: 'loja', nivel: 2, custo: 42000, cargo: 'Atendentes', salario: 210, manut: 130, prods: { racao: 1.35, remedio: 0.25 }, margem: 1.65, texto: 'Ração, brinquedos e remédios para animais' },
  academia: { nome: 'Academia', sigla: 'ACA', classe: 'servico', nivel: 2, custo: 60000, cargo: 'Professores', salario: 240, manut: 260, cliente: 48, fluxo: 6, hora: [6, 23], texto: 'Sem estoque, com movimento cedo e à noite' },
  apartamentos: { nome: 'Prédio residencial', sigla: 'APT', classe: 'renda', nivel: 2, custo: 120000, manut: 260, renda: 6500, texto: 'Aluguel todo dia, sem funcionário' },
  ferragens: { nome: 'Material de construção', sigla: 'FER', classe: 'loja', nivel: 3, custo: 70000, cargo: 'Vendedores', salario: 230, manut: 220, prods: { ferramenta: 1.3, movel: 0.2 }, margem: 1.55, texto: 'Ferramentas e materiais' },
  autopecas: { nome: 'Autopeças e oficina', sigla: 'AUT', classe: 'loja', nivel: 3, custo: 74000, cargo: 'Mecânicos', salario: 260, manut: 210, prods: { peca: 1.35 }, margem: 1.65, texto: 'Vende e instala autopeças' },
  clinica: { nome: 'Clínica médica', sigla: 'CLI', classe: 'servico', nivel: 3, custo: 110000, cargo: 'Médicos', salario: 620, manut: 380, cliente: 260, fluxo: 2.1, texto: 'Consulta cara e equipe cara' },
  cinema: { nome: 'Cinema', sigla: 'CIN', classe: 'servico', nivel: 3, custo: 140000, cargo: 'Funcionários', salario: 210, manut: 700, cliente: 42, fluxo: 15, hora: [13, 24], texto: 'Custo fixo alto. Só vale em ponto movimentado' },
  advocacia: { nome: 'Escritório de advocacia', sigla: 'ADV', classe: 'servico', nivel: 3, custo: 90000, cargo: 'Advogados', salario: 700, manut: 240, cliente: 520, fluxo: 1.3, hora: [8, 19], texto: 'Poucos clientes que pagam muito' },
  fabrica: { nome: 'Fábrica', sigla: 'FAB', classe: 'fabrica', nivel: 3, custo: 160000, cargo: 'Operários', salario: 230, manut: 520, texto: 'Fabrica um produto por 55% do preço de atacado. Os caminhões buscam aqui' },
  moveis: { nome: 'Loja de móveis', sigla: 'MOV', classe: 'loja', nivel: 4, custo: 95000, cargo: 'Vendedores', salario: 240, manut: 260, prods: { movel: 1.35, tecido: 0.3 }, margem: 1.65, texto: 'Móveis e artigos de casa' },
  agencia: { nome: 'Agência de publicidade', sigla: 'AGP', classe: 'servico', nivel: 4, custo: 130000, cargo: 'Criativos', salario: 760, manut: 300, cliente: 900, fluxo: 1, hora: [9, 20], texto: 'Contratos grandes com outras empresas' },
  hotel: { nome: 'Hotel', sigla: 'HOT', classe: 'servico', nivel: 4, custo: 320000, cargo: 'Funcionários', salario: 230, manut: 1100, cliente: 340, fluxo: 3, hora: [0, 24], texto: 'Recebe hóspedes 24 horas por dia' },
  eletronicos: { nome: 'Loja de eletrônicos', sigla: 'ELE', classe: 'loja', nivel: 5, custo: 150000, cargo: 'Vendedores', salario: 260, manut: 320, prods: { eletronico: 1.35, brinquedo: 0.35 }, margem: 1.5, texto: 'O produto mais caro da cidade' },
  magazine: { nome: 'Loja de departamentos', sigla: 'MAG', classe: 'loja', nivel: 6, custo: 420000, cargo: 'Vendedores', salario: 240, manut: 900, prods: { eletronico: 0.9, movel: 0.9, tecido: 1, cosmetico: 0.7, brinquedo: 0.8 }, margem: 1.6, texto: 'Vende de tudo num lugar só' },
};
export const CORES = ['#9c331b', '#1f4e79', '#1f6b4a', '#b07a1c', '#5d3a6e', '#1d2124', '#b0305c', '#0f7c86', '#d8d2c2'];
