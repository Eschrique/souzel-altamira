// Mar: reflexo planar (a cena desenhada de novo por baixo da linha d'água), ondas, espuma e brilho do sol
import * as T from './vendor/three.module.min.js';
import { U, CEU } from './ceu.js';
import { CAIS } from './malha.js';
import { NIVEL, terra } from './mapa.js';

export { NIVEL };
// distância até a margem numa textura: dá a espuma e o raso em volta de qualquer ilha
const [TX, TZ, TL, TN] = [-1750, -1900, 3800, 512], COSTA = `uniform sampler2D uTerra;float costa(vec2 p){return -texture2D(uTerra,(p-vec2(${TX}.,${TZ}.))/${TL}.).r;}`;
function mapaTerra() {
  const f = new Uint16Array(TN * TN); for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) f[j * TN + i] = T.DataUtils.toHalfFloat(terra(TX + (i + 0.5) / TN * TL, TZ + (j + 0.5) / TN * TL));
  const t = new T.DataTexture(f, TN, TN, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

export class Agua {
  constructor(cena, onda, q) {
    this.q = q; this.rt = q.reflexo ? new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }) : null;
    this.cam = new T.PerspectiveCamera(); this.mt = new T.Matrix4();
    const g = new T.PlaneGeometry(18000, 18000, 1, 1).rotateX(-Math.PI / 2).translate(0, NIVEL, 0);
    this.u = { ...U, uOnda: { value: onda }, uRef: { value: this.rt?.texture ?? null }, uMt: { value: this.mt }, uTerra: { value: mapaTerra() } };
    const fog = T.ShaderChunk.fog_pars_fragment.replace('varying vec3 vMundo;', '').replace(CEU, '');
    this.m = new T.Mesh(g, new T.ShaderMaterial({
      uniforms: this.u, vertexShader: 'varying vec3 vMundo;void main(){vMundo=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `precision highp sampler3D;varying vec3 vMundo;uniform sampler2D uOnda,uRef,uRuido;uniform mat4 uMt;uniform vec3 uLuzSol;${CEU}${fog}${COSTA}
      vec2 on(vec2 p){return texture2D(uOnda,p).xy*2.-1.;}
      void main(){vec3 v=cameraPosition-vMundo;float d=length(v);v/=d;vec2 p=vMundo.xz;float t=uT*2.2;
       vec2 n=on(p*.013+t*vec2(.0032,.0021))*.9+on(p.yx*.031+t*vec2(-.0061,.0043))*.65+on(p*.093+t*vec2(.012,-.015))*.45;
       float rs=texture2D(uRuido,p*.0022+t*.0004).r;n*=(.35+.9*rs)*.17/(1.+d*.0035);
       vec3 N=normalize(vec3(n.x,1.,n.y));float nv=max(dot(N,v),.02),F=.02+.98*pow(1.-nv,5.);
       vec3 r=reflect(-v,N);r.y=abs(r.y);vec3 ref=corCeu(normalize(r+vec3(0.,.02,0.)));
       ${q.reflexo ? 'vec4 pr=uMt*vec4(vMundo,1.);vec2 uv=pr.xy/pr.w+n*vec2(.16,.34)*min(1.,60./d+.25);vec4 rr=textureLod(uRef,clamp(uv,.002,.998),1.2+2.2*smoothstep(60.,700.,d));ref=mix(ref,rr.rgb,rr.a);' : ''}
       float fora=costa(p),cais=step(${CAIS[0]}.,p.x)*step(p.x,${CAIS[1]}.)*step(-2.,p.y)*step(p.y,60.),raso=exp(-max(fora,0.)*.03)*(1.-smoothstep(${CAIS[0] - 60}.,${CAIS[0] + 30}.,p.x)*smoothstep(${CAIS[1] + 70}.,${CAIS[1] - 20}.,p.x)*smoothstep(170.,30.,p.y)*step(-45.,p.y));
       float sn=sombraNuvem(vMundo);vec3 amb=textureLod(uLut,vec2(.5,.7),6.).rgb,luz=uLuzSol*max(uSol.y,0.)*sn*.32+amb;
       float doce=smoothstep(-740.,-840.,p.x)*smoothstep(-1440.,-1400.,p.x)*smoothstep(10.,-70.,p.y),mar=smoothstep(1040.,1150.,p.x)*(1.-doce);
       vec3 corpo=mix(vec3(.010,.075,.095),vec3(.10,.33,.31),raso)*luz*1.15;corpo=mix(corpo,mix(vec3(.018,.040,.026),vec3(.075,.085,.045),raso)*luz,doce);corpo+=vec3(.01,.05,.045)*uLuzSol*sn*max(0.,n.x*uSol.x+n.y*uSol.z)*.9;
       vec3 c=mix(corpo,ref,F);vec3 h=normalize(v+uSol);float nh=max(dot(normalize(vec3(n.x*1.25,1.,n.y*1.25)),h),0.);c+=uLuzSol*sn*(pow(nh,900.)*9.+pow(nh,140.)*.35)*(F*3.+.12);
       float es=texture2D(uRuido,p*.06+n*.4+t*.003).g*.6+texture2D(uRuido,p*.21-t*.006).b*.5;
       float ond=sin(fora*.55-t*.55+rs*9.)*.5+.5;float f=(1.-cais)*mix(.28,1.,mar)*(1.-doce)*smoothstep(mix(6.,14.,mar),0.,fora)*smoothstep(.50,.72,es+ond*.34-fora*.012)+cais*smoothstep(1.6,0.,fora)*smoothstep(.45,.8,es)*.6;
       c=mix(c,vec3(.78,.82,.82)*luz*.9,clamp(f,0.,1.)*.85);gl_FragColor=vec4(neblina(c,vMundo),1.);}`,
    }));
    this.m.frustumCulled = false; cena.add(this.m);
    this.esconde = []; // objetos miúdos que não valem o custo no reflexo
  }

  tamanho(w, h) { this.rt?.setSize(Math.ceil(w * this.q.reflexo), Math.ceil(h * this.q.reflexo)); }

  reflete(R, cena, cam) {
    if (!this.rt) return;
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
