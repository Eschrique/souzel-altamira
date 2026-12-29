// Batidas: amassa a malha do carro no ponto do impacto, solta cacos e rodas, risca o asfalto
import * as T from './three.module.min.js';
import {mat,fosco} from './ceu.js';
import {lim,sm} from './mapa.js';
const V=T.Vector3,_v=new V(),_n=new V(),_a=new V(),_b=new V(),_m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_s=new V(),_c=new T.Color(),_o={};
const ale=(x,y,z)=>{const s=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453;return s-Math.floor(s)};
// quanto cada ponto do carro cede: g = {x,z,nx,nz,dv,fino}; devolve o peso 0..1 e põe o deslocamento em _v
function cede(x,y,z,g,p,R){const yc=.55,dx=x-g.x,dy=(y-yc)*.62,dz=z-g.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>=R)return 0;const f=Math.pow(1-d/R,1.15),r=.62+.55*ale(Math.round(x*5),Math.round(y*6),Math.round(z*5))+.18*Math.sin(x*19+z*13+y*17);
 _v.set(g.nx*p*f*r,p*f*(y>.72?.42:-.10)*(.4+.6*Math.sin(x*4.2+z*2.6)**2),g.nz*p*f*r);return f}
// amassa um grupo inteiro (carro do jogador ou do trânsito); as malhas compartilhadas viram cópias próprias
export function amassa(gr,g,D){const p=lim((g.dv-1.2)*.030,0,.60),R=(g.fino?.42:.62)+p*(g.fino?1.5:2.5);if(p<.01)return;const eix=D.eixos||[D.x[1]*.6,D.x[0]*.6];
 for(const m of gr.children){if(!m.isMesh||m.userData.fixo)continue;if(!m.userData.pos0)m.userData.pos0=m.position.clone(),m.userData.rot0=m.quaternion.clone();
  if(m.geometry.attributes.position.count<200){ // peça pequena: acompanha a lataria ou cai
   const w=cede(m.position.x,m.position.y,m.position.z,g,p,R);if(w){if(p*w>.17)m.visible=false;else{m.position.add(_v);m.rotateX((w-.4)*p*2);m.rotateZ((ale(w,p,3)-.5)*p*4)}}continue}
  let G=m.geometry;if(!m.userData.orig){m.userData.orig=G;G=m.geometry=G.clone();const n=G.attributes.position.count;G.setAttribute('aD',new T.BufferAttribute(new Float32Array(n),1));G.attributes.normal=new T.BufferAttribute(Float32Array.from({length:n*3},(_,i)=>i%3===0?m.userData.orig.attributes.normal.getX(i/3):i%3===1?m.userData.orig.attributes.normal.getY((i-1)/3):m.userData.orig.attributes.normal.getZ((i-2)/3)),3)}
  const P=G.attributes.position.array,O=m.userData.orig.attributes.position.array,A=G.attributes.aD.array,N=G.attributes.normal.array,n=A.length,mx=new Uint8Array(n);let viu=false;
  for(let i=0;i<n;i++){const j=i*3,x=P[j],y=P[j+1],z=P[j+2],f=cede(x,y,z,g,p,R);if(!f)continue;
   // a cabine é mais dura que frente e traseira
   const cab=(1-sm(Math.abs(x),Math.abs(eix[0])*.45,Math.abs(eix[0])*.9)),mxd=.62-.36*cab;let X=x+_v.x*(1-.45*cab),Y=y+_v.y*(1-.5*cab),Z=z+_v.z*(1-.35*cab);const a=X-O[j],b=Y-O[j+1],c=Z-O[j+2],l=Math.sqrt(a*a+b*b+c*c),k=l>mxd?mxd/l:1;
   P[j]=O[j]+a*k;P[j+1]=O[j+1]+b*k;P[j+2]=O[j+2]+c*k;A[i]=Math.min(1,A[i]+f*p*2.6);mx[i]=1;viu=true}
  if(!viu)continue;
  // refaz a normal só do que mexeu
  const I=G.index.array,S=new Float32Array(n*3);for(let k=0;k<I.length;k+=3){const a=I[k],b=I[k+1],c=I[k+2];if(!(mx[a]|mx[b]|mx[c]))continue;const ax=P[a*3],ay=P[a*3+1],az=P[a*3+2],ux=P[b*3]-ax,uy=P[b*3+1]-ay,uz=P[b*3+2]-az,wx=P[c*3]-ax,wy=P[c*3+1]-ay,wz=P[c*3+2]-az,nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;for(const e of[a,b,c]){S[e*3]+=nx;S[e*3+1]+=ny;S[e*3+2]+=nz}}
  for(let i=0;i<n;i++)if(mx[i]){const j=i*3,l=Math.hypot(S[j],S[j+1],S[j+2]);if(l>1e-9){const s=(S[j]*N[j]+S[j+1]*N[j+1]+S[j+2]*N[j+2])<0?-1:1;N[j]=S[j]/l*s;N[j+1]=S[j+1]/l*s;N[j+2]=S[j+2]/l*s}}
  G.attributes.position.needsUpdate=G.attributes.normal.needsUpdate=G.attributes.aD.needsUpdate=true}}
export function conserta(gr){for(const m of gr.children){if(!m.isMesh)continue;if(m.userData.orig){m.geometry.dispose();m.geometry=m.userData.orig;m.userData.orig=null}if(m.userData.pos0){m.position.copy(m.userData.pos0);m.quaternion.copy(m.userData.rot0);m.visible=m.name!=='den'&&m.name!=='coluna'}}gr.userData.rodas?.forEach(r=>{r.visible=true;r.rotation.x=0})}
// cacos, peças soltas e marcas de pneu
export class Cacos{
 constructor(mu,n=70){this.mu=mu;this.n=n;this.k=0;const g=new T.BoxGeometry(1,1,1,2,1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x*(1-.35*ale(y>0?1:2,z>0?1:2,3)),y+(x*x*.9),z*(1-.5*ale(x>0?1:2,y>0?4:2,5)))}g.computeVertexNormals();
  this.m=new T.InstancedMesh(g,mat(fosco({color:0xffffff,roughness:.5}),null,'caco'),n);this.m.frustumCulled=false;this.m.castShadow=n>40;this.v=Array.from({length:n},()=>({t:99}));for(let i=0;i<n;i++){this.m.setMatrixAt(i,_m.makeScale(0,0,0));this.m.setColorAt(i,_c.set(0))}mu.raiz.add(this.m);this.gr=[];
  // marcas de pneu: fita que se recicla
  const Q=this.Q=n*8;this.mp=new Float32Array(Q*12);this.ma=new Float32Array(Q*4);const id=[];for(let i=0;i<Q;i++)id.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2);const h=new T.BufferGeometry();h.setAttribute('position',new T.BufferAttribute(this.mp,3));h.setAttribute('aM',new T.BufferAttribute(this.ma,1));h.setIndex(id);
  this.mm=new T.Mesh(h,mat(new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-10,vertexShader:'attribute float aM;varying float a;void main(){a=aM;vec4 p=modelViewMatrix*vec4(position,1.);a*=1.-smoothstep(60.,140.,length(p.xyz));gl_Position=projectionMatrix*p;}',fragmentShader:'varying float a;void main(){if(a<.01)discard;gl_FragColor=vec4(.012,.011,.010,a);}'}),null,'marca'));this.mm.frustumCulled=false;this.mm.renderOrder=3;mu.raiz.add(this.mm);this.q=0;this.ul=[]}
 // espalha cacos no ponto (mundo); cor da lataria
 estoura(x,y,z,vx,vy,vz,dv,cor){const q=Math.min(26,Math.round(dv*1.7));for(let i=0;i<q;i++){const p=this.v[this.k=(this.k+1)%this.n],r=Math.random,t=r();p.t=0;p.p=[x+(r()-.5)*.8,y+r()*.4,z+(r()-.5)*.8];p.v=[vx*(.3+r()*.6)+(r()-.5)*dv*.6,1+r()*Math.min(5,dv*.32),vz*(.3+r()*.6)+(r()-.5)*dv*.6];p.r=[r()*6,r()*6,r()*6];p.w=[(r()-.5)*22,(r()-.5)*22,(r()-.5)*22];p.ok=false;
   if(i===0&&dv>7)p.s=[.10,.16,1.25],_c.set(cor);else if(t<.34)p.s=[.05+r()*.12,.012,.05+r()*.10],_c.set(0xb9cdd2);else if(t<.62)p.s=[.10+r()*.24,.02,.06+r()*.12],_c.set(0x101113);else if(t<.72)p.s=[.10,.02,.07],_c.set(0x8a0d0a);else p.s=[.09+r()*.22,.015,.07+r()*.14],_c.set(cor);this.m.setColorAt(this.k,_c);this.m.instanceColor.needsUpdate=true}}
 // uma roda inteira que se solta e sai rolando
 solta(o,x,y,z,vx,vy,vz){const g=new T.Group();g.add(o.clone());g.position.set(x,y,z);this.mu.raiz.add(g);this.gr.push({g,v:[vx,vy,vz],t:0,a:Math.atan2(-vz,vx),tomba:0});if(this.gr.length>4)this.mu.raiz.remove(this.gr.shift().g)}
 marca(i,x,y,z,px,pz,f){const u=this.ul[i];if(f<.02){this.ul[i]=null;return}const l=[x-px*.10,y,z-pz*.10,x+px*.10,y,z+pz*.10];if(u&&Math.hypot(x-u.x,z-u.z)<.22)return;if(u&&Math.hypot(x-u.x,z-u.z)<3){const k=this.q=(this.q+1)%this.Q;this.mp.set([...u.l,...l],k*12);this.ma.set([u.f,u.f,f,f],k*4);const g=this.mm.geometry;for(const [a,t] of[[g.attributes.position,12],[g.attributes.aM,4]]){a.addUpdateRange(k*t,t);a.needsUpdate=true}}this.ul[i]={x,z,l,f}}
 atualiza(dt,jog){const M=this.mu.mapa,g=this.mm.geometry;for(const a of[g.attributes.position,g.attributes.aM])a.clearUpdateRanges();
  // pneu escorregando no asfalto deixa borracha; na terra o rastro já é poeira
  _a.set(0,0,1).applyQuaternion(jog.q);jog.r.forEach((r,i)=>{const f=r.fz>0&&(r.tipo===0||r.tipo===2)?sm(r.desl,.32,.9)*.62*sm(jog.v.length(),1,4):0;_v.set(r.x,-jog.y0,r.z).applyQuaternion(jog.q).add(jog.p);this.marca(i,_v.x,f?M.chao(_v.x,_v.z,_o).h+.015:0,_v.z,_a.x,_a.z,f)});
  let mex=false;for(let i=0;i<this.n;i++){const p=this.v[i];if(p.t>60)continue;p.t+=dt;if(p.ok&&p.t<55)continue;mex=true;if(!p.ok){p.v[1]-=9.8*dt;for(let a=0;a<3;a++){p.p[a]+=p.v[a]*dt;p.r[a]+=p.w[a]*dt}const h=M.chao(p.p[0],p.p[2],_o).h+.03;if(p.p[1]<h){p.p[1]=h;p.v[1]*=-.32;p.v[0]*=.62;p.v[2]*=.62;for(let a=0;a<3;a++)p.w[a]*=.5;if(Math.hypot(...p.v)<.5){p.ok=true;p.r[0]=0;p.r[2]=(i%3-1)*.15}}}
   const e=p.t>55?Math.max(0,1-(p.t-55)/4):1;_m.compose(_v.set(...p.p),_q.setFromEuler(_e.set(...p.r)),_s.set(...p.s).multiplyScalar(e||1e-4));this.m.setMatrixAt(i,_m)}
  if(mex)this.m.instanceMatrix.needsUpdate=true;
  for(const o of this.gr){o.t+=dt;const v=Math.hypot(o.v[0],o.v[2]),k=Math.exp(-dt*.35);o.v[0]*=k;o.v[2]*=k;o.v[1]-=9.8*dt;const p=o.g.position;p.x+=o.v[0]*dt;p.y+=o.v[1]*dt;p.z+=o.v[2]*dt;if(v<1.6)o.tomba=Math.min(1.5,o.tomba+dt*3);const h=M.chao(p.x,p.z,_o).h+.34*Math.cos(o.tomba)+.1*Math.sin(o.tomba);if(p.y<h){p.y=h;o.v[1]=Math.abs(o.v[1])*.45}o.g.rotation.set(o.tomba,o.a,0,'YXZ');o.g.children[0].rotation.z-=v*dt/.34}}
}
