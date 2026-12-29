// Imagem final: oclusão de ambiente e luz volumétrica (meia resolução), desfoque de movimento, brilho e correção de cor
import * as T from './vendor/three.module.min.js';
import { UnrealBloomPass } from './vendor/UnrealBloomPass.js';
import { U, CEU } from './ceu.js';

const V = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const POS = `uniform sampler2D tP;uniform mat4 uIP;vec3 pv(vec2 u){float z=texture2D(tP,u).r;vec4 p=uIP*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}`;
const AO = q => `precision highp sampler3D;varying vec2 vUv;${POS}
#include <packing>
uniform mat4 uCW,uMS;uniform sampler2D tS;uniform vec2 uTam;uniform float uEsc,uQuadro;${CEU}${T.ShaderChunk.fog_pars_fragment.replace('varying vec3 vMundo;', '').replace(CEU, '')}
void main(){float z=texture2D(tP,vUv).r;vec3 p=pv(vUv);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*mod(uQuadro,8.),vec2(.06711056,.00583715))));
 float ao=1.;
 if(z<1.){vec2 t=1./uTam;vec3 a=pv(vUv+vec2(t.x,0.))-p,b=p-pv(vUv-vec2(t.x,0.)),c=pv(vUv+vec2(0.,t.y))-p,d=p-pv(vUv-vec2(0.,t.y));
  vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));float R=2.2+min(-p.z*.012,6.),rp=clamp(R*uEsc/-p.z,.004,.16),o=0.;
  for(int i=0;i<${q.ao};i++){float k=(float(i)+j)/${q.ao}.,an=float(i)*2.3999632+j*6.2832;vec2 u=vUv+vec2(cos(an),sin(an)*uTam.x/uTam.y)*rp*k;vec3 v=pv(u)-p;float l=dot(v,v);o+=max(0.,dot(v,n)-.04-.0012*-p.z)/(l+.12)*smoothstep(R*R*2.,0.,l);}
  ao=clamp(1.-o*2.6*R/${q.ao}.*.55,0.,1.);}
 float vl=0.;
 ${q.vol ? `{vec3 o=uCW[3].xyz,w=(uCW*vec4(p,1.)).xyz,d=w-o;float L=length(d);d/=L;L=min(L,900.);float s=L/${q.vol}.,x=(j)*s;float c=dot(d,uSol),g=.72,f=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.6+.09;f=min(f,.9);
  for(int i=0;i<${q.vol};i++){vec3 m=o+d*x;x+=s;vec4 h=uMS*vec4(m,1.);float v=1.;if(all(lessThan(abs(h.xyz-.5),vec3(.499))))v=step(h.z-.001,unpackRGBAToDepth(texture2D(tS,h.xy)));v*=sombraNuvem(m);vl+=v*exp(-max(m.y,0.)*.012)*s;}
  vl*=f*.00055;}` : ''}
 gl_FragColor=vec4(ao,vl,-p.z,1.);}`;
const BORRA = `varying vec2 vUv;uniform sampler2D tA;uniform vec2 uPx;void main(){vec4 c=texture2D(tA,vUv);vec2 s=c.rg;float w=1.;
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){if(x==0&&y==0)continue;vec4 a=texture2D(tA,vUv+vec2(x,y)*uPx);float k=exp(-abs(a.b-c.b)/(c.b*.02+.1));s+=a.rg*k;w+=k;}gl_FragColor=vec4(s/w,c.b,1.);}`;
const JUNTA = `varying vec2 vUv;uniform sampler2D tC,tA;${POS}uniform mat4 uCW,uAnt;uniform vec3 uCorV;uniform float uMov;
void main(){vec3 c;vec2 a=texture2D(tA,vUv).rg;float z=texture2D(tP,vUv).r;
 // para onde este ponto estava no quadro anterior: é o rastro do desfoque
 vec3 pp=pv(vUv);vec4 w=uCW*vec4(pp,1.),q=uAnt*w;vec2 v=(vUv-(q.xy/q.w*.5+.5))*uMov*smoothstep(9.,18.,-pp.z);float l=length(v);v*=min(1.,.035/max(l,1e-5));
 if(l>.0008){c=vec3(0.);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<9;i++)c+=min(texture2D(tC,vUv+v*((float(i)+j)/9.-.5)).rgb,vec3(30.));c/=9.;}else c=min(texture2D(tC,vUv).rgb,vec3(30.));
 c*=mix(vec3(a.r),vec3(1.),vec3(.10,.07,.06)*a.r);gl_FragColor=vec4(c+uCorV*a.g,1.);}`;
// ACES ajustado, depois a correção de cor: sombras frias, luzes quentes, contraste e saturação conforme a hora
const FINAL = `varying vec2 vUv;uniform sampler2D tC;uniform float uExp,uNoite,uDour,uT;
vec3 aces(vec3 c){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(b*c,0.,1.);}
void main(){vec3 c=max(texture2D(tC,vUv).rgb,0.)*uExp*1.5;c*=mix(vec3(1.),vec3(1.03,1.,.97),uDour);c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));
 vec3 somb=mix(mix(vec3(.90,1.,1.08),vec3(1.,.96,1.05),uDour),vec3(.80,.92,1.26),uNoite),alta=mix(vec3(1.04,1.005,.94),vec3(1.07,.98,.95),uDour);c*=mix(somb,alta,smoothstep(.04,.62,l));
 c=mix(vec3(l),c,(1.16-.10*uDour-.10*uNoite)*mix(1.,mix(.55,1.,smoothstep(.0,.30,l)),uDour));c=mix(c,c*c*(3.-2.*c),.34-.14*uDour);vec2 q=vUv-.5;c*=1.-dot(q,q)*.34;
 c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+uT,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`;

export class Efeitos {
  constructor(R, q) {
    this.R = R; this.q = q; const H = { type: T.HalfFloatType, depthBuffer: false };
    this.cena = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: q.msaa }); this.cena.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
    this.a = new T.WebGLRenderTarget(4, 4, H); this.b = new T.WebGLRenderTarget(4, 4, H); this.junto = new T.WebGLRenderTarget(4, 4, H);
    const p = this.cena.depthTexture, S = (f, u) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }), v = x => ({ value: x });
    this.ip = v(new T.Matrix4()); this.cw = v(new T.Matrix4());
    this.mAO = S(AO(q), { ...U, tP: v(p), uIP: this.ip, uCW: this.cw, uMS: v(new T.Matrix4()), tS: v(null), uTam: v(new T.Vector2()), uEsc: v(1), uQuadro: v(0) });
    this.mBo = S(BORRA, { tA: v(this.a.texture), uPx: v(new T.Vector2()) });
    this.mJu = S(JUNTA, { tC: v(this.cena.texture), tA: v(this.b.texture), tP: v(p), uIP: this.ip, uCW: this.cw, uAnt: v(new T.Matrix4()), uCorV: v(new T.Color()), uMov: v(1) });
    this.mFi = S(FINAL, { tC: v(this.junto.texture), uExp: v(1), uNoite: U.uNoite, uDour: v(0), uT: v(0) });
    this.bloom = new UnrealBloomPass(new T.Vector2(4, 4), 0.22, 0.6, 1.6);
    this.tela = new T.Mesh(new T.PlaneGeometry(2, 2)); this.tela.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.tela); this.o = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.ant = new T.Matrix4(); this.novo = true;
  }
  tamanho(w, h) {
    this.cena.setSize(w, h); this.junto.setSize(w, h); const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.a.setSize(a, b); this.b.setSize(a, b);
    this.mAO.uniforms.uTam.value.set(a, b); this.mBo.uniforms.uPx.value.set(1 / a, 1 / b); this.bloom.setSize(w, h); this.novo = true;
  }
  passe(m, rt) { this.tela.material = m; this.R.setRenderTarget(rt); this.R.render(this.s, this.o); }
  pinta(cena, cam, ceu, dt) {
    const R = this.R, sh = ceu.sol.shadow;
    R.setRenderTarget(this.cena); R.clear(); R.render(cena, cam);
    this.ip.value.copy(cam.projectionMatrixInverse); this.cw.value.copy(cam.matrixWorld);
    const u = this.mAO.uniforms; u.tS.value = sh.map?.texture ?? null; u.uMS.value.copy(sh.matrix); u.uEsc.value = cam.projectionMatrix.elements[0] / 2; u.uQuadro.value = 0;
    const auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    this.passe(this.mAO, this.a); this.passe(this.mBo, this.b);
    const vp = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), j = this.mJu.uniforms;
    if (this.novo) { this.ant.copy(vp); this.novo = false; }
    j.uAnt.value.copy(this.ant); this.ant.copy(vp); j.uMov.value = this.q.movimento ? Math.min(1.2, 0.5 / 60 / Math.max(dt, 1 / 240) * 1.6) : 0;
    j.uCorV.value.copy(U.uLuzSol.value).multiplyScalar(ceu.mist);
    this.passe(this.mJu, this.junto);
    if (this.q.bloom) this.bloom.render(R, null, this.junto, dt, false);
    const f = this.mFi.uniforms; f.uExp.value = ceu.exp; f.uDour.value = Math.max(0, 1 - Math.abs(U.uSol.value.y - 0.12) / 0.3) * (1 - U.uNoite.value); f.uT.value = (f.uT.value + 1) % 60;
    this.passe(this.mFi, null); R.shadowMap.autoUpdate = auto;
  }
}
