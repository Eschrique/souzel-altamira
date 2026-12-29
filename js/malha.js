// Ruas, lotes e veículos em movimento. Sem gráficos: roda também no teste em Node.
export const XS = Array.from({ length: 12 }, (_, i) => -440 + i * 80); // ruas (norte-sul)
export const ZS = [-50, -130, -210, -290, -370, -450]; // avenidas (leste-oeste)
export const MEIA_RUA = 6, MEIA_AV = 9, NX = XS.length, NZ = ZS.length, TUNEL = NX * NZ;
const K = 256; // base da chave de um trecho a→b
const R = 12, FAIXA = 2.6, VAGA = 7;

const nos = [];
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) nos.push({ x: XS[i], z: ZS[j], viz: [], fila: [] });
nos.push({ x: 40, z: -590, viz: [], fila: [] });
const liga = (a, b) => { nos[a].viz.push(b); nos[b].viz.push(a); };
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  if (i < NX - 1) liga(j * NX + i, j * NX + i + 1);
  if (j < NZ - 1) liga(j * NX + i, j * NX + i + NX);
}
liga((NZ - 1) * NX + XS.indexOf(40), TUNEL);
export { nos as NOS };

// 84 lotes comerciais: 7 quadras de largura por 3 de fundo, 4 por quadra
export const LOTES = [];
for (let r = 0; r < 3; r++) for (let c = 2; c <= 8; c++) for (let lz = 0; lz < 2; lz++) for (let lx = 0; lx < 2; lx++) {
  LOTES.push({
    id: LOTES.length, c, r, lx, lz, w: 30, d: 27,
    x: XS[c] + 40 + (lx ? 15.5 : -15.5), z: ZS[r] - 40 + (lz ? -14 : 14), frente: lz ? Math.PI : 0,
    // perto do centro há mais fregueses; perto do cais o terreno é mais calmo e barato
    mov: +(0.7 + 0.14 * (r * 2 + lz) + 0.08 * (3 - Math.abs(c - 5))).toFixed(2),
  });
}
for (const l of LOTES) l.preco = Math.round((5 + 14 * l.mov) * 10) * 100;

// ponto de parada: trecho a→b e distância s, sempre com o lote à direita
const paradaAv = (x, j, norte) => {
  const c = Math.floor((x + 440) / 80);
  return norte ? { a: j * NX + c + 1, b: j * NX + c, s: XS[c + 1] - x } : { a: j * NX + c, b: j * NX + c + 1, s: x - XS[c] };
};
export const CENTRO = { x: 0, z: -330 }; // quadra da bolsa e corretora
export const BERCOS = [-160, 0, 160];
export const FORNECEDOR = { x: 320, z: -156 };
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
      if (vis.has(k)) continue;
      vis.set(k, p * K + n);
      if (k === alvo) { const r = []; for (let q = k; q !== null && vis.get(q) !== null; q = vis.get(q)) r.unshift(q % K); return r; }
      prox.push([n, v]);
    }
    onda = prox;
  }
  return null;
}

export class Malha {
  constructor(rnd = Math.random) { this.vs = []; this.rnd = rnd; for (const n of nos) n.fila.length = 0; }

  cria(p, comp = 4.5, vmax = 12) {
    const v = { a: p.a, b: p.b, s: p.s, vel: 0, lat: FAIXA, comp, vmax: vmax * (0.85 + this.rnd() * 0.3), rota: [], dest: null, curva: null, espera: 0, parado: false };
    this.vs.push(v);
    return v;
  }

  tira(v) { this.vs = this.vs.filter(o => o !== v); for (const n of nos) { const i = n.fila.indexOf(v); if (i >= 0) n.fila.splice(i, 1); } }

  enche(n) { // carros da cidade, sem destino
    for (let i = 0; i < n; i++) {
      const a = Math.floor(this.rnd() * TUNEL), viz = nos[a].viz, b = viz[Math.floor(this.rnd() * viz.length)];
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
          const vez = i >= 0 && no.fila.slice(0, i).every(o => o.a === v.a);
          const cabe = folga(v.b * K + v.rota[0], -20, v) + 20 > R + v.comp;
          if (!vez || !cabe) livre = Math.min(livre, fim + 1.5);
          if (vez && !cabe && v.vel < 0.3 && (v.espera += dt) > 6) { no.fila.splice(i, 1); no.fila.push(v); v.espera = 0; }
        }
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
        const n = v.rota[0], p0 = naFaixa(v.a, v.b, L - R, v.lat), p2 = naFaixa(v.b, n, R, FAIXA), emX = v.a !== n && nos[v.a].z === nos[v.b].z;
        const dobra = nos[v.a].x !== nos[n].x && nos[v.a].z !== nos[n].z;
        const p1 = n === v.a ? [nos[v.b].x, nos[v.b].z - 14] : dobra ? (emX ? [p2[0], p0[1]] : [p0[0], p2[1]]) : [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2];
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
