// Dados reais: relevo, rota, ruas, água e cobertura. Coordenadas em metros (x leste, z sul).
export const LARG=[7.4,7.2,7.6,6.6,5.6,4.6,3.6];
const lim=(v,a,b)=>v<a?a:v>b?b:v, sm=(x,a,b)=>{x=lim((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const rnd=(x,z,k=0)=>{let h=Math.imul((x*73856093)|0,1)^Math.imul((z*19349663)|0,1)^Math.imul(k+11,83492791);h=Math.imul(h^h>>>15,2246822519);h=Math.imul(h^h>>>13,3266489917);return((h^h>>>16)>>>0)/4294967296};
export {lim,sm};
// todo arquivo passa por aqui; a versão de arquivo único traz os dados embutidos em self.EMB
export const pega=async u=>{const e=self.EMB?.[u];if(e){const b=atob(e),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);if(!u.includes('solo_'))delete self.EMB[u];return new Blob([a],{type:u.endsWith('.webp')?'image/webp':'application/json'})}
 for(let t=0;;t++){try{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return await r.blob()}catch(x){if(t>1)throw x;await new Promise(r=>setTimeout(r,600))}}};
export const pegaJson=async u=>JSON.parse(await(await pega(u)).text());
const pix=async u=>{const i=await createImageBitmap(await pega(u),{colorSpaceConversion:'none',premultiplyAlpha:'none'});const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const d=x.getImageData(0,0,i.width,i.height);c.width=c.height=1;return d};
const abre=(a,q)=>{const o=new Float64Array(a.length);let s=0;for(let i=0;i<a.length;i++){s+=a[i];o[i]=s/q}return o};
export class Mapa{
 async carregar(base,prog){
  const J=n=>pegaJson(base+'data/'+n).then(v=>(prog(n),v));
  const P=n=>pix(base+'data/'+n).then(v=>(prog(n),v));
  const [g,rota,ruas,pred,lug,,alt,cob,ag]=await Promise.all([J('grade.json'),J('rota.json'),J('ruas.json'),J('predios.json'),J('lugares.json'),J('transito.json').then(t=>{this.TR=t;return null}),P('altura.webp'),P('cobertura.webp'),P('agua.webp')]);
  Object.assign(this,{g,lug});const n=g.w*g.h,A=this.A=new Float32Array(n);for(let i=0;i<n;i++)A[i]=(alt.data[i*4]*256+alt.data[i*4+1])*.1-20;
  this.cw=cob.width;this.ch=cob.height;const m=this.cw*this.ch;this.C=new Uint8Array(m*3);this.W=new Float32Array(m);
  for(let i=0;i<m;i++){this.C[i*3]=cob.data[i*4];this.C[i*3+1]=cob.data[i*4+1];this.C[i*3+2]=cob.data[i*4+2];const v=ag.data[i*4]*256+ag.data[i*4+1];this.W[i]=v?v/50-20:-99}
  // rota
  const R=this.R={x:abre(rota.x,10),z:abre(rota.z,10),y:abre(rota.y,100),n:rota.x.length,p:rota.step,balsa:rota.ferry,agua:rota.water,nomes:rota.names};
  const ex=(rl)=>{const o=new Uint8Array(R.n);for(let k=0;k<rl.length;k++)o.fill(rl[k][1],rl[k][0],k+1<rl.length?rl[k+1][0]:R.n);return o};
  R.terra=ex(rota.dirt);R.ponte=ex(rota.bridge);R.cls=ex(rota.cls);R.vao=new Float32Array(R.n);
  for(let i=0;i<R.n;i++)if(R.ponte[i]){let j=i;while(j<R.n&&R.ponte[j])j++;let a=i,b=j;if(b-a<4){const c=(a+b)/2|0;a=c-2;b=c+3}for(let k=a;k<b;k++){R.ponte[k]=1;const t=(k-a+.5)/(b-a);R.vao[k]=sm(Math.min(t,1-t)*2,0,.7)}i=Math.max(b,j)}
  R.urb=new Float32Array(R.n);for(let i=0;i<R.n;i++)R.urb[i]=this.cobre(R.x[i],R.z[i],2);
  this.hr=new Map();const add=(M,s,cx,cz,v)=>{const k=cx*100003+cz;let a=M.get(k);if(!a)M.set(k,a=[]);if(a[a.length-1]!==v)a.push(v)};
  for(let i=0;i<R.n;i++){if(i>R.balsa[0]&&i<R.balsa[1])continue;add(this.hr,64,Math.floor(R.x[i]/64),Math.floor(R.z[i]/64),i)}
  // ruas
  this.nomes=ruas.names;this.hs=new Map();this.nos=[];
  this.S=ruas.segs.map((s,id)=>{const x=abre(s[4],10),z=abre(s[5],10),c=new Float64Array(x.length);for(let i=1;i<x.length;i++)c[i]=c[i-1]+Math.hypot(x[i]-x[i-1],z[i]-z[i-1]);
   const o={id,k:s[0],s:s[1],nome:s[2],rota:s[3],x,z,c,L:c[c.length-1],w:s[8]?s[8]/10:LARG[s[0]],mao:s[7]||0,nos:[]};
   const mi=x.length>>1;o.urb=this.cobre(x[mi],z[mi],2);if(o.urb<.35&&o.k===3)o.k=4;
   for(let i=0;i<s[6].length;i+=2){o.nos.push([s[6][i],s[6][i+1]]);(this.nos[s[6][i+1]]??=[]).push([id,s[6][i]])}
   for(let i=0;i<x.length-1;i++){const L=c[i+1]-c[i],n=Math.max(1,Math.ceil(L/14));for(let j=0;j<=n;j++){const t=j/n;add(this.hs,32,Math.floor((x[i]+(x[i+1]-x[i])*t)/32),Math.floor((z[i]+(z[i+1]-z[i])*t)/32),id*4096+i)}}
   return o});
  // trecho da rota que é mão única: guarda qual rua é, para achar a pista contrária
  R.seg=new Int32Array(R.n).fill(-1);for(let i=0;i<R.n-1;i++)if(R.urb[i]>.3){const v=this.rua(R.x[i],R.z[i],2);if(v&&v.s.mao)R.seg[i]=v.s.id}
  // mão dupla separada por canteiro, faixas de pedestre e cruzamentos com semáforo, nos pontos do mapa
  this.FX=new Map();for(const [x,z] of this.TR.faixa){const v=this.via(x,z,5);if(!v||v.w<4)continue;const k=Math.floor(v.x/256)*100003+Math.floor(v.z/256),l=this.FX.get(k)||this.FX.set(k,[]).get(k);if(!l.some(o=>Math.hypot(o.x-v.x,o.z-v.z)<7))l.push(v)}
  this.SEM=[];for(const [x,z] of this.TR.sem){let c=this.SEM.find(c=>Math.hypot(c.x-x,c.z-z)<42);if(!c)this.SEM.push(c={x:0,z:0,n:0});c.x=(c.x*c.n+x)/(c.n+1);c.z=(c.z*c.n+z)/(c.n+1);c.n++}
  this.SEM=this.SEM.filter(c=>{ // cruzamento: anda num círculo e guarda cada via que chega
   let no=null,bd=40;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=this.hs.get((Math.floor(c.x/32)+a)*100003+Math.floor(c.z/32)+b);if(l)for(const v of l){const s=this.S[Math.floor(v/4096)];for(const [vi,n] of s.nos){if((this.nos[n]||[]).length<3)continue;const d=Math.hypot(s.x[vi]-c.x,s.z[vi]-c.z);if(d<bd){bd=d;no=[s.x[vi],s.z[vi]]}}}}if(no&&c.n<2)[c.x,c.z]=no;
   c.b=[];const R=c.n>2?20:15;let ant=null;for(let g=0;g<72;g++){const t=g/72*6.2832,v=this.via(c.x+Math.cos(t)*R,c.z+Math.sin(t)*R,0);if(v&&!c.b.some(o=>Math.hypot(o.x-v.x,o.z-v.z)<6)){const ra=[(v.x-c.x)/R,(v.z-c.z)/R],al=v.ex*ra[0]+v.ez*ra[1];if(Math.abs(al)<.55)continue;const sg=al>0?-1:1;if(v.mao&&v.mao!==sg)continue;c.b.push({x:v.x,z:v.z,dx:v.ex*sg,dz:v.ez*sg,w:v.w,mao:v.mao})}}
   if(c.b.length<2)return false;const e=c.b[0];for(const b of c.b)b.f=Math.abs(b.dx*e.dx+b.dz*e.dz)>.7?0:1;c.i=this.SEM.indexOf(c);return true});
  // prédios por quadra de 256 m
  const cru=t=>{const b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u},ind=l=>{const m=new Map();let o=0;for(const [tx,tz,q] of l){m.set(tx*4096+tz,[o,q]);o+=q}return m};this.PB=new Uint16Array(cru(pred.b64).buffer);this.PT=ind(pred.tiles);
  // copas vistas do satélite e peças de chão com foto
  this.AB=cru(pred.ab64);this.AT=ind(pred.arv);this.solo=new Map(pred.solo.map(([n,a,b])=>[a+','+b,`tex/solo_${n}_${a}_${b}.webp`]));
  this.LT=new Map();for(const l of lug.lugares){const k=Math.floor((l[0]-g.gx)/256)*4096+Math.floor((l[1]-g.gz)/256);(this.LT.get(k)||this.LT.set(k,[]).get(k)).push(l)}
 }
 base(x,z){ // B-spline cúbica: superfície lisa
  const g=this.g,u=lim((x-g.gx)/g.cell,1,g.w-3.001),v=lim((z-g.gz)/g.cell,1,g.h-3.001),i=u|0,j=v|0,a=u-i,b=v-j,A=this.A,w=g.w;
  const a2=a*a,a3=a2*a,b2=b*b,b3=b2*b;const p0=(1-3*a+3*a2-a3)/6,p1=(4-6*a2+3*a3)/6,p2=(1+3*a+3*a2-3*a3)/6,p3=a3/6;
  const q=[(1-3*b+3*b2-b3)/6,(4-6*b2+3*b3)/6,(1+3*b+3*b2-3*b3)/6,b3/6];let h=0,k=(j-1)*w+i-1;for(let r=0;r<4;r++,k+=w)h+=q[r]*(p0*A[k]+p1*A[k+1]+p2*A[k+2]+p3*A[k+3]);return h}
 cobre(x,z,c){const g=this.g,s=g.cell*2,u=lim((x-g.gx)/s-.25,0,this.cw-1.001),v=lim((z-g.gz)/s-.25,0,this.ch-1.001),i=u|0,j=v|0,a=u-i,b=v-j,C=this.C,k=(j*this.cw+i)*3+c,w=this.cw*3;return((C[k]*(1-a)+C[k+3]*a)*(1-b)+(C[k+w]*(1-a)+C[k+w+3]*a)*b)/255}
 nivel(x,z){const g=this.g,s=g.cell*2,u=lim((x-g.gx)/s,0,this.cw-1.001),v=lim((z-g.gz)/s,0,this.ch-1.001),i=u|0,j=v|0,W=this.W,k=j*this.cw+i,p=W[k],q=W[k+1],r=W[k+this.cw],t=W[k+this.cw+1],a=u-i,b=v-j;
  if(Math.max(p,q,r,t)-Math.min(p,q,r,t)<1.5)return(p*(1-a)+q*a)*(1-b)+(r*(1-a)+t*a)*b;return W[Math.round(v)*this.cw+Math.round(u)]}
 // ponto mais próximo da rota principal até 64 m
 naRota(x,z){const cx=Math.floor(x/64),cz=Math.floor(z/64),R=this.R;let bd=4096,bi=-1;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=this.hr.get((cx+a)*100003+cz+b);if(l)for(const i of l){const d=(R.x[i]-x)**2+(R.z[i]-z)**2;if(d<bd){bd=d;bi=i}}}
  if(bi<0)return null;let best=null;for(const i of [bi-1,bi]){if(i<0||i>=R.n-1||(i>=R.balsa[0]&&i<R.balsa[1]))continue;const ex=R.x[i+1]-R.x[i],ez=R.z[i+1]-R.z[i],L=ex*ex+ez*ez,t=lim(((x-R.x[i])*ex+(z-R.z[i])*ez)/L,0,1),px=x-R.x[i]-ex*t,pz=z-R.z[i]-ez*t,d=Math.hypot(px,pz);
   if(!best||d<best.d)best={d,i:i+t,y:R.y[i]+(R.y[i+1]-R.y[i])*t,u:(ex*pz-ez*px)/Math.sqrt(L),vao:R.vao[i]+(R.vao[i+1]-R.vao[i])*t}}return best}
 // via mais próxima, seja a rota principal ou uma rua: centro, direção e largura
 via(x,z,folga){const r=this.naRota(x,z);if(r){const i=r.i|0,m=this.meia(r.i);if(r.d<m+folga){const R=this.R,ex=R.x[i+1]-R.x[i],ez=R.z[i+1]-R.z[i],L=Math.hypot(ex,ez),t=r.i-i;return{x:R.x[i]+ex*t,z:R.z[i]+ez*t,ex:ex/L,ez:ez/L,w:m*2,mao:R.seg[i]>=0?1:0,rota:1,k:1,p:!R.terra[i]}}}
  const s=this.rua(x,z,Math.max(.05,folga));return s&&s.s.k<=4?{x:x-s.px,z:z-s.pz,ex:s.ex/s.L,ez:s.ez/s.L,w:s.s.w,mao:s.s.mao,k:s.s.k,p:s.s.s!==1}:null}
 // cor do sinal para quem chega pelo braço b: 0 verde, 1 amarelo, 2 vermelho
 sinal(c,b,t){const u=(t+c.i*7.3)%44,v=(u+(b.f?22:0))%44;return v<17?0:v<20?1:2}
 rua(x,z,raio=20,menos=-1){const cx=Math.floor(x/32),cz=Math.floor(z/32),n=raio>32?2:1;let b=null,bd=raio;for(let a=-n;a<=n;a++)for(let c=-n;c<=n;c++){const l=this.hs.get((cx+a)*100003+cz+c);if(l)for(const v of l){const s=this.S[Math.floor(v/4096)],i=v%4096;if(s.id===menos)continue;const ex=s.x[i+1]-s.x[i],ez=s.z[i+1]-s.z[i],L=ex*ex+ez*ez||1,t=lim(((x-s.x[i])*ex+(z-s.z[i])*ez)/L,0,1),px=x-s.x[i]-ex*t,pz=z-s.z[i]-ez*t,d=Math.hypot(px,pz)-s.w*.5;if(d<bd){bd=d;b={s,i,t,d:d+s.w*.5,b:d,px,pz,ex,ez,L:Math.sqrt(L)}}}}return b}
 meia(i){const R=this.R;return R.cls[i|0]>=2||R.urb[i|0]>.5?3.8:R.terra[i|0]?3.7:3.6}
 H(x,z,q){ // altura do chão; q recebe a consulta da rota
  let h=this.base(x,z);const r=this.naRota(x,z);if(q)q.r=r;
  if(!r||r.d>40){return h+(Math.sin(x*.11+Math.sin(z*.07)*2)*Math.cos(z*.093))*.12}
  const w=this.meia(r.i),ur=this.R.urb[r.i|0],lar=ur>.5?16:30;let alvo=r.y-.04;const d=r.d-w;
  if(ur<.4)alvo-=.45*sm(d,1.6,3.4)*(1-sm(d,3.4,6.5));
  if(r.vao>0){const v=Math.min(h,r.y)-5.2*r.vao;h=h*(1-r.vao)+v*r.vao;alvo=alvo*(1-r.vao)+v*r.vao;}
  return alvo+(h-alvo)*sm(d,r.vao>0?0:2.2,lar)}
 // chão para as rodas: altura, tipo 0 asfalto 1 terra 2 bloquete 3 mato, e aderência
 chao(x,z,o){const q=_q;let h=this.H(x,z,q);const r=q.r;o.tipo=3;o.rota=null;
  if(r&&r.d<this.meia(r.i)+.9){const i=r.i|0;o.rota=r;o.tipo=this.R.terra[i]?1:0;h=Math.max(h,r.y)+.01;}
  else{const s=this.rua(x,z,3);if(s){if(s.b<.25){o.tipo=s.s.s;h+=.05}else if(s.s.s!==1&&s.s.urb>.4&&s.b<2.05)h+=.13,o.tipo=0}}
  if(o.tipo===1)h+=(Math.sin(x*5.1+z*1.7)*Math.sin(z*4.3-x*1.3))*.012+Math.sin(x*.9)*Math.cos(z*1.1)*.022;else if(o.tipo===3)h+=Math.sin(x*1.9)*Math.cos(z*2.3)*.035;else if(o.tipo===2)h+=Math.sin(x*12)*Math.cos(z*12)*.005;
  o.h=h;return o}
}
const _q={};
