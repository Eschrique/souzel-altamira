// Semáforos nos cruzamentos reais: poste, braço sobre a pista e luzes que trocam
import * as T from './three.module.min.js';
import {mat,fosco} from './ceu.js';
const LIG=[0x18ff6a,0xffb000,0xff2010],APG=[0x04180b,0x1c1200,0x200503],_c=new T.Color(),_m=new T.Matrix4();
export class Semaforos{
 constructor(mu){const M=this.M=mu.mapa;this.g=new T.Group();mu.raiz.add(this.g);const n=M.SEM.reduce((a,c)=>a+c.b.length,0);const G=new T.CircleGeometry(.10,14);this.m=new T.InstancedMesh(G,mat(new T.MeshBasicMaterial({color:0xffffff}),null,'sinal'),n*6);this.m.frustumCulled=false;this.g.add(this.m);const l=[];let k=0;
  const cx=(w,h,d,x,y,z)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);return g},cil=(r,h,x,y,z)=>{const g=new T.CylinderGeometry(r,r*1.25,h,10);g.translate(x,y,z);return g};
  for(const c of M.SEM)for(const b of c.b){ // no eixo local, +x aponta para quem chega
   const rx=-b.dz,rz=b.dx,X=b.x+rx*(b.w/2+.85),Z=b.z+rz*(b.w/2+.85),y=M.H(X,Z),br=Math.min(5.2,b.w*(b.mao?.7:.5)+.4),a=Math.atan2(b.dz,-b.dx);
   const ps=[cil(.075,5.6,0,2.8,0),cx(.07,.07,br,0,5.5,br/2),cx(.18,.92,.30,.10,5.15,br),cx(.02,1.16,.54,.0,5.15,br),cx(.18,.92,.30,.13,2.75,0)];const R_=new T.Matrix4().makeRotationY(a).setPosition(X,y,Z);const teste=new T.Vector3(0,0,1).applyMatrix4(new T.Matrix4().makeRotationY(a));if(teste.x*-rx+teste.z*-rz<0)for(const g of ps)g.scale(1,1,-1);const s=teste.x*-rx+teste.z*-rz<0?-1:1;
   for(const g of ps){if(s<0){const I=g.index.array;for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}}g.applyMatrix4(R_);l.push(g)}
   b.l=k;for(const [yy,zz,xx] of[[5.15,br*s,.195],[2.75,0,.225]])for(let i=0;i<3;i++){_m.makeRotationY(Math.PI/2);_m.setPosition(xx,yy+(1-(2-i))*-.27,zz);this.m.setMatrixAt(k++,_m.premultiply(R_))}
   b.poste={x:X,z:Z,r:.16,y0:y,y1:y+5};b.est=-1}
  const gr=mu.junta(this.g,l,mat(fosco({color:0x2a2c2d,roughness:.6}),null,'semaf'),false);gr.castShadow=true;gr.frustumCulled=false;for(let i=0;i<k;i++)this.m.setColorAt(i,_c.set(0));this.k=k}
 atualiza(t,x,z){let mu=false;this.perto=[];for(const c of this.M.SEM){if(Math.hypot(c.x-x,c.z-z)>700)continue;this.perto.push(c);for(const b of c.b){const e=this.M.sinal(c,b,t);if(e===b.est)continue;b.est=e;mu=true;for(let j=0;j<2;j++)for(let i=0;i<3;i++)this.m.setColorAt(b.l+j*3+i,_c.set((i===e?LIG:APG)[i]))}}if(mu)this.m.instanceColor.needsUpdate=true;this.g.visible=this.perto.length>0}
 solidos(x,z,S){for(const c of this.perto||[])for(const b of c.b)if(Math.abs(b.poste.x-x)<9&&Math.abs(b.poste.z-z)<9)S.push(b.poste)}}
