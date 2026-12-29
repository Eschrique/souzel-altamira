// Céu, sol, neblina com profundidade de ar e mapa de reflexo conforme a hora
import * as T from './three.module.min.js';
export const U={uSol:{value:new T.Vector3(0,1,0)},uZen:{value:new T.Color()},uHor:{value:new T.Color()},uBri:{value:new T.Color()},uNoite:{value:0},uT:{value:0},uRuido:{value:null},uNuvem:{value:.5},uFogD:{value:.00016},uVento:{value:0},uExp:{value:1},uAmbC:{value:new T.Color()},uAmbB:{value:new T.Color()},uLuz:{value:new T.Color()},uNa:{value:null},uNb:{value:null},uNm:{value:0},uRef:{value:null},uRefM:{value:new T.Matrix4()},uRefOn:{value:0}};
export const CEU=`uniform vec3 uSol,uZen,uHor,uBri;uniform float uNoite;
vec3 corCeu(vec3 d){float y=max(d.y,0.);float s=max(dot(d,uSol),0.);
 vec3 c=mix(uHor,uZen,1.-exp(-y*4.2));c+=uBri*(pow(s,6.)*.16+pow(s,48.)*.38)*exp(-y*1.6);return c;}`;
// neblina com cor do céu na direção do olhar (vale para todos os materiais)
T.ShaderChunk.fog_pars_vertex=`varying vec3 vFogP;`;
T.ShaderChunk.fog_vertex=`{vec4 fp=vec4(transformed,1.);
#ifdef USE_INSTANCING
 fp=instanceMatrix*fp;
#endif
 vFogP=(modelMatrix*fp).xyz-cameraPosition;}`;
T.ShaderChunk.fog_pars_fragment=`varying vec3 vFogP;uniform float uFogD;${CEU}`;
T.ShaderChunk.fog_fragment=`{float fd=length(vFogP);vec3 fdir=vFogP/max(fd,.01);float f=1.-exp(-pow(fd*uFogD,1.25));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,corCeu(normalize(vec3(fdir.x,max(fdir.y,.015),fdir.z)))*.94,clamp(f,0.,1.));}`;
export const TOM=`vec3 tom(vec3 c,float e,float n){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
 c=max(c,0.)*e*1.74;c=mix(c,c*vec3(.86,.95,1.12),n*.45);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);c=clamp(b*c,0.,1.);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.10);c=mix(c,c*c*(3.-2.*c),.22);
 return mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));}`;
// Leve e Média: sem brilho de superfície e desenhado direto na tela, já com o tom final
let FOSCO=false,DIRETO=false;
export function modo(leve){FOSCO=DIRETO=leve;const C=T.ShaderChunk;
 // Alta: duas sombras do sol, uma fina por perto e outra até 320 m
 if(!leve){let s=C.lights_fragment_begin;const i=s.indexOf('directionalLightShadow = directionalLightShadows[ i ];'),a=s.slice(i,s.indexOf('#endif',i)),g=n=>`getShadow( directionalShadowMap[ ${n} ], directionalLightShadows[ ${n} ].shadowMapSize, directionalLightShadows[ ${n} ].shadowIntensity, directionalLightShadows[ ${n} ].shadowBias, directionalLightShadows[ ${n} ].shadowRadius, vDirectionalShadowCoord[ ${n} ] )`;
  s=s.replace(a,`
		#if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
		if(directLight.visible&&receiveShadow){vec2 b=abs(vDirectionalShadowCoord[ 0 ].xy-.5);float k=smoothstep(.40,.49,max(b.x,b.y)),s=1.;if(k<1.)s=${g(0)};if(k>0.)s=mix(s,${g(1)},k);directLight.color*=s;}
		#endif
		`);C.lights_fragment_begin=s;return}
C.tonemapping_fragment=C.colorspace_fragment='';C.fog_pars_fragment+='uniform float uExp;'+TOM;C.fog_fragment+='\n gl_FragColor.rgb=tom(gl_FragColor.rgb,uExp,uNoite);';
 // sombra com 4 leituras no lugar de 17
 C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.replace('shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );','{vec2 t=1./shadowMapSize,u=shadowCoord.xy*shadowMapSize-.5,f=fract(u),b=(floor(u)+.5)*t;shadow=mix(mix(texture2DCompare(shadowMap,b,shadowCoord.z),texture2DCompare(shadowMap,b+vec2(t.x,0.),shadowCoord.z),f.x),mix(texture2DCompare(shadowMap,b+vec2(0.,t.y),shadowCoord.z),texture2DCompare(shadowMap,b+t,shadowCoord.z),f.x),f.y);}');}
export const fosco=p=>{if(!FOSCO)return new T.MeshStandardMaterial(p);const {roughness,metalness,envMapIntensity,normalMap,...q}=p;return new T.MeshLambertMaterial(q)};
export function comNeblina(sh){for(const k of ['uSol','uZen','uHor','uBri','uNoite','uFogD','uExp'])sh.uniforms[k]=U[k];}
// todo material passa por aqui: neblina + ganchos próprios
export function mat(m,gancho,chave){m.onBeforeCompile=sh=>{comNeblina(sh);
 if(m.isMeshLambertMaterial){sh.uniforms.uAmbC=U.uAmbC;sh.uniforms.uAmbB=U.uAmbB;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uAmbC,uAmbB;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*mix(uAmbB,uAmbC,dot(normal,viewMatrix[1].xyz)*.5+.5);')}gancho&&gancho(sh)};m.customProgramCacheKey=()=>chave||'base';return m;}
const ceuFS=()=>`${CEU}${DIRETO?'uniform float uExp;'+TOM:''}varying vec3 vD;uniform sampler2D uRuido;uniform float uT,uNuvem,uEnv,uNm;uniform sampler2D uNa,uNb;
float fbm(vec2 p){return texture2D(uRuido,p).r*.62+texture2D(uRuido,p*2.7+.3).r*.26+texture2D(uRuido,p*7.1+.7).g*.12;}
void main(){vec3 d=normalize(vD);vec3 c=corCeu(d);float s=max(dot(d,uSol),0.);
 if(d.y>.0){
  float a=0.;
  if(uEnv<.5){vec2 m=d.xz/(1.+d.y)*.5+.5;vec4 n=mix(texture2D(uNa,m),texture2D(uNb,m),uNm);a=n.a;c=c*(1.-a)+n.rgb;}else{
  vec2 p=d.xz/(d.y+.16);
  float cob=mix(.62,.46,uNuvem);
  vec2 q=p*.034+uT*.00025;float n=fbm(q);a=smoothstep(cob,cob+.12,n)*smoothstep(.02,.14,d.y);
  float n2=fbm(q+uSol.xz*.010+.002);float luz=clamp(.66+(n-n2)*5.,0.,1.25)*(1.-.35*smoothstep(cob+.08,cob+.3,n));
  vec3 cl=mix(uZen*.9+uHor*.42,uBri*.62+uHor*.42,luz);cl*=mix(1.,.30,uNoite);c=mix(c,cl,a*.93);
  float ci=smoothstep(.5,.75,texture2D(uRuido,p*vec2(.012,.05)+uT*.0001).b)*.22*smoothstep(.05,.3,d.y);c=mix(c,(uBri*.5+uHor*.5)*mix(1.,.3,uNoite),ci*(1.-a));}
  if(uNoite>.01){vec3 g=floor(d*230.);float h=fract(sin(dot(g,vec3(12.99,78.23,37.72)))*43758.5);vec3 f=fract(d*230.)-.5;c+=vec3(.8,.88,1.)*step(.9965,h)*smoothstep(.25,.0,length(f))*uNoite*(1.-a)*.9*fract(h*917.);}
  c+=uBri*(smoothstep(.99985,.99995,s)*(uNoite>.5?14.:60.)*(1.-a));
 }else if(uEnv>.5){ // chão e linha de mata só no reflexo
  c=mix(vec3(.10,.095,.06),vec3(.035,.05,.02),smoothstep(-.35,0.,d.y))*(dot(uHor,vec3(.33))*1.25+uBri.g*.25*max(uSol.y,0.));}
 if(uEnv>.5){float ar=.05+.07*texture2D(uRuido,vec2(atan(d.z,d.x)*.15,.2)).b;c=mix(vec3(.05,.07,.03)*(dot(uHor,vec3(.33))*1.1+.004),c,d.y>0.?smoothstep(ar*.6,ar*1.5,d.y):1.);c=min(c,vec3(9.));}
 ${DIRETO?'if(uEnv<.5)c=tom(c,uExp,uNoite);':''}gl_FragColor=vec4(c,1.);}`;
const K=[ // seno da altura do sol, zenite, horizonte, brilho, luz do sol, força do sol, exposição
 [-1,[.0022,.0042,.011],[.0075,.011,.020],[.10,.13,.20],[.50,.62,1],.16,2.1],
 [-.16,[.004,.008,.022],[.018,.022,.036],[.10,.12,.20],[.5,.6,1],.16,2.0],
 [-.05,[.028,.045,.12],[.30,.15,.12],[.55,.22,.14],[1,.45,.25],.05,1.55],
 [.05,[.075,.12,.29],[.78,.42,.24],[1.6,.72,.30],[1,.50,.22],1.9,1.15],
 [.20,[.10,.19,.46],[.74,.60,.48],[1.7,1.12,.66],[1,.70,.43],3.1,.95],
 [.55,[.095,.225,.60],[.52,.66,.86],[1.5,1.35,1.12],[1,.91,.78],4.0,.82],
 [1,[.085,.215,.60],[.50,.66,.90],[1.5,1.42,1.28],[1,.95,.87],4.3,.80]];
export class Ceu{
 constructor(R,cena,ruido){this.R=R;this.cena=cena;U.uRuido.value=ruido;
  const g=new T.SphereGeometry(1,48,32);const mk=env=>new T.ShaderMaterial({uniforms:{...U,uEnv:{value:env}},vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;gl_Position.z=p.w*.99999;}`,fragmentShader:ceuFS(),side:T.BackSide,depthWrite:false,fog:false,toneMapped:false});
  this.m=new T.Mesh(g,mk(0));this.m.frustumCulled=false;this.m.renderOrder=3;cena.add(this.m);
  this.ec=new T.Scene();this.ec.add(new T.Mesh(g,mk(1)));this.pm=new T.PMREMGenerator(R);
  const s=this.sol=new T.DirectionalLight(0xffffff,3);s.castShadow=true;s.shadow.mapSize.set(2048,2048);s.shadow.bias=-.0004;s.shadow.normalBias=.035;cena.add(s,s.target);
  this.dir=new T.Vector3();this.hEnv=-9;if(!DIRETO){const l=this.longe=new T.DirectionalLight(0x000000,1);l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.bias=-.0009;l.shadow.normalBias=.12;cena.add(l,l.target)}this.exp=1;this.noite=0;cena.fog=new T.FogExp2(0xffffff,.0001);cena.environmentIntensity=1.22;}
 hora(h){const a=(h-6.1)/12.1*Math.PI,e=Math.sin(a)*.985; // Altamira, 3 graus sul: sol quase a pino
  const real=new T.Vector3(Math.cos(a),e,.30).normalize();
  let i=0;while(i<K.length-2&&real.y>K[i+1][0])i++;const A=K[i],B=K[i+1],t=T.MathUtils.clamp((real.y-A[0])/(B[0]-A[0]),0,1);
  const L=(x,y)=>x.map((v,j)=>v+(y[j]-v)*t);
  U.uZen.value.setRGB(...L(A[1],B[1]));U.uHor.value.setRGB(...L(A[2],B[2]));U.uBri.value.setRGB(...L(A[3],B[3]));
  this.sol.color.setRGB(...L(A[4],B[4]));this.sol.intensity=A[5]+(B[5]-A[5])*t;this.exp=A[6]+(B[6]-A[6])*t;U.uExp.value=this.exp;U.uLuz.value.copy(this.sol.color).multiplyScalar(this.sol.intensity);
  {const z=U.uZen.value,o=U.uHor.value,b=U.uBri.value,l=((o.r+o.g+o.b)*.4167+b.g*.25*Math.max(real.y,0))*1.22;U.uAmbC.value.setRGB(...['r','g','b'].map(k=>(z[k]*.42+o[k]*.36+b[k]*.16)*1.22));U.uAmbB.value.setRGB(.10*l,.095*l,.06*l)}
  this.noite=T.MathUtils.smoothstep(-real.y,-.06,.10);U.uNoite.value=T.MathUtils.smoothstep(-real.y,.02,.2);
  this.dir.copy(real);if(real.y<-.04)this.dir.set(-.35,.72,-.5).normalize();else if(real.y<.045)this.dir.y=.045,this.dir.normalize();
  U.uSol.value.copy(real.y<-.12?this.dir:real);
  if(Math.abs(h-this.hEnv)>.12){this.hEnv=h;const n=this.pm.fromScene(this.ec,0,.1,10);const o=this.env;this.env=n;this.cena.environment=n.texture;if(o)o.dispose();}}
 sombra(p,r,muda){this.foca(this.sol,p,r);const l=this.longe;if(l){this.n=(this.n||0)+1;if(this.n%3===1||muda){this.foca(l,p,320);l.shadow.autoUpdate=false;l.shadow.needsUpdate=true}}}
 foca(s,p,r){const m=s.shadow,c=m.camera;if(s.userData.r!==r){s.userData.r=r;c.left=c.bottom=-r;c.right=c.top=r;c.near=1;c.far=700;c.updateProjectionMatrix();}
  // alinha a sombra aos texels para não tremer
  const f=2*r/m.mapSize.x;_q.setFromUnitVectors(_z,this.dir);_v.copy(p).applyQuaternion(_q.clone().invert());_v.x=Math.round(_v.x/f)*f;_v.y=Math.round(_v.y/f)*f;_v.applyQuaternion(_q);
  s.target.position.copy(_v);s.position.copy(_v).addScaledVector(this.dir,350);s.target.updateMatrixWorld();}
}
const _q=new T.Quaternion(),_v=new T.Vector3(),_z=new T.Vector3(0,0,1);
