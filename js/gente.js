// Pedestres: uma malha só, desenhada muitas vezes, com o passo calculado na placa de vídeo
import * as T from './three.module.min.js';
import {mat,fosco,U} from './ceu.js';
import {lim,rnd} from './mapa.js';
const PELE=[0x5a3520,0x7a4c30,0x9a6a48,0xb98a66,0x6a4028],CAM=[0xd9d4c6,0x9c2a26,0x2c5a94,0x1f1f22,0x3c7a4e,0xd9a528,0x7c4a86,0xc9622e,0x6f8fa8,0xe7e7e4],CAL=[0x26324c,0x1c1c1f,0x55504a,0x3a4f70,0x8a7a5c,0x4a2f2a],CAB=[0x0c0806,0x140d09,0x2a1a10,0x5b564f];
function corpo(){const P=[],N=[],A=[],I=[];const e=(g,x,y,z,rz,parte,cor)=>{g.rotateZ(rz||0);g.translate(x,y,z);const o=P.length/3,p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));A.push(parte,cor)}for(const i of g.index.array)I.push(i+o)};
 const E=(a,b,c,s=10,t=8)=>{const g=new T.SphereGeometry(1,s,t);g.scale(a,b,c);return g},C=(r1,r2,h,s=8)=>new T.CylinderGeometry(r1,r2,h,s,1);
 // cor: 0 pele, 1 camisa, 2 calça, 3 cabelo, 4 sapato
 {const g=new T.CylinderGeometry(.155,.125,.50,12,4),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*.66);g.computeVertexNormals();e(g,0,1.18,0,0,0,1)}e(E(.10,.075,.165),0,1.41,0,0,0,1);e(E(.105,.10,.135),0,.93,0,0,0,2);
 e(C(.045,.05,.10),.0,1.49,0,0,0,0);e(E(.098,.125,.080,12,10),.012,1.62,0,0,0,0);e(E(.106,.098,.088,12,8),-.012,1.668,0,0,0,3);e(E(.055,.17,.082,8,6),-.075,1.53,0,0,5,3);e(E(.018,.02,.015,6,4),.108,1.60,0,0,0,0);
 for(const s of[-1,1]){const pr=s>0?1:2,br=s>0?3:4;e(C(.078,.058,.44,9),0,.70,s*.078,0,pr,2);e(C(.055,.040,.44,8),0,.29,s*.078,0,pr+10,2);e(E(.115,.040,.045,8,6),.045,.045,s*.078,0,pr+10,4);e(E(.058,.060,.055,8,6),0,1.40,s*.165,0,br,1);e(C(.050,.040,.28,8),0,1.26,s*.18,0,br,1);e(C(.036,.028,.27,8),.0,1.00,s*.192,0,br,0);e(E(.030,.045,.022,6,5),0,.85,s*.192,0,br,0)}
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('aA',new T.Float32BufferAttribute(A,2));g.setIndex(I);return g}
export class Gente{
 constructor(mu,n){this.M=mu.mapa;this.n=n;const g=corpo(),mt=mat(fosco({color:0xffffff,roughness:.85}),sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
 attribute vec2 aA;attribute vec4 iF;attribute vec3 i0,i1,i2,i3;varying vec3 vCor;
 vec3 gira(vec3 p,float y,float a){float c=cos(a),s=sin(a);p.y-=y;p=vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);p.y+=y;return p;}`).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
 float pt=aA.x,ca=step(9.,pt);float q=pt-10.*ca;float si=q<1.5?1.:-1.;if(q>2.5)si=q<3.5?-1.:1.;float am=iF.y,ph=sin(iF.x)*si;bool perna=q>.5&&q<2.5,braco=q>2.5&&q<4.5;float ang=perna?ph*.50*am:braco?ph*.55*am+iF.w:0.;float joe=perna&&ca>.5?-max(0.,sin(iF.x*1.+(si>0.?-1.1:2.04)))*.95*am:0.;
 if(ang!=0.||joe!=0.)objectNormal=gira(gira(objectNormal,0.,joe),0.,ang);`).replace('#include <begin_vertex>',`#include <begin_vertex>
 if(q>4.5&&iF.z<.5)transformed=mix(transformed,vec3(-.05,1.62,0.),.9);if(perna)transformed=gira(gira(transformed,.50,joe),.92,ang);else if(braco)transformed=gira(transformed,1.38,ang);transformed.y+=abs(cos(iF.x))*.035*am;
 vCor=aA.y<.5?i0:aA.y<1.5?i1:aA.y<2.5?i2:aA.y<3.5?i3:vec3(.03);`);sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCor;').replace('#include <color_fragment>','diffuseColor.rgb=vCor;')},'gente');
  this.F=new T.InstancedBufferAttribute(new Float32Array(n*4),4);this.F.usage=T.DynamicDrawUsage;g.setAttribute('iF',this.F);this.K=[0,1,2,3].map(k=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*3),3);g.setAttribute('i'+k,a);return a});
  this.m=new T.InstancedMesh(g,mt,n);this.m.frustumCulled=false;this.m.castShadow=true;mu.raiz.add(this.m);this.p=Array.from({length:n},(_,i)=>({i,vivo:false,f:0}));this.novo=true;this.t=0}
 veste(p){const c=new T.Color(),r=Math.random,l=[PELE[r()*5|0],CAM[r()*10|0],CAL[r()*6|0],CAB[r()*4|0]];l.forEach((v,k)=>{c.set(v);this.K[k].setXYZ(p.i,c.r,c.g,c.b);this.K[k].needsUpdate=true});p.lon=r()<.48?1:0;p.es=.90+r()*.16-(p.lon?.03:0)}
 lugar(p){const s=p.s,d=lim(p.d,0,s.L);let i=0;while(i<s.c.length-2&&s.c[i+1]<d)i++;const L=s.c[i+1]-s.c[i]||1,t=(d-s.c[i])/L,ex=(s.x[i+1]-s.x[i])/L,ez=(s.z[i+1]-s.z[i])/L;return[s.x[i]+ex*(d-s.c[i])-ez*p.o,s.z[i]+ez*(d-s.c[i])+ex*p.o,ex,ez]}
 nasce(p,px,pz){for(let k=0;k<8;k++){const a=Math.random()*6.28,d=this.novo?8+Math.random()*130:70+Math.random()*75,x=px+Math.cos(a)*d,z=pz+Math.sin(a)*d,r=this.M.rua(x,z,30);if(!r||r.s.urb<.35||r.s.k>4||r.s.k===0||r.s.L<18)continue;const s=r.s;p.s=s;p.d=s.c[r.i]+r.L*r.t;p.lado=Math.random()<.5?1:-1;p.fo=s.w/2+(s.s===1?.7:.95)+Math.random()*.75;p.o=p.lado*p.fo;p.dir=Math.random()<.5?1:-1;p.vm=1.05+Math.random()*.5;p.est=Math.random()<.24?'para':'anda';p.te=4+Math.random()*14;const q=this.lugar(p);if(Math.hypot(q[0]-px,q[1]-pz)<(this.novo?5:55)||this.M.naRota(q[0],q[1])?.d<5)continue;p.x=q[0];p.z=q[1];p.h=Math.random()*6.28;p.vivo=true;p.cai=0;p.am=0;p.f=Math.random()*6;this.veste(p);return}p.vivo=false}
 // carros: lista de {x,z,vx,vz}; o do jogador é o primeiro
 atualiza(dt,px,pz,car,noite,sem,t){const M=this.M,lm=this.n*(noite>.5?.4:1);let k=0;this.t+=dt;for(const p of this.p){if(!p.vivo){if(p.i<lm&&(this.novo||Math.random()<dt*2))this.nasce(p,px,pz);if(!p.vivo)continue}
   if(Math.abs(p.x-px)+Math.abs(p.z-pz)>230){p.vivo=false;continue}
   if(dt>0){let v=0,alvo=p.h;p.te-=dt;
    if(p.cai>0){p.cai-=dt;p.x+=p.kx*dt;p.z+=p.kz*dt;p.kx*=1-Math.min(1,dt*2.5);p.kz*=1-Math.min(1,dt*2.5);if(p.cai<=0){p.est='volta';p.te=20;p.solto=true}}
    else{ // corre se um carro vem para cima
     for(const c of car){const dx=p.x-c.x,dz=p.z-c.z,vv=Math.hypot(c.vx,c.vz),d=Math.hypot(dx,dz);if(d>26)continue;if(vv>2.2){const ux=c.vx/vv,uz=c.vz/vv,u=dx*ux+dz*uz,l=-dx*uz+dz*ux;if(u>-1&&u<vv*1.5+3&&Math.abs(l)<1.75&&p.est!=='foge'){p.est='foge';p.te=.9+Math.random()*.5;const s=l>=0?1:-1;p.fx=-uz*s;p.fz=ux*s;p.solto=true}}
      const co=Math.cos(c.h),si=Math.sin(c.h),a=dx*co-dz*si,b=dx*si+dz*co;if(Math.abs(a)<c.L/2+.22&&Math.abs(b)<c.w/2+.22){const s=b>=0?1:-1;p.x+=si*s*.06;p.z+=co*s*.06;if(vv>3){p.cai=4.5;p.kx=c.vx*.55;p.kz=c.vz*.55;p.h=Math.atan2(-c.vz,c.vx);p.solto=true}}}
     if(p.est==='foge'){v=4.2;p.x+=p.fx*v*dt;p.z+=p.fz*v*dt;alvo=Math.atan2(-p.fz,p.fx);if(p.te<0){p.est='volta'}}
     else if(p.est==='para'){if(p.te<0){p.est='anda';p.te=20+Math.random()*30}else alvo=p.h}
     else{let tx,tz;if(p.est==='cruza'){v=p.vm*1.15;p.o+=p.para*v*dt;if(p.o*p.para>p.fo){p.lado=p.para;p.o=p.lado*p.fo;p.est='anda';p.te=15}}
      else{v=p.vm;p.d+=p.dir*v*dt;p.o+=(p.lado*p.fo-p.o)*Math.min(1,dt*2);if(p.d<1||p.d>p.s.L-1){p.d=lim(p.d,1,p.s.L-1);p.dir*=-1}
       if(p.te<0){p.te=8+Math.random()*25;if(Math.random()<.3)p.est='para',p.te=3+Math.random()*9}
       // atravessa na faixa, ou onde não vem carro
       if(Math.random()<dt*.16){const l=M.FX.get(Math.floor(p.x/256)*100003+Math.floor(p.z/256)),na=l&&l.some(f=>Math.hypot(f.x-p.x,f.z-p.z)<f.w/2+3);if((na||Math.random()<.12)&&!car.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<(na?9:26)&&Math.hypot(c.vx,c.vz)>1)){p.est='cruza';p.para=-p.lado}}}
      const q=this.lugar(p);tx=q[0];tz=q[1];const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(p.solto){v=1.5;if(d<.4)p.solto=false;if(p.est==='volta'&&d<.5)p.est='anda';else if(d>25){p.vivo=false;continue}p.x+=dx/(d||1)*Math.min(d,v*dt*1.4);p.z+=dz/(d||1)*Math.min(d,v*dt*1.4)}else{p.x=tx;p.z=tz}if(d>1e-4)alvo=Math.atan2(-dz,dx)}}
    let dh=alvo-p.h;dh=Math.atan2(Math.sin(dh),Math.cos(dh));p.h+=dh*Math.min(1,dt*7);p.am+=((v>.1?lim(v/1.3,.6,1.7):0)-p.am)*Math.min(1,dt*7);p.f+=dt*(v>3?11.5:v*5.4)}
   const o=M.chao(p.x,p.z,_o),cai=p.cai>0?Math.min(1,(4.5-p.cai)*4)*Math.min(1,p.cai*1.4):0;_e.set(0,p.h,-cai*1.5,'YXZ');_m.compose(_v.set(p.x,o.h+cai*.12,p.z),_q.setFromEuler(_e),_s.set(p.es,p.es,p.es));this.m.setMatrixAt(k,_m);this.F.setXYZW(k,p.f,p.cai>0?.3:p.am,p.lon,p.est==='para'&&p.i%4===0?1.25:0);
   if(k!==p.i){for(const a of this.K)for(let c=0;c<3;c++)[a.array[k*3+c],a.array[p.i*3+c]]=[a.array[p.i*3+c],a.array[k*3+c]];const j=this.p.findIndex(q=>q.i===k);if(j>=0)this.p[j].i=p.i;p.i=k;for(const a of this.K)a.needsUpdate=true}k++}
  this.novo=false;this.m.count=k;this.m.visible=k>0;this.m.instanceMatrix.needsUpdate=this.F.needsUpdate=true}}
const _o={},_e=new T.Euler(),_m=new T.Matrix4(),_q=new T.Quaternion(),_v=new T.Vector3(),_s=new T.Vector3();
