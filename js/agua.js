// Mar: malha que sobe e desce com as ondas de mar.js, reflexo planar, fundo visível no raso, espuma, e uma mancha de água simulada em volta do jogador que guarda o rastro de quem passa
import * as T from './vendor/three.module.min.js';
import { U, CEU } from './ceu.js';
import { CAIS } from './malha.js';
import { NIVEL, terra } from './mapa.js';
import { ONDA_GLSL } from './mar.js';

// distância até a margem numa textura: dá a espuma e o raso em volta de qualquer ilha
const [TX, TZ, TL, TN] = [-1750, -1900, 3800, 512]; export const COSTA = `uniform sampler2D uTerra;float costa(vec2 p){return -texture2D(uTerra,(p-vec2(${TX}.,${TZ}.))/${TL}.).r;}`;
let tTerra;
export function mapaTerra() {
  if (tTerra) return tTerra;
  const f = new Uint16Array(TN * TN); for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) f[j * TN + i] = T.DataUtils.toHalfFloat(terra(TX + (i + 0.5) / TN * TL, TZ + (j + 0.5) / TN * TL));
  const t = new T.DataTexture(f, TN, TN, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return tTerra = t;
}

// anéis em volta da câmera: finos perto, largos no horizonte
function aneis(n, m) { const P = [0, 0, 0], I = []; for (let i = 0; i < n; i++) { const r = 0.5 * (18000 ** (i / (n - 1))); for (let j = 0; j < m; j++) { const a = (j + (i % 2) / 2) / m * Math.PI * 2; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); } } for (let j = 0; j < m; j++) I.push(0, 1 + (j + 1) % m, 1 + j); for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = 1 + i * m + j, b = 1 + i * m + (j + 1) % m, c = a + m, d = b + m; i % 2 ? I.push(a, b, d, a, d, c) : I.push(a, b, c, b, d, c); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; }
const LADO = 96, NF = 6; // metros cobertos pela mancha simulada; quantos corpos mexem nela
// equação da onda numa grade: r altura, g altura anterior, b espuma. Quem passa empurra a água e deixa espuma
const SIMULA = `varying vec2 vUv;uniform sampler2D tR;uniform vec2 uMove,uC;uniform float uPx,uDt;uniform vec4 uSeg[${NF}],uFor[${NF}];
void main(){vec2 u=vUv+uMove;vec4 c=texture2D(tR,u);vec4 e=texture2D(tR,u+vec2(uPx,0.)),w=texture2D(tR,u-vec2(uPx,0.)),n=texture2D(tR,u+vec2(0.,uPx)),s=texture2D(tR,u-vec2(0.,uPx));if(any(greaterThan(abs(u-.5),vec2(.499))))c=e=w=n=s=vec4(0.);
 float h=c.r+(c.r-c.g)*.985+.22*(e.r+w.r+n.r+s.r-4.*c.r);h*=.994;float f=mix(c.b,(e.b+w.b+n.b+s.b)*.25,.10)*(1.-uDt*.34);vec2 p=(vUv-.5)*${LADO}.+uC;
 for(int i=0;i<${NF};i++){vec4 a=uSeg[i],q=uFor[i];if(q.x<=0.)continue;vec2 d=a.zw-a.xy;float t=clamp(dot(p-a.xy,d)/max(dot(d,d),1e-5),0.,1.),r=length(p-a.xy-d*t)/q.x,g=exp(-r*r);h-=q.y*g*(1.-r*r*.7);f+=q.z*exp(-r*r*1.6);}
 vec2 b=smoothstep(.5,.44,abs(vUv-.5));gl_FragColor=vec4(clamp(h,-.9,.9)*b.x*b.y,c.r*b.x*b.y,min(f,1.05)*b.x*b.y,1.);}`;

export class Agua {
  constructor(cena, onda, q) {
    this.q = q; this.rt = q.reflexo ? new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }) : null;
    this.cam = new T.PerspectiveCamera(); this.mt = new T.Matrix4();
    const N = this.N = q.fino ? 512 : 256, V = x => ({ value: x }); this.r = [0, 1].map(() => new T.WebGLRenderTarget(N, N, { type: T.HalfFloatType, depthBuffer: false })); this.cx = this.cz = 0; this.sobra = 0; this.antes = new Map();
    this.sim = new T.ShaderMaterial({ vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: SIMULA, depthTest: false, depthWrite: false, uniforms: { tR: V(null), uMove: V(new T.Vector2()), uC: V(new T.Vector2()), uPx: V(1 / N), uDt: V(0), uSeg: V(Array.from({ length: NF }, () => new T.Vector4())), uFor: V(Array.from({ length: NF }, () => new T.Vector4())) } });
    this.qs = new T.Scene(); const tela = new T.Mesh(new T.PlaneGeometry(2, 2), this.sim); tela.frustumCulled = false; this.qs.add(tela); this.qo = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.u = { ...U, uOnda: V(onda), uRef: V(this.rt?.texture ?? null), uMt: V(this.mt), uTerra: V(mapaTerra()), tR: V(this.r[0].texture), uC: this.sim.uniforms.uC, uAqui: V(new T.Vector2()) };
    const fog = T.ShaderChunk.fog_pars_fragment.replace('varying vec3 vMundo;', '').replace(CEU, ''), RAS = `uniform sampler2D tR;uniform vec2 uC;vec4 rastro(vec2 p){vec2 u=(p-uC)/${LADO}.+.5;return any(greaterThan(abs(u-.5),vec2(.5)))?vec4(0.):texture2D(tR,u);}`;
    this.m = new T.Mesh(aneis(...(q.fino ? [170, 180] : [110, 120])), new T.ShaderMaterial({
      uniforms: this.u, vertexShader: `varying vec3 vMundo;varying vec2 vP;uniform vec2 uAqui;uniform float uT;${COSTA}${ONDA_GLSL}${RAS}
      void main(){vec2 p=position.xz+uAqui;float r=length(position.xz),f=costa(p),px=r*.062*smoothstep(900.,300.,r)+r*.5*smoothstep(300.,900.,r);float y=mar(p,uT,forcaMar(f),px).x+rastro(p).r*smoothstep(26.,12.,r);
       y+=.13*sin(uT*.62+p.x*.021+p.y*.034)*smoothstep(18.,2.,f)*smoothstep(1000.,1060.,p.x); // vai e vem na areia
       vMundo=vec3(p.x,${NIVEL}+y,p.y);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(vMundo,1.);}`,
      fragmentShader: `precision highp sampler3D;varying vec3 vMundo;varying vec2 vP;uniform sampler2D uOnda,uRef,uRuido;uniform mat4 uMt;uniform vec3 uLuzSol;${CEU}${fog}${COSTA}${ONDA_GLSL}${RAS}
      vec2 on(vec2 p){return texture2D(uOnda,p).xy*2.-1.;}
      float caustica(vec2 p,float t){float a=texture2D(uRuido,p*.11+vec2(t*.011,t*.007)).g,b=texture2D(uRuido,p*.13-vec2(t*.009,-t*.012)).b;return pow(1.-abs(a-b),14.);}
      void main(){vec3 v=cameraPosition-vMundo;float d=length(v);v/=d;vec2 p=vP;float t=uT*2.2,px=max(length(dFdx(p)),length(dFdy(p)))*.7,fora=costa(p);vec2 fm=forcaMar(fora);
       vec3 h=mar(p,uT,fm,px);vec4 ra=rastro(p);float e=${LADO}./${N}.;vec2 gr=vec2(rastro(p+vec2(e,0.)).r-rastro(p-vec2(e,0.)).r,rastro(p+vec2(0.,e)).r-rastro(p-vec2(0.,e)).r)/(2.*e);
       vec2 n=on(p*.013+t*vec2(.0032,.0021))*.5+on(p.yx*.031+t*vec2(-.0061,.0043))*.6+on(p*.093+t*vec2(.012,-.015))*.55+on(p.yx*.31+t*vec2(.031,.022))*.5*smoothstep(60.,10.,d)+on(p*.83-t*vec2(.05,-.041))*.42*smoothstep(28.,4.,d);
       float rs=texture2D(uRuido,p*.0022+t*.0004).r;n*=(.4+.8*rs)*.13/(1.+d*.0035);n-=h.yz*.95+gr*1.1;
       vec3 N=normalize(vec3(n.x,1.,n.y));if(dot(N,v)<.03)N=normalize(N+v*(.04-dot(N,v)));float nv=max(dot(N,v),.03),F=.02+.98*pow(1.-nv,5.);
       vec3 r=reflect(-v,N);r.y=abs(r.y);vec3 ref=corCeu(normalize(r+vec3(0.,.02,0.)));
       ${q.reflexo ? 'vec4 pr=uMt*vec4(p.x,' + NIVEL + ',p.y,1.);vec2 uv=pr.xy/pr.w+n*vec2(.16,.30)*min(1.,60./d+.25);vec4 rr=textureLod(uRef,clamp(uv,.002,.998),1.2+2.2*smoothstep(60.,700.,d));ref=mix(ref,min(rr.rgb,ref*1.3),rr.a); /* nuvem estourada no reflexo vira mancha de leite */' : ''}
       float cais=step(${CAIS[0]}.,p.x)*step(p.x,${CAIS[1]}.)*step(-2.,p.y)*step(p.y,60.);
       float sn=sombraNuvem(vMundo);vec3 amb=textureLod(uLut,vec2(.5,.7),6.).rgb,luz=uLuzSol*max(uSol.y,0.)*sn*.32+amb;
       float doce=smoothstep(-740.,-840.,p.x)*smoothstep(-1440.,-1400.,p.x)*smoothstep(10.,-70.,p.y),mar_=smoothstep(1040.,1150.,p.x)*(1.-doce),dentro=(1.-mar_)*(1.-doce)*smoothstep(40.,-140.,p.y); // a baía entre as pontes é funda e verde
       // o fundo de areia aparece no raso: a água come primeiro o vermelho, depois o verde
       float prof=mix(clamp(fora*(.09+.16*dentro),0.,9.+11.*dentro),9.,cais)+h.x,cam=max(prof,0.)*(.55+.75/max(nv,.35));vec2 pf=p-v.xz/max(v.y,.35)*prof*.5+n*prof;
       vec3 areia=vec3(.60,.52,.37)*(.75+.4*texture2D(uRuido,pf*.05).r)*(1.+1.3*caustica(pf,uT)*smoothstep(110.,15.,d)*smoothstep(.1,.8,prof)*smoothstep(7.,1.5,prof)*sn*step(.05,uSol.y));
       vec3 passa=exp(-cam*mix(vec3(.46,.105,.085),vec3(.50,.42,.75),doce)),turva=mix(mix(mix(vec3(.006,.060,.075),vec3(.003,.066,.140),mar_),mix(vec3(.012,.115,.110),vec3(.009,.150,.180),mar_),exp(-max(fora,0.)*.014)),vec3(.030,.050,.022),doce);turva=mix(turva,mix(vec3(.010,.050,.052),vec3(.016,.082,.074),exp(-max(fora,0.)*.02)),dentro);
       vec3 corpo=(areia*passa*.62+turva*(1.-passa))*luz*1.1;
       // luz do sol atravessa a crista
       float crista=clamp(h.x*1.1+ra.r*1.6+.12,0.,1.);corpo+=mix(vec3(.02,.26,.22),vec3(.05,.07,.02),doce)*uLuzSol*sn*crista*(.10+.55*pow(max(dot(-v,normalize(vec3(uSol.x,.12,uSol.z))),0.),3.))*.30;
       vec3 c=mix(corpo,ref,F);vec3 hh=normalize(v+uSol);float nh=max(dot(N,hh),0.);c+=uLuzSol*sn*(pow(nh,1100.)*11.+pow(nh,170.)*.38)*(F*3.+.20);{vec2 m=on(p*1.9+t*vec2(.06,-.05))+on(p.yx*3.3-t*vec2(.08,.06));float b=max(dot(normalize(N+vec3(m.x,0.,m.y)*.26),hh),0.);c+=uLuzSol*sn*step(.02,uSol.y)*smoothstep(.9972,.9996,b)*2.2*smoothstep(130.,25.,d);} // faíscas soltas de sol
       // espuma: arrebentação na areia, cristas do mar aberto e rastro de quem passou
       float g1=texture2D(uRuido,p*.06+n*.4+t*.003).g,g2=texture2D(uRuido,p*.21-t*.006).b,g3=texture2D(uRuido,p*.47+n*.2+t*.004).g,es=g1*.6+g2*.5;
       float ond=sin(fora*.42-uT*1.1+rs*9.)*.5+.5;float f=(1.-cais)*mix(.28,1.,mar_)*(1.-doce)*smoothstep(mix(6.,17.,mar_),0.,fora)*smoothstep(.50,.72,es+pow(ond,3.)*.42-fora*.010)+cais*smoothstep(1.6,0.,fora)*smoothstep(.45,.8,es)*.6;
       float renda=smoothstep(.62,.98,1.-abs(g2*.55+g3*.45-.5)*5.);f=max(f,smoothstep(.62,1.25,h.x+.5*(es-.55))*fm.x*renda*.75*(1.-doce)); // crista: fios de espuma, não manchas
       float te=1.-abs(g3*.62+g2*.38-.5)*2.6;f=max(f,smoothstep(1.02-ra.b*.92,1.34-ra.b*.62,te)*smoothstep(.02,.2,ra.b));
       c=mix(c,vec3(.80,.85,.86)*luz*.95,clamp(f,0.,1.)*.9);gl_FragColor=vec4(neblina(c,vMundo),1.);}`,
    }));
    this.m.frustumCulled = false; cena.add(this.m);
    // a superfície vista de baixo: um círculo de céu em cima da cabeça e, fora dele, o espelho escuro do próprio mar
    this.teto = new T.Mesh(this.m.geometry, new T.ShaderMaterial({ side: T.BackSide, uniforms: this.u, vertexShader: this.m.material.vertexShader, fragmentShader: `precision highp sampler3D;varying vec3 vMundo;varying vec2 vP;uniform sampler2D uOnda;uniform vec3 uLuzSol;${CEU}${fog}${COSTA}${ONDA_GLSL}
      vec2 on(vec2 p){return texture2D(uOnda,p).xy*2.-1.;}
      void main(){vec3 d=vMundo-cameraPosition;float L=length(d);d/=L;vec2 p=vP;float t=uT*2.2;vec3 h=mar(p,uT,forcaMar(costa(p)),.2);vec2 n=(on(p*.031+t*vec2(.0061,.0043))*.6+on(p*.093+t*vec2(.012,-.015))*.6+on(p.yx*.31+t*vec2(.031,.022))*.5+on(p*.17-t*vec2(.02,.013))*.5)*.26*smoothstep(60.,4.,L)-h.yz;
       vec3 N=normalize(vec3(n.x,1.,n.y));float c=max(dot(d,N),0.),F=1.-smoothstep(.58,.84,c)*.97,ok=1.-F;vec3 r=refract(d,-N,1.33);if(dot(r,r)<.01)r=normalize(d-N*c+N*.05);
       vec3 ceu=corCeu(normalize(r+vec3(0.,.03,0.)))*vec3(.75,1.15,1.25)+uLuzSol*sombraNuvem(vMundo)*(pow(max(dot(r,uSol),0.),220.)*5.+pow(max(dot(r,uSol),0.),12.)*.25)*ok;vec3 sr=normalize(vec3(uSol.x*.75,sqrt(max(1.-.5625*dot(uSol.xz,uSol.xz),.05)),uSol.z*.75));float gs=max(dot(normalize(d+vec3(n.x,0.,n.y)*.5),sr),0.);
       vec3 luz=uLuzSol*max(uSol.y,0.)*.32+textureLod(uLut,vec2(.5,.7),6.).rgb,espelho=vec3(.006,.085,.15)*luz*(.7+.6*clamp(n.x*3.+.5,0.,1.));
       gl_FragColor=vec4(mix(ceu,espelho,F)+uLuzSol*step(.02,uSol.y)*vec3(.55,.95,1.)*(pow(gs,7.)*.10+pow(gs,60.)*.9),1.);}` })); this.teto.frustumCulled = false; this.teto.visible = false; cena.add(this.teto);
    this.esconde = []; // objetos miúdos que não valem o custo no reflexo
    // respingos: gotas que sobem, caem e somem
    const G = this.G = q.fino ? 2400 : 600, g = new T.BufferGeometry(); this.gp = new Float32Array(G * 4); this.gv = new Float32Array(G * 4); this.gi = 0; g.setAttribute('position', new T.BufferAttribute(new Float32Array(G * 3), 3)); g.setAttribute('aG', new T.BufferAttribute(this.gp, 4).setUsage(T.DynamicDrawUsage));
    this.gotas = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uAlt: V(800) }, vertexShader: 'attribute vec4 aG;varying float vA;varying vec3 vMundo;uniform float uAlt;void main(){vMundo=aG.xyz;vA=aG.w;vec4 q=viewMatrix*vec4(vMundo,1.);gl_Position=projectionMatrix*q;gl_PointSize=vA>0.?min(70.,uAlt*(.012+fract(aG.x*7.3)*fract(aG.x*7.3)*.035+.11*(1.-vA))/max(-q.z,.6)):0.;}', fragmentShader: `precision highp sampler3D;varying float vA;varying vec3 vMundo;uniform sampler2D uRuido;uniform vec3 uLuzSol;${CEU}${fog}void main(){vec2 q=gl_PointCoord-.5;float l=length(q)*2.,m=texture2D(uRuido,q*.13+vMundo.xz*.07).g;float a=smoothstep(1.,.2,l+m*.6-.2)*vA*.34;if(a<.01)discard;vec3 luz=uLuzSol*max(uSol.y+.12,0.)*sombraNuvem(vMundo)*.32+textureLod(uLut,vec2(.5,.7),6.).rgb;gl_FragColor=vec4(neblina(vec3(.86,.91,.93)*luz,vMundo),a);}` }));
    this.gotas.frustumCulled = false; this.gotas.renderOrder = 8; cena.add(this.gotas); this.esconde.push(this.gotas);
  }

  // joga n gotas de (x, y, z) com a velocidade dada, espalhadas por `abre`
  respinga(x, y, z, vx, vy, vz, n, abre, bolha) { for (; n > Math.random(); n--) { const i = this.gi = (this.gi + 1) % this.G * 4, a = () => (Math.random() - 0.5) * 2 * abre; this.gi = i / 4; const u = Math.random() * 0.034; this.gp.set([x + vx * u + a() * 0.12, y, z + vz * u + a() * 0.12, 1], i); this.gv.set([vx + a(), vy * (0.5 + Math.random() * 0.7), vz + a(), bolha ? -3 : 0.7 + Math.random() * 0.8], i); } }
  // corpos: [chave, x, z, raio, empurrão, espuma]
  mexe(R, dt, foco, corpos) {
    const P = this.gp, W = this.gv; for (let i = 0; i < this.G * 4; i += 4) if (P[i + 3] > 0) { if (W[i + 3] < 0) { P[i] += Math.sin(P[i + 1] * 7 + i) * dt * 0.25; P[i + 1] += (0.9 + W[i + 1] * 0.4) * dt; P[i + 3] = P[i + 1] > NIVEL - 0.05 ? 0 : 0.9; continue; } W[i + 1] -= 8.5 * dt; const k = Math.exp(-dt * 0.9); W[i] *= k; W[i + 2] *= k; P[i] += W[i] * dt; P[i + 1] += W[i + 1] * dt; P[i + 2] += W[i + 2] * dt; P[i + 3] -= dt / W[i + 3]; if (P[i + 1] < NIVEL - 0.4) P[i + 3] = 0; } this.gotas.geometry.attributes.aG.needsUpdate = true;
    // passo fixo de 1/60: a onda anda igual em qualquer aparelho
    this.sobra = Math.min(this.sobra + dt * 60, 4); const n = Math.floor(this.sobra); if (!n) return; this.sobra -= n; const u = this.sim.uniforms, px = LADO / this.N, x = Math.round(foco.x / px) * px, z = Math.round(foco.z / px) * px; u.uDt.value = 1 / 60;
    const vis = corpos.map(([k, a, b]) => { const o = this.antes.get(k) ?? [a, b]; return Math.hypot(o[0] - a, o[1] - b) > 12 ? [a, b] : o; }); this.antes = new Map(corpos.map(c => [c[0], [c[1], c[2]]])); const alvo = R.getRenderTarget();
    for (let i = 0; i < n; i++) {
      u.uMove.value.set(i ? 0 : (x - this.cx) / LADO, i ? 0 : (z - this.cz) / LADO); u.uC.value.set(x, z);
      for (let k = 0; k < NF; k++) { const c = corpos[k]; if (!c) { u.uFor.value[k].x = 0; continue; } const [a, b] = vis[k], e = j => [a + (c[1] - a) * j / n, b + (c[2] - b) * j / n]; u.uSeg.value[k].set(...e(i), ...e(i + 1)); u.uFor.value[k].set(c[3], c[4], c[5], 0); }
      u.tR.value = this.r[0].texture; R.setRenderTarget(this.r[1]); R.render(this.qs, this.qo); this.r.reverse();
    }
    this.cx = x; this.cz = z; R.setRenderTarget(alvo); this.u.tR.value = this.r[0].texture;
  }

  tamanho(w, h) { this.gotas.material.uniforms.uAlt.value = h * 1.1; this.rt?.setSize(Math.ceil(w * this.q.reflexo), Math.ceil(h * this.q.reflexo)); }

  reflete(R, cena, cam) {
    if (!this.rt || this.teto.visible) return;
    const c = this.cam, e = cam.matrixWorld.elements;
    // câmera espelhada no plano y = NIVEL
    const pos = new T.Vector3().setFromMatrixPosition(cam.matrixWorld), olha = new T.Vector3(-e[8], -e[9], -e[10]);
    pos.y = 2 * NIVEL - pos.y; olha.y *= -1;
    c.position.copy(pos); c.up.set(e[4], -e[5], e[6]);
    c.lookAt(pos.clone().add(olha)); c.projectionMatrix.copy(cam.projectionMatrix); c.updateMatrixWorld();
    this.mt.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // plano de corte oblíquo: nada abaixo d'água entra no reflexo
    const pl = new T.Plane(new T.Vector3(0, 1, 0), -NIVEL - 0.05).applyMatrix4(c.matrixWorldInverse), k = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix.elements;
    const q = new T.Vector4((Math.sign(k.x) + P[8]) / P[0], (Math.sign(k.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    k.multiplyScalar(2 / k.dot(q)); P[2] = k.x; P[6] = k.y; P[10] = k.z + 1; P[14] = k.w;
    const ve = this.esconde.map(o => o.visible), au = R.shadowMap.autoUpdate;
    for (const o of this.esconde) o.visible = false;
    this.m.visible = false; R.shadowMap.autoUpdate = false;
    R.setRenderTarget(this.rt); R.clear(); R.render(cena, c); R.setRenderTarget(null);
    R.shadowMap.autoUpdate = au; this.m.visible = true; this.esconde.forEach((o, i) => o.visible = ve[i]);
  }
}
