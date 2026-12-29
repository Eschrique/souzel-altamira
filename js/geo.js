// Montador de geometria (tudo num desenho só) e o material que dá textura às peças
import * as T from './vendor/three.module.min.js';
import { U, gancho } from './ceu.js';

export const M = { liso: 0, metal: 1, reboco: 2, janelas: 3, vitrine: 4, telha: 5, concreto: 6, luz: 7, container: 8, tijolo: 9, vidro: 10, madeira: 11, fita: 12, tijanela: 13, rolo: 14, piso: 15 };
const cor = new T.Color();
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.m = []; this.i = []; }
  // quatro cantos em sentido anti-horário visto de fora; uv em metros
  quad(a, b, c, d, o, w, h, v0 = 0) {
    const k = this.p.length / 3, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1;
    w ??= Math.hypot(...e1); h ??= Math.hypot(...e2); cor.set(o.c);
    [a, b, c, d].forEach((q, j) => { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(cor.r, cor.g, cor.b); this.u.push(j === 1 || j === 2 ? w : 0, v0 + (j > 1 ? h : 0)); this.m.push((o.m ?? 0) + (o.inst ? 0.5 : 0) + (o.int ? 0.25 : 0)); });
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
    for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i) * escala + x, P.getY(i) * escala + y, P.getZ(i) * escala + z); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); if (C) this.c.push(C.getX(i), C.getY(i), C.getZ(i)); else this.c.push(cor.r, cor.g, cor.b); this.u.push(uv ? uv.getX(i) * 6 : 0, P.getY(i)); this.m.push((o.m ?? 0) + (o.inst ? 0.5 : 0) + (o.int ? 0.25 : 0)); }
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
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aM;varying float vM;varying vec2 vU;varying float vS;varying float vI;')
      .replace('#include <color_vertex>', `vColor=color;vM=floor(aM+.01);float re=aM-vM,inst=step(.4,re);vI=step(.2,mod(re,.5));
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
varying float vM;varying vec2 vU;varying float vS;varying float vI;uniform sampler2D uRuido;float gR,gE,gH;vec3 gL;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float faixa(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
// olhar do observador no plano da parede: x à direita, y para cima, z para dentro
vec3 olha(vec3 m){vec3 n=normalize(cross(dFdx(m),dFdy(m))),v=normalize(m-cameraPosition);if(abs(n.y)>.7)return vec3(0.,0.,1.);if(dot(n,v)>0.)n=-n;vec3 r=normalize(vec3(n.z,0.,-n.x));return vec3(dot(v,r),v.y,max(-dot(v,n),.06));}
// sala falsa atrás do vidro: acha a parede, o piso ou o teto que o olhar atinge
vec3 sala(vec2 p,vec2 t,float fundo,vec3 d,float h,out float cr){vec3 q=vec3((d.x>0.?t.x-p.x:p.x)/max(abs(d.x),1e-3),(d.y>0.?t.y-p.y:p.y)/max(abs(d.y),1e-3),fundo/d.z);float k=min(q.x,min(q.y,q.z));vec3 a=vec3(p,0.)+d*k,tom=mix(vec3(.62,.57,.49),vec3(.42,.48,.50),h);cr=k;
 vec3 c=k==q.y?(d.y>0.?vec3(.72)+3.*step(abs(a.x-t.x*.5),.35)*step(abs(a.z-fundo*.45),.5):vec3(.30,.20,.13)):k==q.x?tom*.8:tom;
 if(k==q.z){float m=floor(a.x/.85),e=.5+1.4*h21(vec2(m,floor(h*91.)));c=mix(c,vec3(.16,.12,.10)+.18*vec3(h21(vec2(m,h)),h21(vec2(h,m)),.3),step(a.y,e)*step(.3,h21(vec2(m*3.,h*7.))));}
 return c*exp(-k*.13);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 gR=.75;gE=0.;gH=0.;gL=vec3(0.);{
 vec2 w=fwidth(vU)+1e-4;float px=max(w.x,w.y);vec3 rd=texture2D(uRuido,vU*.041+vS).rgb,rf=texture2D(uRuido,vU*.31+vS*.7).rgb;float suj=rd.r*.65+rf.g*.35;
 if(vM<.5){diffuseColor.rgb*=.88+.2*suj;gR=.55;}
 else if(vM<1.5){float f=fract(vU.x*3.2),s=1.-smoothstep(.1,.5,w.x*3.2);gH=smoothstep(.0,.22,f)*smoothstep(.62,.4,f)*.035*s;diffuseColor.rgb*=mix(.93,.80+.24*smoothstep(.0,.3,f)*smoothstep(.7,.4,f),s)*(.78+.36*suj);float fr=smoothstep(.62,.8,rd.b*.7+rf.r*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.09,.045),fr*.55);gR=.42+.35*fr;}
 else if(vM<2.5){diffuseColor.rgb*=.80+.32*suj;float esc=texture2D(uRuido,vec2(vU.x*.35+vS,vU.y*.012)).g;diffuseColor.rgb*=1.-.22*smoothstep(.5,.75,esc)*smoothstep(0.,1.5,vU.y);diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,.9,vU.y+rf.r*.5));gR=.9;}
 else if(vM<3.5||(vM>9.5&&vM<10.5)||(vM>11.5&&vM<13.5)){bool cort=vM>9.5&&vM<10.5,ft=vM>11.5&&vM<12.5,tij=vM>12.5;vec2 cel=cort?vec2(1.6,3.4):ft?vec2(5.2,3.3):vec2(3.1,3.3),q=vU/cel,id=floor(q),f=fract(q);vec2 a=w/cel;
  vec4 ab=cort?vec4(.03,.10,.97,.95):ft?vec4(.02,.34,.98,.86):vec4(.23,.27,.77,.84);float re=cort?.05:.24;vec3 d=olha(vMundo);vec2 f2=f+d.xy/d.z*re/cel;
  float j=faixa(f.x,ab.x,ab.z,a.x)*faixa(f.y,ab.y,ab.w,a.y),v=j*faixa(f2.x,ab.x,ab.z,a.x)*faixa(f2.y,ab.y,ab.w,a.y),longe=smoothstep(.3,.8,max(a.x,a.y));
  float h=h21(id+floor(vS*7.)),pers=smoothstep(.45,.95,h)*step(ab.w-h*.42,f2.y)*(cort?.4:1.);
  // parede
  diffuseColor.rgb*=.80+.30*suj;if(tij){vec2 tq=vU/vec2(.24,.075);tq.x+=.5*mod(floor(tq.y),2.);vec2 tf=fract(tq);float s=1.-smoothstep(.2,.6,w.y/.075),ju=1.-faixa(tf.x,.04,.96,w.x/.24)*faixa(tf.y,.09,.91,w.y/.075);diffuseColor.rgb*=.8+.4*mix(.5,h21(floor(tq)),s);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.37,.33),ju*s*.75);gH=-ju*.007*s;}
  if(!cort){float esc=texture2D(uRuido,vec2(vU.x*.35+vS,vU.y*.012)).g;diffuseColor.rgb*=1.-.16*smoothstep(.5,.75,esc);float mx=faixa(f.x,ab.x-.03,ab.z+.03,a.x),pe=mx*faixa(f.y,ab.y-.045,ab.y,a.y)*(1.-longe),so=mx*faixa(f.y,ab.y-.15,ab.y-.045,a.y)*(1.-longe);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.58,.53)*(.8+.2*suj),pe);diffuseColor.rgb*=1.-.28*so;}
  // vão, esquadria, vidro e a sala lá dentro
  vec3 vao=diffuseColor.rgb*mix(.42,.8,step(f2.y,ab.y));vec2 g=(f2-ab.xy)/(ab.zw-ab.xy);float div=cort?1.:ft?4.:2.,ga=a.x/(ab.z-ab.x),mt=(1.-faixa(fract(g.x*div),.03*div*(cort?.6:1.),1.-.03*div*(cort?.6:1.),ga*div))+(1.-faixa(g.y,.035,.965,a.y/(ab.w-ab.y)));mt=clamp(mt,0.,1.)*(1.-longe);
  float cr;vec3 it=sala(clamp((f2-vec2(0.,.03))*cel,vec2(.01),cel-.01),cel,4.2,d,h,cr);it=mix(it,mix(vec3(.62,.58,.50),vec3(.35,.38,.42),step(.8,h)),pers);
  float ac=step(cort?.62:.56,h21(id*1.7+3.1+floor(vS*5.)));vec3 lz=mix(vec3(1.,.66,.34),vec3(.78,.89,1.),step(.78,h));
  vec3 vid=mix(it*.30,vec3(.05,.06,.065),longe),cx=cort?vec3(.20,.21,.22):h21(vec2(floor(vS*9.),2.))>.5?vec3(.62,.61,.58):vec3(.12,.11,.10);
  vec3 dentro=mix(vid,cx,mt);diffuseColor.rgb=mix(mix(diffuseColor.rgb,vao,j*(1.-longe)),dentro,mix(v,(ab.z-ab.x)*(ab.w-ab.y),longe));
  float vi=mix(v*(1.-mt),(ab.z-ab.x)*(ab.w-ab.y),longe);gR=mix(.84,cort?.05:.09+.5*pers,vi);gL=mix(it,vec3(.42),longe)*lz*mix(ac,.42,longe)*vi*uNoite*(.22+.25*h);}
 else if(vM<4.5){ // vitrine: loja falsa com prateleiras no fundo
  vec2 cel=vec2(2.6,3.4),f=fract(vU/cel);float mold=1.-faixa(f.x,.025,.975,w.x/2.6)*faixa(f.y,.02,.93,w.y/3.4);vec3 d=olha(vMundo);float lg=7.8,cr;vec2 p=vec2(mod(vU.x,lg),clamp(vU.y,.02,3.35));float id=h21(vec2(floor(vU.x/lg),floor(vS*5.)));vec3 it=sala(p,vec2(lg,3.4),5.5,d,id,cr);
  vec3 a=vec3(p,0.)+d*cr;if(a.z>5.4||a.x<.05||a.x>lg-.05){float u=a.z>5.4?a.x:a.z,pt=floor(a.y/.42),cx=floor(u/.26),hh=h21(vec2(cx,pt)+floor(id*40.));vec3 pr=mix(vec3(.55,.20,.10),mix(vec3(.14,.30,.44),vec3(.66,.56,.34),step(.5,hh)),step(.33,hh));it=mix(it,pr*exp(-cr*.08),step(fract(a.y/.42),.35+.45*hh)*step(.08,fract(u/.26))*step(a.y,2.2)*step(.25,a.y)*(1.-smoothstep(.1,.4,px)));}
  diffuseColor.rgb=mix(it*.45,vec3(.20),mold);gR=mix(.05,.4,mold);gL=it*vec3(1.,.84,.62)*(1.-mold)*(.10+1.1*uNoite);}
 else if(vM<5.5){vec2 q=vU/vec2(.24,.38),f=fract(q);float s=1.-smoothstep(.12,.5,max(w.x/.24,w.y/.38));gH=(sin(f.x*3.1416)*.03+f.y*.02)*s;diffuseColor.rgb*=mix(1.,.72+.4*sin(f.x*3.1416)*(.75+.25*f.y),s)*(.7+.5*suj)*(.88+.24*h21(floor(q)));gR=.85;}
 else if(vM<6.5){vec2 q=vU/3.,f=abs(fract(q)-.5);float ju=smoothstep(.5-.008-px/3.,.5-.004,max(f.x,f.y))*(1.-smoothstep(.15,.5,px));diffuseColor.rgb*=(.72+.42*suj)*(1.-.4*ju);diffuseColor.rgb*=1.-.35*smoothstep(.58,.75,rd.g);gR=.88;}
 else if(vM<7.5){gL=diffuseColor.rgb*(.04+5.*uNoite);gR=.3;}
 else if(vM<8.5){float f=fract(vU.x*3.6),s=1.-smoothstep(.12,.5,w.x*3.6);gH=smoothstep(.1,.25,f)*smoothstep(.85,.7,f)*.05*s;diffuseColor.rgb*=mix(.9,.74+.32*smoothstep(.05,.3,f)*smoothstep(.95,.7,f),s)*(.74+.42*suj);float fr=smoothstep(.62,.86,rd.r*.6+rf.b*.45);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.08,.05),fr*.5);gR=.45+.4*fr;}
 else if(vM<9.5){vec2 q=vU/vec2(.24,.075);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float s=1.-smoothstep(.2,.6,w.y/.075),ju=1.-faixa(f.x,.04,.96,w.x/.24)*faixa(f.y,.09,.91,w.y/.075);diffuseColor.rgb*=.78+.4*mix(.5,h21(floor(q)),s)*suj*1.6;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.39,.35),ju*s*.8);gH=-ju*.008*s;gR=.92;}
 else if(vM<11.5){float t=floor(vU.x/.16);diffuseColor.rgb*=(.75+.4*h21(vec2(t,floor(vS*9.))))*(.75+.4*rf.g)*(1.-.5*smoothstep(.44,.5,abs(fract(vU.x/.16)-.5))*(1.-smoothstep(.05,.2,w.x)));gR=.85;}
 else if(vM<14.5){float f=fract(vU.y*9.),s=1.-smoothstep(.15,.6,w.y*9.);gH=sin(f*3.1416)*.018*s;diffuseColor.rgb*=mix(.86,.62+.42*sin(f*3.1416),s)*(.74+.42*suj);float fr=smoothstep(.62,.85,rd.b*.7+rf.r*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.09,.05),fr*.35);gR=.45+.3*fr;}
 else{vec2 q=vU/.6,f=abs(fract(q)-.5);float s=1.-smoothstep(.06,.4,px/.6),ju=smoothstep(.5-.012-px/.6,.5-.006,max(f.x,f.y))*s;diffuseColor.rgb*=(.90+.12*mix(.5,h21(floor(q)),s)+.06*suj)*(1.-.35*ju);gR=.16+.5*ju+.12*rf.r;}
 // dentro das lojas, a luz do teto soma ao que vem da rua
 gL+=diffuseColor.rgb*vec3(1.,.93,.82)*vI*(.20+.17*uNoite);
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
