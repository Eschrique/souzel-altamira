import * as T from './three.module.min.js';
import {pega} from './mapa.js';
export const textura=async u=>{const o=URL.createObjectURL(await pega(u));try{return await new T.TextureLoader().loadAsync(o)}finally{URL.revokeObjectURL(o)}};
const COR=['asfalto','terra','capim','mata','reboco','bloquete','telha','fibro','casca','aberturas','folhas'],DAD=['asfalto_n','terra_n','capim_n','bloquete_n','telha_n','casca_n','onda_n','ruido','reboco_n','aberturas_n','folhas_n','nuvem3d'];
export async function texturas(base,prog,R){const t={},an=Math.min(8,R.capabilities.getMaxAnisotropy());
 await Promise.all([...COR,...DAD].map(async n=>{const x=await textura(base+'tex/'+n+'.webp');x.wrapS=x.wrapT=(n==='folhas'||n==='aberturas'||n==='aberturas_n'||n==='folhas_n')?T.ClampToEdgeWrapping:T.RepeatWrapping;x.anisotropy=an;if(COR.includes(n))x.colorSpace=T.SRGBColorSpace;t[n]=x;prog(n)}));
 t.placas=plac();return t}
const tx=(c,s=true)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
export const PL={};
function plac(){const c=document.createElement('canvas');c.width=c.height=2048;const x=c.getContext('2d');let Y=0,X=0,lh=0;x.textAlign='center';x.textBaseline='middle';
 const nova=(k,w,h,f)=>{if(X+w>2048){X=0;Y+=lh+6;lh=0}x.save();x.translate(X,Y);x.beginPath();x.rect(0,0,w,h);x.clip();f(w,h);x.restore();PL[k]=[X,Y,w,h];X+=w+6;lh=Math.max(lh,h)};
 const tt=(s,X_,Y_,f,cor='#fff',w=700)=>{x.fillStyle=cor;x.font=`${w} ${f}px Arial,sans-serif`;x.fillText(s,X_,Y_)};
 const verde=(ls,km)=>(w,h)=>{x.fillStyle='#0b5a34';x.fillRect(0,0,w,h);x.strokeStyle='#fff';x.lineWidth=7;x.strokeRect(9,9,w-18,h-18);const n=ls.length;ls.forEach((l,i)=>{x.textAlign=km?'left':'center';let f=n>2?56:64;x.font=`700 ${f}px Arial`;while(x.measureText(l).width>w-(km?190:70))x.font=`700 ${--f}px Arial`;tt(l,km?38:w/2,h*(i+1)/(n+1),f);if(km){x.textAlign='right';tt(km[i],w-38,h*(i+1)/(n+1),f)}});x.textAlign='center'};
 nova('souzel',760,260,verde(['BEM-VINDO A','SENADOR JOSÉ PORFÍRIO','(SOUZEL)']));nova('altamira',760,260,verde(['BEM-VINDO A','ALTAMIRA']));
 nova('dist1',640,300,verde(['BR-230','Balsa do Xingu','Altamira'],['85 km','93 km','160 km']));nova('dist2',640,300,verde(['Balsa do Xingu','Altamira'],['8 km','75 km']));nova('dist3',640,300,verde(['Altamira'],['62 km']));nova('dist4',640,300,verde(['Balsa do Xingu','Sen. José Porfírio'],['66 km','159 km']));nova('dist5',640,300,verde(['Balsa do Xingu','Sen. José Porfírio'],['','']));
 nova('balsa',640,240,verde(['BALSA A 1 KM','Reduza a velocidade']));nova('fimasf',640,240,(w,h)=>{x.fillStyle='#f2b600';x.fillRect(0,0,w,h);x.strokeStyle='#111';x.lineWidth=9;x.strokeRect(12,12,w-24,h-24);tt('FIM DO ASFALTO',w/2,h/2,62,'#111')});
 nova('br',200,230,(w,h)=>{x.fillStyle='#fff';x.beginPath();x.moveTo(10,20);x.quadraticCurveTo(w/2,-10,w-10,20);x.quadraticCurveTo(w-4,h*.7,w/2,h-8);x.quadraticCurveTo(4,h*.7,10,20);x.fill();x.strokeStyle='#111';x.lineWidth=8;x.stroke();tt('BR',w/2,58,48,'#111');tt('230',w/2,126,78,'#111')});
 nova('pa',200,230,(w,h)=>{x.fillStyle='#fff';x.fillRect(4,4,w-8,h-8);x.strokeStyle='#111';x.lineWidth=8;x.strokeRect(10,10,w-20,h-20);tt('PA',w/2,64,52,'#111');tt('167',w/2,142,82,'#111')});
 const vel=v=>(w,h)=>{x.fillStyle='#fff';x.beginPath();x.arc(w/2,h/2,w/2-4,0,7);x.fill();x.strokeStyle='#c01818';x.lineWidth=20;x.beginPath();x.arc(w/2,h/2,w/2-15,0,7);x.stroke();tt(v,w/2,h/2-6,88,'#111');tt('km/h',w/2,h/2+50,26,'#111')};nova('v40',200,200,vel('40'));nova('v60',200,200,vel('60'));nova('v80',200,200,vel('80'));
 const curva=s=>(w,h)=>{x.translate(w/2,h/2);x.save();x.rotate(Math.PI/4);x.fillStyle='#f2b600';x.fillRect(-68,-68,136,136);x.strokeStyle='#111';x.lineWidth=6;x.strokeRect(-61,-61,122,122);x.restore();x.scale(s,1);x.strokeStyle='#111';x.lineWidth=15;x.beginPath();x.moveTo(-18,50);x.lineTo(-18,8);x.quadraticCurveTo(-18,-20,14,-22);x.stroke();x.fillStyle='#111';x.beginPath();x.moveTo(12,-46);x.lineTo(46,-22);x.lineTo(12,2);x.fill()};nova('dir',200,200,curva(1));nova('esq',200,200,curva(-1));
 return tx(c)}
// posições das placas ao longo da rota
export function sinais(M){const R=M.R,l=[],bot=(i,k,w,lado,h0)=>{const d=R.p,a=Math.max(0,i-1),b=Math.min(R.n-1,i+1),dx=R.x[b]-R.x[a],dz=R.z[b]-R.z[a],L=Math.hypot(dx,dz),off=(M.meia(i)+ (w>2?3.6:2.1))*lado,x=R.x[i]-dz/L*off,z=R.z[i]+dx/L*off;if(M.rua(x,z,.6)||R.ponte[i])return;const c=PL[k];l.push({x,z,w,h:w*c[3]/c[2],c,a:Math.atan2(-dx*lado,-dz*lado),h0})};
 // lado +1 = direita de quem vai para Altamira
 const br=(()=>{let i=0;while(R.terra[i]||i<1000)i++;return i})(),[b0,b1]=R.balsa;let ent=0;while(R.urb[ent]>.3)ent++;let alt=R.n-1;while(R.urb[alt]>.35)alt--;
 bot(ent+25,'souzel',3.6,-1);bot(ent+60,'dist1',3.2,1);bot(ent+36,'pa',.8,1);bot(ent+30,'fimasf',2.4,1);bot(br+30,'dist2',3.2,1);bot(br+18,'br',.8,1);bot(b0-125,'balsa',2.8,1);bot(b1+125,'balsa',2.8,-1);bot(b1+60,'dist3',3.2,1);bot(alt-20,'altamira',3.6,1);bot(alt-90,'dist4',3.2,-1);
 for(let i=ent+300;i<alt-50;i+=560){if(Math.abs(i-b0)<200)continue;bot(i,R.terra[i]?'v60':'v80',.8,1);bot(i+9,R.terra[i]?'v60':'v80',.8,-1);if(i%1120<560)bot(i+140,R.terra[i]?'pa':'br',.75,1)}
 for(let i=ent+60;i<alt-60;i+=6){const d=(a,b)=>Math.atan2(R.z[b]-R.z[a],R.x[b]-R.x[a]);let t=d(i+14,i+18)-d(i,i+4);t=Math.atan2(Math.sin(t),Math.cos(t));if(Math.abs(t)>.5){bot(i-4,t>0?'dir':'esq',.85,1);bot(i+26,t>0?'esq':'dir',.85,-1);i+=40}}
 return l}
