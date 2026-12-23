'use strict';
/* Chip sound: an original tune on two pulse voices, a triangle bass and noise drums. */
const Snd=(()=>{
let ac,master,mus,sfx,noise,p25,p12,echo,timer,step=0,next=0,track=null,on=true,user=null,userSrc=null,useUser=false;
const N={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const midi=s=>{const m=/^([A-G])(#?)(\d)$/.exec(s);return N[m[1]]+(m[2]?1:0)+12*(+m[3]+1)};
const hz=m=>440*2**((m-68)/12); // one semitone up, so all sounds match the theme's key
const parse=s=>{const t=s.trim().split(/[\s|]+/),o=[];t.forEach((k,i)=>{if(k==='.'||k==='-')return o.push(null);let d=1;while(t[i+d]==='-')d++;o.push([midi(k),d])});return o};
const A=parse(`A4 - D5 - E5 D5 - A4 | B4 - - D5 B4 - G4 - | F#4 - B4 - D5 - C#5 B4 | C#5 - - - A4 - - . |
A4 - D5 - F#5 E5 - D5 | B4 - D5 - G5 - F#5 - | E5 D5 - B4 - D5 - E5 | E5 - - - C#5 - A4 .`);
const B=parse(`G5 - F#5 - D5 - B4 - | E5 - - C#5 - A4 - - | F#5 - E5 - D5 - A4 - | D5 - - - B4 - - - |
B4 D5 G5 - F#5 - D5 - | E5 F#5 E5 - C#5 - - - | D5 - - - - - A4 B4 | D5 - - - . . . .`);
const C=parse(`B4 - - F#5 - - E5 D5 | D5 - - B4 - - - - | A4 - D5 - F#5 - E5 D5 | E5 - - - C#5 - - - |
B4 - - F#5 - - A5 F#5 | G5 - - F#5 - D5 - - | F#5 - E5 - D5 - A4 - | C#5 - - - - - . .`);
const ch={D:[50,57,62,66],G:[43,55,59,62],Bm:[47,54,59,62],A:[45,57,61,64]};
const cA=['D','G','Bm','A','D','G','Bm','A'],cB=['G','A','D','Bm','G','A','D','D'],cC=['Bm','G','D','A','Bm','G','D','A'];
const a=[A,cA],b=[B,cB],c=[C,cC];
const songs={title:{bpm:96,form:[a,b],drums:0,tr:0},l0:{bpm:118,form:[a,a,b,a,b],drums:1,tr:0},l1:{bpm:126,form:[b,a,c,a],drums:2,tr:2},l2:{bpm:118,form:[c,c,b,c,a],drums:2,tr:-2}};
const pick=[0,2,1,3,2,1,3,2,0,2,3,1,2,3,1,2];
function pulse(d){const n=32,r=new Float32Array(n),i=new Float32Array(n);for(let k=1;k<n;k++)r[k]=2*Math.sin(k*Math.PI*d)/(k*Math.PI);return ac.createPeriodicWave(r,i)}
function init(){
 if(ac){if(ac.state!=='running')ac.resume();return}
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 const K=window.AudioContext||window.webkitAudioContext;if(!K)return;
 ac=new K();master=ac.createGain();master.gain.value=on?.8:0;
 const lim=ac.createDynamicsCompressor();master.connect(lim);lim.connect(ac.destination);
 mus=ac.createGain();mus.gain.value=.55;mus.connect(master);sfx=ac.createGain();sfx.gain.value=.6;sfx.connect(master);
 echo=ac.createDelay(1);echo.delayTime.value=.25;const fb=ac.createGain();fb.gain.value=.28;echo.connect(fb);fb.connect(echo);const w=ac.createGain();w.gain.value=.3;echo.connect(w);w.connect(mus);
 const L=ac.sampleRate;noise=ac.createBuffer(1,L,L);const d=noise.getChannelData(0);let v=0;for(let i=0;i<L;i++){if(i%3===0)v=Math.random()>.5?1:-1;d[i]=v}
 p25=pulse(.25);p12=pulse(.125);ac.resume();timer=setInterval(tick,40);song();
}
function tone(t,m,d,vol,wave,out,o={}){
 const s=ac.createOscillator(),g=ac.createGain();wave==='tri'?s.type='triangle':wave==='sq'?s.type='square':s.setPeriodicWave(wave);
 s.frequency.setValueAtTime(hz(o.from??m),t);if(o.from!=null)s.frequency.exponentialRampToValueAtTime(hz(m),t+(o.slide||d));
 if(o.vib&&d>.35){const l=ac.createOscillator(),q=ac.createGain();l.frequency.value=5.5;q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(hz(m)*.012,t+.35);l.connect(q);q.connect(s.frequency);l.start(t);l.stop(t+d+.05)}
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.linearRampToValueAtTime(vol*.6,t+Math.min(.09,d*.5));g.gain.setValueAtTime(vol*.6,t+Math.max(d*.7,.01));g.gain.linearRampToValueAtTime(0,t+d);
 s.connect(g);g.connect(out);if(o.echo)g.connect(echo);s.start(t);s.stop(t+d+.02)}
function hit(t,d,vol,f,out,type='highpass'){const s=ac.createBufferSource(),g=ac.createGain(),q=ac.createBiquadFilter();s.buffer=noise;q.type=type;q.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(q);q.connect(g);g.connect(out);s.start(t,Math.random()*.5);s.stop(t+d)}
function tick(){
 if(!ac||ac.state!=='running'||!track||waiting||(useUser&&user))return;
 const S=songs[track],q=60/S.bpm/4;if(next<ac.currentTime-.3)next=ac.currentTime+.05;
 while(next<ac.currentTime+.18){
  const bar=Math.floor(step/16),sec=S.form[Math.floor(bar/8)%S.form.length],bb=bar%8,i=step%16,k=ch[sec[1][bb]],t=next,tr=S.tr;
  if(i%2===0){const n=sec[0][bb*8+i/2];if(n)tone(t,n[0]+tr,n[1]*q*2*.95,.2,p25,mus,{vib:1,echo:1,from:track==='l2'&&n[1]>2?n[0]+tr-2:undefined,slide:.09})}
  if(!(i%2)||S.drums===2||!S.drums)tone(t,k[pick[i]]+tr+(pick[i]?0:12),q*1.6,.07,p12,mus);
  if(S.drums?(i%4===0||i===6||i===14):i===0)tone(t,k[0]+tr-(k[0]>48?12:0)+(i===14?7:0),q*(S.drums?2.6:12),.34,'tri',mus);
  if(S.drums){
   if(i===0||i===8||(S.drums===2&&i===10))tone(t,28,.13,.5,'tri',mus,{from:60,slide:.09});
   if(i===4||i===12){hit(t,.11,.2,1500,mus,'bandpass');hit(t+.012,.08,.14,2200,mus)}
   if(i%2===0)hit(t,i%4===2?.05:.025,.05,7000,mus)}
  step++;next+=q}}
/* The Rock Rider theme: 64 bars at 123 BPM. music.mp3 has .1 s of overlap at each end so it loops without a gap.
   Any other mp3 simply loops whole. If it cannot load, the built-in chip tune plays instead. */
const LOOP=64*4*60/123;
let waiting=true;const file=fetch('music.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>null);
async function song(){const b=await file;if(b)try{user=await new Promise((ok,no)=>ac.decodeAudioData(b,ok,no));useUser=true}catch(e){}waiting=false;startUser();window.dispatchEvent(new Event('song'))}
function startUser(){if(userSrc){try{userSrc.stop()}catch(e){}userSrc=null}if(!ac||!user||!useUser)return;userSrc=ac.createBufferSource();userSrc.buffer=user;userSrc.loop=true;const own=Math.abs(user.duration-LOOP-.2)<.15;if(own){userSrc.loopStart=.1;userSrc.loopEnd=.1+LOOP}const g=ac.createGain();g.gain.value=1.1;userSrc.connect(g);g.connect(mus);userSrc.start(0,own?.1:0)}
const fx={
 jump:t=>tone(t,74,.16,.22,'sq',sfx,{from:58,slide:.14}),
 star:t=>{tone(t,83,.05,.2,p25,sfx);tone(t+.05,90,.14,.2,p25,sfx)},
 trick:t=>tone(t,86,.22,.13,p12,sfx,{from:62,slide:.2}),
 land:t=>hit(t,.09,.3,500,sfx,'lowpass'),
 nice:t=>[74,78,81,86].forEach((m,i)=>tone(t+i*.045,m,.09,.17,p25,sfx)),
 crash:t=>{hit(t,.3,.5,900,sfx,'lowpass');tone(t,38,.35,.25,'sq',sfx,{from:62,slide:.3})},
 boing:t=>{tone(t,81,.24,.22,'sq',sfx,{from:50,slide:.2})},
 bop:t=>{tone(t,55,.08,.25,'sq',sfx,{from:72,slide:.07});tone(t+.07,79,.1,.2,'sq',sfx)},
 piece:t=>[69,74,78,81,86,90].forEach((m,i)=>tone(t+i*.07,m,.16,.2,p25,sfx,{echo:1})),
 snap:t=>{hit(t,.04,.6,3000,sfx);hit(t+.08,.06,.5,1800,sfx)},
 win:t=>[[62,0],[66,.12],[69,.24],[74,.36],[71,.54],[74,.66],[78,.78],[81,.96]].forEach(([m,d])=>{tone(t+d,m,.2,.2,p25,sfx,{echo:1});tone(t+d,m-12,.2,.2,'tri',sfx)}),
 tap:t=>tone(t,79,.05,.15,'sq',sfx)};
return{init,play(k){if(track!==k){track=k;step=0;next=ac?ac.currentTime+.08:0}},fx(k){if(ac&&ac.state==='running')fx[k](ac.currentTime)},
 toggle(){on=!on;if(master)master.gain.value=on?.8:0;return on},get on(){return on},
 use(v){useUser=v;startUser()},get mine(){return !!user&&useUser},get has(){return !!user},
 duck(v){if(mus)mus.gain.value=v?.2:.55},hush(h){if(ac)h?ac.suspend():ac.resume()}}
})();
