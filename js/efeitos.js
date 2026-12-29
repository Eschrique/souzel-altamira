// Efeitos: nuvens volumétricas, partículas, fachos dos faróis, reflexo planar do rio e acabamento da imagem
import * as T from './three.module.min.js';
import {U,CEU,TOM,mat} from './ceu.js';
import {UnrealBloomPass} from './UnrealBloomPass.js';
const VT='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const tela=fs=>({cena:new T.Scene().add(new T.Mesh(new T.PlaneGeometry(2,2),fs)),m:fs});
const orto=new T.OrthographicCamera(-1,1,1,-1,0,1);
const desenha=(R,q,alvo)=>{R.setRenderTarget(alvo);R.render(q.cena,orto)};
// ---------- nuvens: raios atravessam uma camada de 1,1 a 2,9 km e o resultado vira um mapa do céu,
// refeito aos poucos (uma faixa por quadro), por isso custa quase nada em qualquer qualidade
export class Nuvens{
 constructor(R,atlas,lado,faixas){this.R=R;this.lado=lado;this.n=faixas;const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(atlas.image,0,0);const p=x.getImageData(0,0,512,512).data,v=new Uint8Array(64*64*64*2);
  for(let z=0;z<64;z++)for(let j=0;j<64;j++)for(let i=0;i<64;i++){const s=(((z>>3)*64+j)*512+(z%8)*64+i)*4,d=((z*64+j)*64+i)*2;v[d]=p[s];v[d+1]=p[s+1]}
  const t=new T.Data3DTexture(v,64,64,64);t.format=T.RGFormat;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;
  const op={type:T.HalfFloatType,depthBuffer:false};this.rt=[0,1,2].map(()=>new T.WebGLRenderTarget(lado,lado,op));this.a=this.b=0;this.f=0;
  this.q=tela(new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...U,t3:{value:t},uTn:{value:0}},vertexShader:VT,fragmentShader:`precision highp sampler3D;varying vec2 u;uniform sampler3D t3;uniform sampler2D uRuido;uniform float uTn,uNuvem;${CEU}
   const float A=1100.,B=2900.,RT=6371000.;
   float dens(vec3 p,bool fino){float h=(p.y-A)/(B-A);if(h<0.||h>1.)return 0.;vec2 w=p.xz+vec2(uTn*9.,uTn*5.);float cob=textureLod(uRuido,w/52000.,4.).r*.60+textureLod(uRuido,w/21000.+.4,4.5).b*.40;cob=smoothstep(mix(.60,.44,uNuvem),.80,cob);if(cob<.02)return 0.;
    float topo=mix(.35,1.,cob),pf=smoothstep(0.,.10,h)*smoothstep(topo,topo*.35,h);float b=texture(t3,vec3(w.x,p.y,w.y)/4600.).r*pf;float d=b-(1.-cob*.92)*.62;if(d<=0.)return 0.;if(fino)d-=texture(t3,vec3(w.x+uTn*4.,p.y,w.y)/820.).g*.16*(1.-d*1.8);return clamp(d*2.6,0.,1.);}
   float hg(float c,float g){return(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796;}
   void main(){vec2 q=u*2.-1.;float r2=dot(q,q);if(r2>1.05){gl_FragColor=vec4(0.);return;}vec3 d=normalize(vec3(2.*q.x,1.-r2,2.*q.y));d.y=max(d.y,.012);d=normalize(d);
    float k=RT*d.y,t0=-k+sqrt(k*k+2.*RT*A),t1=min(-k+sqrt(k*k+2.*RT*B),t0+9000.);if(t0>70000.){gl_FragColor=vec4(0.);return;}
    const int N=44;float st=(t1-t0)/float(N),jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);float Tr=1.;vec3 L=vec3(0.);float c=dot(d,uSol),fase=mix(hg(c,.62),hg(c,-.18),.45)*9.;vec3 amb=uZen*.75+uHor*.42;
    for(int i=0;i<N;i++){float t=t0+(float(i)+jit)*st;vec3 p=d*t;p.y+=t*t*(1.-d.y*d.y)/(2.*RT);float a=dens(p,true);if(a>.004){float o=0.,e=90.;vec3 s=vec3(uSol.x,max(uSol.y,.08),uSol.z);for(int j=0;j<4;j++){o+=dens(p+s*e,false)*e;e*=1.9;}
      float h=(p.y-A)/(B-A),be=max(exp(-o*.0062),exp(-o*.0015)*.28);vec3 S=uBri*be*(1.-exp(-a*9.)*.55)*(.42+fase)+amb*(.40+.75*h);float x=exp(-a*st*.011);L+=Tr*(1.-x)*S;Tr*=x;if(Tr<.012)break;}}
    float ar=exp(-t0/30000.);gl_FragColor=vec4(L*ar*mix(.72,.045,uNoite),(1.-Tr)*ar);}`}));
  this.tudo()}
 faixa(rt,a,b){const R=this.R,o=R.getRenderTarget(),ac=R.autoClear;R.autoClear=false;rt.scissorTest=true;rt.scissor.set(0,a,this.lado,b-a);desenha(R,this.q,rt);rt.scissorTest=false;R.setRenderTarget(o);R.autoClear=ac}
 // hora mudou de repente: refaz tudo de uma vez
 tudo(){this.q.m.uniforms.uTn.value=U.uT.value;this.b=this.a;this.faixa(this.rt[this.a],0,this.lado);this.f=0;this.liga()}
 liga(){U.uNa.value=this.rt[this.a].texture;U.uNb.value=this.rt[this.b].texture;U.uNm.value=0;this.c=[0,1,2].find(i=>i!==this.a&&i!==this.b)}
 passo(hora){if(this.h!==undefined&&Math.abs(hora-this.h)>.12&&Math.abs(hora-this.h)<23.8){this.h=hora;return this.tudo()}this.h=hora;if(this.f===0)this.q.m.uniforms.uTn.value=U.uT.value+3;const p=this.lado/this.n;this.faixa(this.rt[this.c],Math.floor(this.f*p),Math.ceil((this.f+1)*p));this.f++;U.uNm.value=Math.min(1,this.f/this.n);
  if(this.f>=this.n){this.f=0;this.a=this.b;this.b=this.c;this.liga()}}}
// ---------- partículas: poeira na terra, fumaça de pneu no asfalto, respingo na água
const TIPO={poeira:[.55,.30,.17,.34,2.6,1.7,.9],fumaca:[.80,.80,.82,.30,1.7,1.9,.7],agua:[.75,.80,.84,.55,.7,.6,-7],vapor:[.86,.87,.90,.26,1.9,1.5,1.4],preta:[.07,.07,.075,.42,2.6,1.9,1.5]}; // cor, opacidade, vida, crescimento, subida
export class Particulas{
 constructor(mu,n){this.n=n;this.mu=mu;this.v=Array.from({length:n},()=>({t:1,d:1}));this.k=0;this.acc=0;const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);this.P=new T.InstancedBufferAttribute(new Float32Array(n*4),4);this.C=new T.InstancedBufferAttribute(new Float32Array(n*4),4);this.P.usage=this.C.usage=T.DynamicDrawUsage;g.setAttribute('aP',this.P);g.setAttribute('aC',this.C);g.instanceCount=0;
  const m=mat(new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uRuido:U.uRuido,uAmbC:U.uAmbC,uLuz:U.uLuz},vertexShader:'attribute vec4 aP,aC;varying vec4 vC;varying vec2 vQ;varying vec3 vN2;uniform vec3 uAmbC,uLuz;varying vec3 vFogP;void main(){float a=aP.x*1.7+aP.z;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;vec4 v=modelViewMatrix*vec4(aP.xyz,1.);v.xy+=q*aP.w;vQ=position.xy;vN2=vec3(q.y);vC=vec4(aC.rgb*(uAmbC+uLuz*(.22+.10*q.y)),aC.a);vFogP=(modelMatrix*vec4(aP.xyz,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*v;}',fragmentShader:`varying vec4 vC;varying vec2 vQ;uniform sampler2D uRuido;${T.ShaderChunk.fog_pars_fragment}
   void main(){float r=dot(vQ,vQ);if(r>1.)discard;float n=texture2D(uRuido,vQ*.11+vC.rg*3.).g;float a=vC.a*pow(1.-r,1.4)*smoothstep(.18,.62,n+(1.-r)*.32);gl_FragColor=vec4(vC.rgb,a);${T.ShaderChunk.fog_fragment}}`}),null,'part');
  const o=this.m=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=4;mu.raiz.add(o)}
 solta(tipo,x,y,z,vx,vy,vz,s){const p=this.v[this.k=(this.k+1)%this.n],c=TIPO[tipo];Object.assign(p,{t:0,d:c[4]*(.7+Math.random()*.6),x,y,z,vx,vy,vz,s,c})}
 atualiza(dt,jog,ag,naAgua){const v=Math.abs(jog.vel);this.acc+=dt*Math.sqrt(this.n/160)*1.3;let q=Math.floor(this.acc*30);this.acc-=q/30;q=Math.min(q,6);const rn=()=>Math.random()-.5;
  for(;q>0;q--){for(let i=0;i<4;i++){const r=jog.r[i];if(r.fz<=0)continue;const terra=r.tipo===1||r.tipo===3;const p=_v.set(r.x-.15,-jog.y0+.05,r.z).applyQuaternion(jog.q).add(jog.p);
    if(naAgua){if(v>1)this.solta('agua',p.x,p.y+.2,p.z,jog.v.x*.4+rn()*3,2+Math.random()*2,jog.v.z*.4+rn()*3,.12)}
    else if(terra){const f=Math.min(1,v/22)*(r.tipo===1?1:.28)+r.desl*.7;if((i>1||r.desl>.3)&&Math.random()<f)this.solta('poeira',p.x,p.y,p.z,jog.v.x*.22+rn(),.4+Math.random()*.7,jog.v.z*.22+rn(),.35+Math.random()*.3+v*.008)}
    else if(r.desl>.45&&v>1.5&&Math.random()<r.desl)this.solta('fumaca',p.x,p.y,p.z,jog.v.x*.12+rn()*.6,.4,jog.v.z*.12+rn()*.6,.28)}
   // radiador furado solta vapor, motor no fim solta fumaça preta
   {const d=jog.dano,f=d.motor>.75?1:d.rad;if(f>.1&&Math.random()<f*.9){const p=_v.set(jog.D.x[1]-.45+rn()*.4,.55,rn()*.8).applyQuaternion(jog.q).add(jog.p);this.solta(d.motor>.75?'preta':'vapor',p.x,p.y,p.z,jog.v.x*.35+rn()*.5,1,jog.v.z*.35+rn()*.5,.20+f*.12)}}
   for(const a of ag)if(a.vapor&&a.vivo&&Math.random()<.5)this.solta('vapor',a.x+Math.cos(a.h)*a.L*.4+rn(),a.y+.95,a.z-Math.sin(a.h)*a.L*.4+rn(),rn(),1,rn(),.24);
   for(const a of ag)if(a.vivo&&a.v>5&&(a.x-jog.p.x)**2+(a.z-jog.p.z)**2<14400&&Math.random()<.5&&this.mu.mapa.chao(a.x,a.z,_o).tipo===1)this.solta('poeira',a.x-Math.cos(a.h||0)*a.L*.5,_o.h+.15,a.z+Math.sin(a.h||0)*a.L*.5,rn(),.5,rn(),.5)}
  let k=0;const P=this.P.array,C=this.C.array;for(const p of this.v){if(p.t>=p.d)continue;p.t+=dt;const f=p.t/p.d,c=p.c;if(f>=1)continue;const ar=Math.exp(-dt*(c[6]<0?.2:1.6));p.vx*=ar;p.vz*=ar;p.vy=c[6]<0?p.vy+c[6]*dt:p.vy*ar+.10*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const j=k*4;P[j]=p.x;P[j+3]=p.s+c[5]*f*(.4+p.s);P[j+1]=p.y+P[j+3]*.6;P[j+2]=p.z;C[j]=c[0];C[j+1]=c[1];C[j+2]=c[2];C[j+3]=c[3]*Math.min(1,f*9)*(1-f)*(1-f);k++}
  this.m.geometry.instanceCount=k;this.m.visible=k>0;if(k)for(const a of[this.P,this.C]){a.clearUpdateRanges();a.addUpdateRange(0,k*4);a.needsUpdate=true}}}
// ---------- facho dos faróis no ar da noite
export function fachos(){const g=new T.ConeGeometry(3.6,17,28,1,true);g.translate(0,-8.5,0);g.rotateZ(Math.PI/2);const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{f:{value:0}},vertexShader:'varying float l;varying vec3 n,v;void main(){l=position.x/17.;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float l;varying vec3 n,v;uniform float f;void main(){float b=pow(abs(dot(normalize(n),normalize(v))),1.8);float a=b*pow(1.-l,2.2)*smoothstep(0.,.03,l)*f;gl_FragColor=vec4(vec3(1.,.93,.78)*a,1.);}'});return[0,1].map(()=>{const o=new T.Mesh(g,m);o.renderOrder=5;o.frustumCulled=false;return o})}
// ---------- reflexo planar: a cena desenhada de novo, espelhada no nível do rio
export class Reflexo{
 constructor(mu,esc){this.mu=mu;this.esc=esc;this.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType});this.cam=new T.PerspectiveCamera();this.fr=new T.Frustum();U.uRef.value=this.rt.texture}
 tam(w,h){this.rt.setSize(Math.max(8,w*this.esc|0),Math.max(8,h*this.esc|0))}
 desenha(R,cena,cam,ceu,ocultar){const mu=this.mu;this.fr.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));let y=null,bd=2600;for(const g of mu.nosT.values()){const a=g.userData.agua;if(!a||!g.visible)continue;_s.copy(g.children[0].geometry.boundingSphere).applyMatrix4(g.children[0].matrixWorld);if(!this.fr.intersectsSphere(_s))continue;const d=_s.center.distanceTo(cam.position)-_s.radius;if(d<bd){bd=d;y=a}}
  U.uRefOn.value=y===null?0:1;if(y===null)return;const c=this.cam;_p.copy(cam.position);_p.y=2*y-_p.y;_d.set(0,0,-1).applyQuaternion(cam.quaternion).add(cam.position);_d.y=2*y-_d.y;c.position.copy(_p);c.up.set(0,1,0).applyQuaternion(cam.quaternion);c.up.y*=-1;c.up.negate();c.lookAt(_d);c.far=cam.far;c.near=cam.near;c.updateMatrixWorld();c.projectionMatrix.copy(cam.projectionMatrix);
  U.uRefM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  // corta tudo que está abaixo da água
  _pl.setFromNormalAndCoplanarPoint(_y,_v.set(0,y-.12,0)).applyMatrix4(c.matrixWorldInverse);const e=c.projectionMatrix.elements,cl=_c4.set(_pl.normal.x,_pl.normal.y,_pl.normal.z,_pl.constant);_q4.set((Math.sign(cl.x)+e[8])/e[0],(Math.sign(cl.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cl.multiplyScalar(2/cl.dot(_q4));e[2]=cl.x;e[6]=cl.y;e[10]=cl.z+1;e[14]=cl.w;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const vis=ocultar.map(o=>o.visible);ocultar.forEach(o=>o.visible=false);mu.mAgua.visible=false;const s=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;ceu.m.position.copy(c.position);R.setRenderTarget(this.rt);R.clear();R.render(cena,c);R.setRenderTarget(null);R.shadowMap.autoUpdate=s;mu.mAgua.visible=true;ocultar.forEach((o,i)=>o.visible=vis[i]);ceu.m.position.copy(cam.position)}}
// ---------- acabamento da qualidade Alta: luz volumétrica, brilho HDR, desfoque de movimento e lente
export class Acabamento{
 constructor(R,cena,cam,ceu,am){Object.assign(this,{R,cena,cam,ceu});this.dep=new T.DepthTexture(4,4,T.UnsignedIntType);this.rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:am,depthTexture:this.dep});this.vol=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false});this.bloom=new UnrealBloomPass(new T.Vector2(256,256),.28,.5,1.05);this.ant=new T.Matrix4();this.inv={value:new T.Matrix4()};
  const base={tD:{value:this.dep},uInv:this.inv,uOlho:{value:cam.position}},mundo='uniform sampler2D tD;uniform mat4 uInv;uniform vec3 uOlho;vec3 mundo(vec2 u){vec4 p=uInv*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}float ale(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
  // raios de sol: anda pelo ar conferindo, a cada passo, se o mapa de sombras deixa o sol chegar ali
  this.qV=tela(new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...base,tS:{value:null},uSM:{value:null},uSol:U.uSol,uCor:{value:new T.Color()},uF:{value:0}},vertexShader:VT,fragmentShader:`varying vec2 u;${mundo}uniform sampler2D tS;uniform mat4 uSM;uniform vec3 uSol,uCor;uniform float uF;
   #include <packing>
   void main(){vec3 p=mundo(u),d=p-uOlho;float L=length(d);d/=L;L=min(L,260.);float j=ale(gl_FragCoord.xy),s=0.,w=0.;for(int i=0;i<18;i++){float a=(float(i)+j)/18.;float t=L*a*a,dt=2.*a*L/18.;vec4 c=uSM*vec4(uOlho+d*t,1.);vec3 q=c.xyz/c.w;float l=1.;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)l=step(q.z-.0012,unpackRGBAToDepth(texture2D(tS,q.xy)));s+=l*dt;}
    float c=dot(d,uSol),g=.74;float f=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796+.012;gl_FragColor=vec4(uCor*s*f*uF,1.);}`}));
  this.qF=tela(new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{...base,tC:{value:this.rt.texture},tV:{value:this.vol.texture},uAnt:{value:this.ant},uCar:{value:new T.Matrix4()},uCx:{value:new T.Vector3()},uBor:{value:1},uGota:{value:0},uExp:U.uExp,uNoite:U.uNoite,uT:U.uT,uAsp:{value:1.7}},vertexShader:VT,fragmentShader:`varying vec2 u;${mundo}uniform sampler2D tC,tV;uniform mat4 uAnt,uCar;uniform vec3 uCx;uniform float uBor,uGota,uExp,uNoite,uT,uAsp;${TOM}
   vec2 h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(vec2(p.x*p.y,p.x+p.y));}
   // gotas: cada uma é uma pequena lente que desvia a imagem
   vec2 gotas(vec2 q,float e){vec2 g=q*e,i=floor(g),f=fract(g)-.5,r=h2(i);f-=(r-.5)*.5;float R=.10+.22*r.x*r.y,d=length(f*vec2(1.,.82));return step(1.-uGota*.55,r.y)*smoothstep(R,R*.6,d)*f*-1.9/e;}
   void main(){vec2 c=u-.5;c.x*=uAsp;float r2=dot(c,c);vec2 q=.5+(u-.5)*(1.-.030*(.75-r2)); // vidro da lente: distorção leve
    if(uGota>.01){vec2 a=vec2(u.x*uAsp,u.y);q+=(gotas(a,7.)+gotas(a+3.7,13.)*.7)*vec2(1./uAsp,1.);}
    vec3 p=mundo(q);vec2 v=vec2(0.);if(uBor>0.){vec3 l=(uCar*vec4(p,1.)).xyz;if(any(greaterThan(abs(l),uCx))){vec4 a=uAnt*vec4(p,1.);v=(q-(a.xy/a.w*.5+.5))*uBor;float m=length(v);v*=min(1.,.030/max(m,1e-5));}}
    vec2 cr=(u-.5)*r2*.005; // dispersão: vermelho e azul se separam na borda
    float j=ale(gl_FragCoord.xy+fract(uT)*61.)-.5;vec3 s=vec3(0.);for(int i=0;i<8;i++){float t=(float(i)+.5+j)/8.-.5;vec2 o=q+v*t;s.g+=texture2D(tC,o).g;s.r+=texture2D(tC,o+cr).r;s.b+=texture2D(tC,o-cr).b;}
    vec3 k=s/8.+texture2D(tV,q).rgb;k=tom(k,uExp,uNoite);k*=1.-.16*pow(sqrt(r2)*1.1,2.6);k+=(j)/200.;gl_FragColor=vec4(k,1.);}`}));this.O=new T.Vector3()}
 tam(w,h){this.rt.setSize(w,h);this.vol.setSize(w>>1,h>>1);this.bloom.setSize(w,h);this.qF.m.uniforms.uAsp.value=w/h}
 desenha(dt,O,malha,D,salto){const {R,cam,ceu}=this,f=this.qF.m.uniforms,v=this.qV.m.uniforms;_m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.inv.value.copy(_m).invert();
  if(salto||!this.O.equals(O)){this.ant.copy(_m);this.O.copy(O)}
  R.setRenderTarget(this.rt);R.clear();R.render(this.cena,cam);
  const s=ceu.longe.shadow;v.tS.value=s.map?.texture;v.uSM.value=s.matrix;v.uCor.value.copy(ceu.sol.color).multiplyScalar(ceu.sol.intensity);v.uF.value=ceu.noite>.6?.0006:.0016;if(s.map)desenha(R,this.qV,this.vol);
  this.bloom.strength=.22+.14*ceu.noite;this.rt.resolveDepthBuffer=false;this.bloom.render(R,null,this.rt,dt,false);this.rt.resolveDepthBuffer=true;
  f.uAnt.value=this.ant;f.uBor.value=dt>0?.55*Math.min(1.6,.0166/Math.max(dt,.004)):0;f.uCar.value.copy(malha.matrixWorld).invert();f.uCx.value.set((D.x[1]-D.x[0])/2+.35,D.h+.25,D.w/2+.35);R.autoClear=false;desenha(R,this.qF,null);R.autoClear=true;this.ant.copy(_m)}}
const _v=new T.Vector3(),_p=new T.Vector3(),_d=new T.Vector3(),_y=new T.Vector3(0,1,0),_m=new T.Matrix4(),_s=new T.Sphere(),_pl=new T.Plane(),_c4=new T.Vector4(),_q4=new T.Vector4(),_o={};
