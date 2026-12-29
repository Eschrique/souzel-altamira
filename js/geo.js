// Montador de geometria (tudo num desenho só) e o material que dá textura às peças
import * as T from './vendor/three.module.min.js';
import { U, gancho } from './ceu.js';

export const M = { liso: 0, metal: 1, reboco: 2, janelas: 3, vitrine: 4, telha: 5, concreto: 6, luz: 7, container: 8, tijolo: 9, vidro: 10, madeira: 11, fumaca: 12 };
const cor = new T.Color();
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.m = []; this.i = []; }
  // quatro cantos em sentido anti-horário visto de fora; uv em metros
  quad(a, b, c, d, o, w, h, v0 = 0) {
    const k = this.p.length / 3, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1;
    w ??= Math.hypot(...e1); h ??= Math.hypot(...e2); cor.set(o.c);
    [a, b, c, d].forEach((q, j) => { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(cor.r, cor.g, cor.b); this.u.push(j === 1 || j === 2 ? w : 0, v0 + (j > 1 ? h : 0)); this.m.push((o.m ?? 0) + (o.inst ? 0.5 : 0)); });
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    return this;
  }
  // caixa centrada em x,z e apoiada em y; `topo` troca o acabamento da face de cima
  caixa(w, h, d, x, y, z, o, g = 0) {
    const s = Math.sin(g), c = Math.cos(g), P = (a, b, e) => [x + a * c + e * s, y + b, z - a * s + e * c], X = w / 2, Z = d / 2, t = o.topo || o;
    this.quad(P(-X, 0, Z), P(X, 0, Z), P(X, h, Z), P(-X, h, Z), o); this.quad(P(X, 0, -Z), P(-X, 0, -Z), P(-X, h, -Z), P(X, h, -Z), o);
    this.quad(P(X, 0, Z), P(X, 0, -Z), P(X, h, -Z), P(X, h, Z), o); this.quad(P(-X, 0, -Z), P(-X, 0, Z), P(-X, h, Z), P(-X, h, -Z), o);
    return this.quad(P(-X, h, Z), P(X, h, Z), P(X, h, -Z), P(-X, h, -Z), t);
  }
  // galpão: paredes, oitões e telhado de duas águas com beiral; cumeeira ao longo de x
  galpao(w, h, d, sobe, x, y, z, parede, teto, b = 0.6) {
    const X = w / 2, Z = d / 2, f = sobe / Z;
    this.quad([x - X, y, z + Z], [x + X, y, z + Z], [x + X, y + h, z + Z], [x - X, y + h, z + Z], parede); this.quad([x + X, y, z - Z], [x - X, y, z - Z], [x - X, y + h, z - Z], [x + X, y + h, z - Z], parede);
    for (const s of [1, -1]) {
      this.quad([x + s * X, y, z + s * Z], [x + s * X, y, z - s * Z], [x + s * X, y + h, z - s * Z], [x + s * X, y + h, z + s * Z], parede);
      const k = this.p.length / 3; cor.set(parede.c);
      [[z + s * Z, y + h, 0], [z - s * Z, y + h, d], [z, y + h + sobe, Z]].forEach(([c, a, u]) => { this.p.push(x + s * X, a, c); this.n.push(s, 0, 0); this.c.push(cor.r, cor.g, cor.b); this.u.push(u, a - y); this.m.push(parede.m ?? 0); }); this.i.push(k, k + 1, k + 2);
      const T0 = y + h + 0.18, B = X + b, q = [[x - s * B, T0 - b * f, z + s * (Z + b)], [x + s * B, T0 - b * f, z + s * (Z + b)], [x + s * B, T0 + sobe, z], [x - s * B, T0 + sobe, z]];
      this.quad(...q, teto); this.quad(q[1], q[0], q[3], q[2], teto);
    }
    return this;
  }
  cil(r, h, x, y, z, o, r2 = r, n = 12, eixo = 'y') { return this.junta(new T.CylinderGeometry(r2, r, h, n).translate(0, h / 2, 0), x, y, z, o, eixo); }
  junta(g, x, y, z, o, eixo = 'y', escala = 1) {
    if (eixo === 'x') g.rotateZ(-Math.PI / 2); if (eixo === 'z') g.rotateX(Math.PI / 2);
    const P = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv, C = g.attributes.color, k = this.p.length / 3; cor.set(o.c ?? 0xffffff);
    for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i) * escala + x, P.getY(i) * escala + y, P.getZ(i) * escala + z); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); if (C) this.c.push(C.getX(i), C.getY(i), C.getZ(i)); else this.c.push(cor.r, cor.g, cor.b); this.u.push(uv ? uv.getX(i) * 6 : 0, P.getY(i)); this.m.push((o.m ?? 0) + (o.inst ? 0.5 : 0)); }
    if (g.index) for (const i of g.index.array) this.i.push(i + k); else for (let i = 0; i < P.count; i++) this.i.push(i + k);
    return this;
  }
  barra(a, b, r, o) { // perfil quadrado entre dois pontos
    const A = new T.Vector3(...a), B = new T.Vector3(...b), L = A.distanceTo(B), g = new T.BoxGeometry(r, L, r).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize())), m = A.add(B).multiplyScalar(0.5);
    return this.junta(g, m.x, m.y, m.z, o);
  }
  fim() {
    const g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('uv', this.u, 2); f('aM', this.m, 1); g.setIndex(this.i); return g;
  }
  malha(m = pecas()) { const o = new T.Mesh(this.fim(), m); o.castShadow = o.receiveShadow = true; return o; }
}

// um material para toda construção: o número em aM escolhe o acabamento
let mat;
export function pecas() {
  return mat ??= gancho(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), 'pecas', sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aM;varying float vM;varying vec2 vU;varying float vS;')
      .replace('#include <color_vertex>', `vColor=color;vM=floor(aM+.01);float inst=step(.25,aM-vM);
#ifdef USE_INSTANCING_COLOR
 vColor=mix(color,color*instanceColor,inst);
#endif
 vU=uv;
#ifdef USE_INSTANCING
 vS=dot(instanceMatrix[3].xyz,vec3(.13,0.,.37));
#else
 vS=dot(modelMatrix[3].xyz,vec3(.13,0.,.37));
#endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying float vM;varying vec2 vU;varying float vS;uniform sampler2D uRuido;float gR,gE,gH;vec3 gL;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float faixa(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 gR=.75;gE=0.;gH=0.;gL=vec3(0.);{
 vec2 w=fwidth(vU)+1e-4;float px=max(w.x,w.y);vec3 rd=texture2D(uRuido,vU*.041+vS).rgb,rf=texture2D(uRuido,vU*.31+vS*.7).rgb;float suj=rd.r*.65+rf.g*.35;
 if(vM<.5){diffuseColor.rgb*=.88+.2*suj;gR=.55;}
 else if(vM<1.5){float f=fract(vU.x*3.2),s=1.-smoothstep(.1,.5,w.x*3.2);gH=smoothstep(.0,.22,f)*smoothstep(.62,.4,f)*.035*s;diffuseColor.rgb*=mix(.93,.80+.24*smoothstep(.0,.3,f)*smoothstep(.7,.4,f),s)*(.78+.36*suj);float fr=smoothstep(.62,.8,rd.b*.7+rf.r*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.09,.045),fr*.55);gR=.42+.35*fr;}
 else if(vM<2.5){diffuseColor.rgb*=.80+.32*suj;float esc=texture2D(uRuido,vec2(vU.x*.35+vS,vU.y*.012)).g;diffuseColor.rgb*=1.-.22*smoothstep(.5,.75,esc)*smoothstep(0.,1.5,vU.y);diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,.9,vU.y+rf.r*.5));gR=.9;}
 else if(vM<3.5||(vM>9.5&&vM<10.5)){bool cort=vM>9.;vec2 cel=cort?vec2(1.6,3.4):vec2(3.1,3.3),q=vU/cel,id=floor(q),f=fract(q);vec2 a=w/cel;
  vec2 m=cort?vec2(.035,.10):vec2(.24,.26);float jx=faixa(f.x,m.x,1.-m.x,a.x),jy=faixa(f.y,m.y,cort?.94:.84,a.y),j=jx*jy;float longe=smoothstep(.35,.9,max(a.x,a.y));j=mix(j,cort?.72:.30,longe);
  float h=h21(id+floor(vS*7.)),pers=smoothstep(.3,.9,h)*step(f.y,.84)*step(.84-h*.5,f.y);vec3 vid=mix(vec3(.016,.022,.028),vec3(.30,.28,.24),pers*(cort?.15:.5));
  float mo=cort?0.:faixa(f.x,.485,.515,a.x)*j*(1.-longe);vid=mix(vid,vec3(.5),mo);
  diffuseColor.rgb*=.82+.28*suj;if(!cort)diffuseColor.rgb*=1.-.3*faixa(f.y,m.y-.07,m.y,a.y)*jx*(1.-longe);
  diffuseColor.rgb=mix(diffuseColor.rgb,vid,j);gR=mix(.82,.06+.5*pers*.5,j);gH=-j*.10*(1.-longe);
  float ac=step(cort?.66:.60,h21(id*1.7+3.1+floor(vS*5.)));gL=mix(vec3(1.,.62,.28),vec3(.75,.88,1.),step(.78,h))*mix(ac,.4,longe)*j*uNoite*(.10+.22*h);}
 else if(vM<4.5){ // vitrine com prateleiras lá dentro
  vec2 q=vU/vec2(2.4,1.),f=fract(q);float mold=1.-faixa(f.x,.025,.975,w.x/2.4);vec2 pr=vU*vec2(1.,1.)+vec2(.3)*normalize(cameraPosition-vMundo).xz*1.4;
  float pt=floor(pr.y/.62),cx=floor(pr.x/.38);float hh=h21(vec2(cx,pt)+floor(vS*3.));vec3 prod=mix(vec3(.65,.22,.10),mix(vec3(.12,.30,.48),vec3(.70,.60,.38),step(.5,hh)),step(.33,hh));
  float oc=step(fract(pr.y/.62),.35+.4*hh)*step(.08,fract(pr.x/.38));vec3 inte=mix(vec3(.10,.085,.07),prod*.55,oc);inte=mix(inte,vec3(.11,.085,.06),smoothstep(.06,.3,px));
  diffuseColor.rgb=mix(inte*.5,vec3(.32),mold);gR=mix(.05,.4,mold);gL=inte*vec3(1.,.82,.6)*(1.-mold)*(.22+2.6*uNoite);}
 else if(vM<5.5){vec2 q=vU/vec2(.24,.38),f=fract(q);float s=1.-smoothstep(.12,.5,max(w.x/.24,w.y/.38));gH=(sin(f.x*3.1416)*.03+f.y*.02)*s;diffuseColor.rgb*=mix(1.,.72+.4*sin(f.x*3.1416)*(.75+.25*f.y),s)*(.7+.5*suj)*(.88+.24*h21(floor(q)));gR=.85;}
 else if(vM<6.5){vec2 q=vU/3.,f=abs(fract(q)-.5);float ju=smoothstep(.5-.008-px/3.,.5-.004,max(f.x,f.y))*(1.-smoothstep(.15,.5,px));diffuseColor.rgb*=(.72+.42*suj)*(1.-.4*ju);diffuseColor.rgb*=1.-.35*smoothstep(.58,.75,rd.g);gR=.88;}
 else if(vM<7.5){gL=diffuseColor.rgb*(.04+5.*uNoite);gR=.3;}
 else if(vM<8.5){float f=fract(vU.x*3.6),s=1.-smoothstep(.12,.5,w.x*3.6);gH=smoothstep(.1,.25,f)*smoothstep(.85,.7,f)*.05*s;diffuseColor.rgb*=mix(.9,.74+.32*smoothstep(.05,.3,f)*smoothstep(.95,.7,f),s)*(.74+.42*suj);float fr=smoothstep(.62,.86,rd.r*.6+rf.b*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.08,.05),fr*.5);gR=.45+.4*fr;}
 else if(vM<9.5){vec2 q=vU/vec2(.24,.075);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float s=1.-smoothstep(.2,.6,w.y/.075),ju=1.-faixa(f.x,.04,.96,w.x/.24)*faixa(f.y,.09,.91,w.y/.075);diffuseColor.rgb*=.78+.4*mix(.5,h21(floor(q)),s)*suj*1.6;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.39,.35),ju*s*.8);gH=-ju*.008*s;gR=.92;}
 else{float t=floor(vU.x/.16);diffuseColor.rgb*=(.75+.4*h21(vec2(t,floor(vS*9.))))*(.75+.4*rf.g)*(1.-.5*smoothstep(.44,.5,abs(fract(vU.x/.16)-.5))*(1.-smoothstep(.05,.2,w.x)));gR=.85;}
 }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 {vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(gH)*r1+dFdy(gH)*r2);normal=normalize(abs(det)*normal-g);}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gL;');
  });
}
// cópias da mesma peça num desenho só. lista: [x, y, z, giro, cor?, escala?]
const O = new T.Object3D();
export function copias(geo, lista, m = pecas(), max = lista.length) {
  const r = new T.InstancedMesh(geo, m, Math.max(1, max)); r.castShadow = r.receiveShadow = true; r.count = lista.length;
  lista.forEach(([x, y, z, g = 0, c, s = 1], i) => { O.position.set(x, y, z); O.rotation.set(0, g, 0); Array.isArray(s) ? O.scale.set(...s) : O.scale.setScalar(s); O.updateMatrix(); r.setMatrixAt(i, O.matrix); if (c !== undefined && c !== null) r.setColorAt(i, cor.set(c)); });
  return r;
}
