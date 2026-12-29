import * as T from './three.module.min.js';
import {Nuvens,Particulas,Reflexo,Acabamento,fachos} from './efeitos.js';
import {Ceu,U,modo} from './ceu.js';import {Mapa,lim,sm,pegaJson} from './mapa.js';import {texturas,textura,sinais} from './texturas.js';import {Mundo} from './mundo.js';import {iniciaCasas} from './casas.js';
import {materiais,carro,placa,CORES} from './carros.js';import {Carro,FICHA} from './fisica.js';import {Transito} from './transito.js';import {Som} from './som.js';import {Balsa,ponte,torres} from './balsa.js';
const $=i=>document.getElementById(i),F=Math.floor,q=new URLSearchParams(location.search);
const le=(k,d)=>{try{return JSON.parse(localStorage.getItem('sza_'+k))??d}catch{return d}},gr=(k,v)=>{try{localStorage.setItem('sza_'+k,JSON.stringify(v))}catch{}};
const QUAL={leve:{nome:'Leve',det:.8,vista:6000,raio:.62,perto:42,dens:.55,mata:.5,capim:52,som:1024,rs:46,simples:true,direto:true,pr:.85,luz:2,part:90,nuvem:768,tra:9},media:{nome:'Média',det:1,vista:9000,raio:.82,perto:66,dens:.85,mata:.8,capim:76,som:2048,rs:64,direto:true,pr:1,luz:3,part:200,malha:1,nuvem:1024,tra:14},alta:{nome:'Alta',det:1.1,vista:12000,raio:1,perto:95,dens:1,mata:1,capim:100,som:2048,rs:42,msaa:4,pr:1.5,reflexo:true,luz:4,part:420,malha:2,nuvem:1536,tra:18}};
// placa de vídeo integrada começa no Leve
const auto=()=>{try{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info'),n=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';g.getExtension('WEBGL_lose_context')?.loseContext();return matchMedia('(pointer:coarse)').matches||/Intel|UHD|Iris|Mali|Adreno|Basic|Swift|Radeon\(TM\) Graphics|Vega/i.test(n)&&!/Arc/i.test(n)?'leve':'media'}catch{return'media'}};
const est={carro:le('carro','suv'),cor:le('cor',1),onde:0,hora:16.4,qual:q.get('q')||le('qual',null)||auto()};if(!QUAL[est.qual])est.qual='media';
const DEDO=matchMedia('(pointer:coarse)').matches;document.documentElement.className=DEDO?'dedo':'mouse';
const Q=QUAL[est.qual];if(DEDO)Q.pr*=1.7;modo(!!Q.direto);
const R=new T.WebGLRenderer({canvas:$('tela'),antialias:!!Q.direto&&!Q.simples,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=Q.direto?T.BasicShadowMap:T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;R.info.autoReset=false;
const cena=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.25,16000);
let nT=0;const tot=33,prog=()=>{nT++;$('cargaB').style.width=Math.min(100,nT/tot*82)+'%'};
const mapa=new Mapa();let tex,ceu,mundo,tra,balsa,jog,malha,som,LOD={},CARR={},nuv,part,fac,refl,fim,far,poc=[];
const json=n=>pegaJson('data/'+n).then(v=>(prog(),v));
const lixo=[];
async function inicia(){
 const [t]=await Promise.all([texturas('',prog,R),mapa.carregar('',prog),...['hatch','suv','pickup','seda'].map(i=>json(`carro_${i}_lod.json`).then(v=>LOD[i]=v)),pegaCarro(est.carro)]);tex=Object.assign(t,tex);await Promise.all(['hatch','suv','pickup','seda'].filter(i=>!tex['linhas_'+i]).map(async i=>{const l=await textura(`tex/linhas_${i}.webp`);l.anisotropy=8;tex['linhas_'+i]=l}));tex.placa=placa();
 $('cargaTxt').textContent='Montando as cidades';
 await new Promise(r=>setTimeout(r,20));
 ceu=new Ceu(R,cena,tex.ruido);ceu.sol.shadow.mapSize.set(Q.som,Q.som);iniciaCasas(tex);materiais(tex);
 mundo=new Mundo(cena,mapa,tex,{...Q,R});mundo.defineSinais(sinais(mapa));balsa=new Balsa(mundo,tex);ponte(mundo);torres(mundo);tra=new Transito(mundo,LOD,tex,Q.tra);
 // faróis e luzes de poste
 far=[new T.SpotLight(0xfff1dc,0,150,.50,1,1.15),new T.SpotLight(0xfff1dc,0,150,.50,1,1.15)];for(const f of far){cena.add(f,f.target)}for(let i=0;i<Q.luz;i++){const l=new T.PointLight(0xffc27a,0,26,1.8);poc.push(l);cena.add(l)}
 nuv=new Nuvens(R,tex.nuvem3d,Q.nuvem,Q.simples?160:64);part=new Particulas(mundo,Q.part);fac=fachos();for(const f of fac)cena.add(f);
 if(!Q.direto){refl=new Reflexo(mundo,.5);fim=new Acabamento(R,cena,cam,ceu,Q.msaa)}
 tam();addEventListener('resize',tam);desenhaBase();
 est.hora=q.has('h')?+q.get('h'):est.hora;ceu.hora(est.hora);
 lugares();await trocaCarro();nasce(q.has('i')?{i:+q.get('i'),d:+(q.get('d')||1)}:ONDE[0]);
 menu();await preenche(q.has('teste')?1:0);
 // aquece os programas de noite para não travar no pôr do sol
 luzes(true);try{await R.compileAsync(cena,cam)}catch{}luzes(false);
 $('carga').hidden=true;$('menu').hidden=q.has('teste');if(q.has('teste')){comeca(true)}
 requestAnimationFrame(quadro);document.title='Souzel a Altamira';window.PRONTO=true;}
async function pegaCarro(id){if(CARR[id])return;const [j,l]=await Promise.all([json(`carro_${id}.json`),tex?.['linhas_'+id]||textura(`tex/linhas_${id}.webp`)]);l.anisotropy=8;(tex??={})['linhas_'+id]=l;CARR[id]=j}
async function trocaCarro(){await pegaCarro(est.carro);if(malha)cena.remove(malha);malha=carro(CARR[est.carro],est.carro,CORES[est.cor],tex);cena.add(malha);const a=jog;jog=new Carro(mapa,CARR[est.carro],est.carro);if(a){jog.p.copy(a.p);jog.q.copy(a.q);jog.km=a.km;const e=new T.Euler().setFromQuaternion(a.q,'YXZ');jog.poe(a.p.x,a.p.z,e.y)}if(som){som.fecha();som=null;if(!est.menu)ligaSom()}}
const ligaSom=()=>{try{som=new Som(est.carro,!!FICHA[est.carro].ev)}catch{}};
// ---------- lugares
let ONDE=[];const acha=(f)=>{for(let i=0;i<mapa.R.n;i++)if(f(i))return i;return 0};
function lugares(){const r=mapa.R,b=r.balsa;let sai=40;while(r.urb[sai]>.35)sai++;let br=1000;while(r.terra[br])br++;let en=r.n-1;while(r.urb[en]>.35)en--;
 ONDE=[{n:'Souzel, centro',i:30,d:1},{n:'PA-167, começo da terra',i:sai+20,d:1},{n:'PA-167, meio da mata',i:F(br*.48),d:1},{n:'Trevo da BR-230',i:br-20,d:1},{n:'Balsa do Xingu',i:b[0]-26,d:1},{n:'Transamazônica, asfalto',i:F((b[1]+en)/2),d:1},{n:'Entrada de Altamira',i:en-30,d:1},{n:'Altamira, centro',i:r.n-22,d:-1}];const s=le('pos',null);if(s&&s.x)ONDE.unshift({n:'Continuar de onde parei',...s})}
function nasce(o){if(o.x!==undefined){jog.poe(o.x,o.z,o.a);balsa.alvo=null;balsa.lev=null}else{const r=mapa.R,i=lim(o.i,1,r.n-2),dx=(r.x[i+1]-r.x[i-1])*o.d,dz=(r.z[i+1]-r.z[i-1])*o.d,l=Math.hypot(dx,dz);jog.poe(r.x[i]-dz/l*1.8,r.z[i]+dx/l*1.8,Math.atan2(-dz,dx))}
 for(const a of tra.ag){a.vivo=false;a.m.visible=false}cp.set(0,0,0);giro=0;eleva=0;mundo.ult=null;tra.novo=true}
function volta(){const r=mapa.R,p=jog.p;let b=mapa.naRota(p.x,p.z);const f=new T.Vector3(1,0,0).applyQuaternion(jog.q);if(b&&b.d<60){const i=lim(Math.round(b.i),1,r.n-2);const s=(r.x[i+1]-r.x[i])*f.x+(r.z[i+1]-r.z[i])*f.z;return nasce2(r.x[i],r.z[i],r.x[i+1]-r.x[i-1],r.z[i+1]-r.z[i-1],s<0?-1:1)}
 let u=null;for(const R_ of[30,60])if(u=mapa.rua(p.x,p.z,R_))break;if(!u){let bd=1e12,bi=0;for(let i=0;i<r.n;i+=4){const d=(r.x[i]-p.x)**2+(r.z[i]-p.z)**2;if(d<bd){bd=d;bi=i}}bi=lim(bi,1,r.n-2);if(bi>r.balsa[0]-4&&bi<r.balsa[1]+4)bi=bi<(r.balsa[0]+r.balsa[1])/2?r.balsa[0]-10:r.balsa[1]+10;return nasce2(r.x[bi],r.z[bi],r.x[bi+1]-r.x[bi-1],r.z[bi+1]-r.z[bi-1],1)}
 nasce2(p.x-u.px,p.z-u.pz,u.ex,u.ez,u.ex*f.x+u.ez*f.z<0?-1:1)}
function nasce2(x,z,dx,dz,s){const l=Math.hypot(dx,dz)*s;jog.poe(x-dz/l*1.6,z+dx/l*1.6,Math.atan2(-dz*s,dx*s));cp.set(0,0,0);mundo.ult=null}
async function preenche(m){for(let k=0;k<600;k++){mundo.atualiza(jog.p.x,jog.p.z,0,0,60);$('cargaB').style.width=(82+Math.min(18,k*.3))+'%';if(mundo.pertoPronto&&(m||!mundo.pendente||k>120))break;await new Promise(r=>setTimeout(r,0))}}
// ---------- menu
function op(el,l,sel,f,cl){el.innerHTML='';l.forEach((o,i)=>{const b=document.createElement('button');b.type='button';if(cl){b.style.background='#'+o.c.toString(16).padStart(6,'0');b.setAttribute('aria-label',o.n);b.title=o.n}else{b.append(o.n);if(o.s){const s=document.createElement('span');s.textContent=o.s;b.append(s)}}b.setAttribute('aria-pressed',i===sel);b.onclick=()=>{[...el.children].forEach(c=>c.setAttribute('aria-pressed',c===b));f(i)};el.append(b)})}
function menu(){lugares();const ids=['hatch','suv','pickup','seda'],r=mapa.R;op($('mCarro'),ids.map(i=>({n:LOD[i].nome,s:FICHA[i].cv})),ids.indexOf(est.carro),async i=>{est.carro=ids[i];gr('carro',est.carro);await trocaCarro()});
 op($('mCor'),CORES.map(c=>({n:c[0],c:c[1]})),est.cor,i=>{est.cor=i;gr('cor',i);trocaCarro()},true);
 op($('mOnde'),ONDE.map(o=>({n:o.n,s:o.i!==undefined?`km ${Math.round(o.i*r.p/1000)}`:''})),0,async i=>{est.onde=i;nasce(ONDE[i]);await preenche(1)});
 const H=[['Manhã',7.6],['Meio-dia',12],['Tarde',16.4],['Pôr do sol',17.9],['Noite',21]];op($('mHora'),H.map(h=>({n:h[0]})),H.findIndex(h=>h[1]===est.hora),i=>{est.hora=H[i][1];ceu.hora(est.hora)});
 const ks=Object.keys(QUAL);op($('mQual'),ks.map(k=>({n:QUAL[k].nome})),ks.indexOf(est.qual),i=>{if(ks[i]!==est.qual){gr('qual',ks[i]);location.reload()}});}
est.menu=true;
function comeca(semSom){est.menu=false;$('menu').hidden=true;$('hud').hidden=false;$('toque').hidden=!DEDO;$('ir').blur();if(!som&&!semSom)ligaSom();som?.C.resume()}
$('ir').onclick=()=>comeca();
function pausa(){if(!$('grande').hidden){$('grande').hidden=true;return}est.menu=true;const s=ONDE[0];const e=new T.Euler().setFromQuaternion(jog.q,'YXZ');gr('pos',{x:jog.p.x,z:jog.p.z,a:e.y});$('menu').hidden=false;$('hud').hidden=true;$('toque').hidden=true;lugares();const el=$('mOnde');op(el,ONDE.map(o=>({n:o.n,s:o.i!==undefined?`km ${Math.round(o.i*mapa.R.p/1000)}`:''})),0,async i=>{nasce(ONDE[i]);await preenche(1)})}
// ---------- controles
const K={};const jogo=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter']);let modoCam=0,enter=false;
addEventListener('keydown',e=>{if(e.code==='Escape'){if(est.menu)comeca();else pausa();return}if(est.menu)return;if(jogo.has(e.code))e.preventDefault();if(e.repeat)return;K[e.code]=1;
 if(e.code==='KeyC')modoCam=(modoCam+1)%4;if(e.code==='KeyF')est.farol=!(est.farol??ceu.noite>.2);if(e.code==='KeyR')volta();if(e.code==='KeyT'){est.hora=(est.hora+1)%24;ceu.hora(est.hora)}if(e.code==='Enter')enter=true;if(e.code==='KeyM'){$('grande').hidden=!$('grande').hidden;if(!$('grande').hidden)mapaGrande()}});
addEventListener('keyup',e=>{K[e.code]=0});addEventListener('blur',()=>{for(const k in K)K[k]=0});
let giro=0,eleva=0,arr=null,tOlhar=0;$('tela').addEventListener('pointerdown',e=>{arr=[e.clientX,e.clientY];$('tela').setPointerCapture(e.pointerId)});$('tela').addEventListener('pointermove',e=>{if(!arr)return;giro-=(e.clientX-arr[0])*.006;eleva=lim(eleva+(e.clientY-arr[1])*.004,-.35,.9);arr=[e.clientX,e.clientY];tOlhar=2.5});$('tela').addEventListener('pointerup',()=>arr=null);
// toque: o iOS seleciona texto e abre menu no toque longo se o gesto padrão não for cancelado
const tq={};for(const t of['contextmenu','selectstart','gesturestart','dblclick'])document.addEventListener(t,e=>e.preventDefault());
$('toque').addEventListener('touchstart',e=>{if(!e.target.closest('#acoes'))e.preventDefault()},{passive:false});document.addEventListener('touchmove',e=>{if(!e.target.closest?.('.rol'))e.preventDefault()},{passive:false});
document.querySelectorAll('#pedais button').forEach(b=>{const k=b.dataset.t,poe=v=>{tq[k]=v;b.classList.toggle('on',!!v)};b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}poe(1)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>poe(0)});
{const v=$('volante'),n=v.firstElementChild;let id=null;const mexe=x=>{tq.vol=x;n.style.translate=x*52+'px 0';v.setAttribute('aria-valuenow',Math.round(x*100))},le=e=>{const r=v.getBoundingClientRect();mexe(lim((e.clientX-r.left-r.width/2)/(r.width*.42),-1,1))};
 v.onpointerdown=e=>{e.preventDefault();id=e.pointerId;try{v.setPointerCapture(id)}catch{}le(e)};v.onpointermove=e=>{if(e.pointerId===id)le(e)};v.onpointerup=v.onpointercancel=v.onlostpointercapture=()=>{id=null;mexe(0)}}
const ACAO={cam:()=>modoCam=(modoCam+1)%4,volta:()=>volta(),menu:()=>pausa(),mapa:()=>{$('grande').hidden=false;mapaGrande()}};document.querySelectorAll('#acoes button').forEach(b=>b.onclick=()=>ACAO[b.dataset.a]());$('fechaMapa').onclick=()=>$('grande').hidden=true;$('aviso').onclick=()=>{if(/desvirar/.test($('aviso').textContent))volta();else enter=true};
const ctl={ac:0,fr:0,dir:0,mao:0};let buz=0,gpB={};
function controles(){let ac=K.KeyW||K.ArrowUp||tq.ac?1:0,fr=K.KeyS||K.ArrowDown||tq.fr?1:0,d=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+Math.sign(tq.vol||0)*Math.pow(Math.abs(tq.vol||0),1.4),m=K.Space||tq.mao?1:0;buz=K.KeyH;
 const g=navigator.getGamepads?.()?.find?.(g=>g&&g.connected);if(g){const x=g.axes[0]||0;if(Math.abs(x)>.09)d=Math.sign(x)*Math.pow(Math.abs(x),1.5);ac=Math.max(ac,g.buttons[7]?.value||0);fr=Math.max(fr,g.buttons[6]?.value||0);m=m||g.buttons[0]?.pressed;buz=buz||g.buttons[2]?.pressed;const ap=(b,f)=>{const p=g.buttons[b]?.pressed;if(p&&!gpB[b])f();gpB[b]=p};ap(3,()=>modoCam=(modoCam+1)%4);ap(1,()=>enter=true);ap(8,volta);ap(9,pausa)}
 Object.assign(ctl,{ac,fr,dir:d,mao:m});if(window.PILOTO)window.PILOTO(ctl,jog,mapa)}
// ---------- câmera
const cp=new T.Vector3(),ca=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3(),fw=new T.Vector3(),ld=new T.Vector3();let fov=58,trem=0,hc=0;
function camera(dt){const O=mundo.O,D=jog.D;fw.set(1,0,0).applyQuaternion(jog.q);const v=Math.abs(jog.vel);
 if(tOlhar>0&&!arr)tOlhar-=dt;if(tOlhar<=0&&!est.menu){giro*=1-Math.min(1,dt*3);eleva*=1-Math.min(1,dt*3)}
 if(est.menu){hc=Math.atan2(-fw.z,fw.x);const a=hc+.62+Math.sin(performance.now()*.00007)*.25+giro;v1.set(Math.cos(a),0,-Math.sin(a));const r=est.carro==='pickup'?8.2:7.2;cam.position.copy(jog.p).addScaledVector(v1,r);const h=mapa.chao(cam.position.x,cam.position.z,{}).h;cam.position.y=Math.max(h+.5,jog.p.y+.65+eleva*3);v2.copy(jog.p);v2.y+=.15;const larg=innerWidth>760?1:0;ld.set(-v1.z,0,v1.x);cam.fov=38;cam.lookAt(v2.addScaledVector(ld,larg*1.7));cam.position.sub(O);cam.updateProjectionMatrix();cp.set(0,0,0);return}
 if(modoCam>=2){const cap=modoCam===2;v1.set(cap?D.eixos[0]-.50:D.x[1]+.04,cap?D.h*.89-jog.y0:.62-jog.y0,0).applyQuaternion(jog.q).add(jog.p);cam.position.copy(v1).sub(O);v2.set(Math.cos(giro),-.045-eleva*.5,-Math.sin(giro)).applyQuaternion(jog.q);cam.up.set(0,1,0).applyQuaternion(jog.q).lerp(v1.set(0,1,0),.35);cam.lookAt(v2.add(cam.position));cam.up.set(0,1,0);fov+=((62+Math.min(16,v*.26))-fov)*Math.min(1,dt*3)}
 else{const lg=modoCam?9.4:6.1,al=modoCam?3.2:2.15,L=(D.x[1]-D.x[0])/2;const vh=Math.hypot(jog.v.x,jog.v.z);let ah=Math.atan2(-fw.z,fw.x);if(vh>4&&jog.vel>0){const av=Math.atan2(-jog.v.z,jog.v.x);let d=av-ah;d=Math.atan2(Math.sin(d),Math.cos(d));ah+=lim(d,-.7,.7)*.45}
  if(cp.lengthSq()===0){hc=ah;cp.copy(jog.p)}let dh=ah-hc;dh=Math.atan2(Math.sin(dh),Math.cos(dh));hc+=dh*Math.min(1,dt*(2.6+v*.09));const a=hc+giro;const di=lg+L*.35+v*.012;v1.set(jog.p.x-Math.cos(a)*di*Math.cos(eleva*.8),jog.p.y+al+Math.sin(eleva)*di*.7,jog.p.z+Math.sin(a)*di*Math.cos(eleva*.8));
  cp.x=v1.x;cp.z=v1.z;cp.y+=(v1.y-cp.y)*Math.min(1,dt*9);const g=Math.max(mapa.H(cp.x,cp.z),mapa.nivel(cp.x,cp.z))+.55;if(cp.y<g)cp.y=g;cam.position.copy(cp).sub(O);v2.copy(jog.p);v2.y+=.62;v2.addScaledVector(fw,1.4);cam.up.set(0,1,0);cam.lookAt(v2.sub(O));fov+=((56+Math.min(20,v*.34))-fov)*Math.min(1,dt*2.5)}
 trem=Math.max(0,trem-dt*2.4);const rug=jog.r.some(r=>r.tipo===1||r.tipo===3)?.0016:.0004;const s=(v*rug*.05+trem*.05);cam.position.x+=(Math.random()-.5)*s;cam.position.y+=(Math.random()-.5)*s;cam.fov=Math.min(92,fov*emPe);cam.updateProjectionMatrix()}
function luzes(on){for(const f of far)f.visible=on;for(const p of poc)p.visible=on;est.luz=on}
// ---------- HUD
const HV=$('vel').firstChild.getContext('2d'),HM=$('mini').firstChild.getContext('2d');let base;
function desenhaBase(){ // mapa geral uma vez só
 const c=base=document.createElement('canvas'),g=mapa.g,W=1516,H=1680,e=W/(g.w*g.cell);c.width=W;c.height=H;const x=c.getContext('2d'),im=x.createImageData(W,H),s=2*g.cell;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=Math.min(mapa.ch-1,j)*mapa.cw+Math.min(mapa.cw-1,i),X=g.gx+i*s,Z=g.gz+j*s,h=mapa.A[Math.min(g.h-1,j*2)*g.w+Math.min(g.w-1,i*2)],ag=mapa.W[k]>h,f=mapa.C[k*3]/255,o=(j*W+i)*4,dz=mapa.A[Math.min(g.h-1,j*2+2)*g.w+Math.min(g.w-1,i*2+2)]-h,l=lim(1-dz*.03,.75,1.25);const col=ag?[58,92,104]:[(128-62*f)*l,(130-40*f)*l,(88-46*f)*l];im.data.set([col[0],col[1],col[2],255],o)}x.putImageData(im,0,0);
 base.e=1/s}
const CORR=['#f3efe2','#f3efe2','#ddd8c8','#b9b5a6','#a39d8c','#8c8778','#6f6b5e'];
function mini(){const x=HM,W=416,p=jog.p,sp=Math.abs(jog.vel),es=W/(sp>18?1500:760);x.setTransform(1,0,0,1,0,0);x.fillStyle='#48513c';x.fillRect(0,0,W,W);x.translate(W/2,W*.62);const h=Math.atan2(-fw.z,fw.x);x.rotate(h-Math.PI/2);x.scale(es,es);x.translate(-p.x,-p.z);const g=mapa.g;x.imageSmoothingEnabled=true;const r=1300;const sx=(p.x-r-g.gx)*base.e,sz=(p.z-r-g.gz)*base.e;x.drawImage(base,sx,sz,2*r*base.e,2*r*base.e,p.x-r,p.z-r,2*r,2*r);
 const rr=sp>18?1050:560,v=new Set(),c=Math.ceil(rr/32);if(!mini.v||Math.hypot(p.x-mini.x,p.z-mini.z)>90||mini.r!==rr){for(let a=-c;a<=c;a++)for(let b=-c;b<=c;b++){const l=mapa.hs.get((F(p.x/32)+a)*100003+F(p.z/32)+b);if(l)for(const w of l)v.add(F(w/4096))}mini.v=[...v].map(i=>mapa.S[i]).sort((a,b)=>b.k-a.k);mini.x=p.x;mini.z=p.z;mini.r=rr}
 x.lineCap=x.lineJoin='round';for(const s of mini.v){if(s.rota)continue;x.strokeStyle=CORR[s.k];x.lineWidth=(s.k<3?4.2:2.6)/es;x.beginPath();for(let i=0;i<s.x.length;i++)i?x.lineTo(s.x[i],s.z[i]):x.moveTo(s.x[i],s.z[i]);x.stroke()}
 const R_=mapa.R,b=mapa.naRota(p.x,p.z);const ce=b?F(b.i):est.ri||0;const n=170;x.strokeStyle='#e9c343';x.lineWidth=6/es;x.beginPath();for(let i=Math.max(0,ce-n);i<Math.min(R_.n,ce+n);i+=2)i===Math.max(0,ce-n)?x.moveTo(R_.x[i],R_.z[i]):x.lineTo(R_.x[i],R_.z[i]);x.stroke();
 x.setTransform(1,0,0,1,0,0);x.translate(W/2,W*.62);x.fillStyle='#fff';x.strokeStyle='#10130f';x.lineWidth=5;x.beginPath();x.moveTo(0,-17);x.lineTo(12,14);x.lineTo(0,7);x.lineTo(-12,14);x.closePath();x.stroke();x.fill()}
function velo(){const x=HV,v=Math.abs(jog.vel)*3.6,cx=232,cy=214,r=186,a0=Math.PI*.86,a1=Math.PI*2.14,mx=jog.F.ev?220:200;x.clearRect(0,0,464,352);x.lineCap='butt';x.lineWidth=10;x.strokeStyle='rgba(16,19,15,.55)';x.beginPath();x.arc(cx,cy,r,a0,a1);x.stroke();x.strokeStyle='#f2f1ea';x.beginPath();x.arc(cx,cy,r,a0,a0+(a1-a0)*Math.min(1,v/mx));x.stroke();
 if(!jog.F.ev){const u=jog.rpm/jog.F.rot[1];x.lineWidth=5;x.strokeStyle='rgba(16,19,15,.5)';x.beginPath();x.arc(cx,cy,r-16,a0,a1);x.stroke();x.strokeStyle=u>.9?'#e5533d':'#e9c343';x.beginPath();x.arc(cx,cy,r-16,a0,a0+(a1-a0)*Math.min(1,u));x.stroke()}
 x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=8;x.fillStyle='#f2f1ea';x.textAlign='center';x.font='600 138px "Barlow Condensed","Arial Narrow",Arial';x.fillText(Math.round(v),cx,cy+32);x.font='500 30px "Barlow Condensed",Arial';x.fillStyle='#d8d9cd';x.fillText('km/h',cx,cy+72);x.font='600 40px "Barlow Condensed",Arial';x.fillStyle='#f2f1ea';x.fillText(jog.marcha<0?'R':jog.F.ev?'D':v<1&&ctl.ac<.05?'N':jog.marcha,cx,cy+122);x.shadowBlur=0}
let faixaOk=false;function topo(){const r=mapa.R,p=jog.p;let b=mapa.naRota(p.x,p.z),i;if(b){i=b.i;est.ri=F(i)}else if(balsa.dentro(p.x,p.z)){i=r.balsa[0]+(r.balsa[1]-r.balsa[0])*balsa.s/balsa.L}else i=null;
 let n='';const lo=p.x,la=p.z;const cid=mapa.cobre(lo,la,2)>.35?(la<-30000&&lo>0?'Souzel':la>29000&&lo<-20000?'Altamira':''):'';if(balsa.dentro(p.x,p.z))n='Balsa do rio Xingu';else if(b&&b.d<9){for(const [k,m] of r.nomes)if(k<=i)n=m}else{const s=mapa.rua(p.x,p.z,8);n=s?mapa.nomes[s.s.nome]||(s.s.s===1?'Vicinal':'Rua sem nome'):'Fora da estrada'}
 const L=$('lugar'),t=n+(cid?', '+cid:'');if(L.textContent!==t)L.textContent=t;
 if(!faixaOk){faixaOk=true;const f=$('faixa'),l=document.createElement('div');l.className='l';let k=0;const cor=j=>j>=r.balsa[0]&&j<r.balsa[1]+40?'#5f97a8':r.terra[j]?'#b8673b':'#d9d8cf';while(k<r.n){let j=k;const c=cor(k);while(j<r.n&&cor(j)===c)j++;const e=document.createElement('i');e.style.cssText=`flex:${j-k} 0 0;background:${c}`;l.append(e);k=j}const m=document.createElement('b');m.id='pt';f.append(l,m);for(const [tx,ps,al] of[['Souzel',0,'left'],['Balsa',r.balsa[0]/r.n*100,'c'],['Altamira',100,'right']]){const s=document.createElement('span');s.textContent=tx;if(al==='left')s.style.left=0;else if(al==='right')s.style.right=0;else{s.style.left=ps+'%';s.style.translate='-50% 0'}f.append(s)}}
 if(i!==null)$('pt').style.left=i/r.n*100+'%'}
function mapaGrande(){const c=$('grande').firstElementChild,W=c.width=innerWidth*devicePixelRatio,H=c.height=innerHeight*devicePixelRatio,x=c.getContext('2d'),r=mapa.R,g=mapa.g;const x0=-29500,x1=26500,z0=-37000,z1=36500,e=Math.min(W/(x1-x0),H/(z1-z0));x.fillStyle='#10130f';x.fillRect(0,0,W,H);const ox=(W-(x1-x0)*e)/2-x0*e,oz=(H-(z1-z0)*e)/2-z0*e;x.setTransform(e,0,0,e,ox,oz);x.drawImage(base,g.gx,g.gz,base.width/base.e,base.height/base.e);x.lineJoin='round';for(const s of mapa.S){if(s.k>4)continue;x.strokeStyle=s.k<3?'rgba(243,239,226,.7)':'rgba(243,239,226,.35)';x.lineWidth=(s.k<3?1.2:.7)*devicePixelRatio/e;x.beginPath();s.x.forEach((v,i)=>i?x.lineTo(v,s.z[i]):x.moveTo(v,s.z[i]));x.stroke()}
 x.lineWidth=4*devicePixelRatio/e;x.strokeStyle='#e9c343';x.beginPath();for(let i=0;i<r.n;i+=3)i?x.lineTo(r.x[i],r.z[i]):x.moveTo(r.x[0],r.z[0]);x.stroke();x.setTransform(1,0,0,1,0,0);const P=(X,Z)=>[X*e+ox,Z*e+oz],tx=(t,X,Z,a='left')=>{const [u,v]=P(X,Z);x.textAlign=a;x.font=`600 ${20*devicePixelRatio}px "Barlow Condensed",Arial`;x.lineWidth=5*devicePixelRatio;x.strokeStyle='rgba(16,19,15,.85)';x.strokeText(t,u,v);x.fillStyle='#f2f1ea';x.fillText(t,u,v)};tx('Senador José Porfírio (Souzel)',r.x[0]+900,r.z[0]-900);tx('Altamira',r.x[r.n-1]-600,r.z[r.n-1]+2600,'center');tx('Balsa do Xingu',r.x[r.balsa[0]]+700,r.z[r.balsa[0]]+2400,'center');tx('Rio Xingu',r.x[0]-9500,r.z[0]+4000,'center');
 const [u,v]=P(jog.p.x,jog.p.z);x.fillStyle='#fff';x.strokeStyle='#10130f';x.lineWidth=3*devicePixelRatio;x.beginPath();x.arc(u,v,8*devicePixelRatio,0,7);x.fill();x.stroke();c.onclick=async ev=>{const X=(ev.clientX*devicePixelRatio-ox)/e,Z=(ev.clientY*devicePixelRatio-oz)/e;let bd=1e12,bi=0;for(let i=2;i<r.n-2;i++){const d=(r.x[i]-X)**2+(r.z[i]-Z)**2;if(d<bd){bd=d;bi=i}}if(bi>r.balsa[0]-10&&bi<=r.balsa[1]+5)bi=r.balsa[0]-20;$('grande').hidden=true;nasce({i:bi,d:1});await preenche(1)}}
// ---------- laço
const camA=new T.Vector3();let emPe=1;let gota=0,esc=1,med=16,cont=0,tAviso=0,avTxt=null;function tam(){const w=innerWidth,h=innerHeight;cam.aspect=w/h;emPe=w<h?1.32:1;const pr=Math.min(devicePixelRatio,Q.pr)*esc;R.setPixelRatio(pr);R.setSize(w,h,false);fim?.tam(Math.floor(w*pr),Math.floor(h*pr));refl?.tam(w*pr,h*pr)}
const aviso=t=>{if(t!==avTxt){avTxt=t;$('aviso').hidden=!t;const s=(t||'');if(DEDO){$('aviso').textContent=s.replace('Enter para','Toque aqui para').replace('Atravessando o Xingu. Toque','Atravessando o Xingu. Toque').replace('Aperte R para','Toque aqui para');$('aviso').classList.toggle('tocar',/Enter|Aperte/.test(s))}else $('aviso').textContent=s}};
let ant=0,agua=0,sal=0;function quadro(t){requestAnimationFrame(quadro);let dt=Math.min(.1,(t-ant)/1000||.016);ant=t;if(window.DT)dt=window.DT;passa(dt,t);}
function mostra(dt){nuv.passo(est.hora);if(fim){const salto=cam.position.distanceTo(camA)>14;camA.copy(cam.position);refl.desenha(R,cena,cam,ceu,[mundo.mata.im,part.m,...fac]);fim.qF.m.uniforms.uGota.value=gota;fim.desenha(dt,mundo.O,malha,jog.D,salto)}else R.render(cena,cam)}
function passa(dt,t){controles();const par=est.menu||!$('grande').hidden;
 if(!par){est.hora=(est.hora+dt/150)%24;ceu.hora(est.hora);
  const S=[];const tx=F(jog.p.x/256),tz=F(jog.p.z/256);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=mundo.solidos.get((tx+a)*4096+tz+b);if(l)for(const s of l)if(Math.abs(s.x-jog.p.x)<(s.w||0)+(s.d||0)+9&&Math.abs(s.z-jog.p.z)<(s.w||0)+(s.d||0)+9)S.push(s)}
  const msg=balsa.atualiza(dt,jog,enter);enter=false;jog.solidos=S.concat(tra.sol||[],balsa.sol);if(!balsa.lev)jog.passo(dt,ctl);
  if(jog.batida>.8){som?.bate(jog.batida);trem=Math.min(1,trem+jog.batida*.12)}jog.batida=0;
  if(jog.p.y<mapa.nivel(jog.p.x,jog.p.z)+.05&&!balsa.dentro(jog.p.x,jog.p.z)){agua+=dt;jog.v.multiplyScalar(1-Math.min(1,dt*2));if(agua>2.2){agua=0;volta()}}else agua=0;
  const up=1-2*(jog.q.x**2+jog.q.z**2);aviso(agua>.2?'O carro caiu na água':up<.35&&Math.abs(jog.vel)<2?'Aperte R para desvirar o carro':msg);
  if((sal+=dt)>4){sal=0;const e=new T.Euler().setFromQuaternion(jog.q,'YXZ');gr('pos',{x:jog.p.x,z:jog.p.z,a:e.y})}}
 mundo.atualiza(jog.p.x,jog.p.z,jog.v.x,jog.v.z,par?8:window.MS||4.5);const O=mundo.O;
 camera(dt);tra.atualiza(par?0:dt,jog.p.x,jog.p.z,jog,ceu.noite);if(tra.novo){tra.novo=false;for(const a of tra.ag)tra.nasce(a,jog.p.x,jog.p.z,true)}
 // carro
 v1.set(0,-jog.y0,0).applyQuaternion(jog.q);malha.position.copy(jog.p).add(v1).sub(O);malha.quaternion.copy(jog.q);const u=malha.userData;u.rodas.forEach((r,i)=>{const w=jog.r[i];r.position.y=jog.D.r+lim(w.comp-jog.sag,-.09,.11);r.rotation.y=i<2?-jog.dir:0;r.userData.gira.rotation.z=-w.giro});
 const lz=est.farol??ceu.noite>.2;u.luz(lz,jog.fr>.05&&!par);
 // luzes
 const precisa=ceu.noite>.12||lz;fac.forEach(k=>{k.visible=lz&&ceu.noite>.15&&modoCam<2;k.material.uniforms.f.value=.085*ceu.noite});if(precisa!==est.luz)luzes(precisa);if(precisa){fw.set(1,0,0).applyQuaternion(jog.q);far.forEach((f,i)=>{v1.set(jog.D.farol[0]+.05,jog.D.farol[1]-jog.y0,(i?1:-1)*jog.D.farol[2]).applyQuaternion(jog.q).add(jog.p).sub(O);f.position.copy(v1);v2.set(30,Q.direto?-.95:-1.25,(i?1:-1)*2.5).applyQuaternion(jog.q).add(v1);f.target.position.copy(v2);f.target.updateMatrixWorld();f.intensity=lz?(Q.direto?240:90):0;const k=fac[i];k.position.copy(v1);k.quaternion.copy(jog.q)});
  if(!passa.k||passa.k-->0===false||cont%12===0){const ls=[];for(const G of mundo.quad.values())if(G.userData.luzes&&G.userData.dist<400)for(const l of G.userData.luzes){const d=(l[0]-jog.p.x)**2+(l[2]-jog.p.z)**2;if(d<4900)ls.push([d,l])}ls.sort((a,b)=>a[0]-b[0]);poc.forEach((p,i)=>{if(ls[i]){p.position.set(ls[i][1][0]-O.x,ls[i][1][1],ls[i][1][2]-O.z);p.intensity=60*ceu.noite*(1-sm(Math.sqrt(ls[i][0]),45,70))}else p.intensity=0})}}
 mundo.aNoite(ceu.noite);U.uT.value=t/1000;ceu.m.position.copy(cam.position);
 cam.updateMatrixWorld();v1.set(0,0,-1).applyQuaternion(cam.quaternion);const rs=est.menu?22:Q.rs;v2.copy(jog.p).sub(O).addScaledVector(v1.setY(0).normalize(),rs*.55);ceu.sombra(v2,rs,mundo.mudouOrigem);mundo.mudouOrigem=false;
 v1.copy(cam.position).add(O);mundo.torres(v1.x,v1.z);mundo.mata.atualiza(v1.x,v1.z,v1.x+fw.x*12*0,v1.y,v1.z);
 const naAgua=jog.p.y<mapa.nivel(jog.p.x,jog.p.z)+.6&&!balsa.dentro(jog.p.x,jog.p.z);if(!par){part.atualiza(dt,jog,tra.ag,naAgua);if(naAgua&&Math.abs(jog.vel)>1)gota=1;else gota=Math.max(0,gota-dt/7)}
 R.info.reset();if(!window.SEMTELA)mostra(par?0:dt);som?.atualiza(jog,buz&&!par,ceu.noite,par);
 if(!est.menu){if(cont%2===0)velo();if(cont%3===0)mini();if(cont%10===0)topo()}
 // resolução se adapta para manter a fluidez
 med+=((performance.now()-(passa.t||t))-med)*.05;passa.t=performance.now();cont++;if(cont%90===0&&!window.DT){const f=1000/med;if(q.has('fps'))$('fps').textContent=`${Math.round(f)} fps, ${R.info.render.calls} desenhos, ${(R.info.render.triangles/1e6).toFixed(2)} mi tri, escala ${esc.toFixed(2)}`;if(f<46&&esc>.55){esc=Math.max(.55,esc-.1);tam()}else if(f>58.5&&esc<1&&!par){esc=Math.min(1,esc+.05);tam()}}}
window.J={get part(){return part},get jog(){return jog},get mundo(){return mundo},get ceu(){return ceu},get balsa(){return balsa},get tra(){return tra},R,cam,est,mapa,nasce,preenche,passa,mostra,volta,set cam_(v){modoCam=v},tecla:(k,v)=>K[k]=v};
inicia().catch(e=>{console.error(e);$('cargaTxt').textContent='Não deu para abrir: '+e.message+'. Este jogo precisa de um navegador com WebGL 2.'});
