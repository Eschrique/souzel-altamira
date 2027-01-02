// Céu atmosférico (Rayleigh + Mie), nuvens volumétricas, sol e lua, e a luz ambiente vinda dos HDRI
import * as T from './vendor/three.module.min.js';
import { EXRLoader } from './vendor/EXRLoader.js';

// uniformes que todo material da cena enxerga
export const U = {
  uSol: { value: new T.Vector3(0, 1, 0) }, uLut: { value: null }, uNoite: { value: 0 }, uT: { value: 0 }, uEu: { value: new T.Vector3(0, 1e4, 0) }, uFog: { value: 0.00012 },
  uNuvem3: { value: null }, uCob: { value: 0.5 }, uNa: { value: null }, uNb: { value: null }, uNm: { value: 0 },
  uRuido: { value: null }, uMc: { value: null }, uMn: { value: null }, uLuzSol: { value: new T.Color() },
};

export const CEU = `uniform sampler2D uLut;uniform vec3 uSol;uniform float uNoite;
vec3 corCeu(vec3 d){vec2 h=normalize(d.xz+1e-5),s=normalize(uSol.xz+1e-5);
 return texture2D(uLut,vec2(acos(clamp(dot(h,s),-.9999,.9999))/3.14159265,sqrt(asin(clamp(d.y,0.,1.))/1.5708))).rgb;}`;
// densidade de nuvem num ponto do espaço, em metros; e a sombra que ela joga no chão
const NUVEM = `uniform mediump sampler3D uNuvem3;uniform float uT,uCob;
float densidade(vec3 p,bool fina){float h=(p.y-1300.)/1300.;if(h<0.||h>1.)return 0.;
 vec3 q=p+vec3(uT*9.,0.,uT*4.);float b=texture(uNuvem3,q/vec3(9200.,5200.,9200.)).r;
 float perfil=smoothstep(0.,.12,h)*smoothstep(1.,.35,h);float d=smoothstep(1.-uCob,1.-uCob+.42,b*(.35+.65*perfil))*perfil;
 if(fina&&d>0.)d=max(0.,d-(1.-texture(uNuvem3,q/1500.).g)*.55*(1.-d));return d;}
float sombraNuvem(vec3 p){vec3 q=p+uSol*((1750.-p.y)/max(uSol.y,.12));return 1.-.62*smoothstep(.02,.4,densidade(vec3(q.x,1750.,q.z),false));}`;

const C = T.ShaderChunk;
C.fog_pars_vertex = 'varying vec3 vMundo;';
C.fog_vertex = `{vec4 fp=vec4(transformed,1.);
#ifdef USE_INSTANCING
 fp=instanceMatrix*fp;
#endif
 vMundo=(modelMatrix*fp).xyz;}`;
C.fog_pars_fragment = `varying vec3 vMundo;uniform float uFog;${CEU}${NUVEM}
vec3 neblina(vec3 c,vec3 m){vec3 v=m-cameraPosition;float d=length(v);v/=d;float f=1.-exp(-.62*pow(d*uFog,1.35)*exp(-max(m.y,0.)*.0022));
 return mix(c,corCeu(normalize(vec3(v.x,max(v.y,.02),v.z)))*mix(vec3(1.),vec3(.60,.84,1.12),exp(-d*.0007)),f);}`;
C.fog_fragment = 'gl_FragColor.rgb=neblina(gl_FragColor.rgb,vMundo);';
C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=sombraNuvem(vMundo);');
// sombra suave: a penumbra cresce com a distância entre o objeto e o que faz sombra
export const sombraSuave = { n: 16 };
C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('float getShadow( sampler2D shadowMap', `
 vec2 vogel(int i,int n,float g){float r=sqrt((float(i)+.5)/float(n)),t=float(i)*2.3999632+g;return vec2(cos(t),sin(t))*r;}
 float getShadow(sampler2D sm,vec2 tam,float forca,float bias,float raio,vec4 c){c.xyz/=c.w;c.z+=bias;
  // inclinação da superfície vista do sol: cada leitura compara com a altura certa e a folga pode ser de centímetros
  vec3 dx=dFdx(c.xyz),dy=dFdy(c.xyz);float det=dx.x*dy.y-dx.y*dy.x;vec2 inc=abs(det)>1e-14?clamp(vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det,-1.,1.):vec2(0.),o;
  if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;
  float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,soma=0.,q=0.;vec2 t=1./tam;
  for(int i=0;i<8;i++){o=vogel(i,8,g)*t*max(1.3,raio*5.);float z=unpackRGBAToDepth(texture2D(sm,c.xy+o));if(z<c.z+dot(o,inc)){soma+=z;q+=1.;}}
  if(q<.5)return 1.;
  float pen=clamp((c.z-soma/q)*raio*330.,1.3,max(1.3,raio*5.)),s=0.;
  for(int i=0;i<N_SOMBRA;i++){o=vogel(i,N_SOMBRA,g)*t*pen;s+=step(c.z+dot(o,inc),unpackRGBAToDepth(texture2D(sm,c.xy+o)));}
  s/=float(N_SOMBRA);vec2 b=smoothstep(.44,.5,abs(c.xy-.5));return mix(mix(1.,s,forca),1.,max(b.x,b.y));}
 float getShadowOriginal( sampler2D shadowMap`);

const liga = sh => { for (const k in U) if (!sh.uniforms[k]) sh.uniforms[k] = U[k]; sh.fragmentShader = `#define N_SOMBRA ${sombraSuave.n}\n` + sh.fragmentShader; };
T.Material.prototype.onBeforeCompile = function (sh) { if (!this.isShaderMaterial) liga(sh); };
// gancho para materiais com desenho próprio
export function gancho(m, chave, f) { m.onBeforeCompile = sh => { liga(sh); f(sh); }; m.customProgramCacheKey = () => chave; return m; }

const quad = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
// espalhamento simples integrado numa tabela: 0..180° do sol na horizontal, 0..90° de altura
const lutFS = `varying vec2 vUv;uniform float uAlt,uNoite;const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6),bO=vec3(.65e-6,1.88e-6,.085e-6);const float bM=4.5e-6,Rt=6360e3,Ra=6420e3;
float sai(vec3 o,vec3 d){float b=dot(o,d),c=dot(o,o)-Ra*Ra;return -b+sqrt(max(b*b-c,0.));}
vec2 den(vec3 p){float h=length(p)-Rt;return exp(-vec2(h/8000.,h/1200.));}
void main(){float az=vUv.x*3.14159265,el=max(vUv.y*vUv.y*1.5708,.0035);vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)),s=vec3(cos(uAlt),sin(uAlt),0.),o=vec3(0.,Rt+60.,0.);
 float L=sai(o,d),dt=L/28.;vec2 od=vec2(0.);vec3 R=vec3(0.),M=vec3(0.);
 for(int i=0;i<28;i++){vec3 p=o+d*dt*(float(i)+.5);vec2 r=den(p)*dt;od+=r;float b=dot(p,s);bool noite=b<0.&&dot(p,p)-b*b<Rt*Rt;if(noite)continue;
  float l=sai(p,s)/7.;vec2 ol=vec2(0.);for(int j=0;j<7;j++)ol+=den(p+s*l*(float(j)+.5))*l;
  vec3 a=exp(-(bR+bO)*(od.x+ol.x)-bM*1.1*(od.y+ol.y));R+=a*r.x;M+=a*r.y;}
 float c=dot(d,s),g=.78,pR=.0597*(1.+c*c),pM=.1194*(1.-g*g)*(1.+c*c)/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5));
 vec3 mu=vec3(.075,.125,.225)*smoothstep(-.24,.35,sin(uAlt))*(1.-exp(-bR*od.x*2.));vec3 k=mu+20.*(R*bR*pR*1.55+M*bM*pM+R*bR*.03);k=mix(vec3(dot(k,vec3(.3,.55,.15))),k,mix(.5,1.,smoothstep(-.02,.2,uAlt)));
 float ro=exp(-pow((uAlt-.06)/.17,2.));k*=mix(vec3(1.),mix(vec3(1.08,.80,.86),vec3(1.16,.70,1.04),smoothstep(.5,2.6,az)),ro*smoothstep(0.,.22,el)*smoothstep(1.5,.5,el)); // fim de tarde rosado, mais violeta do lado oposto ao sol
 vec3 lua=mix(vec3(.020,.027,.042),vec3(.0045,.008,.019),pow(vUv.y,.7));gl_FragColor=vec4(k+lua*uNoite,1.);}`;

const nuvemFS = `precision highp sampler3D;varying vec2 vUv;uniform vec3 uCorSol;${CEU}${NUVEM}
void main(){vec2 m=vUv*2.-1.;float r2=dot(m,m);if(r2>1.){gl_FragColor=vec4(0.);return;}
 vec3 d=vec3(2.*m.x,1.-r2,2.*m.y)/(1.+r2);if(d.y<.035){gl_FragColor=vec4(0.);return;}
 // casca esférica: perto do horizonte a camada fica mais longe
 float Rt=2.4e5,b=d.y*Rt,t0=-b+sqrt(b*b+2.*Rt*1300.),t1=-b+sqrt(b*b+2.*Rt*2600.);t1=min(t1,t0+9000.);float dt=(t1-t0)/56.;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),c=dot(d,uSol),T=1.;vec3 L=vec3(0.);float td=0.,tw=0.;
 float g=.62,f1=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5),f2=(1.-.04)/pow(1.04+.4*c,1.5),fase=mix(f2,f1,.55)*.32;vec3 amb=corCeu(vec3(0.,1.,.01))*1.3+corCeu(normalize(vec3(-uSol.x,.12,-uSol.z)))*.45;
 for(int i=0;i<56;i++){float t=t0+dt*(float(i)+j);vec3 p=d*t;p.y=length(vec3(p.x,p.y+Rt,p.z))-Rt;float e=densidade(p,true);if(e<.004)continue;
  float s=0.;for(int k=1;k<=6;k++)s+=densidade(p+uSol*55.*float(k)*float(k)*.62,k<4)*55.*float(k)*.95;
  float sig=.013,luz=exp(-s*sig)+.28*exp(-s*sig*.22);luz*=1.-.65*exp(-e*14.);float h=(p.y-1300.)/1300.;
  vec3 S=uCorSol*luz*fase*1.9+amb*(.35+.65*h);float a=exp(-e*sig*dt);L+=T*(1.-a)*S;td+=T*(1.-a)*t;tw+=T*(1.-a);T*=a;if(T<.01)break;}
 float a=1.-T,far=tw>0.?td/tw:0.;float v=exp(-far/16000.)*smoothstep(.035,.11,d.y);L*=mix(1.,.3,uNoite);gl_FragColor=vec4(L*v,a*v);}`;

const DOMO = env => `varying vec3 vD;uniform sampler2D uNa,uNb;uniform float uNm;${CEU}
${env ? 'uniform sampler2D uH1,uH2;uniform float uHm,uG1,uG2;' : ''}
void main(){vec3 d=normalize(vD),c=corCeu(d);
 if(d.y>0.){vec2 m=d.xz/(1.+d.y)*.5+.5;vec4 n=mix(texture2D(uNa,m),texture2D(uNb,m),uNm);
  if(uNoite>.01){vec3 q=d*210.,g=floor(q),f=fract(q)-.5;float h=fract(sin(dot(g,vec3(12.99,78.23,37.72)))*43758.5);c+=vec3(.8,.88,1.)*step(.9962,h)*smoothstep(.3,.0,length(f))*uNoite*.55*fract(h*917.)*(1.-n.a);}
  float s=dot(d,uSol);${env ? '' : 'c+=vec3(1.,.93,.8)*(1.-n.a)*mix(smoothstep(.99990,.99996,s)*90.,smoothstep(.99985,.99990,s)*1.6,step(.5,uNoite))*smoothstep(-.02,.02,uSol.y);'}
  c=c*(1.-n.a)+n.rgb;}
 ${env ? `// o HDRI fotografado dá textura e cor à luz ambiente; o céu calculado dá o brilho da hora
 vec2 e=vec2(atan(d.z,d.x)*.15915+.5,asin(clamp(d.y,-1.,1.))*.31831+.5);vec3 med=textureLod(uLut,vec2(.5,.6),7.).rgb;float lm=dot(med,vec3(.25,.6,.15));
 vec3 h=mix(min(texture2D(uH1,e).rgb,vec3(12.))*uG1,min(texture2D(uH2,e).rgb,vec3(12.))*uG2,uHm)*lm*1.6;
 c=d.y>0.?mix(c,h,.42):mix(h,vec3(.16,.15,.12)*lm*2.,.55);` : ''}
 gl_FragColor=vec4(c,1.);}`;

// ruído 3D repetível: R = perlin-worley de base, G = worley fino
function ruido3(n = 64) {
  const d = new Uint8Array(n * n * n * 2), semente = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const worley = (c, sd) => { const r = semente(sd), p = new Float32Array(c * c * c * 3).map(r); return (x, y, z) => { x *= c; y *= c; z *= c; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (((Z + k + c) % c) * c * c + ((Y + j + c) % c) * c + (X + i + c) % c) * 3, a = X + i + p[q] - x, b = Y + j + p[q + 1] - y, e = Z + k + p[q + 2] - z, l = a * a + b * b + e * e; if (l < m) m = l; } return 1 - Math.min(1, Math.sqrt(m)); }; };
  const valor = (c, sd) => { const r = semente(sd), p = new Float32Array(c * c * c).map(r), s = t => t * t * (3 - 2 * t); return (x, y, z) => { x *= c; y *= c; z *= c; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = s(x - X), b = s(y - Y), e = s(z - Z), P = (i, j, k) => p[((Z + k) % c) * c * c + ((Y + j) % c) * c + (X + i) % c], L = (u, v, t) => u + (v - u) * t; return L(L(L(P(0, 0, 0), P(1, 0, 0), a), L(P(0, 1, 0), P(1, 1, 0), a), b), L(L(P(0, 0, 1), P(1, 0, 1), a), L(P(0, 1, 1), P(1, 1, 1), a), b), e); }; };
  const v1 = valor(4, 11), v2 = valor(8, 23), v3 = valor(16, 5), w1 = worley(4, 77), w2 = worley(8, 31), w3 = worley(16, 91);
  for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i += 2) {
    const a = x / n, b = y / n, c = z / n, per = v1(a, b, c) * 0.55 + v2(a, b, c) * 0.3 + v3(a, b, c) * 0.15, wo = w1(a, b, c) * 0.62 + w2(a, b, c) * 0.38;
    d[i] = 255 * Math.min(1, Math.max(0, per * 0.52 + wo * 0.62 - 0.05)); d[i + 1] = 255 * (w2(a, b, c) * 0.6 + w3(a, b, c) * 0.4);
  }
  const t = new T.Data3DTexture(d, n, n, n);
  t.format = T.RGFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.needsUpdate = true;
  return t;
}

const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const HDR = { dia: ['sky', 1 / 0.47], beira: ['venice', 1 / 1.087], noite: ['night', 1 / 0.122] };

export class Ceu {
  constructor(R, cena, q) {
    this.R = R; this.cena = cena; this.q = q;
    U.uNuvem3.value = ruido3();
    const alvo = (w, h, mip) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: mip, minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter });
    this.lut = alvo(128, 128, true); U.uLut.value = this.lut.texture;
    this.nuv = [alvo(q.nuvem, q.nuvem), alvo(q.nuvem, q.nuvem)]; U.uNa.value = this.nuv[0].texture; U.uNb.value = this.nuv[1].texture;
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.tela = new T.Mesh(new T.PlaneGeometry(2, 2)); this.tela.frustumCulled = false; this.sTela = new T.Scene(); this.sTela.add(this.tela);
    const passe = (fs, u) => new T.ShaderMaterial({ vertexShader: quad, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.mLut = passe(lutFS, { uAlt: { value: 1 }, uNoite: U.uNoite });
    this.mNuv = passe(nuvemFS, { ...U, uCorSol: { value: new T.Color() } });
    const domo = env => new T.Mesh(new T.SphereGeometry(1, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...U, uH1: { value: null }, uH2: { value: null }, uHm: { value: 0 }, uG1: { value: 1 }, uG2: { value: 1 } }, fragmentShader: DOMO(env), vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;gl_Position.z=p.w*.999999;}' }));
    this.domo = domo(false); this.domo.frustumCulled = false; this.domo.renderOrder = 5; cena.add(this.domo);
    this.sEnv = new T.Scene(); this.dEnv = domo(true); this.sEnv.add(this.dEnv); this.pm = new T.PMREMGenerator(R);
    const s = this.sol = new T.DirectionalLight(0xffffff, 1); s.castShadow = true; s.shadow.mapSize.set(q.sombra, q.sombra); s.shadow.radius = 2.2 * q.sombra / 4096; /* mesma penumbra em metros em toda qualidade */ cena.add(s, s.target);
    cena.environmentIntensity = 0.62; cena.fog = new T.Fog(0xffffff, 1, 2); this.faixa = 0; this.qual = 0; this.hEnv = null; this.mist = 0; this.exp = 1;
  }

  async carrega(base) {
    const L = new EXRLoader();
    this.hdr = Object.fromEntries(await Promise.all(Object.entries(HDR).map(async ([k, [n]]) => { const t = await L.loadAsync(`${base}hdri/${n}.exr`); t.wrapS = T.RepeatWrapping; return [k, t]; })));
  }

  passe(m, rt) { this.tela.material = m; const a = this.R.getRenderTarget(), ac = this.R.autoClear; this.R.autoClear = false; this.R.setRenderTarget(rt); this.R.render(this.sTela, this.cam); this.R.setRenderTarget(a); this.R.autoClear = ac; }

  // transmitância do ar entre o chão e o sol: dá a cor da luz direta
  corSol(alt) {
    const Rt = 6360e3, Ra = 6420e3, y = Rt + 60, b = y * Math.sin(alt), L = -b + Math.sqrt(b * b - y * y + Ra * Ra), n = 40; let r = 0, m = 0;
    for (let i = 0; i < n; i++) { const t = L * (i + 0.5) / n, h = Math.sqrt(y * y + t * t + 2 * t * b) - Rt; if (h < 0) return [0, 0, 0]; r += Math.exp(-h / 8000) * L / n; m += Math.exp(-h / 1200) * L / n; }
    return [6.45e-6, 15.4e-6, 33.2e-6].map(k => Math.exp(-k * r - 5e-6 * m));
  }

  hora(h) {
    const a = (h - 6) / 12 * Math.PI, e = Math.sin(a) * 0.93, real = new T.Vector3(Math.cos(a), e, 0.42).normalize(), alt = Math.asin(real.y);
    U.uNoite.value = suave(0.02, -0.16, real.y);
    const lua = real.y < -0.045;
    U.uSol.value.copy(lua ? new T.Vector3(-0.42, 0.62, 0.5).normalize() : real); if (!lua && U.uSol.value.y < 0.03) { U.uSol.value.y = 0.03; U.uSol.value.normalize(); }
    this.mLut.uniforms.uAlt.value = alt;
    if (Math.abs(h - (this.hLut ?? -9)) > 0.02) {
      this.hLut = h;
      // a tabela é indexada pelo azimute do sol verdadeiro; à noite a diferença não aparece
      this.passe(this.mLut, this.lut);
    }
    const c = lua ? [0.5, 0.62, 1].map(v => v * 0.42 * suave(-0.045, -0.13, real.y)) : this.corSol(alt).map(v => v * 8.2 * suave(-0.045, 0.05, real.y));
    this.sol.color.setRGB(...c); this.sol.intensity = 1; U.uLuzSol.value.copy(this.sol.color); this.mNuv.uniforms.uCorSol.value.copy(this.sol.color).multiplyScalar(lua ? 0.12 : 1);
    this.exp = 0.64 + 0.5 * suave(0.35, -0.02, real.y) + 2.2 * U.uNoite.value + 3 * suave(0.1, -0.05, real.y) * suave(-0.32, -0.06, real.y);
    this.mist = 0.16 + 0.2 * suave(0.55, 0.1, real.y) * (1 - U.uNoite.value) + 0.25 * U.uNoite.value; // ar mais denso no começo e no fim do dia
    const dh = this.hEnv === null ? 12 : Math.abs(h - this.hEnv);
    if (Math.min(dh, 24 - dh) > 0.22) {
      this.hEnv = h;
      const u = this.dEnv.material.uniforms, y = real.y, [A, B, m] = y > 0.12 ? ['beira', 'dia', suave(0.12, 0.5, y)] : ['noite', 'beira', suave(-0.18, 0.12, y)];
      u.uH1.value = this.hdr[A]; u.uH2.value = this.hdr[B]; u.uHm.value = m; u.uG1.value = HDR[A][1]; u.uG2.value = HDR[B][1];
      const v = this.env; this.env = this.pm.fromScene(this.sEnv, 0, 0.1, 10); this.cena.environment = this.env.texture; v?.dispose();
    }
  }

  // as nuvens são percorridas em faixas ao longo de vários quadros e trocadas com transição
  nuvens(tudo) {
    if (tudo) this.faixa = 0;
    const n = this.q.nuvem, N = tudo ? 1 : this.q.faixas, rt = this.nuv[1 - this.qual], H = Math.ceil(n / N);
    if (this.faixa < N) {
      rt.scissorTest = true; rt.scissor.set(0, this.faixa * H, n, H);
      this.passe(this.mNuv, rt); this.faixa++;
      if (tudo) { this.qual = 1 - this.qual; this.faixa = 0; U.uNm.value = this.qual; }
      return;
    }
    const alvo = 1 - this.qual, m = U.uNm.value + (alvo ? 1 : -1) / 40;
    U.uNm.value = Math.min(1, Math.max(0, m));
    if (U.uNm.value === alvo) { this.qual = alvo; this.faixa = 0; }
  }

  // a caixa de sombra acompanha o foco da câmera, presa à grade do mapa para não tremer
  segue(foco, raio) {
    const c = this.sol.shadow.camera, d = U.uSol.value;
    if (c.right !== raio) { c.left = c.bottom = -raio; c.right = c.top = raio; c.near = 10; c.far = 1700; c.updateProjectionMatrix(); this.sol.shadow.normalBias = raio / this.q.sombra * 1.6; this.sol.shadow.bias = -(0.05 + raio * 0.0008) / (c.far - c.near); }
    const g = 2 * raio / this.q.sombra * 4, f = foco.clone();
    const x = new T.Vector3(0, 1, 0).cross(d).normalize(), y = d.clone().cross(x), px = f.dot(x), py = f.dot(y);
    f.addScaledVector(x, Math.round(px / g) * g - px).addScaledVector(y, Math.round(py / g) * g - py);
    this.sol.target.position.copy(f); this.sol.position.copy(f).addScaledVector(d, 850); this.sol.target.updateMatrixWorld(); this.sol.updateMatrixWorld();
  }
}
