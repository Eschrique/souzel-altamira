// Monta os carros a partir de data/carros.json (formas originais, sem marca)
import * as T from './three.module.min.js';
import {mat} from './ceu.js';
const dec=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
export const CORES=[['Prata',0xb9bdc0,.75],['Branco',0xe9e9e6,.05],['Preto',0x0b0c0e,.35],['Vermelho',0x8e0f12,.35],['Azul',0x123a78,.55],['Cinza',0x4b5055,.65],['Verde',0x24402f,.55],['Laranja',0xc2470c,.4]];
const N={};const M={};
export function materiais(tex){
 const P=(k,o,g)=>M[k]=mat(new T.MeshPhysicalMaterial(o),g,k);
 P('vidro',{color:0x05080a,roughness:.03,metalness:0,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.25});
 P('brilho',{color:0x08090a,roughness:.12,clearcoat:.8});
 P('plastico',{color:0x16171a,roughness:.72});P('prata',{color:0xb4b7bb,roughness:.24,metalness:.95});
 P('pneu',{color:0x121212,roughness:.88});P('disco',{color:0x77797c,roughness:.35,metalness:.9});P('fundo',{color:0x050505,roughness:1});
 P('farol',{color:0x2a2f33,roughness:.05,metalness:.6,clearcoat:1,emissive:0xfff4e0,emissiveIntensity:0});
 P('refletor',{color:0x7a0b08,roughness:.2,clearcoat:1});}
export function carro(J,id,cor,tex,q=1){
 const D=J,g=new T.Group();const L=D.linhas;
 const pint=mat(new T.MeshPhysicalMaterial({color:cor[1],metalness:cor[2],roughness:.36,clearcoat:1,clearcoatRoughness:.035}),sh=>{
  sh.uniforms.uL={value:tex['linhas_'+id]};sh.uniforms.uK={value:new T.Vector4(L.x0,L.kx,L.S,L.H)};sh.uniforms.uO={value:new T.Vector3(L.ot,L.of,L.cz)};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP,vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vON=normal;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vOP,vON;uniform sampler2D uL;uniform vec4 uK;uniform vec3 uO;float gAo;`).replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 n=abs(normalize(vON));float x=(vOP.x-uK.x)*uK.y;vec2 uvS=vec2(x,(uK.w-vOP.y)*uK.z);vec2 uvT=vec2(x,uO.x+(uO.z+vOP.z)*uK.z);
 vec2 uvF=vec2((vOP.x>0.?0.:1000./2048.)+(uO.z+vOP.z)*uK.z,uO.y+(uK.w-vOP.y)*uK.z);
 gAo=1.;if(n.z>max(n.x,n.y*1.15))gAo=texture2D(uL,vec2(uvS.x,1.-uvS.y)).r;else if(n.y>n.x)gAo=texture2D(uL,vec2(uvT.x,1.-uvT.y)).r;else gAo=texture2D(uL,vec2(uvF.x,1.-uvF.y)).r;
 gAo*=mix(.45,1.,smoothstep(.12,.55,vOP.y));
 diffuseColor.rgb*=gAo;}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.9,roughnessFactor,gAo);')
  .replace('#include <clearcoat_normal_fragment_begin>','#include <clearcoat_normal_fragment_begin>').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=gAo;material.specularColor*=gAo;');
 },'pintura');
 const drl=mat(new T.MeshPhysicalMaterial({color:0xffffff,emissive:0xeaf3ff,emissiveIntensity:2.2,roughness:.3}),null,'drl');
 const lant=mat(new T.MeshPhysicalMaterial({color:0x5a0605,emissive:0xff1206,emissiveIntensity:.12,roughness:.08,clearcoat:1}),null,'lant');
 const far=M.farol.clone();mat(far,null,'farol');const re=mat(new T.MeshPhysicalMaterial({color:0xdddddd,emissive:0xffffff,emissiveIntensity:0,roughness:.2}),null,'re');
 const geo=p=>{const k=id+p.m+p.v;if(N[k])return N[k];const b=new T.BufferGeometry();const v=dec(p.p,Int16Array),f=new Float32Array(v.length);for(let i=0;i<f.length;i++)f[i]=v[i]*1e-4;
  b.setAttribute('position',new T.BufferAttribute(f,3));b.setAttribute('normal',new T.BufferAttribute(dec(p.n,Int8Array),3,true));b.setIndex(new T.BufferAttribute(dec(p.i,Uint16Array),1));return N[k]=b};
 const MM={pintura:pint,drl,lanterna:lant,farol:far};
 for(const p of D.corpo){const m=new T.Mesh(geo(p),MM[p.m]||M[p.m]);m.castShadow=true;m.receiveShadow=true;m.name=p.m;g.add(m)}
 // peças em relevo: maçanetas, limpadores e escapamento, encostados na lataria por raio
 {g.updateMatrixWorld(true);const rc=new T.Raycaster(),corpo=g.children.slice(),toca=(x,y,z,dx,dy,dz)=>{rc.set(new T.Vector3(x,y,z),new T.Vector3(dx,dy,dz));return rc.intersectObjects(corpo,false)[0]},poe=(geo,mt,p)=>{const m=new T.Mesh(geo,mt);m.position.copy(p);m.castShadow=true;g.add(m);return m};
  for(const s of[-1,1])for(const x of[D.eixos[0]-1.42,D.eixos[1]+.42]){const h=toca(x,D.h*.585,s*3,0,0,-s);if(!h)continue;const c=new T.CapsuleGeometry(.014,.15,4,8);c.rotateZ(Math.PI/2);poe(c,pint,h.point).position.z+=s*.022;const f=new T.SphereGeometry(.05,12,8);f.scale(1.25,.55,.12);poe(f,M.plastico,h.point)}
  for(const z of[.05,-.52]){const a=toca(5,D.h*.665,z+.42,-1,0,0),b=toca(5,D.h*.70,z,-1,0,0);if(a&&b&&a.point.distanceTo(b.point)<.8){const l=a.point.distanceTo(b.point),c=new T.CylinderGeometry(.008,.011,l,6);const m=poe(c,M.plastico,a.point.clone().add(b.point).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.point.clone().sub(a.point).normalize());m.position.x+=.02}}
  if(id!=='seda'){const e=new T.CylinderGeometry(.032,.032,.16,16,1,true);e.rotateZ(Math.PI/2);poe(e,M.prata,new T.Vector3(D.x[0]+.10,.25,D.w*.27))}}
 const rodas=[];for(let i=0;i<4;i++){const piv=new T.Group(),w=new T.Group();for(const p of D.roda){const m=new T.Mesh(geo(p),M[p.m]);m.castShadow=true;m.receiveShadow=true;w.add(m)}
  const z=(i%2?1:-1);if(z<0)w.rotation.y=Math.PI;const sp=new T.Group();sp.add(w);piv.add(sp);piv.position.set(D.eixos[i<2?0:1],D.r,z*D.bitola);piv.userData.gira=sp;g.add(piv);rodas.push(piv)}
 // fundo escuro
 const f=new T.Mesh(new T.BoxGeometry(D.x[1]-D.x[0]-.5,.30,D.w-.30),M.fundo);f.position.y=.40;g.add(f);
 // placa padrão cinza-azul
 const pl=new T.MeshStandardMaterial({map:tex.placa,roughness:.45});mat(pl,null,'placa');
 if(D.placaT){const a=new T.Mesh(new T.PlaneGeometry(.40,.13),pl);a.position.set(D.placaT[0],D.placaT[1],0);a.rotation.y=-Math.PI/2;g.add(a)}
 if(D.placaF){const a=new T.Mesh(new T.PlaneGeometry(.40,.13),pl);a.position.set(D.placaF[0],D.placaF[1],0);a.rotation.y=Math.PI/2;g.add(a)}
 g.userData={D,rodas,pint,lant,far,drl,luz(f,freio){far.emissiveIntensity=f?9:0;drl.emissiveIntensity=f?6:2.2;lant.emissiveIntensity=(f?1.3:.1)+(freio?6:0)}};
 return g;}
export function placa(){const c=document.createElement('canvas');c.width=512;c.height=168;const x=c.getContext('2d');x.fillStyle='#f3f3f0';x.fillRect(0,0,512,168);x.fillStyle='#103a8a';x.fillRect(0,0,512,38);x.fillStyle='#fff';x.font='600 26px Arial';x.textAlign='center';x.fillText('BRASIL',256,28);x.fillStyle='#111';x.font='700 112px "Arial Narrow",Arial';x.fillText('SZL 2A26',256,146);x.strokeStyle='#333';x.lineWidth=5;x.strokeRect(2,2,508,164);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
