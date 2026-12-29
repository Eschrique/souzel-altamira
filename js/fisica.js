// Carro: corpo rígido com 4 suspensões, pneus com círculo de aderência, câmbio e motor
import * as T from './three.module.min.js';
import {lim,sm} from './mapa.js';
const V=T.Vector3,_a=new V(),_b=new V(),_c=new V(),_f=new V(),_t=new V(),_n=new V(),_up=new V(),_fr=new V(),_ld=new V(),_vc=new V(),_q=new T.Quaternion(),_iq=new T.Quaternion();
export const FICHA={
 caminhao:{m:7800,cv:'226 cv diesel',tor:820,rot:[600,2700],pico:1400,mar:[7.6,4.5,2.9,1.9,1.33,1],fin:4.1,max:115,trac:[0,1],cg:1.15,k:190000,c:22000,cx:3.4,mu:.86,terra:.06},
 moto:{m:225,cv:'15 cv',tor:15,rot:[1400,9500],pico:7000,mar:[2.8,1.75,1.3,1.05,.88],fin:9.6,max:125,trac:[0,1],cg:.42,k:11000,c:900,cx:.42,mu:1.02,terra:.04,ix:7},
 sedan:{m:1140,cv:'116 cv',tor:168,rot:[900,6400],pico:4000,mar:[3.73,2.05,1.39,1.03,.81],fin:4.0,max:190,trac:[1,0],cg:.50,k:27500,c:3050,cx:.62,mu:1.0,terra:.0},
 compacta:{m:1260,cv:'130 cv turbo',tor:200,rot:[850,6200],pico:2500,mar:[3.9,2.25,1.48,1.12,.84,.66],fin:3.9,max:180,trac:[1,0],cg:.57,k:33000,c:3700,cx:.84,mu:.98,terra:.06},
 suv7:{m:2180,cv:'204 cv diesel',tor:460,rot:[750,4200],pico:1900,mar:[3.6,2.09,1.49,1.0,.69,.58],fin:3.91,max:180,trac:[.42,.58],cg:.72,k:50000,c:5700,cx:1.02,mu:.98,terra:.14},
 van:{m:2350,cv:'140 cv diesel',tor:350,rot:[750,4000],pico:1700,mar:[4.2,2.3,1.45,1.0,.74,.61],fin:4.1,max:150,trac:[0,1],cg:.82,k:54000,c:6300,cx:1.35,mu:.94,terra:.02},
 hatch:{m:1080,cv:'116 cv',tor:165,rot:[900,6400],pico:4000,mar:[3.73,2.05,1.39,1.03,.81],fin:4.0,max:185,trac:[1,0],cg:.50,k:26000,c:2900,cx:.66,mu:1.0,terra:.0},
 suv:{m:1290,cv:'130 cv turbo',tor:205,rot:[850,6200],pico:2600,mar:[4.0,2.35,1.52,1.16,.86,.67],fin:3.75,max:190,trac:[1,0],cg:.58,k:31000,c:3400,cx:.78,mu:.99,terra:.05},
 pickup:{m:2050,cv:'204 cv diesel',tor:425,rot:[750,4200],pico:2000,mar:[3.6,2.09,1.49,1.0,.69,.58],fin:3.91,max:180,trac:[.45,.55],cg:.70,k:47000,c:5200,cx:1.05,mu:.97,terra:.14},
 seda:{m:1840,cv:'313 cv elétrico',tor:360,rot:[0,16000],pico:0,mar:[1],fin:9.8,max:210,trac:[0,1],cg:.44,k:44000,c:5000,cx:.52,mu:1.06,terra:-.05,ev:230000}};
const MU=[1,.70,.92,.56];
export class Carro{
 constructor(mapa,D,id){this.M=mapa;this.D=D;this.id=id;const F=this.F=FICHA[id];this.p=new V();this.q=new T.Quaternion();this.v=new V();this.w=new V();const L=D.x[1]-D.x[0];
  this.I=new V(F.m*(D.w**2+D.h**2)/12*1.15*(F.ix||1),F.m*(L*L+D.w**2)/12*1.05,F.m*(L*L+D.h**2)/12*1.15);
  this.r=[0,1,2,3].map(i=>({x:D.eixos[i<2?0:1],z:(i%2?1:-1)*D.bitola,comp:.12,ang:0,giro:0,desl:0,tipo:0,fz:0}));this.curso=.30;this.dir=0;this.marcha=1;this.rpm=900;this.ac=0;this.fr=0;this.mao=0;this.solo={};this.vel=0;this.troca=0;this.batida=0;this.km=0;this.tSolto=0;this.conserta();
  this.y0=F.cg;this.sag=F.m*9.81/4/F.k;}
 conserta(){this.dano={f:0,t:0,e:0,d:0,motor:0,rad:0,dir:0,roda:[0,0,0,0]};this.impactos=[];this.quebrado=false}
 poe(x,z,a){const g=this.M.chao(x,z,{});this.p.set(x,g.h+this.y0+.05,z);this.q.setFromAxisAngle(_up.set(0,1,0),a);const e=1.5,h=(X,Z)=>this.M.chao(X,Z,this.solo).h,n=new V(h(x-e,z)-h(x+e,z),2*e,h(x,z-e)-h(x,z+e)).normalize();this.q.premultiply(new T.Quaternion().setFromUnitVectors(new V(0,1,0),n));this.v.set(0,0,0);this.w.set(0,0,0);this.marcha=1;this.dir=0}
 passo(dt,c){ // c: ac, fr, dir(-1..1), mao
  const n=Math.min(10,Math.max(1,Math.ceil(dt*240))),h=dt/n;for(let i=0;i<n;i++)this.sub(h,c);}
 sub(h,c){const F=this.F,D=this.D,q=this.q,p=this.p,v=this.v,w=this.w;_up.set(0,1,0).applyQuaternion(q);_fr.set(1,0,0).applyQuaternion(q);_ld.set(0,0,1).applyQuaternion(q);
  const vl=v.dot(_fr);this.vel=vl;const vab=Math.abs(vl);
  // direção sensível à velocidade, com leve contraesterço
  const DN=this.dano;this.tSolto=c.mao?1.1:Math.max(0,this.tSolto-h);const solto=this.tSolto>0;const lat=v.dot(_ld),dv=Math.atan2(lat,Math.max(4,vab)),mx=.60/(1+vab*vab/(solto?1100:330))+.028;let alvo=c.dir*mx+(vab>5&&vl>0?dv*(solto?.22*(1-Math.abs(c.dir)):.55*(1-Math.abs(c.dir)*.4)):0)+DN.dir*(1+Math.sin(p.x+p.z)*.4);alvo=lim(alvo,-.62,.62);this.dir+=lim(alvo-this.dir,-h*(c.dir===0?3.6:2.5),h*(c.dir===0?3.6:2.5));
  // ré e freio
  let ac=c.ac,fr=c.fr;if(vl<1&&fr>.1&&ac<.1){if(this.marcha>0&&vab<1)this.marcha=-1}else if(ac>.1&&this.marcha<0&&vl>-1)this.marcha=1;if(this.marcha<0){const t=ac;ac=fr;fr=t}
  this.ac+=(ac-this.ac)*Math.min(1,h*9);this.fr+=(fr-this.fr)*Math.min(1,h*14);
  const mr=this.r[2],rR=D.r,nm=F.mar.length;let rel=this.marcha<0?-(F.ev?.35:F.mar[0]*.95):F.mar[this.marcha-1];let rpm=Math.abs(vl/rR*rel*F.fin)*9.549;
  if(!F.ev){this.troca=Math.max(0,this.troca-h);if(this.marcha>0&&this.troca<=0){const sobe=F.rot[1]*(.42+.52*this.ac),desce=F.rot[1]*(.21+.30*this.ac*this.ac);if(rpm>sobe&&this.marcha<nm){this.marcha++;this.troca=.24}else if(this.marcha>1&&rpm<desce&&rpm*F.mar[this.marcha-2]/F.mar[this.marcha-1]<F.rot[1]*.9){this.marcha--;this.troca=.20}}}
  const lento=F.ev?0:F.rot[0]*(1+this.ac*1.3);const rp=Math.max(rpm,lento);this.rpm+=(rp-this.rpm)*Math.min(1,h*12);
  let tq=0;if(F.ev){tq=Math.min(F.tor,F.ev/Math.max(1,rpm/9.549))}else{const u=rp/F.rot[1];tq=F.tor*(rp<F.pico?.62+.38*rp/F.pico:1-.32*Math.pow((rp-F.pico)/(F.rot[1]-F.pico),2));if(u>1)tq*=Math.max(0,1-(u-1)*12);if(this.troca>0)tq*=.25}
  let Td=tq*this.ac*rel*F.fin*.88;if(vab*3.6>(this.marcha<0?32:F.max))Td=0;
  // motor machucado: perde força, falha e, sem água no radiador, esquenta até parar
  if(DN.rad>0&&DN.motor<1)DN.motor=Math.min(1,DN.motor+DN.rad*h*(.004+.016*this.ac));if(DN.motor>=1)this.quebrado=true;
  if(this.quebrado){Td=0;this.rpm*=1-Math.min(1,h*4)}else if(DN.motor>.15)Td*=(1-.62*DN.motor)*(Math.sin(this.km*900+rp*.01)>1.5-DN.motor*1.3?.25:1);const Tm=this.ac<.05&&vab>1?-Math.sign(vl)*(F.ev?.10*F.m*rR*9:F.tor*.13*Math.abs(rel)*F.fin*.6):0; // freio motor
  const FF=_f.set(0,-F.m*9.81,0),TT=_t.set(0,0,0);const ar=.5*1.2*F.cx*v.length();FF.addScaledVector(v,-ar);this.noChao=0;this.derr=0;this.solta=0;
  for(let i=0;i<4;i++){const r=this.r[i];const P=_a.set(r.x,.28-this.y0+D.r+.0,r.z).applyQuaternion(q).add(p);const g=this.M.chao(P.x,P.z,this.solo);let gh=g.h;r.tipo=g.tipo;const uy=Math.max(.35,_up.y);
   const d=(P.y-gh)/uy; // distância do topo da mola ao chão
   const rep=.28+D.r+this.sag-(DN.roda[i]>1?D.r*.62:DN.roda[i]>.5?.05:0);let cp=rep-d;const ant=r.comp;if(cp<=0){r.comp=Math.max(cp,-.08);r.fz=0;r.desl=0;r.giro+=vl/D.r*h;continue}
   if(cp>this.curso)cp=this.curso+(cp-this.curso)*1;r.comp=cp;this.noChao++;
   const e=.35;_n.set(this.M.H(P.x-e,P.z)-this.M.H(P.x+e,P.z),2*e,this.M.H(P.x,P.z-e)-this.M.H(P.x,P.z+e));if(g.rota&&g.rota.vao>.2)_n.set(0,1,0);_n.normalize();
   const C=_b.copy(P).addScaledVector(_up,-d).sub(p);_vc.copy(w).cross(C).add(v);const vn=_vc.dot(_n);let N=F.k*cp-F.c*vn*(vn>0?1.15:.8);if(cp>this.curso-.06)N+=F.k*5*(cp-this.curso+.06);
   // barra estabilizadora
   const par=this.r[i^1];N+=(cp-par.comp)*F.k*.35;if(N<0)N=0;N=Math.min(N,F.m*9.81*2.6);r.fz=N;
   const an=i<2?this.dir:0,ca=Math.cos(an),sa=Math.sin(an);_c.copy(_fr).multiplyScalar(ca).addScaledVector(_ld,sa);_c.addScaledVector(_n,-_c.dot(_n)).normalize();const S=_n.clone().cross(_c).negate();
   const fl=_vc.dot(_c),fs=_vc.dot(S),avl=Math.abs(fl);const rd=DN.roda[i];let mu=MU[g.tipo]*F.mu*(g.tipo===1||g.tipo===3?1+F.terra:1)*(rd>.5?.72:1)*(solto&&i>1&&!c.mao?.8:1);const cap=mu*N,ms=F.m/4;
   let fx=(Td+Tm)*F.trac[i<2?0:1]/2/D.r;let trav=false;
   const fb=this.fr*(i<2?.62:.38)*F.m*9.81*1.12/2;let brk=fb;if(c.mao&&i>1){brk=Math.max(brk,cap*1.25);trav=true}
   if(brk>0){const m=Math.min(brk,avl*ms/h*.6);fx-=Math.sign(fl)*m}
   fx-=Math.sign(fl)*Math.min(avl*ms/h*.2,N*((g.tipo===0?.012:g.tipo===1?.024:g.tipo===2?.016:.055)+(rd>1?.30:rd>.5?.07:0)));
   // força lateral
   const al=Math.atan2(fs,avl+1.2);let fy=-cap*Math.sin(1.42*Math.atan(9.2*al));const lm=Math.abs(fs)*ms/h*.45;fy=lim(fy,-lm,lm);
   let desl=0;if(trav&&avl+Math.abs(fs)>1){const vt=Math.hypot(fl,fs);const k=cap*(vab>3||Math.abs(fs)>2?.46:.8);fx=-k*fl/vt;fy=-k*fs/vt;desl=1}
   else{const mxx=cap*.97;if(Math.abs(fx)>mxx){desl=lim((Math.abs(fx)/mxx-1)*1.4,0,1);fx=Math.sign(fx)*mxx*(1-.10*desl)}const res=Math.sqrt(Math.max(.04*cap*cap,cap*cap-fx*fx*.92));if(Math.abs(fy)>res)fy=Math.sign(fy)*res;desl=Math.max(desl,sm(Math.abs(al),.11,.34)*sm(avl+Math.abs(fs),3,8))}
   r.desl+=(desl-r.desl)*Math.min(1,h*14);if(g.tipo===0||g.tipo===2)this.derr=Math.max(this.derr,r.desl);else this.solta=Math.max(this.solta,r.desl);
   r.giro+=(trav?0:(fl+(fx>0&&desl>0&&this.ac>.3?desl*7*Math.sign(Td):0))/D.r)*h;
   _a.copy(_n).multiplyScalar(N).addScaledVector(_c,fx).addScaledVector(S,fy);FF.add(_a);
   // aplica um pouco acima do solo para não capotar à toa
   C.addScaledVector(_up,.62*(this.y0-.05)*.55);TT.add(C.cross(_a));}
  // freio de mão puxado com o volante virado: o corpo ajuda o giro até o carro apontar para trás
  const vt_=v.length();if(c.mao&&vt_>4&&this.noChao>2&&vl>-.85*vt_)TT.addScaledVector(_up,-c.dir*this.I.y*1.5);
  // moto: quem pilota mantém em pé; a inclinação na curva é só visual
  if(F.ix&&this.noChao&&Math.abs(_ld.y)<.75)TT.addScaledVector(_fr,this.I.x*(_ld.y*55-w.dot(_fr)*11));
  // estabilidade
  if(this.noChao>2&&!solto&&vab>6){const des=vl*Math.tan(-this.dir)/(D.eixos[0]-D.eixos[1])/(1+vab*vab*.0021);const lmt=8.8*MU[this.r[0].tipo]/vab,yr=w.dot(_up);TT.addScaledVector(_up,(lim(des,-lmt,lmt)-yr)*this.I.y*1.3)}
  TT.addScaledVector(w,-F.m*.12);
  // batidas
  this.colide(h);
  v.addScaledVector(FF,h/F.m);_iq.copy(q).invert();const tl=TT.applyQuaternion(_iq),wl=_a.copy(w).applyQuaternion(_iq);wl.x+=tl.x/this.I.x*h;wl.y+=tl.y/this.I.y*h;wl.z+=tl.z/this.I.z*h;const lw=wl.length();if(lw>7)wl.multiplyScalar(7/lw);w.copy(wl.applyQuaternion(q));
  if(this.noChao>2&&c.ac<.05&&v.lengthSq()<.12&&(this.fr>.05||c.mao||vab<.15)){v.x=v.z=0;v.y*=1-Math.min(1,h*14);w.multiplyScalar(1-Math.min(1,h*8))}
  p.addScaledVector(v,h);_q.set(w.x*h/2,w.y*h/2,w.z*h/2,0).multiply(q);q.set(q.x+_q.x,q.y+_q.y,q.z+_q.z,q.w+_q.w).normalize();this.km+=vab*h/1000;
  // carroceria não atravessa o chão
  const gm=this.M.H(p.x,p.z)+.12;if(_up.y<.5||p.y<gm){const lim_=this.M.H(p.x,p.z)+(_up.y<.5?.55*D.w*.8:.12);if(p.y<lim_){p.y=lim_;if(v.y<0)v.y*=-.12;v.multiplyScalar(1-Math.min(1,h*2.2));w.multiplyScalar(1-Math.min(1,h*2.5))}}}
 colide(h){const D=this.D,Q=this.solidos;if(!Q)return;const L=(D.x[1]-D.x[0])/2,rc=D.w/2+.02;for(const ox of[L-rc,0,-L+rc]){_a.set(ox+(D.x[1]+D.x[0])/2,0,0).applyQuaternion(this.q);const cx=this.p.x+_a.x,cz=this.p.z+_a.z,cy=this.p.y;for(const s of Q){if(cy-.5>s.y1||cy+.9<s.y0)continue;let nx,nz,pen;const dx=cx-s.x,dz=cz-s.z;
    if(s.w===undefined){const d=Math.hypot(dx,dz),R=rc+s.r;if(d>=R)continue;nx=dx/(d||1);nz=dz/(d||1);pen=R-d}
    else{const c=Math.cos(s.a),n=Math.sin(s.a);if(Math.abs(dx)+Math.abs(dz)>(s.w+s.d+rc)*1.6)continue;const u=dx*c+dz*n,v=-dx*n+dz*c,qu=lim(u,-s.w,s.w),qv=lim(v,-s.d,s.d);let du=u-qu,dv=v-qv,d=Math.hypot(du,dv);if(d>=rc)continue;if(d<1e-4){const a=s.w-Math.abs(u),b=s.d-Math.abs(v);if(a<b){du=Math.sign(u);dv=0;pen=a+rc}else{du=0;dv=Math.sign(v);pen=b+rc}}else{du/=d;dv/=d;pen=rc-d}nx=du*c-dv*n;nz=du*n+dv*c}
    // impulso no ponto de contato, com quique menor quanto mais forte a pancada; o outro carro também recebe
    const B=s.corpo,rx=-nx*rc+_a.x,rz=-nz*rc+_a.z,ry=lim(.52-this.y0,-.3,.1),bx=cx-nx*rc,bz=cz-nz*rc,ox=B?bx-s.x:0,oz=B?bz-s.z:0,ow=B?s.w_||0:0;
    const vx=this.v.x+this.w.y*rz-(s.vx||0)-ow*oz,vz=this.v.z-this.w.y*rx-(s.vz||0)+ow*ox,vn=vx*nx+vz*nz,pa=B?B.m/(B.m+this.F.m):1;this.p.x+=nx*pen*pa;this.p.z+=nz*pen*pa;
    if(vn<0){const cr=rz*nx-rx*nz,co=oz*nx-ox*nz,im=-(1.03+.26*Math.exp(vn/5))*vn/(1/this.F.m+cr*cr/this.I.y+(B?1/B.m+co*co/B.I:0)),tx=-nz,tz=nx,vt=vx*tx+vz*tz,jt=lim(-vt*this.F.m*.35*pa,-im*.42,im*.42),jx=nx*im+tx*jt,jz=nz*im+tz*jt;
     this.v.x+=jx/this.F.m;this.v.z+=jz/this.F.m;_b.set(ry*jz,rz*jx-rx*jz,-ry*jx).applyQuaternion(_iq.copy(this.q).invert());_b.set(_b.x/this.I.x,_b.y/this.I.y,_b.z/this.I.z).applyQuaternion(this.q);this.w.add(_b);
     const dv=im/this.F.m;this.batida=Math.max(this.batida,dv);this.fere(dv,_b.set(bx-this.p.x,0,bz-this.p.z).applyQuaternion(_iq),_c.set(nx,0,nz).applyQuaternion(_iq));if(s.bateu)s.bateu(-vn,bx,bz,-jx,-jz)}}}}
 // estrago conforme o ponto e a força: l é o contato e n a direção para dentro, no espaço do carro
 fere(dv,l,n){const e=dv-1.4;if(e<=0)return;const D=this.D,DN=this.dano,L=(D.x[1]-D.x[0])/2;this.impactos.push({dv,x:l.x,z:l.z,nx:n.x,nz:n.z});if(this.impactos.length>6)this.impactos.shift();
  if(l.x>L*.55){DN.f+=e*.07;DN.motor+=Math.max(0,dv-5.5)*.05;if(dv>6)DN.rad=Math.min(1,DN.rad+(dv-6)*.10+.12)}else if(l.x<-L*.55)DN.t+=e*.07;if(l.z>D.w*.3)DN.d+=e*.06;if(l.z<-D.w*.3)DN.e+=e*.06;
  for(let i=0;i<4;i++){const r=this.r[i],q=Math.hypot(l.x-r.x,l.z-r.z);if(q<.95&&dv>4.5){DN.roda[i]+=(dv-4.5)*.10*(1.25-q);if(i<2)DN.dir=lim(DN.dir+Math.sign(r.z)*(dv-4.5)*.006,-.09,.09)}}}
}
