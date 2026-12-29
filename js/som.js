// Som sintetizado: motor, pneus, cascalho, vento, buzina, grilos
import {lim,sm} from './mapa.js';
export class Som{
 constructor(id,ev){const C=this.C=new (window.AudioContext||window.webkitAudioContext)();this.ev=ev;const m=this.m=C.createGain();m.gain.value=.8;const cp=C.createDynamicsCompressor();m.connect(cp);cp.connect(C.destination);const sr=C.sampleRate;
  const buf=(s,f)=>{const n=Math.floor(sr*s),b=C.createBuffer(1,n,sr),d=b.getChannelData(0);f(d,n);return b};
  const toca=(b,g=0,f=null)=>{const s=C.createBufferSource();s.buffer=b;s.loop=true;const G=C.createGain();G.gain.value=g;let u=s;if(f){const F=C.createBiquadFilter();F.type=f[0];F.frequency.value=f[1];F.Q.value=f[2]||.7;s.connect(F);u=F;G.f=F}u.connect(G);G.connect(m);s.start();G.s=s;return G};
  // motor: pulsos de combustão com ressonância do escape, 2 s em rotação base
  const base=this.base=id==='pickup'?1500:2400,hz=base/60*2;const mot=(asp,gr)=>buf(2,(d,n)=>{const q=Math.round(hz*2);const am=[];for(let i=0;i<q;i++)am.push(.86+Math.random()*.28);const cil=[1,.93,1.05,.96];for(let i=0;i<n;i++){const t=i/sr*hz,k=Math.floor(t),f=t-k,a=am[k%q]*cil[k%4],tm=f/hz;d[i]=a*(Math.exp(-tm*gr)*Math.sin(6.283*tm*165)+.55*Math.exp(-tm*gr*1.7)*Math.sin(6.283*tm*(asp?410:290))+.28*asp*Math.exp(-tm*gr*2.6)*Math.sin(6.283*tm*980))+(Math.random()-.5)*.10*asp*Math.exp(-tm*300)}});
  const norm=b=>{const d=b.getChannelData(0);let m=0;for(const v of d)m=Math.max(m,Math.abs(v));for(let i=0;i<d.length;i++)d[i]/=m;return b};
  if(ev){this.e1=toca(buf(1,(d,n)=>{for(let i=0;i<n;i++){const t=i/sr*6.283;d[i]=.5*Math.sin(t*220)+.25*Math.sin(t*443)+.12*Math.sin(t*1103)}}),0,['lowpass',2500])}
  else{this.e1=toca(norm(mot(0,id==='pickup'?70:95)),0,['lowpass',900]);this.e2=toca(norm(mot(1,id==='pickup'?90:130)),0,['lowpass',3000])}
  const rui=buf(3,(d,n)=>{let l=0;for(let i=0;i<n;i++){l=l*.3+(Math.random()*2-1)*.7;d[i]=l}}),gr=buf(3,(d,n)=>{let e=0;for(let i=0;i<n;i++){if(Math.random()<.004)e=.4+Math.random()*.6;e*=.992;d[i]=(Math.random()*2-1)*(e+.18)}});
  this.vento=toca(rui,0,['lowpass',500]);this.rol=toca(rui,0,['lowpass',240]);this.casc=toca(gr,0,['bandpass',900,.5]);this.pneu=toca(buf(2,(d,n)=>{let p=0;for(let i=0;i<n;i++){p+=(760+90*Math.sin(i/sr*31)+60*Math.sin(i/sr*83))/sr*6.283;d[i]=.6*Math.sin(p)+.3*Math.sin(p*1.51)+(Math.random()-.5)*.6}}),0,['bandpass',980,1.2]);
  this.grilo=toca(buf(2,(d,n)=>{for(let i=0;i<n;i++){const t=i/sr;d[i]=Math.sin(6.283*4300*t)*Math.pow(Math.max(0,Math.sin(6.283*16*t)),2)*(t%1<.62?1:0)*.5+Math.sin(6.283*5200*t)*Math.pow(Math.max(0,Math.sin(6.283*27*t)),3)*.25}}),0);
  this.rui=rui;const b1=C.createOscillator(),b2=C.createOscillator();b1.type=b2.type='sawtooth';b1.frequency.value=415;b2.frequency.value=523;this.buz=C.createGain();this.buz.gain.value=0;const bf=C.createBiquadFilter();bf.type='lowpass';bf.frequency.value=2200;b1.connect(bf);b2.connect(bf);bf.connect(this.buz);this.buz.connect(m);b1.start();b2.start();this.vol=1}
 atualiza(c,buz,noite,pausa){const t=this.C.currentTime,s=(g,v)=>g.gain.setTargetAtTime(pausa?0:v,t,.05);const v=Math.abs(c.vel),ac=c.ac;
  if(this.ev){this.e1.s.playbackRate.setTargetAtTime(.3+v/18,t,.05);s(this.e1,(.02+.10*ac)*sm(v,.3,6))}
  else{const r=lim(c.rpm/this.base,.25,3.2);for(const e of[this.e1,this.e2])e.s.playbackRate.setTargetAtTime(r,t,.03);s(this.e1,.20+.10*(1-ac));s(this.e2,.05+.30*ac*(.5+.5*sm(r,.4,1.8)));this.e1.f.frequency.setTargetAtTime(500+900*r,t,.05);this.e2.f.frequency.setTargetAtTime(900+3600*ac,t,.05)}
  s(this.vento,.55*sm(v,8,55)**1.4);this.vento.f.frequency.setTargetAtTime(300+v*16,t,.1);const as=c.r.some(r=>r.fz>0&&(r.tipo===0||r.tipo===2)),te=c.r.some(r=>r.fz>0&&(r.tipo===1||r.tipo===3));s(this.rol,(as?.5:.35)*sm(v,1,30));s(this.casc,te?.85*sm(v,.5,16)+c.solta*.5:0);s(this.pneu,c.derr*.42);s(this.grilo,noite*.055*(1-sm(v,4,25)));s(this.buz,buz?.16:0)}
 bate(f){const C=this.C,s=C.createBufferSource(),g=C.createGain(),q=C.createBiquadFilter();s.buffer=this.rui;q.type='lowpass';q.frequency.value=300+f*90;g.gain.value=lim(f*.14,.1,1.3);g.gain.exponentialRampToValueAtTime(.001,C.currentTime+.32);s.connect(q);q.connect(g);g.connect(this.m);s.start(0,Math.random()*2,.35)}
 fecha(){this.C.close().catch(()=>{})}
}
