// O mundo fixo: relevo, ruas, cais, prédios da cidade, árvores, postes, contêineres
import * as T from './vendor/three.module.min.js';
import { U, gancho } from './ceu.js';
import { Geo, M, copias, pecas } from './geo.js';
import { torre, casa } from './fachada.js';
import { XS, ZS, MX, MZ, LOTES, BERCOS, FORNECEDOR, CENTRO, CASA, quadra } from './malha.js';
import { costa, NIVEL } from './agua.js';
import { bosque } from './arvores.js';
import { MATERIAL } from './materiais.js';

const NC = XS.length - 1, NL = ZS.length - 1;
export const dado = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const H = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const val = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (H(X, Y) * (1 - u) + H(X + 1, Y) * u) * (1 - v) + (H(X, Y + 1) * (1 - u) + H(X + 1, Y + 1) * u) * v; };
const fbm = (x, y) => val(x, y) * 0.5 + val(x * 2.1 + 7, y * 2.1) * 0.26 + val(x * 4.3, y * 4.3 + 3) * 0.14 + val(x * 8.7, y * 8.7) * 0.07;

export function altura(x, z) {
  const fora = z - costa(x), dx = Math.max(0, Math.abs(x) - MX - 16), dz = Math.max(0, MZ - 10 - z), d = Math.hypot(dx, dz);
  const cais = 1 - suave(MX + 23, MX + 29, Math.abs(x));
  if (fora > 0) return cais * -9 + (1 - cais) * Math.max(-9, NIVEL - fora * 0.09);
  const praia = NIVEL + Math.min(-fora * 0.085, 2.6) - 0.9, terra = Math.max(0, praia);
  let h = suave(15, 420, d) * (fbm(x * 0.0042, z * 0.0042) * 190 - 22) + suave(500, 2600, d) * fbm(x * 0.0011 + 4, z * 0.0011) * 560 + suave(4, 60, d) * fbm(x * 0.03, z * 0.03) * 5;
  h *= suave(6, 170, -fora) * (1 - 0.92 * suave(30, 8, Math.abs(x - 40)) * suave(MZ - 135, MZ - 115, z)); // corte da estrada até o túnel
  return dx > 0 || dz > 0 ? Math.max(0, h) + Math.min(praia, 0) * (1 - cais) + (terra ? 0 : 0) : 0;
}

// chão: grama, mata e areia no relevo; ruas, faixas, calçadas e cais desenhados por conta, sem perder nitidez de perto
function chao(tex) {
  return gancho(new T.MeshStandardMaterial({ roughness: 0.95 }), 'chao', sh => {
    for (const k of ['capim', 'terra', 'mata']) sh.uniforms['t_' + k] = { value: tex[k] };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D t_capim,t_terra,t_mata,uRuido;float gR;vec3 gN;
${MATERIAL}
float ln(float d,float m,float w){return 1.-smoothstep(m-w,m+w,d);}`)
      .replace('#include <color_fragment>', `
 gR=.95;gN=vec3(0.,1.,0.);{vec2 p=vMundo.xz;float w=max(fwidth(p.x),fwidth(p.y))*.7+.002;
 vec3 r1=texture2D(uRuido,p*.0031).rgb,r2=texture2D(uRuido,p*.027).rgb;vec3 n=normalize(cross(dFdx(vMundo),dFdy(vMundo)));float ing=1.-abs(n.y);
 // relevo
 vec3 gr=mix(texture2D(t_capim,p*.11).rgb,texture2D(t_capim,p*.023).rgb,.45);gr*=mix(vec3(.80,.86,.62),vec3(1.12,1.08,.80),r1.r*.6+r2.g*.4);
 vec3 mt=mix(vec3(.030,.052,.018),vec3(.062,.085,.028),r2.r*.7+r1.b*.3);float dist=length(vMundo-cameraPosition);
 float alto=smoothstep(4.,16.,vMundo.y);vec3 c=mix(gr,mt,alto*(.55+.45*smoothstep(300.,900.,dist)));c=mix(c,vec3(.20,.17,.14)*(.6+.8*r2.b),smoothstep(.34,.55,ing+(r2.g-.5)*.25));
 float praia=smoothstep(1.7,.75,vMundo.y+(r2.r-.5)*1.1)*step(${MX + 10}.,abs(p.x));vec3 ar=vec3(.62,.51,.36)*(.80+.35*texture2D(t_terra,p*.2).r+.12*r2.g);ar*=mix(.55,1.,smoothstep(-1.75,-.7,vMundo.y));c=mix(c,ar,praia);gR=mix(gR,.35,praia*smoothstep(-1.,-1.6,vMundo.y));
 // cidade
 bool cid=abs(p.x)<${MX + 9}.&&p.y>${MZ - 9}.&&p.y<.01;float tun=step(abs(p.x-40.),7.5)*step(p.y,${MZ - 8}.)*step(${MZ - 150}.,p.y);
 if(cid||tun>.5){float fx=mod(p.x+320.,80.)-40.,fz=mod(p.y+90.,80.)-40.,ax=abs(fx),az=abs(fz);if(p.y>-10.)az=99.;if(p.y>-41.)az=99.;if(tun>.5)az=99.;
  float rua=step(ax,6.)*step(p.y,-41.),av=step(az,9.),pista=max(rua,av)*step(ing,.5); // a face da guia é sempre calçada
  float ra,rc;vec3 as=foto(p*.25,8.,1.,ra);vec2 ma=gM;as=vec3(.072,.073,.077)*mix(as,texture(uMc,vec3(p*.057,8.)).rgb*4.,.45);as*=.80+.42*r2.r;as*=1.-.20*smoothstep(.35,.0,abs(abs(rua>.5&&av<.5?ax-2.6:az-2.6)-.8));
  float rem=smoothstep(.66,.68,texture2D(uRuido,floor(p*.12)*.37).g)*.2;as*=1.-rem;
  vec3 tin=vec3(.72,.71,.68)*(.72+.35*r2.g),ama=vec3(.72,.46,.08)*(.72+.35*r2.g);float gas=smoothstep(.25,.62,texture2D(uRuido,p*.33).r+.18);
  if(av>.5&&ax>12.){as=mix(as,ama,(ln(abs(az-.16),.06,w))*gas);as=mix(as,tin,ln(abs(az-4.7),.06,w)*step(.4,fract(p.x*.125))*gas);as=mix(as,tin,ln(abs(az-8.75),.06,w)*gas*.7);}
  if(rua>.5&&az>15.)as=mix(as,ama,ln(ax,.07,w)*step(.45,fract(p.y*.14))*gas);
  float fa=0.;if(av>.5&&ax>7.&&ax<10.)fa=smoothstep(.5-w,.5+w,abs(fract(p.y*.8)-.5)*2.)*step(az,8.);if(rua>.5&&az>10.&&az<13.)fa=smoothstep(.5-w,.5+w,abs(fract(p.x*.8)-.5)*2.)*step(ax,5.4);
  if(av>.5&&abs(ax-11.4)<.22&&fz*sign(fx)<0.)fa=1.;if(rua>.5&&abs(az-14.4)<.22&&fx*sign(fz)>0.)fa=1.;as=mix(as,tin,fa*gas);
  // calçada de placas e miolo da quadra
  vec2 dq=vec2(ax-6.,az-9.);float bd=min(dq.x,dq.y);vec3 con=foto(p*.5,7.,1.,rc)*vec3(.265,.258,.24)*(.76+.4*r2.g);vec2 mc=gM;
  vec3 mio=mix(gr,texture2D(t_terra,p*.09).rgb*vec3(.75,.80,.80),smoothstep(.52,.70,r2.b)*.6);
  vec3 cal=mix(vec3(.50,.49,.46)*(.7+.4*r2.r),con,smoothstep(.22-w,.22+w,bd));cal=mix(cal,mio,smoothstep(3.2-w,3.2+w,bd));
  c=mix(cal,as,pista);gR=mix(mix(rc,.97,smoothstep(3.,3.3,bd)),ra-.12+.1*r2.g,pista);
  if(p.y>-41.){vec2 qq=abs(fract(p/vec2(6.,5.))-.5);c=foto(p*.2,2.,1.,rc)*vec3(.20,.197,.188)*(.62+.6*r2.r);mc=gM;c*=1.-.45*ln(.5-max(qq.x,qq.y),.006,w/6.);c*=1.-.35*smoothstep(.6,.76,texture2D(uRuido,p*.013+.4).g);
   c=mix(c,ama,ln(abs(p.y+1.2),.16,w)*gas);c=mix(c,tin,ln(abs(abs(p.y+9.)-3.4),.08,w)*gas);c=mix(c,vec3(.10,.075,.055),ln(min(abs(p.y+3.1),abs(p.y+12.9)),.09,w));gR=.8;}
  vec2 an=mix(mc*(1.-smoothstep(3.,3.3,bd)),ma,pista);gN=normalize(vec3(an.x,1.,an.y));
 }else gN=vec3(0.);
 diffuseColor.rgb=c;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <normal_fragment_maps>', 'if(gN.y>0.)normal=normalize((viewMatrix*vec4(gN,0.)).xyz);');
  });
}

function terreno(m) {
  const nx = 360, nz = 300, P = new Float32Array(nx * nz * 3), I = [], q = (t, a, b) => a * t + b * t * t * t * Math.abs(t);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = (j * nx + i) * 3, x = q(i / (nx - 1) * 2 - 1, 1250, 3300), z = 45 - q(j / (nz - 1), 1500, 3300);
    P[k] = x; P[k + 2] = z; P[k + 1] = Math.abs(x) < MX + 20 && z > MZ - 12 ? -0.6 - (z > -6 ? 9 : 0) : altura(x, z); // a cidade tem piso próprio
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; I.push(a, a + 1, a + nx, a + 1, a + nx + 1, a + nx); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const o = new T.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; return o;
}

// palmeira com folhas arqueadas
const paraGeo = g => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(g.u, 2)); b.setIndex(g.i); return b; };
function frondes() {
  const g = { p: [], n: [], u: [], i: [] };
  for (let k = 0; k < 13; k++) {
    const a = k * 2.4, L = 3.4 + (k % 3) * 0.4, ini = k < 4 ? 0.75 : 0.25, c = Math.cos(a), s = Math.sin(a), b = g.p.length / 3;
    for (let i = 0; i <= 5; i++) { const t = i / 5, d = L * t * (1 - 0.12 * t), y = L * (ini * t - (0.55 + ini * 0.5) * t * t); for (const l of [-1, 1]) { g.p.push(c * d - s * l * 0.75, y - Math.abs(l) * 0.12, s * d + c * l * 0.75); g.n.push(c * 0.25, 0.95, s * 0.25); g.u.push(0.752 + t * 0.245, 1 - (0.255 + l * 0.115)); } }
    for (let i = 0; i < 5; i++) { const q = b + i * 2; g.i.push(q, q + 1, q + 3, q, q + 3, q + 2); }
  }
  return paraGeo(g);
}
const folha = (tex, chave) => gancho(new T.MeshStandardMaterial({ map: tex.folhas, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.78, alphaToCoverage: true }), chave, sh => {
  // luz atravessa a folha: um pouco do sol vem de trás, e o vento balança a copa
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float f=instanceMatrix[3].x*.3+instanceMatrix[3].z*.2;transformed.xz+=vec2(sin(uT*1.3+f+position.y),cos(uT*1.1+f+position.x))*.045*max(position.y+1.,0.);}');
  sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.9,1.,.45)*reflectedLight.directDiffuse*.0+diffuseColor.rgb*vec3(.8,1.,.4)*directionalLights[0].color*.045*sombraNuvem(vMundo);');
});

export const CORES_CONT = [0x8e2f1c, 0x1d4a77, 0x2c6147, 0xb5651d, 0x7d8286, 0xc2bdb0, 0x5a2230, 0x24505c, 0x9c8a2e];

export function guindaste() { // portêiner: pernas, lança sobre o mar, cabine
  const g = new Geo(), a = { c: 0x94431f, m: M.liso }, z = { c: 0xd9d6cc, m: M.liso }, e = { c: 0x2b2f33, m: M.liso };
  for (const x of [-8, 8]) { for (const w of [-13, -3]) { g.caixa(1.1, 26, 1.1, x, 1.2, w, a); g.caixa(3.4, 1.2, 1.4, x, 0, w, e); } g.barra([x, 2, -13], [x, 18, -3], 0.6, a); g.barra([x, 18, -13], [x, 26, -3], 0.5, a); g.caixa(0.9, 0.9, 11, x, 17.6, -8, a); g.caixa(1, 1, 11, x, 26.6, -8, a); g.barra([x, 27, -3], [x * 0.3, 41, -5], 0.8, a); g.barra([x, 27, -13], [x * 0.3, 41, -5], 0.6, a); }
  for (const w of [-13, -3]) for (const y of [12, 26.6]) g.caixa(16, 1, 0.9, 0, y, w, a);
  for (const x of [-2.4, 2.4]) { g.caixa(0.8, 1.6, 56, x, 26.8, 8, a); g.barra([x, 28, -20], [x, 41, -5], 0.28, e); g.barra([x, 28, 15], [x, 41, -5], 0.28, e); g.barra([x, 28, 34], [x, 41, -5], 0.28, e); }
  for (let i = -4; i < 9; i++) g.caixa(4.6, 0.4, 0.4, 0, 27.4, i * 4.3, a);
  g.caixa(6, 3.6, 8, 0, 28.4, -14, z); g.caixa(5.4, 0.6, 1, 0, 40.8, -5, a);
  for (const x of [-7, 7]) g.caixa(0.8, 0.4, 0.8, x, 26, 1, { c: 0xfff0d0, m: M.luz });
  return g.fim();
}
export function carrinho() { const g = new Geo(), e = { c: 0x2b2f33 }; g.caixa(5.6, 1, 4, 0, -0.4, 0, e); g.caixa(2, 2.2, 2.2, 3.4, -2.4, 0, { c: 0xd9d6cc, m: M.vidro }); return g.fim(); }

// Bolsa e corretora: colunata de pedra sobre escadaria, frontão, praça com espelho d'água
function corretora(g, x, z) {
  const p = { c: 0xc9c2b0, m: M.reboco }, e = { c: 0xa9a498, m: M.concreto }, y = 1.8;
  g.caixa(62, 0.14, 56, x, 0.16, z, { c: 0x9b978c, m: M.concreto });
  for (let i = 0; i < 6; i++) g.caixa(44 - i * 0.9, 0.3, 30 - i * 1.4, x, 0.2 + i * 0.3, z - 8 - i * 0.1, e);
  g.caixa(36, 12, 17, x, y, z - 13, p); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.caixa(0.14, 7, 2, x + s * 18.05, y + 2.4, z - 19.5 + i * 4.3, { c: 0x59646a, m: M.vidro });
  g.caixa(15, 7.5, 0.16, x, y, z - 4.42, { c: 0x59646a, m: M.vidro });
  for (let i = 0; i < 8; i++) { const cx = x - 16 + i * 32 / 7; g.cil(0.95, 0.5, cx, y, z + 0.6, p, 0.95, 16); g.cil(0.78, 10.2, cx, y + 0.5, z + 0.6, p, 0.64, 18); g.caixa(1.9, 0.6, 1.9, cx, y + 10.7, z + 0.6, p); }
  g.caixa(36.4, 1.5, 7.2, x, y + 11.3, z - 1.4, p); g.caixa(37.6, 0.5, 25.6, x, y + 12.8, z - 10, p);
  { const T0 = y + 13.3, f = z + 2.4, t = z - 22.4; g.quad([x - 18.6, T0, f], [x + 18.6, T0, f], [x + 0.01, T0 + 5, f], [x - 0.01, T0 + 5, f], p); g.quad([x + 18.8, T0, f + 0.5], [x + 18.8, T0, t], [x, T0 + 5.2, t], [x, T0 + 5.2, f + 0.5], { c: 0x6f8a80, m: M.metal }); g.quad([x - 18.8, T0, t], [x - 18.8, T0, f + 0.5], [x, T0 + 5.2, f + 0.5], [x, T0 + 5.2, t], { c: 0x6f8a80, m: M.metal }); g.quad([x + 18.6, T0, t], [x - 18.6, T0, t], [x - 0.01, T0 + 5, t], [x + 0.01, T0 + 5, t], p); }
  g.caixa(22, 0.5, 7, x, 0.25, z + 18, e); g.caixa(20.6, 0.06, 5.6, x, 0.74, z + 18, { c: 0x10262c, m: M.vidro });
  for (const s of [-1, 1]) { g.cil(0.14, 15, x + s * 21, 0.3, z + 10, { c: 0xa8abab, m: M.liso }, 0.08, 8); g.caixa(3.4, 2, 0.06, x + s * 21 + 1.8, 12.8, z + 10, { c: s > 0 ? 0x9c331b : 0x2a5d44, m: M.liso }); for (let i = 0; i < 4; i++) g.caixa(0.5, 0.3, 2.2, x + s * 17, 0.3, z + 14 + i * 3, { c: 0x6b5338, m: M.madeira }); }
}

// pedaços da cidade em setores de três quadras: o que está fora da tela não é desenhado
const setor = (x, z, m = 240) => Math.floor((x + MX) / m) + ',' + Math.floor(-z / m);
export function porSetor(geo, lista, m = pecas(), lado = 240) {
  const g = {}; lista.forEach(l => (g[setor(l[0], l[2], lado)] ??= []).push(l));
  return Object.values(g).map(l => { const o = copias(geo, l, m); o.computeBoundingSphere(); return o; });
}
const banco = () => { const g = new Geo(); for (const k of [-0.7, 0.7]) g.caixa(0.08, 0.42, 0.45, k, 0, 0, { c: 0x2b2f31, m: M.metal }); for (let i = 0; i < 4; i++) g.caixa(1.8, 0.05, 0.1, 0, 0.42, -0.18 + i * 0.12, { c: 0x7a5636, m: M.madeira }); for (let i = 0; i < 3; i++) g.caixa(1.8, 0.1, 0.04, 0, 0.56 + i * 0.14, -0.25, { c: 0x7a5636, m: M.madeira }); return g.fim(); };
const lixeira = () => new Geo().cil(0.05, 1, 0, 0, 0, { c: 0x3a3f41 }, 0.05, 6).cil(0.2, 0.55, 0, 0.45, 0.2, { c: 0xb5641d }, 0.24, 10).fim();
const ponto = () => { const g = new Geo(), e = { c: 0x34383a, m: M.metal }; for (const x of [-1.9, 1.9]) for (const z of [-0.6, 0.6]) g.caixa(0.09, 2.5, 0.09, x, 0, z, e); g.caixa(4.4, 0.12, 1.8, 0, 2.5, 0.05, e); g.caixa(3.7, 0.08, 0.45, 0, 0.45, -0.3, { c: 0x7a5636, m: M.madeira }); g.caixa(3.7, 1.7, 0.03, 0, 0.6, -0.62, { c: 0x59646a, m: M.piso }); g.caixa(1.1, 1.7, 0.1, 2.5, 0.5, 0, { c: 0x9c331b }); g.caixa(0.3, 0.05, 1.2, 0, 2.46, 0, { c: 0xfff0d0, m: M.luz }); return g.fim(); };
const banca = () => { const g = new Geo(); g.caixa(3.6, 2.5, 2, 0, 0, 0, { c: 0x355f4c, m: M.metal, topo: { c: 0x2a4a3c, m: M.metal } }); g.caixa(3.9, 0.12, 2.9, 0, 2.5, 0.3, { c: 0x2a4a3c, m: M.metal }); g.caixa(3.2, 1.7, 0.1, 0, 0.6, 1.02, { c: 0x4a4d4c, m: M.vitrine }); return g.fim(); };

export function monta(cena, tex, q, arvores, objetos) {
  const r = dado(42), mC = chao(tex), g = new Geo(), fora = { sol: {}, estacionados: [], lod: [] }, geos = {}, geo = (x, z) => geos[setor(x, z)] ??= new Geo();
  // o que barra a passagem, por quadra: [x0, x1, z0, z1, altura]
  const NOK = (c, l) => c + ',' + l, barra = (x0, x1, z0, z1, h = 30) => { for (let c = Math.floor((x0 + MX) / 80); c <= Math.floor((x1 + MX) / 80); c++) for (let l = Math.floor((-50 - z1) / 80); l <= Math.floor((-50 - z0) / 80); l++) (fora.sol[NOK(c, l)] ??= []).push([x0, x1, z0, z1, h]); };
  cena.add(terreno(mC));
  // pista plana, quadras com meio-fio de 15 cm e muro do cais, todas com o mesmo material
  const piso = new Geo(), o = { c: 0xffffff }, B = MX + 20, F = MZ - 12, K = MX + 26;
  piso.quad([-B, 0, -41], [B, 0, -41], [B, 0, F], [-B, 0, F], o); piso.quad([-K, 0.02, 0], [K, 0.02, 0], [K, 0.02, -41], [-K, 0.02, -41], o); piso.quad([32, 0.05, MZ - 150], [32, 0.05, MZ - 10], [48, 0.05, MZ - 10], [48, 0.05, MZ - 150], o);
  for (let c = 0; c < NC; c++) for (let l = 0; l < NL; l++) piso.caixa(68, 0.15, 62, XS[c] + 40, 0, ZS[l] - 40, o);
  const pm = piso.malha(mC); pm.castShadow = false; cena.add(pm);
  const conc = { c: 0x8c8a84, m: M.concreto };
  g.quad([-K, -12, 0], [K, -12, 0], [K, 0.02, 0], [-K, 0.02, 0], conc); g.quad([K, -12, 0], [K, -12, -45], [K, 0.02, -45], [K, 0.02, 0], conc); g.quad([-K, -12, -45], [-K, -12, 0], [-K, 0.02, 0], [-K, 0.02, -45], conc);
  g.caixa(2 * K, 0.35, 0.6, 0, 0.02, -0.3, { c: 0xb9a13a, m: M.concreto });
  for (let x = -MX - 8; x <= MX + 8; x += 12) { g.caixa(1, 3, 0.7, x, -2.6, 0.35, { c: 0x17181a }); if (x % 24 === 0) g.cil(0.28, 0.75, x, 0.02, -1.4, { c: 0x2c2f31 }, 0.36, 10); }
  // prédios da cidade: tudo que não é ponto comercial do jogo
  const ocupado = new Set(LOTES.map(l => [l.c, l.r, l.lx, l.lz].join())), arv = [], bancos = [], lixo = [], pontos = [], bancas = [], hidr = [], sacos = [], caixas = [], mesas = [], vasos = [], barreiras = [];
  for (let c = 0; c < NC; c++) for (let l = 0; l < NL; l++) {
    const t = quadra(c, l), X = XS[c] + 40, Z = ZS[l] - 40, G = geo(X, Z), centro = Math.max(0.3, 1.45 - Math.hypot((c - 9) / 6, (l - 3.5) / 3.5) * 0.75);
    if (t === 'praca') {
      const e = { c: 0xb1aa9a, m: M.piso }; G.caixa(60, 0.05, 3.4, X, 0.14, Z, e); G.caixa(3.4, 0.05, 54, X, 0.14, Z, e); G.cil(8, 0.06, X, 0.14, Z, e, 8, 28); G.cil(4, 0.55, X, 0.15, Z, { c: 0xa9a498, m: M.concreto }, 3.9, 24); G.cil(3.6, 0.04, X, 0.68, Z, { c: 0x1b4048, m: M.piso }, 3.6, 24); G.cil(0.5, 1.6, X, 0.6, Z, { c: 0xa9a498, m: M.concreto }, 0.35, 12); G.cil(0.3, 0.2, X, 2.2, Z, { c: 0xa9a498, m: M.concreto }, 1.3, 16); barra(X - 3.4, X + 3.4, Z - 3.4, Z + 3.4, 2.4);
      for (let k = 0; k < 34; k++) { const x = X + (r() - 0.5) * 60, z = Z + (r() - 0.5) * 54; if (Math.abs(x - X) > 3.4 && Math.abs(z - Z) > 3.4 && Math.hypot(x - X, z - Z) > 10) arv.push([x, z, 0.75 + r() * 0.6]); }
      for (const [a, b] of [[-19, 7], [19, 7], [-19, -7], [19, -7]]) mesas.push([X + a, 0.15, Z + b, r() * 6]); for (const [a, b] of [[-9.4, 0], [9.4, 0], [0, 9.4], [0, -9.4]]) vasos.push([X + a, 0.18, Z + b, r() * 6, null, 1.5]); for (const [a, b, h] of [[-14, 2.6, Math.PI], [14, 2.6, Math.PI], [-14, -2.6, 0], [14, -2.6, 0], [-24, 2.6, Math.PI], [24, -2.6, 0]]) bancos.push([X + a, 0.15, Z + b, h]); lixo.push([X + 10, 0.15, Z + 2.6], [X - 10, 0.15, Z - 2.6]);
      continue;
    }
    if (t === 'bolsa' || t === 'forn') continue;
    for (const a of [0, 1]) for (const b of [0, 1]) {
      if (ocupado.has([c, l, a, b].join()) || (t === 'casa' && a)) continue;
      const x = t === 'casa' ? CASA.x : X + (a ? 15.5 : -15.5), z = Z + (b ? -14 : 14), gi = b ? -1 : 1;
      if (t === 'casas') for (const k of [-7.6, 7.6]) for (const s of casa(G, x + k, z, r, gi)) barra(...s); else barra(...torre(G, x, z, r, centro));
    }
  }
  corretora(geo(CENTRO.x, CENTRO.z), CENTRO.x, CENTRO.z); barra(CENTRO.x - 18, CENTRO.x + 18, CENTRO.z - 22, CENTRO.z - 4.4); barra(CENTRO.x - 11, CENTRO.x + 11, CENTRO.z + 14.5, CENTRO.z + 21.5, 0.8);
  { const { x, z } = CASA, G = geo(x, z); G.caixa(3.2, 2.9, 0.3, x, 0.2, z - 13.6, { c: 0x4a2f20, m: M.madeira }); barra(x - 1.6, x + 1.6, z - 13.8, z - 9, 4); }
  // distribuidor: o grande atacado de onde vem a mercadoria
  { const { x, z } = FORNECEDOR, cl = { c: 0xc9cbc8, m: M.metal }, az = { c: 0x34566e, m: M.metal }, g = geo(x, z);
    g.caixa(62, 0.1, 56, x, 0.16, z - 14, conc); g.galpao(56, 10, 30, 3.4, x, 0.2, z - 24, cl, { c: 0x8d9698, m: M.metal }); g.caixa(56.3, 1.8, 30.3, x, 7.6, z - 24, az); barra(x - 28, x + 28, z - 39, z - 8.4); barra(x + 16, x + 28, z - 8.6, z - 0.6);
    for (let i = -3; i <= 3; i++) { g.caixa(3.6, 4, 0.2, x + i * 7.4, 1.2, z - 8.9, { c: 0x6d7375, m: M.rolo }); g.caixa(4.4, 1, 1.2, x + i * 7.4, 0.2, z - 8.4, { c: 0x2a2b2c }); g.caixa(4.6, 0.25, 1.8, x + i * 7.4, 5.6, z - 8.1, az); }
    g.caixa(12, 6.6, 8, x + 22, 0.2, z - 4.6, { c: 0xb9b4a8, m: M.vidro, topo: conc }); }
  // boca do túnel
  g.caixa(26, 13, 6, 40, 0, MZ - 146, { c: 0x77736b, m: M.concreto }); g.caixa(15, 7.6, 0.4, 40, 0, MZ - 142.9, { c: 0x050505 }); for (const s of [-1, 1]) g.caixa(3, 9, 26, 40 + s * 14.5, 0, MZ - 130, { c: 0x77736b, m: M.concreto });
  // depósito aduaneiro no cais
  for (const x of [-690, -600, -510, -420, -330, 420, 510, 600, 690]) { barra(x - 22, x + 22, -36, -18); g.galpao(44, 8, 18, 3, x, 0.05, -27, { c: 0x9a5a3c, m: M.tijolo }, { c: 0x6f7678, m: M.metal }); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) g.caixa(4, 4.8, 0.15, x + i * 8, 0.05, -27 + s * 9.05, { c: 0x34423d, m: M.madeira }); }
  cena.add(g.malha()); for (const k in geos) cena.add(geos[k].malha());

  // pátio de contêineres
  const ct = new Geo().caixa(12.19, 2.59, 2.44, 0, 0, 0, { c: 0xffffff, m: M.container, inst: 1 }); for (const s of [-1, 1]) { ct.caixa(0.05, 2.45, 2.3, s * 6.1, 0.07, 0, { c: 0xd8d8d8, inst: 1 }); for (const b of [-0.75, -0.3, 0.3, 0.75]) ct.caixa(0.06, 2.4, 0.05, s * 6.14, 0.1, b, { c: 0x9a9a98 }); }
  fora.contGeo = ct.fim(); const pilhas = [];
  for (let x = -262; x <= 380; x += 13.4) for (let k = 0; k < 5; k++) {
    if (BERCOS.some(b => Math.abs(b - x) < 15)) continue;
    const n = Math.floor(r() * 4.4 * (k === 0 || k === 4 ? 0.7 : 1)); for (let y = 0; y < n; y++) pilhas.push([x + (r() - 0.5) * 0.3, 0.03 + y * 2.6, -34 + k * 3.1, r() > 0.5 ? 0 : Math.PI, CORES_CONT[Math.floor(r() * 9)]]);
  }
  cena.add(copias(fora.contGeo, pilhas));
  fora.guindastes = BERCOS.flatMap(b => [b - 26, b + 24]); cena.add(copias(guindaste(), fora.guindastes.map(x => [x, 0, 0]))); fora.carrinhos = copias(carrinho(), fora.guindastes.map(x => [x, 27, 6])); fora.carrinhos.frustumCulled = false; cena.add(fora.carrinhos);

  // postes e a poça de luz de cada um
  const po = new Geo().cil(0.13, 8.4, 0, 0, 0, { c: 0x43484a }, 0.07, 8); po.barra([0, 8.2, 0], [0, 8.9, 2.4], 0.1, { c: 0x43484a }); po.caixa(0.34, 0.14, 0.9, 0, 8.82, 2.6, { c: 0x43484a }); po.caixa(0.26, 0.05, 0.7, 0, 8.78, 2.6, { c: 0xffd9a0, m: M.luz });
  const pos = [], pocas = [];
  for (const z of ZS) for (let x = -742; x <= 742; x += 40) for (const s of [-1, 1]) { const X = x + (s > 0 ? 12 : -6); if (Math.abs(((X + 320) % 80) - 40) < 9) continue; pos.push([X, 0.15, z + s * 9.8, s > 0 ? Math.PI : 0]); pocas.push([X, z + s * 7.2]); }
  for (const x of XS) for (let l = 0; l < NL; l++) for (const s of [-1, 1]) { pos.push([x + s * 6.8, 0.15, ZS[l] - 40 + s * 12, s > 0 ? -Math.PI / 2 : Math.PI / 2]); pocas.push([x + s * 4.2, ZS[l] - 40 + s * 12]); }
  for (let x = -740; x <= 740; x += 55) { pos.push([x, 0.02, -17.5, 0]); pocas.push([x, -15]); }
  cena.add(...porSetor(po.fim(), pos)); cena.add(fora.pocas = luzes(pocas.map(([x, z]) => [x, 0.17, z, 0, 19, 19]), [1, 0.6, 0.28], 0.17));

  // vegetação: mata nos morros, árvores nas calçadas e nos lotes vagos, palmeiras na orla
  const mF = folha(tex, 'folha');
  const perto = [], longe = [], palm = [], tom = () => new T.Color().setHSL(0.2 + r() * 0.12, 0.2 + r() * 0.2, 0.52 + r() * 0.18).getHex();
  for (const [x, z, s] of arv) perto.push([x, 0.1, z, r() * 6, tom(), s]);
  // calçada: árvores longe das portas, bancos, lixeiras, pontos de ônibus, bancas e carros estacionados
  for (let c = 0; c < NC; c++) for (let l = 0; l < NL; l++) {
    const X = XS[c] + 40, Z = ZS[l] - 40;
    for (const s of [-1, 1]) {
      for (const k of [-31.5, 0, 31.5]) if (r() > 0.2) perto.push([X + k, 0.12, Z + s * 29.8, r() * 6, tom(), 0.6 + r() * 0.25]);
      if (r() < 0.3) bancos.push([X + 4, 0.15, Z + s * 29.6, s > 0 ? Math.PI : 0]); if (r() < 0.5) lixo.push([X - 3.4, 0.15, Z + s * 30.2, r() * 6]);
      if (r() < 0.35) hidr.push([X - 36.5, 0.15, Z + s * 30.4, r() * 6]); if (r() < 0.3) for (let k = 0; k < 2 + r() * 3; k++) sacos.push([X - 4.4 - k * 0.55, 0.15, Z + s * (30.1 + r() * 0.4), r() * 6, null, 0.8 + r() * 0.5]);
      if (r() < 0.35) caixas.push([X + 20.5, 0.15, Z + s * 30.3, s > 0 ? Math.PI : 0]); if (r() < 0.3) for (const k of [-24, -21.6]) mesas.push([X + k, 0.15, Z + s * 28.6, Math.PI / 2 + r() * 0.3]); if (r() < 0.45) for (const k of [-18.5, 18.5]) vasos.push([X + k, 0.15, Z + s * 27.9, r() * 6, null, 1.25]);
      if (r() < 0.14) pontos.push([X + 27, 0.15, Z + s * 29.4, s > 0 ? 0 : Math.PI]); else if (r() < 0.07) bancas.push([X - 27, 0.15, Z + s * 29.7, s > 0 ? Math.PI : 0]);
      for (const k of [-16, -9, 9, 16]) if (r() < 0.2 && c > 0) fora.estacionados.push([XS[c] + s * 4.95, 0.02, Z + k + r(), s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.floor(r() * 4)]);
    }
  }
  for (let x = -700; x <= 700; x += 100) for (let k = 0; k < 4; k++) barreiras.push([x + k * 1.7, 0.02, -20.5, 0]);
  for (const [x, , z] of bancas) barra(x - 1.9, x + 1.9, z - 1.1, z + 1.1, 2.6);
  for (const [x, , z] of fora.estacionados) barra(x - 0.95, x + 0.95, z - 2.3, z + 2.3, 1.4);
  fora.objetos = objetos; fora.miudos = Object.entries({ banco: bancos, lixeira: lixo, hidrante: hidr, saco: sacos, caixa: caixas, mesa: mesas, vaso: vasos, barreira: barreiras }).flatMap(([k, l]) => porSetor(objetos.geo[k], l, objetos.mat, 80)); cena.add(...fora.miudos, ...porSetor(ponto(), pontos), ...porSetor(banca(), bancas));
  for (let i = 0; i < q.arvores * 6 && longe.length < q.arvores; i++) {
    const a = r() * 6.283, d = 20 + 1500 * r() ** 1.9, x = Math.sign(Math.cos(a)) * (Math.abs(Math.cos(a)) > 0.35 ? MX + 25 : 0) + Math.cos(a) * d, z = MZ / 2 + (Math.sin(a) < 0 ? MZ / 2 - 20 : 0) + Math.sin(a) * d, h = altura(x, z);
    if (h < 1.5 || (Math.abs(x) < MX + 22 && z > MZ - 16) || (Math.abs(x - 40) < 24 && z > MZ - 160) || fbm(x * 0.011, z * 0.011) < 0.42 - Math.min(0.25, h * 0.004)) continue;
    const s = 0.95 + r() * 1.1; longe.push([x, h - 0.3, z, r() * 6, tom(), s]);
  }
  for (let i = 0; i < 130; i++) { const s = i % 2 ? 1 : -1, x = s * (MX + 36 + r() * 420), z = costa(x) - 16 - r() * 26; palm.push([x, altura(x, z) - 0.2, z, r() * 6, null, 0.85 + r() * 0.5]); }
  for (let x = -770; x <= 770; x += 16) if (Math.abs(((x + 320) % 80) - 40) > 9 && !BERCOS.some(b => Math.abs(b - x) < 20)) palm.push([x, 0.05, -39.4, r() * 6, null, 0.8 + r() * 0.25]);
  const tp = new Geo(); { let a = [0, 0, 0]; for (let i = 1; i <= 5; i++) { const b = [0.5 * (i / 5) ** 2, i * 1.55, 0]; tp.barra(a, b, 0.34 - i * 0.025, { c: 0x6b5a47, m: M.madeira }); a = b; } }
  const fr = copias(frondes().translate(0.5, 7.7, 0), palm, mF); fr.frustumCulled = false; cena.add(fr, ...porSetor(tp.fim(), palm));
  // de perto, árvore inteira; de longe, três fotos dela cruzadas
  const { cheia, foto } = bosque(arvores, tex), tres = l => [0, 1, 2].map(k => l.filter((_, i) => i % 3 === k)); fora.lod = [];
  tres(longe).forEach((l, k) => { const o = copias(foto[k].geo, l, foto[k].mat); o.castShadow = false; o.frustumCulled = false; cena.add(o); });
  tres(perto).forEach((l, k) => { const [A, B] = cheia[k].map(([g, m]) => porSetor(g, l, m, 120)), D = porSetor(foto[k].geo, l, foto[k].mat, 120); D.forEach(o => o.castShadow = false); cena.add(...A, ...B, ...D); A.forEach((a, i) => fora.lod.push([a, B[i], D[i], a.boundingSphere])); });
  fora.atualiza = cam => { for (const o of fora.miudos) o.visible = cam.position.distanceTo(o.boundingSphere.center) < o.boundingSphere.radius + 35; for (const [a, b, d, e] of fora.lod) { const p = cam.position.distanceTo(e.center) < e.radius + q.bosque; a.visible = b.visible = p; d.visible = !p; } };
  return fora;
}

// manchas de luz somadas ao chão à noite: [x, y, z, giro, comprimento, largura]
export function luzes(l, cor, forca, max = l.length) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uNoite: U.uNoite, uC: { value: new T.Color(...cor).multiplyScalar(forca) } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vUv;uniform vec3 uC;uniform float uNoite;void main(){float d=length(vUv*2.-1.);float a=max(0.,1.-d);gl_FragColor=vec4(uC*a*a*uNoite,1.);}' });
  const r = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m, max), o = new T.Object3D(); r.frustumCulled = false; r.renderOrder = 6;
  l.forEach(([x, y, z, g, a, b], i) => { o.position.set(x, y, z); o.rotation.y = g; o.scale.set(a, 1, b); o.updateMatrix(); r.setMatrixAt(i, o.matrix); });
  return r;
}
