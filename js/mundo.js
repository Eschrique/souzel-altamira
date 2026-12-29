// Desenho do mundo por pedaços: relevo, água, ruas, casas, postes, placas
import * as T from './three.module.min.js';
import {mat,fosco,U} from './ceu.js';
import {rnd,lim,sm,LARG} from './mapa.js';
import {Mata} from './mata.js';
import {casas} from './casas.js';
import {textura} from './texturas.js';
const F=Math.floor;
export const RAIO={ruas:1500,casas:1000,mata:1100};
const varre='varying vec3 vWN;varying vec2 vUV2;varying float vDist;';
export class Mundo{
 constructor(cena,mapa,tex,qual){Object.assign(this,{mapa,tex,qual});this.R3=qual.R;this.novas=0;this.O=new T.Vector3();this.raiz=new T.Group();cena.add(this.raiz);
  this.nosT=new Map();this.quad=new Map();this.fila=[];this.solidos=new Map();this.materiais();this.mata=new Mata(this);this.noite=0;
  const mk=n=>{const p=[],id=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)p.push(i/n,j/n);const w=n+1;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*w+i;id.push(a,a+w,a+1,a+1,a+w,a+w+1)}
   const base=w*w;let k=base;const lado=(f)=>{for(let i=0;i<n;i++){const a=f(i),b=f(i+1);id.push(a,b,k+i,b,k+i+1,k+i)}k+=w};lado(i=>i);lado(i=>n*w+n-i);lado(i=>(n-i)*w);lado(i=>i*w+n);return{n,w,id:new T.BufferAttribute(new Uint32Array(id),1),nv:k}};
  this.gr=mk(64);this.vista=qual.vista;}
 materiais(){const t=this.tex;
  const L=this.qual.simples?'#define LEVE\n':'';const mT=orto=>mat(fosco({roughness:.95,metalness:0}),sh=>{if(orto)sh.uniforms.tO={value:orto};Object.assign(sh.uniforms,{tC:{value:t.capim},tM:{value:t.mata},tT:{value:t.terra},tCn:{value:t.capim_n},tTn:{value:t.terra_n},uRuido:U.uRuido});
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\nattribute vec2 uv2;attribute vec4 aW;varying vec4 vW;${varre}`).replace('#include <begin_vertex>','#include <begin_vertex>\nvUV2=uv2;vW=aW;vWN=normal;vDist=length((modelMatrix*vec4(position,1.)).xyz-cameraPosition);');
   sh.fragmentShader=L+(orto?'#define ORTO\nuniform sampler2D tO;\n':'')+sh.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec4 vW;${varre}uniform sampler2D tC,tM,tT,tCn,tTn,uRuido;vec3 gN;float gR;`).replace('#include <map_fragment>',`
    vec2 p=vUV2;float r1=texture2D(uRuido,p/64.).r,r2=texture2D(uRuido,p/512.).b,r3=texture2D(uRuido,p/11.).g;
    #ifdef LEVE
    vec3 c1=texture2D(tC,p/4.).rgb,c2=c1,t0=texture2D(tT,p/8.).rgb,t9=t0,m0=texture2D(tM,p/3.2).rgb,m9=m0;
    #else
    vec3 c1=texture2D(tC,p/4.).rgb,c2=texture2D(tC,p.yx/16.+.37).rgb,t0=texture2D(tT,p/8.).rgb,t9=texture2D(tT,p.yx/32.).rgb,m0=texture2D(tM,p/3.2).rgb,m9=texture2D(tM,p.yx/12.8).rgb;
    #endif
    vec3 capim=mix(c1,c2,.42)*mix(vec3(1.16,1.05,.72),vec3(.78,.93,.72),smoothstep(.32,.68,r1*.5+r2*.5));
    capim=mix(capim,capim*vec3(1.35,1.12,.72),smoothstep(.45,.75,r2)*vW.x);
    vec3 m1=mix(m0,m9,.35);
    vec3 longe=mix(vec3(.030,.052,.018),vec3(.060,.088,.030),r1*.6+r3*.4);m1=mix(mix(m1*.8,capim*vec3(.50,.62,.45),smoothstep(.3,.62,r3)*.75),longe,smoothstep(120.,520.,vDist));
    vec3 t1=mix(t0,t9,.4)*mix(.82,1.12,r1);
    float b=r3*.7+r1*.6-.65;float wm=smoothstep(.35,.65,vW.y+b*.5);float wt=smoothstep(.30,.70,vW.z+b*.8);
    vec3 cc=mix(capim,m1,wm);cc=mix(cc,mix(t1,mix(t1,vec3(dot(t1,vec3(.4)))*vec3(1.12,1.,.84),.6),vW.w),wt);
    float enc=smoothstep(.80,.62,normalize(vWN).y);cc=mix(cc,t1*.8,enc*.75);
    
    #ifdef ORTO
    { // foto de satélite: cor real do lugar, com o grão da textura por perto
     vec4 o=texture2D(tO,p/2048.);o.rgb*=o.rgb*vec3(.86,.78,.68);float ve=smoothstep(-.004,.022,o.g-o.r*.96);vec3 g=mix(t1/vec3(.29,.125,.055),capim/vec3(.075,.105,.025),ve);float gl=dot(g,vec3(.3333)),pe=1.-smoothstep(25.,260.,vDist);
     vec3 oc=o.rgb*mix(vec3(1.),clamp(mix(vec3(gl),g,.30),.35,1.9),mix(.35,1.,pe));wt=mix(wt,1.-ve,o.a);cc=mix(cc,oc,o.a);}
    #endif
    diffuseColor.rgb=cc;gR=.95;gN=vec3(0.);
    #ifndef LEVE
    float k=1.-smoothstep(30.,140.,vDist);vec3 n1=texture2D(tCn,p/4.).xyz*2.-1.,n2=texture2D(tTn,p/8.).xyz*2.-1.;gN=mix(n1*vec3(1.,1.,0.),n2*vec3(1.,1.,0.),wt)*k;
    #endif
    `)
    .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(normalize(vWN)+vec3(gN.x,0.,-gN.y)*.9),0.)).xyz);');},orto?'terraO':'terra');this.mT=mT;this.mTerra=mT();this.orto=new Map();
  this.mRua=mat(fosco({roughness:.9,metalness:0,...(this.qual.simples?{alphaTest:.5}:{transparent:true,depthWrite:false}),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),sh=>{Object.assign(sh.uniforms,{tC:{value:t.capim},tA:{value:t.asfalto},tT:{value:t.terra},tB:{value:t.bloquete},tAn:{value:t.asfalto_n},tTn:{value:t.terra_n},tBn:{value:t.bloquete_n},uRuido:U.uRuido});
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\nattribute vec2 uv2;attribute vec4 aR;varying vec4 vR;${varre}`).replace('#include <begin_vertex>','#include <begin_vertex>\nvUV2=uv2;vR=aR;vWN=normal;vDist=length((modelMatrix*vec4(position,1.)).xyz-cameraPosition);transformed.y+=clamp((vDist-40.)*.0011,0.,1.6);');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec4 vR;${varre}uniform sampler2D tA,tT,tB,tC,tAn,tTn,tBn,uRuido;vec3 gN;float gR;
    float faixa(float u,float c,float w){float aa=fwidth(u)+.004;return smoothstep(w*.5+aa,w*.5-aa,abs(u-c));}`).replace('#include <map_fragment>',`
    vec2 p=vUV2;float u=vR.x,v=vR.y,hw=abs(vR.z)*.5,sarj=step(vR.z,0.);int ti=int(vR.w+.5);float r1=texture2D(uRuido,p/40.).r,r2=texture2D(uRuido,p/7.).g,r3=texture2D(uRuido,vec2(u*.02,v/60.)).r;
    vec3 a1=texture2D(tA,p/4.).rgb,a2=texture2D(tT,p/5.).rgb,a3=texture2D(tB,p/2.).rgb;vec3 n1=texture2D(tAn,p/4.).xyz,n2=texture2D(tTn,p/5.).xyz,n3=texture2D(tBn,p/2.).xyz;vec3 cc,nn;float a=1.;float bd=hw-abs(u);
    if(ti==1||ti==4){ // terra: dois trilhos compactados, borda solta
      cc=mix(a2,texture2D(tT,p.yx/19.).rgb,.4)*mix(.84,1.1,r1);nn=n2;float lane=abs(abs(u)-hw*.42);float tr=smoothstep(.62,.15,abs(lane-.78));float tk=(ti==4)?smoothstep(.45,.1,abs(abs(u)-.78)):tr;
      cc=mix(cc*.93,cc*1.17+.015,tk);cc*=1.-.18*smoothstep(.55,.8,r3)*(1.-tk);nn.xy=mix(nn.xy,vec2(.5),tk*.5);nn.y+=sin(v*7.)*.05*tk*step(ti==1?0.:1.,.5);gR=nn.z;
      a=smoothstep(-.35,.75,bd+(r2-.5)*1.5+(r1-.5)*.8);if(ti==4)a*=max(tk,.55*smoothstep(.62,.4,r2)); }
    else if(ti==2){cc=a3*mix(.85,1.1,r1);nn=n3;gR=nn.z;a=smoothstep(-.02,.05,bd);}
    else if(ti==8){float e=step(.5,fract(u/.92+.25))*step(abs(v),1.7);cc=vec3(.60,.59,.56);nn=vec3(.5,.5,.7);gR=.65;a=e*(.35+.55*smoothstep(.25,.62,r2*.55+r1*.45))*smoothstep(0.,.25,bd-.35);}
    else if(ti==9){cc=mix(texture2D(tC,p/3.).rgb*vec3(1.1,1.12,.8),a2*.8,smoothstep(.45,.75,r2*.6+r1*.4));nn=vec3(.5,.5,.95);gR=.95;a=1.;}
    else{ cc=a1*mix(1.7,2.5,r1);cc=mix(cc,vec3(dot(cc,vec3(.33)))*vec3(1.08,1.02,.94),.75);if(ti!=3)cc=mix(cc,vec3(.33,.215,.135),.05+.17*smoothstep(.45,.8,r3*.6+r2*.4));nn=n1;gR=nn.z;
      float rem=step(.655,texture2D(uRuido,vec2(floor(u/1.6)*.17,floor(v/3.7)*.013)).r);cc*=1.-.30*rem;
      float lane=abs(abs(u)-hw*.5);cc*=1.+.10*smoothstep(.75,.2,abs(lane-.8));
      cc=mix(cc,mix(a2,vec3(.30,.2,.13),.4),smoothstep(1.1,-.2,bd+(r2-.5)*.9)*(ti==3?.5:.30));
      a=smoothstep(-.12,.10,bd+(r2-.5)*(ti==3?.35:.18));
      float des=.62+.38*smoothstep(.35,.6,r2*.6+r1*.4);
      if(ti==3){float cont=step(.5,fract(v/760.));float am=faixa(u,mix(0.,-.10,cont),.11)*mix(step(fract(v/12.),.34),1.,cont)+cont*faixa(u,.12,.11)*step(fract(v/12.),.34);float br=faixa(abs(u),hw-.38,.11);
        cc=mix(cc,vec3(.62,.42,.055),clamp(am,0.,1.)*des);cc=mix(cc,vec3(.62),br*des);gR=mix(gR,.6,clamp(am+br,0.,1.));}
      else if(ti==6){float am=faixa(u,-.09,.10)+faixa(u,.09,.10)*step(.5,fract(v/420.));cc=mix(cc,vec3(.62,.42,.055),clamp(am,0.,1.)*des*.75);}
      else if(ti==7){float am=faixa(u,0.,.10)*step(fract(v/7.),.45);cc=mix(cc,vec3(.6),am*des*.7);}
      if(sarj>.5){float sg=smoothstep(.47,.44,bd);vec3 co=vec3(.36,.345,.32)*mix(.72,1.08,r2)*(1.-.35*smoothstep(.02,.0,abs(fract(v/3.)-.5)*3.-.0))*(1.-.45*smoothstep(.30,.0,bd-.02)*r1);cc=mix(cc,co,sg);nn=mix(nn,vec3(.5,.5,.85),sg);}
    }
    diffuseColor=vec4(cc,a);float k=1.-smoothstep(25.,110.,vDist);gN=vec3(nn.xy*2.-1.,0.)*k;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(normalize(vWN)+vec3(gN.x,0.,-gN.y)*.55),0.)).xyz);');},'rua');
  this.mPasseio=mat(fosco({map:t.reboco,color:0xffffff,vertexColors:true,roughness:.93,side:T.DoubleSide}),null,'passeio');
  this.mAgua=mat(new T.MeshStandardMaterial({color:0x1c2a22,roughness:.07,metalness:0,envMapIntensity:1.15,transparent:true}),sh=>{const pl=this.qual.reflexo;Object.assign(sh.uniforms,{tO:{value:t.onda_n},uT:U.uT,uRef:U.uRef,uRefM:U.uRefM,uRefOn:U.uRefOn});if(pl){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uRefM;varying vec4 vRef;').replace('#include <project_vertex>','#include <project_vertex>\nvRef=uRefM*modelMatrix*vec4(transformed,1.);');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uRef;uniform float uRefOn;varying vec4 vRef;vec3 gO;').replace('#include <opaque_fragment>',`if(uRefOn>.5){vec3 v=normalize(vViewPosition);float F=.02+.98*pow(1.-clamp(dot(normal,v),0.,1.),5.);vec2 q=vRef.xy/vRef.w+gO.xy*.055/(1.+vDist*.004);vec3 e=texture2D(uRef,clamp(q,.002,.998)).rgb;outgoingLight=totalDiffuse+reflectedLight.directSpecular+e*F;}\n#include <opaque_fragment>`)}
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\nattribute vec2 uv2;attribute float aP;varying float vP;${varre}`).replace('#include <begin_vertex>','#include <begin_vertex>\nvUV2=uv2;vP=aP;vWN=normal;vDist=length((modelMatrix*vec4(position,1.)).xyz-cameraPosition);');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vP;${varre}uniform sampler2D tO;uniform float uT;`).replace('#include <map_fragment>','diffuseColor.rgb=mix(vec3(.13,.11,.055),vec3(.035,.050,.034),smoothstep(0.,3.5,vP));diffuseColor.a=smoothstep(-.02,.55,vP)*.97;').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.06,.20,smoothstep(20.,900.,vDist));')
    .replace('#include <normal_fragment_maps>',`vec3 o=texture2D(tO,vUV2/16.+uT*vec2(.010,.014)).xyz+texture2D(tO,vUV2.yx/5.12-uT*vec2(.021,.013)).xyz+texture2D(tO,vUV2/64.+uT*.004).xyz-1.5;float f=.42/(1.+vDist*.016)+.02;${this.qual.reflexo?'gO=vec3(o.xy,0.);':''}normal=normalize((viewMatrix*vec4(normalize(vec3(o.x*f,1.,o.y*f)),0.)).xyz);`);},'agua');
  this.mPoste=mat(fosco({map:t.reboco,color:0x9a978f,roughness:.9}),null,'poste');
  this.mFio=mat(new T.LineBasicMaterial({color:0x0c0c0d,transparent:true,opacity:.75}),null,'fio');
  this.mLamp=mat(fosco({color:0xcccccc,emissive:0xffd9a0,emissiveIntensity:0}),null,'lamp');
  this.mBrilho=mat(new T.MeshBasicMaterial({color:0xffc88a,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,map:brilhoTex(),polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}),null,'brilho2');
  this.mFerro=mat(new T.MeshStandardMaterial({color:0x8d9194,roughness:.5,metalness:.7}),null,'ferro');
  this.mPlaca=mat(fosco({map:t.placas,roughness:.5,side:T.DoubleSide}),null,'placaS');
  this.mConc=mat(fosco({map:t.reboco,color:0xb3afa6,roughness:.9}),null,'conc');}
 // ---------- relevo em quadtree
 noTerra(x,z,s){const G=this.gr,n=G.n,w=G.w,M=this.mapa,st=s/n,W2=w+2,H=new Float32Array(W2*W2);const cop=st>=15.9?1:0;
  const q={},rd=new Float32Array(W2*W2);
  for(let j=0;j<W2;j++)for(let i=0;i<W2;i++){const X=x+(i-1)*st,Z=z+(j-1)*st,k=j*W2+i;q.r=null;let h=M.H(X,Z,q);const r=q.r;rd[k]=r?r.d:99;
   if(cop){const f=M.cobre(X,Z,0);if(f>.35){const d=r?sm(r.d,14,46):1;h+=d*sm(f,.35,.75)*(15+9*rnd(F(X/16),F(Z/16)))}else if(r&&r.d<40)h-=st*.05}
   H[k]=h}
  const P=new Float32Array(G.nv*3),N=new Float32Array(G.nv*3),V=new Float32Array(G.nv*2),A=new Uint8Array(G.nv*4);const mx=((x%2048)+2048)%2048,mz=((z%2048)+2048)%2048;let mn=1e9,mxh=-1e9,ag=false;const lv=M.nivel(x+s/2,z+s/2);
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){const k=j*w+i,K=(j+1)*W2+i+1,h=H[K],X=x+i*st,Z=z+j*st;P[k*3]=i*st;P[k*3+1]=h;P[k*3+2]=j*st;const a=H[K-1]-H[K+1],b=H[K-W2]-H[K+W2],l=1/Math.hypot(a,2*st,b);N[k*3]=a*l;N[k*3+1]=2*st*l;N[k*3+2]=b*l;V[k*2]=mx+i*st;V[k*2+1]=mz+j*st;
   if(h<mn)mn=h;if(h>mxh)mxh=h;if(h<lv+4||h<M.nivel(X,Z)+.1)ag=true;
   const f=M.cobre(X,Z,0),c=M.cobre(X,Z,1),u=M.cobre(X,Z,2),d=rd[K];let te=u*.62;if(d<20)te=Math.max(te,(1-sm(d,4.2,7.4))*.92);if(h<M.nivel(X,Z)+.9)te=Math.max(te,.75);
   A[k*4]=lim((c+.25)*255,0,255);A[k*4+1]=lim((f*1.15-u-(d<14?.5:0))*255,0,255);A[k*4+2]=te*255;A[k*4+3]=u*200}
  // saia contra frestas
  const cp=(o,k,dy)=>{for(let a=0;a<3;a++){P[k*3+a]=P[o*3+a];N[k*3+a]=N[o*3+a]}P[k*3+1]-=dy;V[k*2]=V[o*2];V[k*2+1]=V[o*2+1];for(let a=0;a<4;a++)A[k*4+a]=A[o*4+a]};let k=w*w;const dy=st*1.6;
  for(let i=0;i<w;i++)cp(i,k++,dy);for(let i=0;i<w;i++)cp(n*w+n-i,k++,dy);for(let i=0;i<w;i++)cp((n-i)*w,k++,dy);for(let i=0;i<w;i++)cp(i*w+n,k++,dy);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv2',new T.BufferAttribute(V,2));g.setAttribute('aW',new T.BufferAttribute(A,4,true));g.setIndex(G.id);
  g.boundingSphere=new T.Sphere(new T.Vector3(s/2,(mn+mxh)/2,s/2),Math.hypot(s*.71,(mxh-mn)/2+dy));g.boundingBox=new T.Box3(new T.Vector3(0,mn-dy,0),new T.Vector3(s,mxh,s));
  const m=new T.Mesh(g,this.mTerra);m.renderOrder=2;if(s<=2048)this.comFoto(m,F(x/2048),F(z/2048));m.position.set(x,0,z);m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();const gr=new T.Group();gr.add(m);
  if(ag){const q2=16,p=[],pv=[],uv=[],id=[],nn=[];let viu=false;for(let j=0;j<=q2;j++)for(let i=0;i<=q2;i++){const X=x+i*s/q2,Z=z+j*s/q2,L=M.nivel(X,Z);p.push(i*s/q2,L,j*s/q2);const hh=H[(Math.round(j*n/q2)+1)*W2+Math.round(i*n/q2)+1];pv.push(L-(cop?M.H(X,Z):hh));uv.push(mx+X-x,mz+Z-z);nn.push(0,1,0)}
   for(let j=0;j<q2;j++)for(let i=0;i<q2;i++){const a=j*(q2+1)+i,l=[a,a+1,a+q2+1,a+q2+2];if(l.some(e=>pv[e]>-1.5)&&l.every(e=>p[e*3+1]>-50)&&Math.max(...l.map(e=>p[e*3+1]))-Math.min(...l.map(e=>p[e*3+1]))<3){id.push(a,a+q2+1,a+1,a+1,a+q2+1,a+q2+2);viu=true}}
   if(viu){const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(p,3));h.setAttribute('normal',new T.Float32BufferAttribute(nn,3));h.setAttribute('uv2',new T.Float32BufferAttribute(uv,2));
     // profundidade fina só nos pedaços próximos
     h.setAttribute('aP',new T.Float32BufferAttribute(pv,1));h.setIndex(id);const a=new T.Mesh(h,this.mAgua);a.position.set(x,0,z);a.receiveShadow=true;a.renderOrder=1;gr.add(a);gr.userData.agua=lv}}
  return gr}
 // chão com foto de satélite, só nas cidades e carregado quando chega perto
 comFoto(m,a,b){const k=a+','+b,u=this.mapa.solo.get(k);if(!u)return;let o=this.orto.get(k);if(!o){o={a,b,fila:[]};this.orto.set(k,o);textura(u).then(t=>{t.flipY=false;t.colorSpace=T.NoColorSpace;t.anisotropy=4;if(o.fora)return t.dispose();o.t=t;o.m=this.mT(t);for(const x of o.fila)x.material=o.m;o.fila=null}).catch(e=>console.warn(u,e.message))}
  if(o.m)m.material=o.m;else o.fila.push(m)}
 // ---------- quadra 256 m
 fitas(tx,tz){const M=this.mapa,x0=tx*256,z0=tz*256,P=[],N=[],V=[],R=[],I=[],cP=[],cU=[],cC=[],cI=[],q={};const mx=((x0%2048)+2048)%2048,mz=((z0%2048)+2048)%2048;
  const nrm=(x,z)=>{const e=1.5,a=M.H(x-e,z)-M.H(x+e,z),b=M.H(x,z-e)-M.H(x,z+e),l=1/Math.hypot(a,2*e,b);return[a*l,2*e*l,b*l]};
  const vis=new Set();for(let a=-1;a<9;a++)for(let b=-1;b<9;b++){const l=M.hs.get((tx*8+a)*100003+tz*8+b);if(l)for(const v of l)vis.add(v)}
  const postes=[];
  // meio-fio caiado, passeio diferente em cada lote
  const passeio=(a0,a1,b0,b1,al0,al1,sem)=>{const oo=cP.length/3,lt=F((al0+al1)/2/9),k=rnd(lt,sem,7),m=.50+.20*rnd(lt,sem,3),cs=k<.14?[m*.95,m*.52,m*.40]:k<.24?[m*.62,m*.60,m*.58]:[m,m*.96,m*.88],br=.42+.30*rnd(F(al0/14),sem,9);
   for(const [a,b,al] of[[a0,b0,al0],[a1,b1,al1]]){const ha=M.H(a[0],a[1]),hb=M.H(b[0],b[1]),dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,c=[a[0]+dx/l*.13,a[1]+dz/l*.13];cP.push(a[0]-x0,ha-.1,a[1]-z0,a[0]-x0,ha+.16,a[1]-z0,c[0]-x0,ha+.17,c[1]-z0,c[0]-x0,ha+.168,c[1]-z0,b[0]-x0,hb+.17,b[1]-z0,b[0]-x0,hb-.4,b[1]-z0);cU.push(al/3,0,al/3,.09,al/3,.14,al/3,.15,al/3,.8,al/3,1);cC.push(br*.8,br*.78,br*.74,br,br*.98,br*.95,br,br*.98,br*.95,...cs,...cs,...cs)}
   for(const e of[0,1,3,4])cI.push(oo+e,oo+e+1,oo+e+6,oo+e+1,oo+e+7,oo+e+6)};
  for(const v of vis){const s=M.S[F(v/4096)],i=v%4096;if(s.rota)continue;const ax=s.x[i],az=s.z[i],bx=s.x[i+1],bz=s.z[i+1],L=Math.hypot(bx-ax,bz-az);if(L<.05)continue;const n=Math.max(1,Math.ceil(L/5)),ex=(bx-ax)/L,ez=(bz-az)/L,hw=s.w/2+.25;
   const mit=(j,d)=>{const k=j+d;if(k<0||k>=s.x.length)return[-ez,ex,1];const fx=(s.x[k]-s.x[j])*d,fz=(s.z[k]-s.z[j])*d,l=Math.hypot(fx,fz)||1;let nx=-ez-fz/l,nz=ex+fx/l;const m=Math.hypot(nx,nz);if(m<.5)return[-ez,ex,1];nx/=m;nz/=m;return[nx,nz,Math.min(1.6,1/Math.max(.3,nx*-ez+nz*ex))]};
   const ma=mit(i,-1),mb=mit(i+1,1);const calc=s.s!==1&&s.urb>.4&&s.k<=4;const tp=s.s===1?(s.k===6?4:1):s.s===2?2:s.mao&&s.k<=2?7:s.k<=2&&!s.mao?6:0,wR=calc&&tp!==2?-s.w:s.w;const lift=.05+(6-s.k)*.006+(s.id%5)*.001;
   const cor=t=>{const a=t*n;return a<.5?ma:a>n-.5?mb:[-ez,ex,1]};
   for(let k=0;k<n;k++){const t0=k/n,t1=(k+1)/n,mxx=ax+(bx-ax)*(t0+t1)/2,mzz=az+(bz-az)*(t0+t1)/2;if(F(mxx/256)!==tx||F(mzz/256)!==tz)continue;
    const o=P.length/3;for(const t of [t0,t1]){const c=cor(t),X=ax+(bx-ax)*t,Z=az+(bz-az)*t;for(const u of [-1,0,1]){const px=X+c[0]*c[2]*u*hw,pz=Z+c[1]*c[2]*u*hw,nn=nrm(px,pz);P.push(px-x0,M.H(px,pz)+lift,pz-z0);N.push(...nn);V.push(mx+px-x0,mz+pz-z0);R.push(u*hw,s.c[i]+L*t,wR,tp)}}
    I.push(o,o+1,o+3,o+1,o+4,o+3,o+1,o+2,o+4,o+2,o+5,o+4);
    if(calc)for(const sd of [-1,1]){let ruim=false,cant=0;const f=(t,u)=>{const c=cor(t);return[ax+(bx-ax)*t+c[0]*c[2]*sd*u,az+(bz-az)*t+c[1]*c[2]*sd*u]};
     // do outro lado do canteiro vem a mão contrária da mesma avenida
     if(s.mao){const m=(t0+t1)/2,X=ax+(bx-ax)*m-ez*sd*(hw+1),Z=az+(bz-az)*m+ex*sd*(hw+1),o=M.rua(X,Z,11,s.id);if(o&&o.s.mao&&Math.abs(o.ex*ex+o.ez*ez)/o.L>.93&&(o.ex*ex+o.ez*ez)*s.mao*o.s.mao<0&&(-o.px*-ez-o.pz*ex)*sd>0)cant=(o.b+1)/2}
     if(cant>.35){const lg=cant,a0=f(t0,hw-.12),a1=f(t1,hw-.12),b0=f(t0,hw+Math.min(.35,lg)),b1=f(t1,hw+Math.min(.35,lg));passeio(a0,a1,b0,b1,s.c[i]+L*t0,s.c[i]+L*t1,s.id+.5);
      if(lg>.4){const o=P.length/3;for(const t of[t0,t1])for(const u of[hw+.32,hw+lg+.05]){const p=f(t,u);P.push(p[0]-x0,M.H(p[0],p[1])+.19,p[1]-z0);N.push(0,1,0);V.push(mx+p[0]-x0,mz+p[1]-z0);R.push(0,0,8,9)}I.push(...(sd>0?[o,o+1,o+2,o+1,o+3,o+2]:[o,o+2,o+1,o+1,o+2,o+3]))}continue}
     for(const t of[t0,t1]){const X=ax+(bx-ax)*t-ez*sd*(hw+.9),Z=az+(bz-az)*t+ex*sd*(hw+.9);if(M.rua(X,Z,.9,s.id)){ruim=true;break}const rr=M.naRota(X,Z);if(rr&&rr.d<M.meia(rr.i)+1.2){ruim=true;break}}if(ruim)continue;
     passeio(f(t0,hw-.12),f(t1,hw-.12),f(t0,hw+2),f(t1,hw+2),s.c[i]+L*t0,s.c[i]+L*t1,s.id)}
   }
   if(s.k<=4&&s.urb>.3&&L>2){const sd=s.id%2?1:-1;for(let d=Math.ceil(s.c[i]/36)*36;d<s.c[i+1];d+=36){const t=(d-s.c[i])/L,X=ax+(bx-ax)*t-ez*sd*(s.w/2+.95),Z=az+(bz-az)*t+ex*sd*(s.w/2+.95);if(F(X/256)!==tx||F(Z/256)!==tz)continue;const ok=!M.rua(X,Z,.3,s.id);const rr=M.naRota(X,Z);if(ok&&!(rr&&rr.d<M.meia(rr.i)+.6))postes.push({x:X,z:Z,a:Math.atan2(ex*sd*-1,-ez*sd*-1),s:s.id,d,ex,ez,lamp:1})}}
  }
  // estrada principal
  const Rt=M.R,ini=[];const pega=new Set();for(let a=0;a<4;a++)for(let b=0;b<4;b++){const l=M.hr.get((tx*4+a)*100003+tz*4+b);if(l)for(const i of l)pega.add(i)}
  const def=[];
  for(const i of pega){if(i>=Rt.n-1||(i>=Rt.balsa[0]&&i<Rt.balsa[1]))continue;const terra=Rt.terra[i],hw=M.meia(i),cid=Rt.cls[i]>=2||Rt.urb[i]>.5;const dir=k=>{const a=Math.max(0,k-1),b=Math.min(Rt.n-1,k+1),x=Rt.x[b]-Rt.x[a],z=Rt.z[b]-Rt.z[a],l=Math.hypot(x,z);return[-z/l,x/l]};
   const pt=Rt.ponte[i]?1:0,us=pt?[-hw-.5,-hw*.5,0,hw*.5,hw+.5]:[-hw-.5,-hw*.5,0,hw*.5,hw+.5],o=P.length/3,tp=pt?5:terra?1:cid?(Rt.seg[i]>=0?7:6):3,wr=cid&&!terra&&!pt?-hw*2:hw*2;
   for(const k of [i,i+1]){const d=dir(k),sl=(Rt.y[Math.min(Rt.n-1,k+1)]-Rt.y[Math.max(0,k-1)])/(2*Rt.p),dx=d[1],dz=-d[0];const l=1/Math.hypot(sl,1);for(const u of us){P.push(Rt.x[k]+d[0]*u-x0,Rt.y[k]+(pt?.02:.02-Math.abs(u)*.012),Rt.z[k]+d[1]*u-z0);N.push(-sl*dx*l,l,-sl*dz*l);V.push(mx+Rt.x[k]+d[0]*u-x0,mz+Rt.z[k]+d[1]*u-z0);R.push(u,k*Rt.p,wr,tp===5?(terra?1:3):tp)}}
   for(let e=0;e<4;e++)I.push(o+e,o+e+1,o+e+5,o+e+1,o+e+6,o+e+5);
   if(pt)def.push(i);
   if(wr<0){const g=(k,u)=>{const d=dir(k);return[Rt.x[k]+d[0]*u,Rt.z[k]+d[1]*u]};for(const sd of[-1,1]){const m=g(i,sd*(hw+1)),op=Rt.seg[i]>=0&&sd<0?M.rua(...m,11,Rt.seg[i]):null;if(op&&op.s.mao&&op.b>.4&&Math.abs(op.ex*(Rt.x[i+1]-Rt.x[i])+op.ez*(Rt.z[i+1]-Rt.z[i]))/op.L/Rt.p>.93){const lg=(op.b+1)/2,e=Math.min(.35,lg),q=P.length/3;passeio(g(i,sd*(hw+.35)),g(i+1,sd*(hw+.35)),g(i,sd*(hw+.35+e)),g(i+1,sd*(hw+.35+e)),i*Rt.p,(i+1)*Rt.p,-1.5);if(lg>.75){for(const k of[i,i+1])for(const u of[hw+.67,hw+lg+.05]){const p=g(k,sd*u);P.push(p[0]-x0,M.H(p[0],p[1])+.19,p[1]-z0);N.push(0,1,0);V.push(mx+p[0]-x0,mz+p[1]-z0);R.push(0,0,8,9)}I.push(q,q+2,q+1,q+1,q+2,q+3)}continue}
     if([i,i+1].some(k=>M.rua(...g(k,sd*(hw+1.2)),.9)))continue;passeio(g(i,sd*(hw+.35)),g(i+1,sd*(hw+.35)),g(i,sd*(hw+2.4)),g(i+1,sd*(hw+2.4)),i*Rt.p,(i+1)*Rt.p,-1-sd)}
    if(i%5===0){const d=dir(i),X=Rt.x[i]+d[0]*(hw+1),Z=Rt.z[i]+d[1]*(hw+1);if(!M.rua(X,Z,.8))postes.push({x:X,z:Z,a:Math.atan2(-d[0],-d[1]),s:-2,d:i*Rt.p,ex:d[1],ez:-d[0],lamp:1})}}
   if(!cid&&i%11===0){const d=dir(i),off=hw+10;const X=Rt.x[i]+d[0]*off,Z=Rt.z[i]+d[1]*off;if(!M.rua(X,Z,1)&&M.H(X,Z)>M.nivel(X,Z)+.4&&!Rt.ponte[i])postes.push({x:X,z:Z,a:Math.atan2(-d[1],-d[0])*0+Math.atan2(d[0]*-1,d[1]*-1),s:-1,d:i,ex:d[1],ez:-d[0],lamp:0})}
  }
  // faixas de pedestre reais, e as dos cruzamentos com semáforo
  const lf=(M.FX.get(tx*100003+tz)||[]).slice();for(const c of M.SEM)for(const b of c.b){const X=b.x-b.dx*1.5,Z=b.z-b.dz*1.5;if(F(X/256)===tx&&F(Z/256)===tz&&!lf.some(o=>Math.hypot(o.x-X,o.z-Z)<9))lf.push({x:X,z:Z,ex:b.dx,ez:b.dz,w:b.w,p:true})}
  for(const f of lf){if(!f.p)continue;const o=P.length/3,h=f.w/2;for(const v of[-1.8,1.8])for(const u of[-1,-.5,0,.5,1]){const X=f.x+f.ex*v-f.ez*u*h,Z=f.z+f.ez*v+f.ex*u*h;P.push(X-x0,M.H(X,Z)+.105,Z-z0);N.push(0,1,0);V.push(mx+X-x0,mz+Z-z0);R.push(u*h,v,f.w,8)}for(let e=0;e<4;e++)I.push(o+e,o+e+1,o+e+5,o+e+1,o+e+6,o+e+5)}
  return{P,N,V,R,I,cP,cU,cC,cI,postes,def}}
 quadra(tx,tz){const G=new T.Group(),x0=tx*256,z0=tz*256;G.position.set(x0,0,z0);G.userData={tx,tz,et:0,sol:[]};this.raiz.add(G);return G}
 etapa(G){const {tx,tz}=G.userData,M=this.mapa,x0=tx*256,z0=tz*256;const e=G.userData.et++;
  const mesh=(P,N,ex,I,m)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));if(N)g.setAttribute('normal',new T.Float32BufferAttribute(N,3));for(const k in ex)g.setAttribute(k,new T.Float32BufferAttribute(ex[k][0],ex[k][1]));if(I)g.setIndex(I);if(!N&&I)g.computeVertexNormals();const o=new T.Mesh(g,m);o.receiveShadow=true;G.add(o);return o};
  if(e===0){const f=this.fitas(tx,tz);G.userData.f=f;if(f.I.length){const m=mesh(f.P,f.N,{uv2:[f.V,2],aR:[f.R,4]},f.I,this.mRua);m.renderOrder=1}if(f.cI.length)mesh(f.cP,null,{uv:[f.cU,2],color:[f.cC,3]},f.cI,this.mPasseio);
   if(f.def.length)this.pontes(G,f.def);this.placas(G);return}
  if(e===1){const f=G.userData.f;if(f.postes.length)this.postes(G,f.postes);G.userData.perto=true;return}
  if(e===2){const r=casas(this,tx,tz);if(r){for(const m of r.meshes)G.add(m);G.userData.sol.push(...r.sol)}return}
  if(e===3){this.mata.quadra(G);this.solidos.set(tx*4096+tz,G.userData.sol);G.userData.pronto=true;this.novas++;return}}
 pontes(G,idx){const R=this.mapa.R,x0=G.position.x,z0=G.position.z,b=[];for(const i of idx){const ax=R.x[i],az=R.z[i],dx=R.x[i+1]-ax,dz=R.z[i+1]-az,L=Math.hypot(dx,dz),an=-Math.atan2(dz,dx),hw=this.mapa.meia(i)+.65,cx=ax+dx/2-x0,cz=az+dz/2-z0,y=(R.y[i]+R.y[i+1])/2,tl=Math.atan2(R.y[i+1]-R.y[i],L);
   const cx2=(w,h,d,ox,oy,oz)=>{const g=new T.BoxGeometry(w,h,d);g.translate(ox,oy,oz);g.rotateZ(tl);g.rotateY(an);g.translate(cx,y,cz);b.push(g)};cx2(L+.05,.55,hw*2,0,-.30,0);for(const s of[-1,1]){cx2(L+.05,.28,.18,0,.78,s*hw);cx2(.2,.9,.18,0,.35,s*hw)}if(i%2===0)cx2(.7,6,.7,0,-3.4,hw*.6),cx2(.7,6,.7,0,-3.4,-hw*.6);
   for(const s of[-1,1])G.userData.sol.push({x:ax+dx/2-dz/L*s*(hw+.1),z:az+dz/2+dx/L*s*(hw+.1),w:L/2+.1,d:.15,a:Math.atan2(dz,dx),y0:y-1,y1:y+1})}
  this.junta(G,b,this.mConc,true)}
 junta(G,l,m,som){let nv=0,ni=0;for(const g of l){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}const P=new Float32Array(nv*3),N=new Float32Array(nv*3),Q=new Float32Array(nv*2),I=new Uint32Array(ni);let v=0,k=0;for(const g of l){P.set(g.attributes.position.array,v*3);N.set(g.attributes.normal.array,v*3);if(g.attributes.uv)Q.set(g.attributes.uv.array,v*2);if(g.index)for(const i of g.index.array)I[k++]=i+v;else for(let i=0;i<g.attributes.position.count;i++)I[k++]=i+v;v+=g.attributes.position.count;g.dispose()}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(Q,2));g.setIndex(new T.BufferAttribute(I,1));const o=new T.Mesh(g,m);o.receiveShadow=true;o.castShadow=!!som;o.userData.som=som;G.add(o);return o}
 postes(G,ps){const x0=G.position.x,z0=G.position.z,M=this.mapa,I={luz:[],alto:[],braco:[],trafo:[]},lamps=[],fios=[],luz=[];
  for(const p of ps){p.y=M.H(p.x,p.z);const alt=p.lamp?8.2:9.2;I[p.lamp?'luz':'alto'].push([p.x-x0,p.y-.1,p.z-z0,Math.atan2(p.ex,p.ez)]);G.userData.sol.push({x:p.x,z:p.z,r:.2,y0:p.y,y1:p.y+8});
   if(rnd(p.x,p.z,3)<.16)I.trafo.push([p.x-x0,p.y+alt-1.7,p.z-z0,p.a]);
   if(p.lamp){const nx=-p.ez,nz=p.ex;const r=M.rua(p.x,p.z,12);let sx=0,sz=0;if(r){const l=Math.hypot(r.px,r.pz)||1;sx=-r.px/l;sz=-r.pz/l}const an=Math.atan2(sx,sz);I.braco.push([p.x-x0,p.y+6.6,p.z-z0,an]);
     const lx=p.x+sx*2.05,lz=p.z+sz*2.05;const l=new T.BoxGeometry(.24,.09,.6);l.rotateY(an);l.translate(lx-x0,p.y+6.78,lz-z0);lamps.push(l);const d=new T.PlaneGeometry(17,17,4,4);d.rotateX(-Math.PI/2);d.translate(lx-x0,0,lz-z0);const pa=d.attributes.position;for(let i=0;i<pa.count;i++)pa.setY(i,M.H(pa.getX(i)+x0,pa.getZ(i)+z0)+.12);luz.push(d);(G.userData.luzes??=[]).push([lx,p.y+6.6,lz])}
   // fio até o próximo poste do mesmo trecho
   const pr=ps.find(o=>o.s===p.s&&o!==p&&o.d>p.d&&o.d-p.d<=(p.s===-1?22:p.s===-2?41:36.1)&&Math.hypot(o.x-p.x,o.z-p.z)<130);if(pr){const yb=M.H(pr.x,pr.z),alt=p.lamp?8.2:9.2;for(const [of,dy,fl] of (p.lamp?[[-.85,-.35,.5],[0,-.35,.5],[.85,-.35,.5],[0,-2.4,.7],[.05,-2.6,.8]]:[[-.85,-.35,1.1],[0,-.35,1.1],[.85,-.35,1.1]])){const nx=-p.ez*of,nz=p.ex*of;let u=null;for(let k=0;k<=6;k++){const t=k/6,v=[p.x+(pr.x-p.x)*t+nx-x0,p.y+(yb-p.y)*t+alt+dy-fl*4*t*(1-t),p.z+(pr.z-p.z)*t+nz-z0];if(u)fios.push(...u,...v);u=v}}}}
  // postes iguais: uma malha só, desenhada em várias posições de uma vez
  for(const k in I)if(I[k].length){const m=new T.InstancedMesh(this.pecas()[k],this.mPoste,I[k].length);I[k].forEach((v,i)=>{_m.makeRotationY(v[3]);_m.setPosition(v[0],v[1],v[2]);m.setMatrixAt(i,_m)});m.castShadow=true;m.receiveShadow=true;m.userData.som=m.userData.comp=true;G.add(m)}
  if(lamps.length)this.junta(G,lamps,this.mLamp);if(luz.length){const m=this.junta(G,luz,this.mBrilho);m.receiveShadow=false;m.renderOrder=2;m.userData.luz=true}
  if(fios.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(fios,3));G.add(new T.LineSegments(g,this.mFio))}}
 pecas(){if(this._pc)return this._pc;const g=(...l)=>this.junta(new T.Group(),l,this.mPoste).geometry,cil=(r0,r1,h,s,x,y,z)=>{const c=new T.CylinderGeometry(r0,r1,h,s);c.translate(x,y,z);return c},cx=(w,h,d,x,y,z)=>{const c=new T.BoxGeometry(w,h,d);c.translate(x,y,z);return c};const poste=a=>!this.qual.malha?g(cil(.10,.17,a,7,0,a/2,0),cx(1.9,.10,.12,0,a-.35,0)):g(cil(.10,.17,a,12,0,a/2,0),cx(1.9,.10,.12,0,a-.35,0),cx(.05,.62,.05,.35,a-.62,.0),cx(.05,.62,.05,-.35,a-.62,.0),...[-.85,0,.85].flatMap(x=>[cil(.055,.075,.10,8,x,a-.25,0),cil(.035,.05,.08,8,x,a-.16,0)]),cil(.19,.19,.05,12,0,a*.72,0));
  const b=cil(.035,.035,2,8,0,0,0);b.rotateX(Math.PI/2-.18);b.translate(0,0,1);return this._pc={luz:poste(8.2),alto:poste(9.2),braco:g(b),trafo:g(cil(.27,.27,.75,16,0,0,.35),cil(.29,.29,.05,16,0,.36,.35),...[0,1,2,3,4,5].map(i=>{const a=i*.6-1.5;return cx(.05,.55,.12,Math.sin(a)*.32,0,.35+Math.cos(a)*.32)}),cil(.03,.05,.16,8,.12,.46,.35),cil(.03,.05,.16,8,-.12,.46,.35))}}
 placas(G){const l=this.sinais&&this.sinais.get(G.userData.tx*100003+G.userData.tz);if(!l)return;const x0=G.position.x,z0=G.position.z,p=[],f=[];for(const s of l){const y=this.mapa.H(s.x,s.z);const hb=s.h0||2.1;const g=new T.PlaneGeometry(s.w,s.h);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++){uv.setXY(i,(s.c[0]+uv.getX(i)*s.c[2])/2048,1-(s.c[1]+(1-uv.getY(i))*s.c[3])/2048)}g.translate(0,hb+s.h/2,.04);g.rotateY(s.a);g.translate(s.x-x0,y,s.z-z0);p.push(g);
   const n=s.w>2?2:1;for(let k=0;k<n;k++){const c=new T.CylinderGeometry(.045,.045,hb+s.h,6);c.translate(n>1?(k?1:-1)*s.w*.36:0,(hb+s.h)/2-.05,0);c.rotateY(s.a);c.translate(s.x-x0,y,s.z-z0);f.push(c)}G.userData.sol.push({x:s.x,z:s.z,r:.2,y0:y,y1:y+3})}
  this.junta(G,p,this.mPlaca,true);this.junta(G,f,this.mFerro,true)}
 defineSinais(l){this.sinais=new Map();for(const s of l){const k=F(s.x/256)*100003+F(s.z/256);(this.sinais.get(k)||this.sinais.set(k,[]).get(k)).push(s)}}
 // ---------- atualização
 atualiza(x,z,vx,vz,ms){
  if(Math.abs(x-this.O.x)>1600||Math.abs(z-this.O.z)>1600){this.O.set(Math.round(x/2048)*2048,0,Math.round(z/2048)*2048);this.raiz.position.set(-this.O.x,0,-this.O.z);this.mudouOrigem=true}
  const px=x+vx*2.2,pz=z+vz*2.2;
  if(!this.ult||Math.hypot(px-this.ult[0],pz-this.ult[1])>24||this.forca){this.ult=[px,pz];this.forca=false;const quer=new Map();const div=(X,Z,s)=>{const dx=Math.max(X-px,0,px-X-s),dz=Math.max(Z-pz,0,pz-Z-s),d=Math.hypot(dx,dz);if(d>this.vista)return;if(s>256&&d<s*this.qual.det){const h=s/2;div(X,Z,h);div(X+h,Z,h);div(X,Z+h,h);div(X+h,Z+h,h)}else quer.set(X+','+Z+','+s,[X,Z,s,d])};
   const S=4096,n=Math.ceil(this.vista/S);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)div((F(px/S)+a)*S,(F(pz/S)+b)*S,S);this.querT=quer;
   this.querQ=[];const r=Math.max(RAIO.ruas,0)*this.qual.raio,c=Math.ceil(r/256),cx=F(px/256),cz=F(pz/256);for(let a=-c;a<=c;a++)for(let b=-c;b<=c;b++){const d=Math.hypot((cx+a+.5)*256-px,(cz+b+.5)*256-pz);if(d<r)this.querQ.push([cx+a,cz+b,d])}this.querQ.sort((a,b)=>a[2]-b[2]);
   for(const [k,G] of this.quad){const d=Math.hypot((G.userData.tx+.5)*256-px,(G.userData.tz+.5)*256-pz);if(d>r+500){this.livra(G);this.quad.delete(k);this.solidos.delete(G.userData.tx*4096+G.userData.tz)}else{G.userData.dist=d}}
   for(const G of this.quad.values()){const d=G.userData.dist||0;for(const o of G.children)if(o.userData.som)o.castShadow=d<330}
  }
  const fim=performance.now()+ms;let fez=0;
  const pend=[];for(const [k,v] of this.querT)if(!this.nosT.has(k))pend.push([v[3]-(v[2]>2000?2500:0),k,v]);pend.sort((a,b)=>a[0]-b[0]);let faltaT=pend.length;
  let faltaQ=0,iq=0;const RQ=[0,0,RAIO.casas*this.qual.raio,RAIO.mata*this.qual.raio];
  const proxQ=()=>{for(;iq<this.querQ.length;iq++){const [a,b,d]=this.querQ[iq];const k=a*100003+b;let G=this.quad.get(k);if(!G){G=this.quadra(a,b);G.userData.dist=d;this.quad.set(k,G)}if(G.userData.et<4&&d<(RQ[G.userData.et]||1e9)+200)return G}return null};
  while(performance.now()<fim){const G=proxQ();const t=pend[0];if(!G&&!t)break;if(t&&(!G||t[0]<G.userData.dist*.9)){pend.shift();const [X,Z,s]=t[2];const g=this.noTerra(X,Z,s);this.raiz.add(g);this.nosT.set(t[1],g);faltaT--}else this.etapa(G);fez++}
  if(!faltaT)for(const [k,o] of this.orto)if(Math.hypot((o.a+.5)*2048-px,(o.b+.5)*2048-pz)>this.vista*.5+3500){o.fora=true;o.t?.dispose();o.m?.dispose();this.orto.delete(k)}
  if(!faltaT&&this.nosT.size>this.querT.size)for(const [k,g] of this.nosT)if(!this.querT.has(k)){this.livra(g);this.nosT.delete(k)}
  if(faltaT)this.esconde();else if(this.escondeu){for(const g of this.nosT.values())g.visible=true;this.escondeu=false}
  const G=proxQ();this.pendente=faltaT+(G?1:0);this.pertoPronto=!faltaT&&(!G||G.userData.dist>420);
  return fez}
 // enquanto o detalhe novo não chega, mostra o antigo sem sobrepor
 esconde(){const pr=k=>k.split(',').map(Number);const cob=(a,b)=>a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[2]&&b[1]<a[1]+a[2];const nov=[],vel=[];for(const [k,g] of this.nosT)(this.querT.has(k)?nov:vel).push([pr(k),g]);if(!vel.length)return;this.escondeu=true;
  const falta=[];for(const k of this.querT.keys())if(!this.nosT.has(k))falta.push(pr(k));for(const [a,g] of vel)g.visible=falta.some(f=>cob(a,f));for(const [a,g] of nov)g.visible=!vel.some(([b,h])=>h.visible&&cob(a,b))}
 livra(G){this.raiz.remove(G);this.mata.livra(G);G.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!o.userData.comp){if(o.geometry.index===this.gr.id)o.geometry.setIndex(null);o.geometry.dispose()}if(o.userData.placa){o.material.map.dispose();o.material.dispose()}})}
 aNoite(n){if(Math.abs(n-this.noite)<.01&&this.jaN)return;this.jaN=1;this.noite=n;this.mLamp.emissiveIntensity=n*5;this.mBrilho.opacity=n*.5;this.mBrilho.visible=n>.02;casas.uNoite.value=n}
}
const _m=new T.Matrix4();
function brilhoTex(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(.6,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle='#000';x.fillRect(0,0,128,128);x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)}
