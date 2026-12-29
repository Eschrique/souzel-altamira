// Monta os carros a partir de data/carros.json (formas originais, sem marca)
import * as T from './three.module.min.js';
import {mat} from './ceu.js';
const dec=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
const CV={fundo:0x0b0b0c,brilho:0x08090a,plastico:0x16171a,prata:0xb4b7bb,refletor:0x7a0b08,pneu:0x121212,disco:0x77797c,grade:0x0a0b0c,vidro:0x0b1013};
export const IDS=['hatch','sedan','suv','suv7','compacta','pickup','seda','van','caminhao','moto'];
export const MOLDE=IDS.slice(0,8);
export const CORES=[['Prata',0xb9bdc0,.75],['Branco',0xe9e9e6,.05],['Preto',0x0b0c0e,.35],['Vermelho',0x8e0f12,.35],['Azul',0x123a78,.55],['Cinza',0x4b5055,.65],['Verde',0x24402f,.55],['Laranja',0xc2470c,.4]];
const N={};export const M={};
// vidro trincado: teia de rachaduras onde a batida chegou
const trinca=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aD;varying float vDn;varying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vDn=aD;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vDn;varying vec3 vOP;vec2 h2v(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(vec2(p.x*p.y,p.x+p.y));}').replace('#include <color_fragment>',`#include <color_fragment>
 if(vDn>.02){vec2 p=vec2(vOP.z+vOP.x*.8,vOP.y+vOP.x*.45)*mix(7.,17.,vDn),i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),d=g+h2v(i+g)-f;float l=dot(d,d);if(l<a){b=a;a=l;}else if(l<b)b=l;}float e=1.-smoothstep(.0,.05+.09*vDn,sqrt(b)-sqrt(a));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.78,.80),e*smoothstep(.02,.25,vDn)*.8+vDn*.12);diffuseColor.a=max(diffuseColor.a,e*.8+vDn*.35);}`)};
// grade do radiador: colmeia vazada
const grade=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <color_fragment>',`#include <color_fragment>
 {vec2 p=vOP.zy*vec2(24.,34.);p.x+=step(1.,mod(p.y,2.))*.5;vec2 f=abs(fract(p)-.5);float d=max(f.x*.9+f.y*.5,f.y);float a=fwidth(p.x)+fwidth(p.y);float e=smoothstep(.36,.36+.08+a,d);diffuseColor.rgb=mix(vec3(.002),vec3(.05,.052,.056),mix(e,.45,clamp(a*1.2,0.,1.)));}`)};
// interior: painel, volante, bancos; e quem dirige
export function pinta(l,g,c,x=0,y=0,z=0,rz=0,rx=0){g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);const k=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));if(!g.index)g.setIndex([...Array(n).keys()]);l.push(g)}
export function une(l){let n=0,m=0;for(const g of l){n+=g.attributes.position.count;m+=g.index.count}const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),I=new Uint32Array(m);let v=0,k=0;for(const g of l){P.set(g.attributes.position.array,v*3);N.set(g.attributes.normal.array,v*3);C.set(g.attributes.color.array,v*3);for(const i of g.index.array)I[k++]=i+v;v+=g.attributes.position.count}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setIndex(new T.BufferAttribute(I,1));return g}
export const alma=(w,h,d,r=.05)=>{const g=new T.BoxGeometry(w,h,d,3,3,3),p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3(),c=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(Math.max(-w/2+r,Math.min(w/2-r,v.x)),Math.max(-h/2+r,Math.min(h/2-r,v.y)),Math.max(-d/2+r,Math.min(d/2-r,v.z)));v.sub(c);if(v.lengthSq()>1e-9){v.normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(c);p.setXYZ(i,v.x,v.y,v.z)}}return g};
function interior(D){const l=[],[px,py]=D.dentro.painel,[fx,fy]=D.dentro.frente,[tx,ty]=D.dentro.tras,w=D.w,zm=w*.205,tec=0x4a4b4f,cla=0x5d5e62;
 pinta(l,alma(.42,.30,w*.74,.08),0x35363a,px-.02,py-.17,0);pinta(l,alma(.10,.09,.42,.03),0x1c1d20,px-.20,py+.005,-zm);pinta(l,alma(.03,.17,.27,.01),0x05070a,px-.24,py-.01,.02);pinta(l,alma(.62,.22,.20,.05),0x3c3d41,px-.52,py-.42,0);
 {const g=new T.TorusGeometry(.182,.017,8,28);g.rotateY(Math.PI/2);pinta(l,g,0x0d0e0f,px-.40,py-.06,-zm,-.42);pinta(l,alma(.05,.09,.30,.02),0x111214,px-.385,py-.065,-zm,-.42);pinta(l,new T.CylinderGeometry(.03,.03,.24,8),0x111214,px-.28,py-.11,-zm,1.2)}
 const banco=(x,y,z,lz)=>{pinta(l,alma(.50,.17,lz,.06),tec,x,y,z,.10);pinta(l,alma(.15,.64,lz,.06),tec,x-.30,y+.33,z,.20);pinta(l,alma(.10,.17,Math.min(.27,lz),.04),cla,x-.41,y+.74,z,.2)};
 for(const s of[-1,1])banco(fx,fy,s*zm,.50);if(D.h>2)for(let k=0;k<3;k++)banco(tx-k*.86,ty,0,w*.72);else{pinta(l,alma(.50,.17,w*.70,.06),tec,tx,ty,0,.08);pinta(l,alma(.14,.60,w*.70,.06),tec,tx-.29,ty+.31,0,.24);for(const s of[-1,1])pinta(l,alma(.09,.15,.25,.04),cla,tx-.40,ty+.68,s*zm,.2)}
 return une(l)}
const ROUPA=[0x2f4a6b,0xb9b4a6,0x5a2c2a,0x2f3b30,0x8a8f94,0x1c1d20],PELE=[0x6b4630,0x8a5c3e,0xa9775a,0x553626];
export function pessoaSentada(x,y,z,i=0,mx=.36,cap=null){const l=[],c=ROUPA[i%6],p=PELE[i%4],E=(a,b,d,X,Y,Z,k,rz=0)=>{const g=new T.SphereGeometry(1,12,9);g.scale(a,b,d);pinta(l,g,k,X,Y,Z,rz)};E(.13,.30,.20,x-.14,y+.36,z,c,.16);E(.055,.09,.055,x-.17,y+.68,z,p);E(.098,.122,.085,x-.14,y+.80,z,cap??p);if(!cap)E(.105,.085,.092,x-.165,y+.855,z,0x100c0a);for(const s of[-1,1]){pinta(l,new T.CapsuleGeometry(.045,.24,3,8),c,x-.03,y+.44,z+s*.21,.95);pinta(l,new T.CapsuleGeometry(.036,.22,3,8),p,x+mx*.62,y+.40,z+s*.17,1.62);pinta(l,new T.CapsuleGeometry(.07,.34,3,8),0x23283a,x+.20,y+.10,z+s*.10,1.45)}return une(l)}
let sombraT=null;export function sombra(D){if(!sombraT){const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d'),d=x.createImageData(128,64);for(let j=0;j<64;j++)for(let i=0;i<128;i++){const u=Math.abs(i/63.5-1),v=Math.abs(j/31.5-1),a=Math.max(0,1-Math.pow(u,5))*Math.max(0,1-Math.pow(v,3.2));d.data[(j*128+i)*4+3]=a*205}x.putImageData(d,0,0);sombraT=new T.CanvasTexture(c)}
 const g=new T.PlaneGeometry(D.x[1]-D.x[0]+.35,D.w+.35);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,M.sombra??=mat(new T.MeshBasicMaterial({color:0,map:sombraT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}),null,'sombraC'));m.position.set((D.x[0]+D.x[1])/2,.045,0);m.renderOrder=2;m.userData.fixo=true;return m}
export function materiais(tex){
 const P=(k,o,g)=>M[k]=mat(new T.MeshPhysicalMaterial(o),g,k);
 P('vidro',{color:0x05080a,roughness:.03,metalness:0,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.25},trinca);
 P('vidroT',{color:0x0a1211,roughness:.02,metalness:0,clearcoat:1,clearcoatRoughness:.01,envMapIntensity:1.6,transparent:true,opacity:.50,depthWrite:false},trinca);
 P('lente',{color:0xd8e2e6,roughness:.02,clearcoat:1,transparent:true,opacity:.16,depthWrite:false,envMapIntensity:1.6},trinca);
 P('grade',{color:0x0c0d0f,roughness:.35,clearcoat:.5},grade);
 P('banco',{vertexColors:true,roughness:.85});P('lod',{vertexColors:true,roughness:.5,clearcoat:.3});
 P('brilho',{color:0x08090a,roughness:.12,clearcoat:.8});
 P('plastico',{color:0x16171a,roughness:.72});P('prata',{color:0xb4b7bb,roughness:.24,metalness:.95});
 P('pneu',{color:0x121212,roughness:.88});P('disco',{color:0x77797c,roughness:.35,metalness:.9});P('fundo',{color:0x1d1d1f,roughness:1});
 P('farol',{color:0x2a2f33,roughness:.05,metalness:.6,clearcoat:1,emissive:0xfff4e0,emissiveIntensity:0});
 P('refletor',{color:0x7a0b08,roughness:.2,clearcoat:1});}
export function carro(J,id,cor,tex,q=1){
 const D=J,g=new T.Group();const L=D.linhas;
 const pint=mat(new T.MeshPhysicalMaterial({color:cor[1],metalness:cor[2],roughness:.36,clearcoat:1,clearcoatRoughness:.035}),sh=>{
  sh.uniforms.uL={value:tex['linhas_'+id]};sh.uniforms.uK={value:new T.Vector4(L.x0,L.kx,L.S,L.H)};sh.uniforms.uO={value:new T.Vector3(L.ot,L.of,L.cz)};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aD;varying float vDn;varying vec3 vOP,vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vON=normal;vDn=aD;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying float vDn;varying vec3 vOP,vON;uniform sampler2D uL;uniform vec4 uK;uniform vec3 uO;float gAo;`).replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 n=abs(normalize(vON));float x=(vOP.x-uK.x)*uK.y;vec2 uvS=vec2(x,(uK.w-vOP.y)*uK.z);vec2 uvT=vec2(x,uO.x+(uO.z+vOP.z)*uK.z);
 vec2 uvF=vec2((vOP.x>0.?0.:1000./2048.)+(uO.z+vOP.z)*uK.z,uO.y+(uK.w-vOP.y)*uK.z);
 gAo=1.;if(n.z>max(n.x,n.y*1.15))gAo=texture2D(uL,vec2(uvS.x,1.-uvS.y)).r;else if(n.y>n.x)gAo=texture2D(uL,vec2(uvT.x,1.-uvT.y)).r;else gAo=texture2D(uL,vec2(uvF.x,1.-uvF.y)).r;
 gAo*=mix(.45,1.,smoothstep(.12,.55,vOP.y));
 diffuseColor.rgb*=gAo;
 if(vDn>.02){vec3 q=vOP;float l=sin(q.y*210.+sin(q.x*7.+q.z*9.)*4.)*.5+.5,m=sin(q.x*8.+sin(q.y*21.+q.z*6.)*1.6)*sin(q.z*11.+sin(q.y*17.)*1.3)*.5+.5;float e=smoothstep(1.02-vDn*.62,1.10-vDn*.55,l*.45+m*.62);float t=smoothstep(.80,.98,m*vDn*1.25);diffuseColor.rgb*=1.-.45*vDn*(.4+.6*m);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.195,.185),max(e*.75,t*.9));gAo*=1.-.8*max(e,t);}}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.9,roughnessFactor,gAo);')
  .replace('#include <clearcoat_normal_fragment_begin>','#include <clearcoat_normal_fragment_begin>').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=gAo;material.specularColor*=gAo;');
 },'pintura');
 const drl=mat(new T.MeshPhysicalMaterial({color:0xffffff,emissive:0xeaf3ff,emissiveIntensity:1.1,roughness:.3}),null,'drl');
 const lant=mat(new T.MeshPhysicalMaterial({color:0x5a0605,emissive:0xff1206,emissiveIntensity:.12,roughness:.08,clearcoat:1}),null,'lant');
 const far=M.farol.clone();mat(far,null,'farol');const re=mat(new T.MeshPhysicalMaterial({color:0xdddddd,emissive:0xffffff,emissiveIntensity:0,roughness:.2}),null,'re');
 const geo=p=>{const k=id+p.m+p.v;if(N[k])return N[k];const b=new T.BufferGeometry();const v=dec(p.p,Int16Array),f=new Float32Array(v.length);for(let i=0;i<f.length;i++)f[i]=v[i]*1e-4;
  b.setAttribute('position',new T.BufferAttribute(f,3));b.setAttribute('normal',new T.BufferAttribute(dec(p.n,Int8Array),3,true));b.setIndex(new T.BufferAttribute(dec(p.i,Uint16Array),1));return N[k]=b};
 const oco=D.corpo.some(p=>p.m==='lente'),bojo=oco?mat(new T.MeshPhysicalMaterial({color:0x6a6f75,metalness:.95,roughness:.22,emissive:0xfff0d8,emissiveIntensity:0}),null,'bojo'):null;const MM={pintura:pint,drl,lanterna:lant,farol:far,bojo,...(oco?{vidro:M.vidroT}:{})};
 const junta=(ps,k)=>N[k]??=une(ps.map(p=>{const g=geo(p).clone(),c=new T.Color(CV[p.m]),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));const nn=g.attributes.normal,f=new Float32Array(n*3);for(let i=0;i<n;i++)f.set([nn.getX(i),nn.getY(i),nn.getZ(i)],i*3);g.setAttribute('normal',new T.BufferAttribute(f,3));return g}));
 if(!oco){const m=new T.Mesh(junta(D.corpo.filter(p=>CV[p.m]&&p.m!=='vidro'),'resto'+id),M.lod);m.castShadow=false;m.name='resto';g.add(m)}
 for(const p of D.corpo){if(!oco&&CV[p.m]&&p.m!=='vidro')continue;const m=new T.Mesh(geo(p),MM[p.m]||M[p.m]);m.castShadow=p.m!=='lente';m.receiveShadow=true;m.name=p.m;if(MM[p.m]?.transparent||p.m==='lente')m.renderOrder=3;g.add(m)}
 g.add(sombra(D));
 // peças em relevo: maçanetas, limpadores e escapamento, encostados na lataria por raio
 if(oco){g.updateMatrixWorld(true);const rc=new T.Raycaster(),corpo=g.children.slice(),toca=(x,y,z,dx,dy,dz)=>{rc.set(new T.Vector3(x,y,z),new T.Vector3(dx,dy,dz));return rc.intersectObjects(corpo,false)[0]},poe=(geo,mt,p)=>{const m=new T.Mesh(geo,mt);m.position.copy(p);m.castShadow=true;g.add(m);return m};
  for(const s of[-1,1])for(const x of[D.eixos[0]-1.42,D.eixos[1]+.42]){const h=toca(x,D.h*.585,s*3,0,0,-s);if(!h)continue;const c=new T.CapsuleGeometry(.014,.15,4,8);c.rotateZ(Math.PI/2);poe(c,pint,h.point).position.z+=s*.022;const f=new T.SphereGeometry(.05,12,8);f.scale(1.25,.55,.12);poe(f,M.plastico,h.point)}
  for(const z of[.05,-.52]){const a=toca(5,D.h*.665,z+.42,-1,0,0),b=toca(5,D.h*.70,z,-1,0,0);if(a&&b&&a.point.distanceTo(b.point)<.8){const l=a.point.distanceTo(b.point),c=new T.CylinderGeometry(.008,.011,l,6);const m=poe(c,M.plastico,a.point.clone().add(b.point).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.point.clone().sub(a.point).normalize());m.position.x+=.02}}
  if(id!=='seda'){const e=new T.CylinderGeometry(.032,.032,.16,16,1,true);e.rotateZ(Math.PI/2);poe(e,M.prata,new T.Vector3(D.x[0]+.10,.25,D.w*.27))}}
 // por dentro e projetores do farol, só no carro detalhado
 if(oco){const b=new T.Mesh(N['int'+id]??=interior(D),M.banco);b.receiveShadow=true;g.add(b);const [fx,fy]=D.dentro.frente;const mo=new T.Mesh(N['mot'+id]??=pessoaSentada(fx,fy+.06,-D.w*.205,0,D.dentro.painel[0]-.40-fx),M.banco);mo.name='motorista';g.add(mo);
  // colunas e teto vistos de dentro, medidos no próprio vidro da frente
  {const vm=g.children.find(o=>o.name==='vidro').geometry.attributes,P=vm.position,Q=vm.normal;let a=null,t=null,av=1e9,tv=-1e9;for(let i=0;i<P.count;i++){if(Q.getX(i)<.38||P.getZ(i)<0)continue;const y=P.getY(i),z=P.getZ(i),u=y-z*.6,w=y+z*.6;if(u<av){av=u;a=[P.getX(i),y,z]}if(w>tv){tv=w;t=[P.getX(i),y,z]}}
   if(a&&t){const l=[],V=T.Vector3,tubo=(p,q,r)=>{const A=new V(...p),B=new V(...q),L=A.distanceTo(B),h=new T.CylinderGeometry(r,r*1.25,L,12);h.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),B.clone().sub(A).normalize()));const m=A.add(B).multiplyScalar(.5);pinta(l,h,0x2e2f32,m.x,m.y,m.z)},py=D.dentro.painel;
    for(const s of[-1,1]){tubo([a[0]-.05,a[1]-.05,s*(a[2]+.02)],[t[0]-.06,t[1]+.01,s*(t[2]+.01)],.042);tubo([t[0]-.06,t[1]+.01,s*(t[2]+.01)],[D.dentro.frente[0]-1.1,D.h-.13,s*(t[2]+.03)],.05);tubo([D.dentro.frente[0]-.62,py[1]-.05,s*(a[2]+.05)],[D.dentro.frente[0]-.62,D.h-.13,s*(t[2]+.03)],.06);pinta(l,alma(1.5,.10,.09,.04),0x3a3b3f,py[0]-.75,py[1]-.03,s*(a[2]+.05))}
    tubo([t[0]-.06,t[1]+.02,-t[2]],[t[0]-.06,t[1]+.02,t[2]],.05);pinta(l,alma(1.7,.04,t[2]*2,.02),0x55565a,t[0]-.90,D.h-.09,0);pinta(l,alma(a[0]-py[0]+.34,.30,a[2]*2+.10,.04),0x1b1c1e,(a[0]+py[0])/2+.02,a[1]-.165,0);pinta(l,alma(.03,.075,.25,.012),0x0a0b0c,t[0]-.10,t[1]-.10,0);
    // de dentro, da lataria só sobram capô e retrovisores
    for(const [n,f] of[['brilho',(x,y,z)=>z>D.w/2+.02],['pintura',(x,y,z)=>z>D.w/2+.02||x>a[0]-.05||y<D.h*.58&&z>D.w*.40]]){const br=g.children.find(o=>o.name===n);if(!br)continue;const G=br.geometry,I=G.index.array,P=G.attributes.position,k=[];for(let i=0;i<I.length;i+=3)if(f(P.getX(I[i]),P.getY(I[i]),Math.abs(P.getZ(I[i]))))k.push(I[i],I[i+1],I[i+2]);const e=new T.BufferGeometry();for(const n in G.attributes)e.setAttribute(n,G.attributes[n]);e.setIndex(new T.BufferAttribute(new Uint16Array(k),1));const q=new T.Mesh(e,br.material);q.name='den';q.visible=false;g.add(q)}
    const m=new T.Mesh(N['col'+id]??=une(l),M.banco);m.name='coluna';m.visible=false;m.userData.fixo=true;g.add(m)}}
  const bj=g.children.find(o=>o.name==='bojo');if(bj){const rc=new T.Raycaster();for(const s of[-1,1])for(const k of[-.075,.065]){rc.set(new T.Vector3(5,D.farol[1]+.03,s*(D.farol[2]+k)),new T.Vector3(-1,0,0));const h=rc.intersectObject(bj)[0];if(!h)continue;const a=new T.SphereGeometry(.036,16,12);a.scale(.7,1,1);const m=new T.Mesh(a,far);m.position.copy(h.point);m.position.x+=.006;g.add(m);const t=new T.TorusGeometry(.043,.007,6,20);t.rotateY(Math.PI/2);const q=new T.Mesh(t,M.prata);q.position.copy(m.position);g.add(q)}}}
 const rodas=[];for(let i=0;i<4;i++){const piv=new T.Group(),w=new T.Group();if(!oco){const m=new T.Mesh(junta(D.roda,'rodaL'+id),M.lod);m.castShadow=true;w.add(m)}else for(const p of D.roda){const m=new T.Mesh(geo(p),M[p.m]);m.castShadow=true;m.receiveShadow=true;w.add(m)}
  const z=(i%2?1:-1);if(z<0)w.rotation.y=Math.PI;const sp=new T.Group();sp.add(w);piv.add(sp);piv.position.set(D.eixos[i<2?0:1],D.r,z*D.bitola);piv.userData.gira=sp;g.add(piv);rodas.push(piv)}
 // fundo escuro
 const f=new T.Mesh(new T.BoxGeometry(D.eixos[0]-D.eixos[1]+.5,.30,D.w-.30),M.fundo);f.position.y=.40;g.add(f);
 // placa padrão cinza-azul
 const pl=new T.MeshStandardMaterial({map:tex.placa,roughness:.45});mat(pl,null,'placa');
 if(D.placaT){const a=new T.Mesh(new T.PlaneGeometry(.40,.13),pl);a.position.set(D.placaT[0],D.placaT[1],0);a.rotation.y=-Math.PI/2;g.add(a)}
 if(D.placaF){const a=new T.Mesh(new T.PlaneGeometry(.40,.13),pl);a.position.set(D.placaF[0],D.placaF[1],0);a.rotation.y=Math.PI/2;g.add(a)}
 g.userData={D,rodas,pint,lant,far,drl,luz(f,freio){far.emissiveIntensity=f?14:0;if(bojo)bojo.emissiveIntensity=f?.9:0;drl.emissiveIntensity=f?5:1.1;lant.emissiveIntensity=(f?1.3:.1)+(freio?6:0)}};
 return g;}
export function placa(){const c=document.createElement('canvas');c.width=512;c.height=168;const x=c.getContext('2d');x.fillStyle='#f3f3f0';x.fillRect(0,0,512,168);x.fillStyle='#103a8a';x.fillRect(0,0,512,38);x.fillStyle='#fff';x.font='600 26px Arial';x.textAlign='center';x.fillText('BRASIL',256,28);x.fillStyle='#111';x.font='700 112px "Arial Narrow",Arial';x.fillText('SZL 2A26',256,146);x.strokeStyle='#333';x.lineWidth=5;x.strokeRect(2,2,508,164);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
