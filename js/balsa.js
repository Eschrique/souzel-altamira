// Balsa do Xingu, ponte em obras e torres de energia
import * as T from './three.module.min.js';
import {mat} from './ceu.js';
import {lim,sm} from './mapa.js';
export class Balsa{
 constructor(mu,tex){this.mu=mu;const M=this.M=mu.mapa,R=M.R,[a,b]=R.balsa;this.pts=[];for(let i=a;i<=b;i++)this.pts.push([R.x[i],R.z[i]]);this.c=[0];for(let i=1;i<this.pts.length;i++)this.c.push(this.c[i-1]+Math.hypot(this.pts[i][0]-this.pts[i-1][0],this.pts[i][1]-this.pts[i-1][1]));this.L=this.c[this.c.length-1];this.C=23;this.LG=7;
  this.y=R.agua+.92;this.s=this.C-3;this.alvo=null;this.a={};const ang=(i,j)=>Math.atan2(-(R.z[j]-R.z[i]),R.x[j]-R.x[i]);this.h0=ang(a-3,a);this.h1=ang(b,b+3);
  const g=this.g=new T.Group();const m=(c,r=.6,me=.3)=>mat(new T.MeshStandardMaterial({color:c,roughness:r,metalness:me}),null,'balsa');const conv=mat(new T.MeshStandardMaterial({map:tex.fibro,color:0x7d8286,roughness:.65,metalness:.4}),null,'balsa2'),am=m(0xd9a514),az=m(0x1f4f86),br=m(0xe7e6e0),pr=m(0x181a1c),lar=m(0xc24a14);
  const cx=(w,h,d,x,y,z,mt)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mt);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};cx(40,1.5,14,0,-.75,0,conv);cx(40.1,.4,14.1,0,-.35,0,az);for(const s of[-1,1]){const r=cx(6.4,.16,9,s*22.9,-.06,0,conv);r.rotation.z=-s*.012;cx(40,.10,.10,0,1.1,s*6.8,am);cx(40,.08,.08,0,.6,s*6.8,am);for(let k=-20;k<=20;k+=2.5)cx(.09,1.1,.09,k,.55,s*6.8,am)}
  for(const z of[-3.2,0,3.2])cx(38,.012,.12,0,.008,z,am);// empurrador ao lado
  cx(13,1.6,4.2,-2,-.5,9.4,lar);cx(6,2.3,3.4,-4,1.4,9.4,br);cx(3.2,2.1,2.9,-3.4,3.6,9.4,br);cx(3.24,.8,2.94,-3.4,3.8,9.4,pr);cx(4,.12,3.6,-3.4,4.72,9.4,az);cx(.35,2.4,.35,-6.4,3.3,9.4,pr);
  mu.raiz.add(g);this.poe();const eu=this,ch=M.chao.bind(M);M.chao=(x,z,o)=>{if(eu.dentro(x,z)){o.tipo=0;o.rota=null;o.h=eu.y+.01;return o}return ch(x,z,o)};M.distBalsa=(x,z)=>Math.min(Math.hypot(x-R.x[a],z-R.z[a]),Math.hypot(x-R.x[b],z-R.z[b]));
  this.sol=[];this.estado='parada'}
 em(s){s=lim(s,0,this.L);let i=0;while(i<this.c.length-2&&this.c[i+1]<s)i++;const t=(s-this.c[i])/(this.c[i+1]-this.c[i]);return[this.pts[i][0]+(this.pts[i+1][0]-this.pts[i][0])*t,this.pts[i][1]+(this.pts[i+1][1]-this.pts[i][1])*t]}
 poe(){const [x,z]=this.em(this.s),t=sm(this.s/this.L,.05,.95);let d=this.h1-this.h0;d=Math.atan2(Math.sin(d),Math.cos(d));this.x=x;this.z=z;this.h=this.h0+d*t;this.g.position.set(x,this.y,z);this.g.rotation.y=this.h;this.ca=Math.cos(this.h);this.sa=-Math.sin(this.h)}
 loc(x,z){const dx=x-this.x,dz=z-this.z;return[dx*this.ca+dz*this.sa,-dx*this.sa+dz*this.ca]}
 dentro(x,z,m=0){const dx=x-this.x;if(dx>40||dx<-40)return false;const [u,v]=this.loc(x,z);return Math.abs(u)<26.1+m&&Math.abs(v)<(Math.abs(u)>20?4.5:6.9)+m}
 get lado(){return this.s<this.L/2?0:1}
 atualiza(dt,c,ini){this.sol.length=0;const f0=this.C-3,f1=this.L-this.C+3;const [u,v]=this.loc(c.p.x,c.p.z);const em=Math.abs(u)<18.5&&Math.abs(v)<6&&Math.abs(c.p.y-this.y)<2.5;let msg=null;
  // guarda-corpos
  const s=(lx,lz,w,d)=>{this.sol.push({x:this.x+lx*this.ca-lz*this.sa,z:this.z+lx*this.sa+lz*this.ca,w,d,a:-this.h,y0:this.y-1,y1:this.y+1.2})};if(Math.abs(u)<60){s(0,6.95,20,.12);s(0,-6.95,20,.12)}
  if(this.alvo!==null){const vm=this.rap?55:em&&this.lev?9.5:34,fal=Math.abs(this.alvo-this.s);this.vb=(this.vb||0)+lim(Math.min(vm,Math.max(.6,Math.sqrt(fal*1.4)))-(this.vb||0),-20*dt,(this.rap?20:1.6)*dt);const d=Math.sign(this.alvo-this.s)*Math.min(fal,this.vb*dt);
   const ox=this.x,oz=this.z,oh=this.h;this.s+=d;this.poe();if(this.lev){const w=this.lev;c.p.set(this.x+w.u*this.ca-w.v*this.sa,this.y+w.y,this.z+w.u*this.sa+w.v*this.ca);c.q.copy(w.q).premultiply(new T.Quaternion().setFromAxisAngle(_y,this.h-w.h));c.v.set(0,0,0);c.w.set(0,0,0);c.vel=0;msg=this.rap?null:'Atravessando o Xingu. Enter para acelerar'}
   if(Math.abs(this.alvo-this.s)<.02){this.alvo=null;this.vb=0;if(this.lev)this.desce=true;this.lev=null;this.rap=false}}
  else if(em&&this.desce)msg='Chegou. Pode descer';
  else if(em){if(Math.abs(c.vel)<.8){msg='Enter para atravessar o Xingu de balsa';if(ini){this.alvo=this.lado?f0:f1;this.lev={u,v,y:c.p.y-this.y,q:c.q.clone(),h:this.h}}}else msg='Pare o carro no meio da balsa'}
  else{const R=this.M.R,d0=Math.hypot(c.p.x-R.x[R.balsa[0]],c.p.z-R.z[R.balsa[0]]),d1=Math.hypot(c.p.x-R.x[R.balsa[1]],c.p.z-R.z[R.balsa[1]]);const q=d0<d1?0:1,dm=Math.min(d0,d1);if(dm<700&&this.lado!==q&&!this.dentro(c.p.x,c.p.z,3))this.alvo=q?f1:f0;if(dm>160)this.desce=false;if(dm<150&&!this.desce)msg=this.alvo!==null?'A balsa está vindo':'Suba na balsa'}
  if(this.alvo!==null&&this.lev&&ini&&this.vb>1)this.rap=true;return msg}
}
const _y=new T.Vector3(0,1,0);
// ponte estaiada em obras no lugar real (73% pronta em dez/2026)
export function ponte(mu){const M=mu.mapa,p=M.lug.ponte,a=p[0],b=p[2],L=Math.hypot(b[0]-a[0],b[1]-a[1]),h=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2,y0=M.R.agua,l=[];const bx=(w,hh,d,x,y,z,rz=0)=>{const g=new T.BoxGeometry(w,hh,d);g.rotateZ(rz);g.translate(x,y,z);l.push(g)};const dk=24,vão=212;
 for(const s of[-1,1]){for(const z of[-1,1]){bx(5,dk+4,4,s*vão,dk/2-2,z*9);bx(4,58,3.2,s*vão,dk+27,z*8.2)}bx(4,4,20,s*vão,dk-3,0);bx(3.4,3.4,17,s*vão,dk+48,0);bx(12,5,26,s*vão,-1.5,0);const ext=L/2-vão;bx(ext+20,2.4,14,s*(vão+ext/2+8),dk,0);bx(128,2.4,14,s*(vão-64),dk,0);for(let k=0;k<4;k++)bx(2.4,dk+4,9,s*(vão+40+k*42),dk/2-2,0);
  for(let k=1;k<=9;k++)for(const e of[-1,1])for(const z of[-1,1]){const dx=e*k*13.2,yt=dk+30+k*2.6,LL=Math.hypot(dx,yt-dk);bx(LL,.22,.22,s*vão+dx/2,(dk+yt)/2,z*7.6,Math.atan2(dk-yt,dx))}bx(1.8,20,1.8,s*(vão-128),dk+10,0);bx(16,1.2,1.2,s*(vão-128),dk+18,0,s*.5)}
 const o=mu.junta(mu.raiz,l,mu.mConc,true);o.position.set(cx,y0,cz);o.rotation.y=h}
export function torres(mu){const M=mu.mapa,l=[],bx=(w,h,d,x,y,z,rx=0,rz=0)=>{const g=new T.BoxGeometry(w,h,d);g.rotateX(rx);g.rotateZ(rz);g.translate(x,y,z);l.push(g)};for(const a of[-1,1])for(const b of[-1,1])bx(.22,30,.22,a*2,14.5,b*2,-b*.09,a*.09);for(let k=0;k<7;k++){const y=2+k*3.9,w=6.3-k*.72;for(const s of[-1,1]){bx(w*1.12,.12,.12,0,y+1.6,s*w*.42,0,.7);bx(w*1.12,.12,.12,0,y+1.6,s*w*.42,0,-.7);bx(.12,.12,w,s*w*.42,y,0)}}bx(1.4,14,1.4,0,34,0);bx(.6,.8,20,0,31,0);bx(.6,.8,13,0,37,0);
 const g0=mu.junta(new T.Group(),l,mu.mFerro).geometry,ts=M.lug.torres,im=new T.InstancedMesh(g0,mu.mFerro,ts.length),m=new T.Matrix4();const at=new Map();const dir=new Map();for(const ln of M.lug.linhas)for(let i=0;i<ln.length;i++){const p=ln[Math.max(0,i-1)],q=ln[Math.min(ln.length-1,i+1)];dir.set(ln[i].join(),Math.atan2(-(q[1]-p[1]),q[0]-p[0]))}
 ts.forEach(t=>{t.h=M.H(t[0],t[1])});im.count=0;im.frustumCulled=false;mu.raiz.add(im);const fios=[];let ux=1e9,uz;
 mu.torres=(x,z)=>{if(Math.hypot(x-ux,z-uz)<250)return;ux=x;uz=z;let n=0;for(const t of ts)if(Math.hypot(t[0]-x,t[1]-z)<3200){m.makeRotationY(dir.get(t.join())||0);m.setPosition(t[0],t.h,t[1]);im.setMatrixAt(n++,m)}im.count=n;im.instanceMatrix.needsUpdate=true;for(const s of fios)s.visible=Math.hypot(s.userData.x-x,s.userData.z-z)<5200};
 const ped=new Map();for(const ln of M.lug.linhas)for(let i=0;i<ln.length-1;i++){const [ax,az]=ln[i],[bx_,bz]=ln[i+1],L=Math.hypot(bx_-ax,bz-az);if(L<40||L>900)continue;const kf=Math.floor(ax/3072)+','+Math.floor(az/3072),f=ped.get(kf)||ped.set(kf,[]).get(kf);const ya=M.H(ax,az)+30,yb=M.H(bx_,bz)+30,nx=-(bz-az)/L,nz=(bx_-ax)/L;for(const o of[-9.5,-4,4,9.5]){let u=null;for(let k=0;k<=8;k++){const t=k/8,v=[ax+(bx_-ax)*t+nx*o,ya+(yb-ya)*t-L*.028*4*t*(1-t),az+(bz-az)*t+nz*o];if(u)f.push(...u,...v);u=v}}}
 for(const [k,f] of ped){const [a,b]=k.split(',').map(Number),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(f,3));const s=new T.LineSegments(g,mu.mFio);s.userData={x:(a+.5)*3072,z:(b+.5)*3072};mu.raiz.add(s);fios.push(s)}}
