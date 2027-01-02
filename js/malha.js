// Ruas, lotes e veículos em movimento. Sem gráficos: roda também no teste em Node.
export const XS = Array.from({ length: 24 }, (_, i) => -760 + i * 80); // ruas (norte-sul); as quadras 14 a 17 são a baía
export const ZS = Array.from({ length: 12 }, (_, i) => -50 - i * 80); // avenidas (leste-oeste)
export const MX = 760, MZ = -930; // borda oeste (em -x) e fundo da cidade
export const CAIS = [-786, 386]; // começo e fim do muro do porto
export const NX = XS.length, NZ = ZS.length, TUNEL = NX * NZ;
const K = 1024; // base da chave de um trecho a→b
const R = 12, FAIXA = 2.6, VAGA = 7;

const nos = [];
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) nos.push({ x: XS[i], z: ZS[j], viz: [], fila: [] });
nos.push({ x: 40, z: MZ - 140, viz: [], fila: [] });
const liga = (a, b) => { nos[a].viz.push(b); nos[b].viz.push(a); };
export { nos as NOS };

export const CENTRO = { x: 0, z: -330 }; // quadra da bolsa e corretora
export const BERCOS = [-160, 0, 160];
export const FORNECEDOR = { x: 320, z: -156 };
export const CASA = { x: 80, z: -184, porta: -198 }; // onde o jogador mora, de frente para a avenida de trás
// casas que se compra. porta: onde se entra; quarto: para onde olha (0 = +z, 1 = +x, 2 = -z, 3 = -x); descanso: a energia com que se acorda. O jogo salvo guarda o número: casa nova entra no fim
export const CASAS = [
  { nome: 'Apartamento no Centro', tipo: null, preco: 60000, descanso: 100, x: CASA.x, z: CASA.z, porta: [CASA.x, CASA.porta], texto: 'Pequeno, em cima das lojas e perto do porto.' },
  { nome: 'Casa térrea na Vila Oeste', tipo: 'terrea', preco: 95000, descanso: 110, x: -583.1, z: -316, quarto: 0, porta: [-585.1, -301.4], texto: 'Varanda, jardim e garagem numa rua calma.' },
  { nome: 'Casa art déco na praia', tipo: 'deco', preco: 280000, descanso: 120, x: 823.1, z: -424, quarto: 2, porta: [822.7, -438.6], texto: 'Quina redonda, néon e piscina, a três quadras do mar.' },
  { nome: 'Casa de arcos na Ilha do Farol', tipo: 'mediterranea', preco: 460000, descanso: 130, x: 703, z: 610, quarto: 2, porta: [704.5, 595.4], texto: 'Telha de barro, arcada na frente e piscina nos fundos.' },
  { nome: 'Casa moderna na Ilha das Garças', tipo: 'moderna', preco: 820000, descanso: 140, x: 482, z: -557, quarto: 0, porta: [480.8, -542.4], texto: 'Dois andares de vidro e madeira ao lado da ponte.' },
  { nome: 'Vila de vidro na Ilha das Conchas', tipo: 'vila', preco: 2400000, descanso: 160, x: 1002, z: 226, quarto: 1, porta: [1020.8, 229], texto: 'Três volumes em balanço, duas piscinas e vista para a baía.' },
  { nome: 'Mansão na Ilha do Meio', tipo: 'mansao', preco: 6500000, descanso: 200, x: 902, z: 430, quarto: 1, porta: [919.8, 430], texto: 'Pórtico, duas alas de arcos, fonte e piscina.' },
];
const sorte = (c, r, k = 0) => { const s = Math.sin(c * 127.1 + r * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const PRACAS = ['6,2', '12,5', '4,5', '9,6', '15,3', '2,2', '16,7'];
// o que há em cada quadra: com = 4 lotes; misto = 2 lotes e 2 torres; torres; casas; praca; e as especiais
// Quadras sem rua: a baía e os cantos, que viram mata, orla e manguezal. Nenhum lote do jogo caía nelas
const FORA = new Set(['0,6', '0,7', '0,8', '0,9', '0,10', '1,9', '1,10', '2,10', '12,10', '13,9', '13,10', '18,9', '18,10', '19,10', '20,10', '21,9', '21,10', '22,0', '22,8', '22,9', '22,10']);
export const urbana = (c, r) => c >= 0 && r >= 0 && c < NX - 1 && r < NZ - 1 && (c < 14 || c > 17) && !FORA.has(c + ',' + r);
export function quadra(c, r) {
  if (!urbana(c, r)) return 'fora';
  if (c === 22) return 'orla';
  if (c > 17) c -= 4; // a ilha guarda o sorteio de quando era colada ao centro: os lotes seguem com o mesmo número
  if (c === 9 && r === 3) return 'bolsa';
  if (c === 13 && r === 1) return 'forn';
  if (c === 10 && r === 1) return 'casa';
  if (PRACAS.includes(c + ',' + r)) return 'praca';
  const h = sorte(c, r);
  if (c < 1 || c > 17 || r > 8) return h < 0.14 ? 'torres' : 'casas';
  if (Math.abs(c - 9) <= 3 && r >= 2 && r <= 5) return h < 0.62 ? 'misto' : 'torres';
  return h < 0.46 ? 'com' : h < 0.72 ? 'misto' : h < 0.84 ? 'casas' : 'torres';
}
export const LOTES = [];
for (let r = 0; r < NZ - 1; r++) for (let c = 0; c < NX - 1; c++) {
  const q = quadra(c, r), lado = sorte(c > 17 ? c - 4 : c, r, 1) < 0.5 ? 0 : 1;
  if (q !== 'com' && q !== 'misto' && q !== 'casa') continue;
  const v = c > 17 ? c - 4 : c;
  for (let lz = 0; lz < 2; lz++) for (let lx = 0; lx < 2; lx++) {
    if ((q === 'misto' && lz !== lado) || (q === 'casa' && lz)) continue;
    LOTES.push({
      id: LOTES.length, c, r, lx, lz, w: 30, d: 27,
      x: XS[c] + 40 + (lx ? 15.5 : -15.5), z: ZS[r] - 40 + (lz ? -14 : 14), frente: lz ? Math.PI : 0,
      // perto do centro há mais fregueses; longe dele o ponto é mais calmo e barato
      mov: +(0.7 + 0.85 * Math.exp(-(((v - 9) / 6) ** 2) - ((r + lz * 0.5 - 3.5) / 3.2) ** 2) + sorte(v, r, 2 + lx + 2 * lz) * 0.12).toFixed(2),
    });
  }
}
for (const l of LOTES) { l.preco = Math.round((5 + 14 * l.mov) * 10) * 100; l.aluguel = Math.round(l.preco * 0.0012) * 10; }

// Estradas fora da grade: curvas suaves entre dois cruzamentos, ou até uma ponta sem saída
const curva = (p, passo) => { // Catmull-Rom, com pontos a cada "passo" metros
  const f = [p[0], ...p, p.at(-1)], b = [];
  for (let i = 1; i < f.length - 2; i++) for (let k = 0; k < 40; k++) { const t = k / 40; b.push([0, 1].map(e => { const [a, q, r, s] = [f[i - 1][e], f[i][e], f[i + 1][e], f[i + 2][e]]; return 0.5 * (2 * q + (r - a) * t + (2 * a - 5 * q + 4 * r - s) * t * t + (3 * q - a - 3 * r + s) * t * t * t); })); }
  b.push(p.at(-1)); let L = 0; const s = [0]; for (let i = 1; i < b.length; i++) s.push(L += Math.hypot(b[i][0] - b[i - 1][0], b[i][1] - b[i - 1][1]));
  const n = Math.round(L / passo), r = []; let i = 0; for (let k = 0; k <= n; k++) { const q = L * k / n; while (i < s.length - 2 && s[i + 1] < q) i++; const t = (q - s[i]) / (s[i + 1] - s[i]); r.push([b[i][0] + (b[i + 1][0] - b[i][0]) * t, b[i][1] + (b[i + 1][1] - b[i][1]) * t]); } return r;
};
export const ESTRADAS = [
  { nome: 'Ponte do Mercado', p: [[360, -210], [450, -178], [590, -178], [680, -210]] },
  { nome: 'Ponte das Garças', p: [[360, -530], [680, -530]] },
  { nome: 'Ponte Norte', p: [[360, -770], [450, -806], [590, -806], [680, -770]] },
  { nome: 'Estrada do Pantanal', p: [[-760, -50], [-890, -58], [-1030, -150], [-1088, -350], [-1040, -560], [-910, -715], [-790, -766], [-680, -770]] },
  { nome: 'Estrada das Ilhas', p: [[1000, -50], [1000, 50], [1038, 200], [1008, 360], [900, 490], [745, 570], [620, 588]] },
  // avenidas curvas nos cantos sem quadra: arredondam a cidade
  { nome: 'Curva da Serra', rua: 1, p: [[-680, -770], [-664, -850], [-605, -912], [-520, -930]] },
  { nome: 'Curva da Zona Norte', rua: 1, p: [[200, -930], [285, -912], [344, -850], [360, -770]] },
  { nome: 'Curva da Vila Oeste', rua: 1, p: [[-760, -530], [-750, -606], [-725, -660], [-680, -690]] },
  { nome: 'Alameda do Pantanal', rua: 1, p: [[-760, -450], [-848, -436], [-886, -330], [-848, -224], [-760, -210]] },
  { nome: 'Avenida do Norte da Praia', rua: 1, p: [[680, -770], [700, -862], [790, -922], [890, -922], [980, -862], [1000, -770]] },
  { nome: 'Alameda do Sul', rua: 1, p: [[680, -50], [692, 34], [760, 84], [846, 84], [910, 34], [920, -50]] },
  { nome: 'Curva da Praia', rua: 1, p: [[1080, -130], [1066, -76], [1000, -50]] },
].map(e => ({ ...e, p: curva(e.p, 40), fina: curva(e.p, 8) }));

// liga os cruzamentos: rua existe onde encosta em alguma quadra
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  if (urbana(i, j) || urbana(i, j - 1)) liga(j * NX + i, j * NX + i + 1);
  if (urbana(i, j) || urbana(i - 1, j)) liga(j * NX + i, j * NX + i + NX);
}
liga((NZ - 1) * NX + XS.indexOf(40), TUNEL);
const noEm = ([x, z]) => { const i = nos.findIndex(n => Math.hypot(n.x - x, n.z - z) < 1); return i >= 0 ? i : nos.push({ x, z, viz: [], fila: [] }) - 1; };
for (const e of ESTRADAS) e.p.reduce((a, q) => { const b = noEm(q); if (a !== null) liga(a, b); return b; }, null);

// ponto de parada: trecho a→b e distância s, sempre com o lote à direita
const paradaAv = (x, j, norte) => {
  const c = Math.floor((x + MX) / 80);
  return norte ? { a: j * NX + c + 1, b: j * NX + c, s: XS[c + 1] - x } : { a: j * NX + c, b: j * NX + c + 1, s: x - XS[c] };
};
export function parada(local, vaga = 0) {
  const [t, n] = local.split(':');
  let p;
  if (t === 'lote') { const l = LOTES[+n]; p = paradaAv(l.x, l.r + l.lz, l.lz === 0); }
  else if (t === 'porto') p = paradaAv(BERCOS[+n], 0, false);
  else p = paradaAv(FORNECEDOR.x, 1, true);
  p.s += (vaga % 3 - 1) * 9.5;
  return p;
}

const compr = (a, b) => Math.hypot(nos[b].x - nos[a].x, nos[b].z - nos[a].z);
const dir = (a, b) => { const L = compr(a, b); return [(nos[b].x - nos[a].x) / L, (nos[b].z - nos[a].z) / L]; };
// posição na faixa; a direita de quem segue (dx,dz) é (-dz,dx)
const naFaixa = (a, b, s, lat) => { const [dx, dz] = dir(a, b); return [nos[a].x + dx * s - dz * lat, nos[a].z + dz * s + dx * lat]; };

export function rota(a, b, dest) { // busca em largura, sem meia-volta fora do túnel
  const alvo = dest.a * K + dest.b, vis = new Map([[a * K + b, null]]);
  let onda = [[a, b]];
  while (onda.length) {
    const prox = [];
    for (const [p, n] of onda) for (const v of nos[n].viz) {
      if (v === p && nos[n].viz.length > 1) continue;
      const k = n * K + v;
      // o destino pode ser o próprio trecho, para trás: aí é preciso dar a volta na quadra
      if (k === alvo) { const r = [v]; for (let q = p * K + n; vis.get(q) !== null; q = vis.get(q)) r.unshift(q % K); return r; }
      if (vis.has(k)) continue;
      vis.set(k, p * K + n);
      prox.push([n, v]);
    }
    onda = prox;
  }
  return null;
}

export class Malha {
  constructor(rnd = Math.random) { this.vs = []; this.obst = []; this.rnd = rnd; for (const n of nos) n.fila.length = 0; }

  cria(p, comp = 4.5, vmax = 12) {
    const v = { a: p.a, b: p.b, s: p.s, vel: 0, lat: FAIXA, comp, vmax: vmax * (0.85 + this.rnd() * 0.3), rota: [], dest: null, curva: null, espera: 0, parado: false };
    this.vs.push(v);
    return v;
  }

  tira(v) { this.vs = this.vs.filter(o => o !== v); for (const n of nos) { const i = n.fila.indexOf(v); if (i >= 0) n.fila.splice(i, 1); } }

  enche(n) { // carros da cidade, sem destino
    for (let i = 0; i < n; i++) {
      const a = Math.floor(this.rnd() * nos.length), viz = nos[a].viz, b = viz[Math.floor(this.rnd() * viz.length)];
      if (b === undefined || a === TUNEL || b === TUNEL) continue;
      const s = 14 + this.rnd() * (compr(a, b) - 28);
      if (this.vs.some(o => o.a === a && o.b === b && Math.abs(o.s - s) < 9)) continue;
      this.cria({ a, b, s }).cidade = true;
    }
  }

  vai(v, dest) {
    v.dest = dest; v.parado = false;
    const [a, b] = v.curva ? [v.b, v.rota[0]] : [v.a, v.b];
    if (a === dest.a && b === dest.b && (v.curva || dest.s > v.s + 4)) v.rota = v.curva ? [b] : [];
    else v.rota = (v.curva ? [b] : []).concat(rota(a, b, dest));
  }

  passo(dt) {
    const faixas = new Map(), poe = (k, v, s) => { let l = faixas.get(k); if (!l) faixas.set(k, l = []); l.push([s, v]); };
    for (const v of this.vs) {
      if (v.lat > 4.8) continue; // encostado na vaga não atrapalha
      if (v.curva) poe(v.b * K + v.rota[0], v, R - (v.curva.L - v.s)); else poe(v.a * K + v.b, v, v.s);
    }
    for (const l of faixas.values()) l.sort((p, q) => p[0] - q[0]);
    const folga = (k, s, v) => { for (const [t, o] of faixas.get(k) || []) if (t > s && o !== v) return t - s - (o.comp + v.comp) / 2; return 1e3; };

    for (const v of this.vs) {
      if (v.parado) continue;
      const L = compr(v.a, v.b), no = nos[v.b];
      let livre = 1e3, chega = null;
      if (v.curva) livre = folga(v.b * K + v.rota[0], R - (v.curva.L - v.s), v);
      else {
        livre = folga(v.a * K + v.b, v.s, v);
        const fim = L - R - v.s;
        if (v.dest && !v.rota.length) { chega = v.dest.s - v.s; livre = Math.min(livre, chega + 2.5); }
        else {
          if (!v.rota.length) { // passeio
            const ops = no.viz.filter(n => n !== v.a);
            v.rota = [ops.length ? ops[Math.floor(this.rnd() * ops.length)] : v.a];
          }
          if (fim < 24 && !no.fila.includes(v)) no.fila.push(v);
          // cruzamento por ordem de chegada; quem vem da mesma rua passa junto
          const i = no.fila.indexOf(v);
          // a vez é da rua do primeiro da fila, não do carro: quem saiu de uma vaga à frente dele também passa
          const vez = i >= 0 && no.fila[0].a === v.a && no.fila.every(o => !o.curva || o.a === v.a);
          const cabe = folga(v.b * K + v.rota[0], -20, v) + 20 > R + v.comp;
          if (!vez || !cabe) livre = Math.min(livre, fim + 1.5);
          if (vez && !cabe && v.vel < 0.3 && (v.espera += dt) > 6) { no.fila.splice(i, 1); no.fila.push(v); v.espera = 0; }
        }
      }
      // o jogador, a pé ou de carro, na frente do veículo; depois de 15 s parado, contorna
      for (const o of this.obst) {
        const [x, z, g] = this.pose(v), dx = o.x - x, dz = o.z - z;
        if (dx * dx + dz * dz > 900) continue;
        const f = dx * Math.cos(g) - dz * Math.sin(g), l = Math.abs(dx * Math.sin(g) + dz * Math.cos(g));
        if (f > 0 && l < 1.3 + o.r && (v.preso || 0) < 15) livre = Math.min(livre, Math.max(0, f - v.comp / 2 - o.r));
        v.preso = f > 0 && l < 1.3 + o.r ? (v.preso || 0) + (v.vel < 0.3 ? dt : 0) : 0;
      }
      const curvaFechada = v.curva && v.curva.dobra, alvo = Math.min(curvaFechada ? 6 : v.vmax, Math.sqrt(2 * 3.2 * Math.max(0, livre - 2.5)));
      v.vel = Math.max(0, v.vel + Math.max(-7 * dt, Math.min(2.6 * dt, alvo - v.vel)));
      v.s += v.vel * dt;
      const querVaga = chega !== null && chega < 22;
      v.lat += ((querVaga ? VAGA : FAIXA) - v.lat) * Math.min(1, dt * (querVaga ? 0.9 + v.vel * 0.12 : 0.8));
      if (chega !== null && chega - v.vel * dt < 0.6) { v.parado = true; v.vel = 0; v.dest = null; v.lat = VAGA; continue; }
      if (v.curva) {
        if (v.s >= v.curva.L) { v.s = R + v.s - v.curva.L; v.a = v.b; v.b = v.rota.shift(); v.curva = null; const i = no.fila.indexOf(v); if (i >= 0) no.fila.splice(i, 1); }
      } else if (v.s >= L - R && v.rota.length) {
        const n = v.rota[0], p0 = naFaixa(v.a, v.b, L - R, v.lat), p2 = naFaixa(v.b, n, R, FAIXA), [ax, az] = dir(v.a, v.b), [bx, bz] = dir(v.b, n), giro = ax * bz - az * bx;
        const dobra = n !== v.a && Math.abs(giro) > 0.5, k = dobra ? ((p2[0] - p0[0]) * bz - (p2[1] - p0[1]) * bx) / giro : 0;
        const p1 = n === v.a ? [nos[v.b].x + ax * 14, nos[v.b].z + az * 14] : dobra ? [p0[0] + ax * k, p0[1] + az * k] : [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
        let c = 0, q = p0;
        for (let i = 1; i <= 8; i++) { const w = bez(p0, p1, p2, i / 8); c += Math.hypot(w[0] - q[0], w[1] - q[1]); q = w; }
        v.s = 0; v.curva = { p0, p1, p2, L: c, dobra: dobra || n === v.a };
      }
    }
  }

  pose(v) { // [x, z, ângulo em torno de y com a frente em +x]
    if (v.curva) {
      const { p0, p1, p2, L } = v.curva, t = Math.min(1, v.s / L), p = bez(p0, p1, p2, t);
      const dx = (1 - t) * (p1[0] - p0[0]) + t * (p2[0] - p1[0]), dz = (1 - t) * (p1[1] - p0[1]) + t * (p2[1] - p1[1]);
      return [p[0], p[1], Math.atan2(-dz, dx)];
    }
    const [dx, dz] = dir(v.a, v.b), p = naFaixa(v.a, v.b, v.s, v.lat);
    return [p[0], p[1], Math.atan2(-dz, dx)];
  }
}
const bez = (a, b, c, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };

// caminho por ruas de um ponto a outro, para o mapa: Dijkstra a partir do trecho mais perto
const noTrecho = (x, z) => { let m = null; for (let a = 0; a < nos.length; a++) for (const b of nos[a].viz) { if (b < a) continue; const L = compr(a, b), [dx, dz] = dir(a, b), s = Math.min(L, Math.max(0, (x - nos[a].x) * dx + (z - nos[a].z) * dz)), p = [nos[a].x + dx * s, nos[a].z + dz * s], d = Math.hypot(x - p[0], z - p[1]); if (!m || d < m.d) m = { a, b, s, L, p, d }; } return m; };
export function gps(x, z, X, Z) {
  const i = noTrecho(x, z), f = noTrecho(X, Z); if (i.a === f.a && i.b === f.b) return [i.p, f.p];
  const D = new Map([[i.a, i.s], [i.b, i.L - i.s]]), vem = new Map(), ja = new Set();
  for (;;) { let n = -1; for (const [k, d] of D) if (!ja.has(k) && (n < 0 || d < D.get(n))) n = k; if (n < 0) break; ja.add(n); for (const v of nos[n].viz) { const d = D.get(n) + compr(n, v); if (!(d >= D.get(v))) { D.set(v, d); vem.set(v, n); } } }
  let n = (D.get(f.a) ?? 1e9) + f.s < (D.get(f.b) ?? 1e9) + f.L - f.s ? f.a : f.b; const r = [f.p]; for (; n !== undefined; n = vem.get(n)) r.push([nos[n].x, nos[n].z]); return [...r, i.p].reverse();
}
