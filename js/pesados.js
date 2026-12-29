// Moto e caminhão: montados com peças arredondadas, sem marca. Servem para dirigir e para o trânsito
import * as T from './three.module.min.js';
import {mat} from './ceu.js';
import {pinta,une,alma,pessoaSentada,sombra,M,CORES} from './carros.js';
const cil=(l,r,h,x,y,z,c,rx=0,rz=0,s=14,r2=r)=>pinta(l,new T.CylinderGeometry(r2,r,h,s),c,x,y,z,rz,rx),cx=(l,w,h,d,x,y,z,c,rz=0,r=.03,rx=0)=>pinta(l,alma(w,h,d,Math.min(r,w/2.01,h/2.01,d/2.01)),c,x,y,z,rz,rx),el=(l,a,b,d,x,y,z,c,rz=0,s=18)=>{const g=new T.SphereGeometry(1,s,Math.round(s*.7));g.scale(a,b,d);pinta(l,g,c,x,y,z,rz)};
export const FM={x:[-.98,1.02],w:.80,h:1.12,r:.305,eixos:[.66,-.66],bitola:.24,farol:[.72,.93,0],dentro:null,nome:'Moto 160',alt:.75},FC={x:[-4.35,4.32],w:2.48,h:3.1,r:.50,eixos:[2.95,-2.25],bitola:1.02,farol:[4.30,1.02,.86],dentro:{painel:[3.95,1.75],frente:[3.05,1.32],tras:[3,1.3]},nome:'Caminhão de carga'};
let mv,FA,TR;const mats=()=>{mv??=mat(new T.MeshPhysicalMaterial({vertexColors:true,roughness:.40,clearcoat:.5,clearcoatRoughness:.1}),null,'veic')};
const luzes=(g,fa,tr)=>{const f=mat(new T.MeshStandardMaterial({color:0xffffff,emissive:0xfff0d8,emissiveIntensity:.3,roughness:.15}),null,'fa'),t=mat(new T.MeshStandardMaterial({color:0x7a0a0a,emissive:0xff1408,emissiveIntensity:.15,roughness:.2}),null,'tr');const l=[],k=[];for(const [x,y,z,a,b] of fa)pinta(l,new T.SphereGeometry(1,14,10).scale(.05,a,b),0xffffff,x,y,z);for(const [x,y,z,a,b] of tr)pinta(k,new T.BoxGeometry(.03,a,b),0xffffff,x,y,z);g.add(new T.Mesh(une(l),f),new T.Mesh(une(k),t));return(on,fr)=>{f.emissiveIntensity=on?9:.3;t.emissiveIntensity=(on?1.6:.12)+(fr?6:0)}};
const NG={};
export function moto(i,det=true,cor=null){mats();const g=new T.Group(),c=cor??[0xa01818,0x101215,0x1c4b9a,0xd8d8d6][i%4],k='m'+(i%4)+det+c;
 const s=det?26:12;if(!NG[k]){const l=[],cz=0x3a3d41,al=0x9a9da1,pt=0x121315;
  cx(l,.34,.30,.24,.03,.46,0,cz,0,.05);for(let a=0;a<(det?6:0);a++)cx(l,.17,.012,.27,.09,.52+a*.03,0,al,.1,.004);cil(l,.085,.10,-.06,.44,.14,al,Math.PI/2,0,s);cil(l,.085,.10,.02,.44,-.14,al,Math.PI/2,0,s);
  el(l,.27,.135,.135,.17,.83,0,c,.10,s);cx(l,.20,.17,.26,.33,.80,0,c,.35,.06);cx(l,.60,.085,.23,-.33,.835,0,pt,.05,.04);cx(l,.34,.13,.20,-.42,.735,0,c,.16,.05);cx(l,.26,.07,.15,-.72,.84,0,c,.22,.03);cx(l,.20,.17,.17,-.13,.66,0,pt,0,.04);
  for(const z of[-1,1]){cil(l,.021,.66,.50,.62,z*.078,al,0,.36,10);cil(l,.028,.24,.595,.42,z*.078,pt,0,.36,10);cx(l,.52,.05,.035,-.42,.35,z*.10,al,-.05,.015);cil(l,.026,.30,-.45,.56,z*.115,0xb01c14,0,-.3,10);cil(l,.013,.30,.36,1.04,z*.23,pt,Math.PI/2,0,8);cil(l,.017,.12,.34,1.05,z*.355,0x060606,Math.PI/2,0,8);if(det){cil(l,.006,.16,.40,1.13,z*.28,pt,0,.2,6);el(l,.022,.042,.062,.37,1.22,z*.31,pt)}cil(l,.013,.13,-.02,.30,z*.19,al,Math.PI/2,0,8)}
  cil(l,.014,.40,.37,1.02,0,pt,Math.PI/2,0,8);cx(l,.13,.20,.20,.56,.93,0,c,.25,.05);cx(l,.02,.13,.15,.50,1.055,0,0x0a0c0f,-.5,.01);cil(l,.030,.12,.44,.98,0,cz,0,.36,10);
  cil(l,.042,.62,-.42,.36,.155,0x2a2b2d,0,1.44,s,.05);cil(l,.022,.36,.05,.32,.15,al,0,1.75,10);cx(l,.24,.02,.13,.66,.655,0,c,-.05,.01);cx(l,.14,.02,.13,.50,.62,0,c,.55,.01);cx(l,.22,.02,.15,-.80,.70,0,pt,.55,.01);
  cx(l,.02,.09,.17,-.92,.60,0,0xe8e8e4,.15,.004);
  NG[k]=une(l)}
 const b=new T.Mesh(NG[k],mv);b.castShadow=b.receiveShadow=true;const corpo=new T.Group();corpo.add(b);
 const pil=new T.Mesh(NG['p'+(i%6)]??=(()=>{const l=[],r=[0x2f4a6b,0xb9b4a6,0x7a2c2a,0x2f3b30,0x8a8f94,0x1c1d20][i%6],pe=0x7a5236,cp=[0x15161a,0xb01c1c,0xe2e2de,0x1c4b9a][i%4];el(l,.135,.30,.19,-.20,1.17,0,r,-.16);el(l,.13,.12,.17,-.28,.93,0,0x26324a);el(l,.095,.085,.245,-.14,1.375,0,r);el(l,.135,.150,.125,-.09,1.60,0,cp);cx(l,.09,.10,.19,.015,1.605,0,0x080a0d,0,.04);cil(l,.05,.10,-.12,1.46,0,pe);
   for(const s of[-1,1]){pinta(l,new T.CapsuleGeometry(.052,.26,4,10),r,-.02,1.27,s*.215,.85);pinta(l,new T.CapsuleGeometry(.038,.25,4,10),pe,.205,1.11,s*.245,1.18);pinta(l,new T.CapsuleGeometry(.078,.36,4,10),0x26324a,-.05,.84,s*.165,1.32);pinta(l,new T.CapsuleGeometry(.055,.36,4,10),0x26324a,.08,.55,s*.185,-.30);cx(l,.25,.08,.09,.05,.32,s*.19,0x16171a,0,.035)}return une(l)})(),M.banco??mv);pil.castShadow=true;pil.name='motorista';corpo.add(pil);
 const luz=luzes(corpo,[[.625,.94,0,.065,.075]],[[-.86,.815,0,.055,.13]]);g.add(corpo);
 const R=NG['r'+det]??=(()=>{const l=[],t=new T.TorusGeometry(.262,.046,det?12:7,det?40:18);pinta(l,t,0x101011);pinta(l,new T.TorusGeometry(.215,.014,6,det?36:18),0x2a2b2e);for(let a=0;a<5;a++){const q=a/5*6.2832;cx(l,.19,.030,.026,Math.cos(q)*.115,Math.sin(q)*.115,0,0x2a2b2e,q,.01)}cil(l,.040,.11,0,0,0,0x8a8d90,Math.PI/2);cil(l,.115,.008,0,0,.062,0xa4a7aa,Math.PI/2,0,det?28:14);return une(l)})();
 const rodas=[0,1,2,3].map(q=>{const p=new T.Group(),e=new T.Group();if(q%2===0){const m=new T.Mesh(R,mv);m.castShadow=true;e.add(m)}p.add(e);p.userData.gira=e;p.position.set(FM.eixos[q<2?0:1],FM.r,0);corpo.add(p);return p});
 g.add(sombra({x:[-.85,.85],w:.25}));g.userData={D:FM,rodas,luz,corpo,moto:true};return g}
export function caminhao(i,det=true,cor=null,roda=null){mats();const g=new T.Group(),c=cor??[0xd8d8d4,0x1b4a86,0xa62018,0xd8a015][i%4],bau=i%3===0,k='c'+c+(i%6)+det;
 if(!NG[k]){const l=[],pt=0x17181a,al=0x9a9da1;
  // cabine avançada
  cx(l,1.72,1.02,2.36,3.36,1.45,0,c,0,.14);{const h=alma(1.60,1.22,2.28,.16),p=h.attributes.position;for(let q=0;q<p.count;q++){const y=p.getY(q)+.61;if(p.getX(q)>0)p.setX(q,p.getX(q)-y*.17);p.setZ(q,p.getZ(q)*(1-y*.045))}h.computeVertexNormals();pinta(l,h,c,3.38,2.36,0)}
  cx(l,.10,.34,2.42,4.24,.70,0,pt,0,.05);cx(l,.09,.62,1.72,4.20,1.42,0,pt,0,.04);for(let q=0;q<4;q++)cx(l,.03,.035,1.62,4.255,1.22+q*.13,0,al,0,.012);cx(l,1.2,.20,1.9,3.25,3.0,0,c,-.10,.08);
  for(const s of[-1,1]){cx(l,.16,.42,.10,3.98,2.30,s*1.40,pt,0,.04);cx(l,.06,.05,.30,3.96,2.52,s*1.27,pt,0,.02);cx(l,.62,.10,.30,3.55,.62,s*1.10,pt,0,.03);cx(l,.12,.03,.03,2.95,1.60,s*1.20,al,0,.01);cx(l,.95,.42,.42,.95,.72,s*.98,s>0?al:pt,0,.10);cx(l,.05,.30,.60,-4.05,.60,s*.80,pt,0,.02)}
  for(const s of[-1,1])cx(l,7.6,.20,.16,-.35,.92,s*.44,pt,0,.02);cx(l,.12,.12,2.35,-4.28,.62,0,al,0,.03);cil(l,.10,1.5,2.45,2.2,-1.0,al,0,0,14);
  if(bau){cx(l,6.35,2.45,2.46,-1.14,2.32,0,0xe3e3df,0,.05);cx(l,6.40,.12,2.50,-1.14,1.08,0,al,0,.03);for(let q=0;q<(det?14:0);q++)for(const s of[-1,1])cx(l,.05,2.3,.03,-4.1+q*.455,2.32,s*1.235,0xcfcfca,0,.01);cx(l,.04,2.2,.04,-4.33,2.3,0,0x8a8d90,0,.01)}
  else{cx(l,6.35,.14,2.46,-1.14,1.12,0,0x5a4028,0,.02);for(const s of[-1,1])for(let q=0;q<3;q++)cx(l,6.35,.24,.05,-1.14,1.36+q*.29,s*1.21,q%2?0x7a5532:0x84603a,0,.015);for(let q=0;q<7;q++)for(const s of[-1,1])cx(l,.08,.95,.05,-4.2+q*1.02,1.62,s*1.25,0x4a3420,0,.01);for(const x of[2.02,-4.30])for(let q=0;q<3;q++)cx(l,.05,.24,2.42,x,1.36+q*.29,0,0x7a5532,0,.015);
   if(i%2)for(let q=0;q<9;q++)cil(l,.27,6,-1.14,1.48+(q>4?.47:0),-1+(q%5)*.5+(q>4?.25:0),0x6b4a30,0,Math.PI/2,det?16:9);else{const h=new T.SphereGeometry(1,22,9,0,6.3,0,1.57);h.scale(3.1,.95,1.15);pinta(l,h,0x3a5a78,-1.14,2.02,0)}}
  NG[k]=une(l)}
 const b=new T.Mesh(NG[k],mv);b.castShadow=b.receiveShadow=true;b.name='pintura';g.add(b);
 const v=NG['cv'+det]??=(()=>{const l=[],q=(pts,n)=>{const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));h.setAttribute('normal',new T.Float32BufferAttribute(pts.flatMap(()=>n),3));h.setIndex([0,1,2,0,2,3]);pinta(l,h,0xffffff)};q([[4.225,1.96,1.02],[4.225,1.96,-1.02],[4.065,2.80,-.98],[4.065,2.80,.98]],[.98,.18,0]);q([[2.80,1.96,1.186],[4.06,1.96,1.186],[3.90,2.76,1.155],[2.80,2.76,1.155]],[0,.04,1]);q([[4.06,1.96,-1.186],[2.80,1.96,-1.186],[2.80,2.76,-1.155],[3.90,2.76,-1.155]],[0,.04,-1]);return une(l)})();
 const vd=new T.Mesh(v,M.vidro);vd.name='vidro';g.add(vd);const luz=luzes(g,[[4.205,1.10,.90,.10,.17],[4.205,1.10,-.90,.10,.17]],[[-4.36,.80,.92,.14,.34],[-4.36,.80,-.92,.14,.34]]);
 // rodas: a traseira é eixo duplo com rodas dobradas
 const esc=FC.r/(roda?.r||.392),rodas=[0,1,2,3].map(q=>{const p=new T.Group(),e=new T.Group(),z=q%2?1:-1;p.position.set(FC.eixos[q<2?0:1],FC.r,z*FC.bitola);p.add(e);p.userData.gira=e;for(const [dx,dz] of q<2?[[0,.02]]:[[.60,0],[-.60,0]]){const o=new T.Group();if(roda)for(const m of roda.children){const w=new T.Mesh(m.geometry,m.material);w.castShadow=true;w.scale.set(esc,esc,q<2?1.15:2.15);o.add(w)}o.rotation.y=z<0?Math.PI:0;o.position.set(dx,0,dz*z);(o.userData.x=dx);e.add(o)}
  // eixo duplo gira cada roda no próprio centro
  if(q>1){p.userData.gira={rotation:{set z(a){for(const o of e.children)for(const w of o.children)w.rotation.z=z<0?-a:a},get z(){return 0}},clone:()=>e.clone()}}g.add(p);return p});
 g.add(sombra({x:FC.x,w:FC.w}));g.userData={D:FC,rodas,luz};return g}
