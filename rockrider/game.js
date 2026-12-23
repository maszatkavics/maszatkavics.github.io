'use strict';
{
const $=i=>document.getElementById(i),stage=$('stage'),cv=$('c'),H=200;
let W=400,cx2=cv.getContext('2d'),g=cx2,U=2,rot=false;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};

/* ---------- saved progress ---------- */
let save={pieces:[],open:1,best:[0,0,0],seen:false};
try{const s=JSON.parse(localStorage.getItem('rockrider'));if(s&&s.pieces)save=Object.assign(save,s)}catch(e){}
const store=()=>{try{localStorage.setItem('rockrider',JSON.stringify(save))}catch(e){}};

/* ---------- layout: always sideways, even when the phone is held upright ---------- */
function layout(){
 const vw=innerWidth,vh=innerHeight;rot=vh>vw;
 let w=rot?vh:vw,h=rot?vw:vh;const fw=Math.min(w,h*2.5),fh=Math.min(h,w/1.45);
 U=fh/H;W=Math.round(fw/U);stage.style.width=fw+'px';stage.style.height=fh+'px';stage.style.setProperty('--u',U+'px');
 stage.style.transform=rot?`translate(${(vw+fh)/2}px,${(vh-fw)/2}px) rotate(90deg)`:`translate(${(vw-fw)/2}px,${(vh-fh)/2}px)`;
 cv.width=W;cv.height=H;g.imageSmoothingEnabled=false;bg=null}
let bg=null;

/* ---------- pixel text ---------- */
const tc=new Map();
function glyphs(s,col,sc,out){
 const k=s+col+sc+out;let c=tc.get(k);if(c)return c;
 const w=s.length*8||1,a=mk(w,10),q=a.getContext('2d',{willReadFrequently:true});q.font='8px PS2P';q.textBaseline='top';q.fillStyle='#fff';q.fillText(s,0,1);
 const d=q.getImageData(0,0,w,10).data;c=mk((w+2)*sc,(12)*sc);const z=c.getContext('2d');
 const on=(x,y)=>x>=0&&y>=0&&x<w&&y<10&&d[(y*w+x)*4+3]>110;
 for(let y=-1;y<11;y++)for(let x=-1;x<=w;x++){
  if(on(x,y))z.fillStyle=Array.isArray(col)?col[clamp(Math.floor(y*col.length/9),0,col.length-1)]:col;
  else if(out&&(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1)||on(x-1,y-1)||on(x+1,y-1)))z.fillStyle=out;else continue;
  z.fillRect((x+1)*sc,(y+1)*sc,sc,sc)}
 if(tc.size>260)tc.clear();tc.set(k,c);return c}
function text(s,x,y,col='#fff6dc',sc=1,al=0,out='#1a1420'){const c=glyphs(s,col,sc,out);g.drawImage(c,Math.round(x-(al===1?c.width/2:al===2?c.width:0)),Math.round(y))}

/* ---------- sprites ---------- */
const PAL={K:'#1a1420',R:'#e23b2e',r:'#a3241f',W:'#fff6ee',N:'#22337a',n:'#5b74c8',S:'#ffd0a6',s:'#e79f78',L:'#c2e234',l:'#8bb01e',J:'#3f63a0',j:'#2c4778',B:'#6f93c4',O:'#f96a22',o:'#b8420e',G:'#8d8a94',g:'#4c4954',Y:'#ffd23e',y:'#e09a1c',P:'#f28d8d',D:'#2b2730',d:'#48424f',T:'#8a5a34',t:'#5d3a20',H:'#caa06a',A:'#b9c0cc',a:'#7d8698',E:'#43b04a',e:'#2a7a3c'};
function spr(rows,line=true){const h=rows.length,w=Math.max(...rows.map(r=>r.length)),c=mk(w+2,h+2),q=c.getContext('2d');
 rows.forEach((r,y)=>[...r].forEach((k,x)=>{if(PAL[k]){q.fillStyle=PAL[k];q.fillRect(x+1,y+1,1,1)}}));return line?outline(c):c}
function outline(c){const w=c.width,h=c.height,q=c.getContext('2d'),im=q.getImageData(0,0,w,h),d=im.data,o=new Uint8Array(w*h);
 for(let i=0;i<w*h;i++)o[i]=d[i*4+3]>0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(o[i])continue;if((x&&o[i-1])||(x<w-1&&o[i+1])||(y&&o[i-w])||(y<h-1&&o[i+w])){d[i*4]=26;d[i*4+1]=20;d[i*4+2]=32;d[i*4+3]=255}}
 q.putImageData(im,0,0);return c}
const HEAD=['....RRRRR.....','..RRWWRRRRR...','.RRWWRRRWWRR..','.RRRRRRRRRRRR.','rRRRRRRRRRRRRR','.NnNNWNNnNNW..','.NNWNNnNWNNn..','.NsSSSSSSSSS..','..sSSSKSSKSS..','..sPSSKSSKSP..','...SSSSrrSS...','....sSSSSS....'];
const DOG=[['...........DD..','D.........DDDD.','DD........DKDDD','.DDDDDDDDDDDRR.','..DDDDDDDDDD...','..DDDDDDDDDD...','..DD.D..D.DD...','.DD...DD...D...'],['D..........DD..','DD........DDDD.','.D........DKDDD','.DDDDDDDDDDDDD.','..DDDDDDDDDDRR.','..DDDDDDDDDD...','...DDD..DDD....','...D.D..D.D....']];
const S={
 star:spr(['....W....','...WYW...','...YYY...','WWYYYYYWW','.WYYYYYy.','..YYYYy..','..YYYYy..','.YYy.yYy.','.y.....y.']),
 hog:[spr(['....t.t.t....','..tTtTtTtT...','.tTtTtTtTtT..','tTtTtTtTtTHH.','TtTtTtTtTHKHH','tTtTtTtTHHHHK','.HHHHHHHHHH..','..s.s...s.s..']),spr(['....t.t.t....','..tTtTtTtT...','.tTtTtTtTtT..','tTtTtTtTtTHH.','TtTtTtTtTHKHH','tTtTtTtTHHHHK','.HHHHHHHHHH..','.s...s.s...s.'])],
 crow:[spr(['.dd..........','.ddd....DDD..','..dddd.DDWD..','DDDdddDDDDDYY','.DDDDDDDDDD..','...DDDDDD....','.....Y.Y.....']),spr(['........DDD..','.......DDWD..','DDDDDDDDDDDYY','.DDDDddDDDD..','...dddDDD....','..ddd........','.dd..........'])],
 wolf:[spr(['...........a..a..','..........aaaaa..','A.........aAKaaA.','aA......aaaaaaaDD','.aaaaaaaaaaAAAA..','..aaaaaaaaaaA....','..aaaaaaaaaaa....','..aAAAAAAAaa.....','..aa.a..aa.a.....','.aa...a..a..a....','.a....a..a..a....']),spr(['...........a..a..','..........aaaaa..','A.........aAKaaA.','aA......aaaaaaaDD','.aaaaaaaaaaAAAA..','..aaaaaaaaaaA....','..aaaaaaaaaaa....','..aAAAAAAAaa.....','...aa.....aa.....','...a.a...a.a.....','..a..a...a..a....'])],
 sit:spr(['....a..a.....','...aaaaa.....','...aKaKaa....','...aaDaaa....','....AAAaa....','....AAaaaa...','....AAaaaaa..','....Aaaaaaa.a','....a.aaaaaa.','....a.aaaaa..']),
 dog:DOG.map(d=>spr(d)),
 log:spr(['..TTTTTTTTTT...','.TTtTTTTTTHHT..','TTTTTTttTHTTHT.','tTTTTTTTTHTtTH.','TTtTTTTTTHTTHT.','.TTTTttTTTHHT..','..tttttttttt...']),
 tire:spr(['...DDDDDDDDDDDD...','.DDdddddddddddDDD.','DDdOOdddddddOOddDD','DDDDDDDDDDDDDDDDDD','.DDDDDDDDDDDDDDDD.','...DDDDDDDDDDDD...']),
 heart:spr(['.RR.RR.','RRRRRRR','RRRRRRR','.RRRRR.','..RRR..','...R...']),
 cam:spr(['...ggg......','.DDDDDDDDDD.','DDDDaaaDDYDD','DDDaWAaaDDDD','DDDaAaaaDDDD','DDDDaaaDDDDD','.DDDDDDDDDD.'])};
/* the rider: drawn limb by limb so each pose shares one body */
function rider(pose,f){
 const c=mk(56,56),q=c.getContext('2d'),B=46,X=28;
 const px=(x,y,k)=>{q.fillStyle=PAL[k];q.fillRect(Math.round(x),Math.round(y),1,1)};
 const line=(x0,y0,x1,y1,w,k,k2)=>{const n=Math.ceil(Math.hypot(x1-x0,y1-y0)*2);for(let i=0;i<=n;i++){const x=lerp(x0,x1,i/n),y=lerp(y0,y1,i/n);for(let a=0;a<w;a++)for(let b=0;b<w;b++)px(x-w/2+a+.5,y-w/2+b+.5,k2&&(b===w-1||a===0)?k2:k)}};
 const wheel=(x,y)=>{for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const d=Math.hypot(i,j);if(d<6.6)px(x+i,y+j,d>4.4?(d>5.6?'D':'d'):d<1.6?'G':'')}
  for(let a=0;a<5;a++){const t=a*1.2566+f*.7;for(let r=1;r<5;r++)px(x+Math.cos(t)*r,y+Math.sin(t)*r,'D')}};
 const rx=X-10,fx=X+10,wy=B-7;
 let hip=[X-5,B-17],sh=[X-1,B-27],hd=[X-5,B-42],hand=[X+6,B-22],foot=[X-4+[0,3,6,3,0,-4][f%6],B-1-[0,0,1,3,4,2][f%6]],knee=[X+1,B-10];
 if(pose==='air'){hip=[X-7,B-19];sh=[X-3,B-29];hd=[X-7,B-43];foot=[X-1,B-8];knee=[X+2,B-14]}
 if(pose==='wheelie'){hip=[X-7,B-17];sh=[X-6,B-28];hd=[X-12,B-42];foot=[X-9,B-1];knee=[X-2,B-9]}
 if(pose==='super'){hip=[X-11,B-26];sh=[X-1,B-28];hd=[X-1,B-41];foot=[X-24,B-29];knee=[X-17,B-26]}
 wheel(rx,wy);wheel(fx,wy);
 line(foot[0]+3,foot[1]-1,knee[0]+2,knee[1],3,'j');line(knee[0]+2,knee[1],hip[0]+2,hip[1],3,'j');
 line(rx,wy,X-4,B-12,2,'o');line(X-5,B-11,X+6,B-18,4,'O','o');line(X+6,B-20,fx,wy,2,'g');line(X+4,B-22,X+7,B-22,2,'D');
 line(X-8,B-15,X-3,B-15,2,'D');
 line(hip[0],hip[1],knee[0],knee[1],4,'J','j');line(knee[0],knee[1],foot[0],foot[1]-2,3,'J','j');line(foot[0]-1,foot[1],foot[0]+3,foot[1],2,'B');
 line(hip[0],hip[1]-1,sh[0],sh[1],8,'L','l');line(hip[0]-3,hip[1]-1,hip[0]+3,hip[1]-1,2,'A');
 HEAD.forEach((r,y)=>[...r].forEach((k,x)=>{if(k!=='.')px(hd[0]+x,hd[1]+y,k)}));
 line(sh[0]+1,sh[1]+2,(sh[0]+hand[0])/2+1,(sh[1]+hand[1])/2+2,4,'L','l');line((sh[0]+hand[0])/2+1,(sh[1]+hand[1])/2+2,hand[0]-1,hand[1],3,'L');line(hand[0],hand[1],hand[0]+1,hand[1],2,'S');
 return outline(c)}
const dog2=(()=>{const a=PAL.D;PAL.D='#56628c';const o=[S.dog[0],S.dog[1]].map((_,i)=>spr(DOG[i]));PAL.D=a;return o})();
const R={ride:[0,1,2,3,4,5].map(f=>rider('ride',f)),roll:[0,1].map(f=>rider('air',f)),wheelie:[0,1].map(f=>rider('wheelie',f)),super:[rider('super',0)]};

/* ---------- levels ---------- */
const TH=[
 {name:'THE PARK',song:'l0',sky:['#8fd3f0','#a9def0','#c8ebee','#e8f4dc'],far:['#8fbf78','#7bb068'],mid:['#5d9a3a','#79b340','#a9c944','#d3c84a'],trunk:'#5b4634',grass:['#a5dc3c','#62ad2e','#3c7f28'],soil:['#7b5636','#8d6540','#65462c'],hill:'#6aa84a'},
 {name:'THE ROCKS',song:'l1',sky:['#5a4a8c','#b05a7e','#f0805a','#ffc46a'],far:['#8d5570','#74476a'],mid:['#a8562c','#c9762c','#e09a3a','#7c4430'],trunk:'#3e2a34',grass:['#e0c24a','#a99632','#6d6a2c'],soil:['#75504a','#8a6054','#5b3c3e'],hill:'#91505c'},
 {name:'WOLF MOON',song:'l2',sky:['#0f1436','#1a2350','#2a3a70','#40588c'],far:['#1f2f58','#1a274a'],mid:['#16304a','#1d4054','#245260','#122840'],trunk:'#0e1a30',grass:['#5fc4a0','#2f8a80','#1d5a62'],soil:['#2c3352','#384064','#222844'],hill:'#1b3054'}];
let L=null,lv=0;
function build(n){
 const l={h:[],m:[],o:[],p:[],lamps:[],signs:[],th:TH[n]};let y=0,mat='g';
 const push=v=>{l.h.push(v);l.m.push(mat)};
 const fl=(n)=>{for(let i=0;i<n;i++)push(y)};
 const to=(n,d)=>{const a=y;for(let i=1;i<=n;i++)push(a+d*(.5-Math.cos(i/n*Math.PI)/2));y=a+d};
 const hump=(n,h)=>{for(let i=1;i<=n;i++)push(y-h*(.5-Math.cos(i/n*Math.PI*2)/2))};
 const ramp=(n,h)=>{for(let i=1;i<=n;i++)push(y-h*(i/n)**1.7)};
 const gap=(n)=>{for(let i=0;i<n;i++)push(9999)};
 const step=d=>{y+=d};const rock=()=>mat='r',turf=()=>mat='g';
 const X=()=>l.h.length;
 const add=(t,dx,up=0,e={})=>l.o.push(Object.assign({t,x:X()+dx,up,base:y},e));
 const row=(dx,up,n,sp=16)=>{for(let i=0;i<n;i++)add('star',dx+i*sp,up)};
 const arc=(dx,up,w,h,n)=>{for(let i=0;i<n;i++){const t=i/(n-1);add('star',dx+w*t,up+h*4*t*(1-t))}};
 const plank=(dx,up,w)=>l.p.push({x:X()+dx,w,y:y-up});
 const lamp=dx=>l.lamps.push(X()+dx);const sign=(a,b,w=230)=>l.signs.push({x:X(),w,a,b});
 const piece=(dx,up,k)=>add('piece',dx,up,{k:n*3+k});
 if(n===0){
  rock();fl(60);to(50,18);turf();sign('LEFT THUMB: RIDE','RIGHT THUMB: JUMP');fl(120);row(-80,10,4);lamp(20);fl(90);
  sign('A = JUMP','HOLD IT TO GO HIGHER');add('log',60);arc(28,22,66,26,5);fl(190);add('log',30);row(4,46,4);fl(120);hump(130,26);row(-90,48,3);
  sign('HOP THE HEDGEHOGS','');fl(60);add('hog',60,0,{r:24});fl(170);
  lamp(0);sign('HIT THE RAMP,','THEN PRESS B IN THE AIR!',250);fl(110);ramp(70,34);arc(6,54,130,40,7);fl(230);
  sign('LEFT + B: BACKFLIP','RIGHT + B: FRONTFLIP',300);fl(70);ramp(70,36);arc(10,56,140,42,7);fl(260);
  lamp(0);sign('HOLD B ON THE GROUND:','WHEELIE OVER LOGS!',330);fl(150);add('log',0);add('log',40);add('log',80);row(-20,14,8);fl(180);
  hump(120,30);hump(120,34);row(-175,56,3);row(-60,60,3);fl(80);
  lamp(0);add('tire',40);piece(48,128,0);arc(16,58,64,36,4);fl(150);
  gap(44);arc(-54,34,64,26,5);fl(150);add('hog',0,0,{r:30});fl(100);
  plank(20,38,90);row(36,48,5);plank(150,66,80);row(162,76,4);piece(262,96,1);fl(300);
  lamp(0);to(140,50);row(-110,22,5);hump(110,34);hump(110,34);row(-165,60,4);fl(90);add('log',0);add('log',46);row(-10,40,5);fl(150);ramp(70,40);arc(8,62,150,44,8);fl(260);add('tire',0);arc(8,70,110,50,6);fl(150);add('hog',0,0,{r:26});fl(130);gap(48);arc(-56,34,66,26,5);fl(120);
  lamp(0);to(90,-34);fl(60);ramp(50,24);arc(0,44,130,30,6);gap(70);step(20);fl(170);add('crow',0,34);fl(150);
  hump(100,24);hump(100,30);hump(100,24);row(-265,50,3);row(-165,56,3);row(-65,50,3);fl(100);
 }
 if(n===1){
  rock();fl(170);lamp(-40);row(-60,10,5);to(80,40);fl(60);sign('ROLL FAST DOWNHILL,','THEN FLY!',200);to(150,80);row(-130,24,6);fl(30);ramp(60,38);arc(8,60,160,44,8);fl(250);
  lamp(0);add('hog',30,0,{r:20});fl(110);step(-22);row(20,12,4);fl(110);step(-24);row(20,12,4);fl(120);step(-24);fl(150);gap(46);arc(-54,34,66,26,5);fl(130);gap(56);arc(-60,34,72,28,5);fl(110);
  lamp(0);sign('BOUNCE ON THE BIRDS','THEY DO NOT MIND',240);fl(80);add('crow',0,30);add('crow',70,46);add('crow',140,62);piece(196,122,0);row(-10,60,2);row(140,92,2);fl(330);
  to(120,60);to(100,-40);row(-190,26,5);fl(50);add('log',0);add('log',30);add('log',60);add('log',90);fl(170);
  lamp(0);sign('LAND A TRICK, HOLD B:','WHEELIES KEEP COMBOS',280);fl(90);ramp(60,38);arc(6,58,130,36,6);fl(220);hump(90,20);ramp(60,36);arc(6,56,130,36,6);fl(230);
  lamp(0);plank(10,36,60);plank(96,64,60);plank(182,92,70);row(110,74,3);row(20,46,3);piece(290,120,1);fl(130);add('hog',0,0,{r:40});fl(120);add('hog',0,0,{r:40});fl(120);
  step(-26);fl(120);gap(40);arc(-48,36,56,18,4);fl(130);gap(46);arc(-54,40,60,18,4);step(-14);fl(140);gap(46);step(26);fl(140);
  lamp(0);to(120,50);hump(120,38);hump(120,38);row(-180,64,4);add('crow',40,34);fl(150);ramp(60,40);arc(6,62,150,44,8);fl(270);for(let i=0;i<4;i++)add('log',i*34);fl(260);
  lamp(0);add('tire',30);add('tire',110);arc(20,70,110,50,7);fl(250);to(170,90);row(-150,22,6);ramp(70,42);arc(6,66,180,46,9);fl(300);hump(110,30);fl(80);
 }
 if(n===2){
  fl(180);lamp(-50);row(-60,10,5);sign('BOP THE WOLVES','THEY JUST WANT TO PLAY',240);fl(100);add('wolf',0,0,{r:30});fl(150);add('wolf',0,0,{r:44});fl(100);
  hump(120,34);hump(110,40);row(-180,58,3);row(-70,64,3);fl(70);lamp(0);rock();step(-22);fl(130);gap(46);arc(-54,36,62,22,4);fl(130);gap(48);arc(-56,36,64,22,4);step(-10);fl(140);gap(50);step(20);arc(-58,44,66,22,4);turf();fl(150);
  lamp(0);to(160,90);row(-140,24,6);ramp(64,44);arc(8,68,170,50,9);fl(290);add('log',-30);add('hog',50,0,{r:16});add('log',110);fl(200);
  lamp(0);add('tire',20);plank(56,84,70);row(66,94,4);plank(160,104,60);piece(190,122,0);add('crow',250,70);fl(330);
  rock();to(90,-50);fl(40);add('wolf',20,0,{r:18});fl(80);gap(60);arc(-66,36,74,26,5);fl(80);add('hog',-34,0,{r:10});ramp(50,30);gap(96);arc(-104,50,112,34,6);step(30);fl(160);turf();
  lamp(0);add('crow',0,32);add('crow',80,40);add('crow',160,48);row(-4,62,2);row(76,72,2);row(156,80,2);gap(170);fl(170);
  lamp(0);add('wolf',60,0,{r:30});add('wolf',190,0,{r:30});row(40,54,12);fl(280);to(110,-30);to(150,70);row(-130,24,6);ramp(60,42);arc(6,64,170,48,9);fl(290);for(let i=0;i<3;i++)add('log',i*40);fl(210);
  lamp(0);to(120,60);ramp(60,40);arc(6,62,170,50,8);piece(108,150,1);fl(250);ramp(60,40);arc(6,62,170,46,8);fl(260);hump(90,24);hump(90,28);hump(90,24);fl(60);add('wolf',0,0,{r:40});fl(90);add('wolf',0,0,{r:40});fl(120);
 }
 /* finish: the rock from the photo */
 rock();lamp(20);fl(90);to(60,-16);l.fin=X()+34;fl(34);for(let i=1;i<=46;i++)push(y-46*Math.sin(i/46*Math.PI/2));y-=46;fl(400);
 l.len=X();let last=0;l.b=l.h.map(v=>v>9000?last:last=v);
 const mn=Math.min(...l.b),mx=Math.max(...l.b);l.oy=170-mn;l.H=Math.ceil(mx-mn)+170+150;
 for(let i=0;i<l.len;i++){l.b[i]+=l.oy;if(l.h[i]<9000)l.h[i]+=l.oy}
 l.p.forEach(p=>p.y+=l.oy);
 l.o.forEach(o=>{o.x=Math.round(o.x);const gy=['star','piece','crow'].includes(o.t)?o.base+l.oy:l.b[o.x];o.y=gy-o.up;o.x0=o.x;o.y0=o.y;o.d=-1});
 l.stars=l.o.filter(o=>o.t==='star').length;
 l.ch=[];return l}
const at=x=>L.h[clamp(Math.round(x),0,L.len-1)];
function chunk(i){
 if(L.ch[i])return L.ch[i];const w=256,c=mk(w,L.H),q=c.getContext('2d'),im=q.createImageData(w,L.H),d=im.data,t=L.th;
 const rgb=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
 const G=t.grass.map(rgb),D=t.soil.map(rgb),RK=(lv===2?['#8fa3c0','#6c7f9f','#4c5b7a','#2a3350']:lv===1?['#f0d2b0','#c4a08c','#92706c','#543e4a']:['#dcd8c8','#aea998','#827d70','#4d4a44']).map(rgb),mo=rgb(lv===2?'#5fc4a0':'#a8bf4e');
 for(let x=0;x<w;x++){const wx=i*256+x;if(wx>=L.len)break;const h=L.h[wx];if(h>9000)continue;const r=L.m[wx]==='r',top=Math.round(h);
  const edge=(L.h[wx-1]>9000||L.h[wx+1]>9000);
  for(let y=top;y<L.H;y++){const k=y-top;let c;
   if(r){/* boulders: nearest-cell pattern with dark seams and lichen */
    let a=99,b=99,id=0;const gx=Math.floor(wx/15),gy=Math.floor(y/11);
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){const cx=(gx+u+hash(gx+u,gy+v))*15,cy=(gy+v+hash(gy+v,gx+u+99))*11,e=Math.hypot((wx-cx)*.8,y-cy);if(e<a){b=a;a=e;id=(wx-cx)*.6+(y-cy)}else if(e<b)b=e}
    c=b-a<1.2?RK[3]:id<-3?RK[0]:id<3?RK[1]:RK[2];const z=hash(wx,y);if(z>.93)c=RK[2];if(z<.03)c=RK[3];if(k<1)c=RK[0];if(k<4&&hash(wx>>2,y>>1)>.72)c=mo}
   else{const e=4+((hash(wx>>1,7)*4)|0);if(k<2)c=G[0];else if(k<e)c=G[1];else if(k<e+2)c=G[2];else{const z=hash(wx>>1,y>>1);c=z>.94?D[1]:z<.08?D[2]:D[0];if(hash(wx>>3,y>>2)>.955)c=D[1]}}
   if(edge&&k>1)c=r?RK[3]:D[2];
   const s=k>60?.72:k>36?.86:1,j=(y*w+x)*4;d[j]=c[0]*s;d[j+1]=c[1]*s;d[j+2]=c[2]*s;d[j+3]=255}
  if(!r&&hash(wx,3)>.55){const n=1+(hash(wx,5)*3|0);for(let k=1;k<=n;k++){const j=((top-k)*w+x)*4;d[j]=G[k>1?0:1][0];d[j+1]=G[k>1?0:1][1];d[j+2]=G[k>1?0:1][2];d[j+3]=255}}
  if(!r&&hash(wx,11)>.985&&lv<2&&!edge){const j=((top-4)*w+x)*4;[[0,-w*4,4,-4,w*4],[255,240,200]][0].forEach(o=>{d[j+o]=255;d[j+o+1]=o?246:200;d[j+o+2]=o?238:60;d[j+o+3]=255})}}
 q.putImageData(im,0,0);return L.ch[i]=c}

/* ---------- parallax ---------- */
function makeBg(){
 seed=77+lv*13;const t=TH[lv],sky=mk(W,H),q=sky.getContext('2d'),n=t.sky.length;
 for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){const f=clamp(y/150*(n-1),0,n-1.01),i=f|0,b=[[0,2],[3,1]][(y>>1)&1][(x>>1)&1]/4+.12;q.fillStyle=t.sky[f-i>b?Math.min(i+1,n-1):i];q.fillRect(x,y,2,2)}
 const disc=(c,x,y,r)=>{for(let j=-r;j<=r;j++){const w=Math.floor(Math.sqrt(r*r-j*j));c.fillRect(Math.round(x)-w,Math.round(y)+j,w*2,1)}};
 if(lv===2){for(let i=0;i<70;i++){q.fillStyle=rnd()>.7?'#fff':'#8fa6d8';q.fillRect(rnd()*W|0,rnd()*110|0,1,1)}q.fillStyle='#33457c';disc(q,W*.7,52,37);q.fillStyle='#f6f0cf';disc(q,W*.7,52,29);q.fillStyle='#ddd5ae';[[-10,-8,6],[8,6,8],[-6,12,4],[13,-11,4]].forEach(a=>disc(q,W*.7+a[0],52+a[1],a[2]))}
 if(lv===1){q.fillStyle='#ffd98a';disc(q,W*.62,104,30);q.fillStyle='#fff0b8';disc(q,W*.62,104,24)}
 if(lv===0)for(let i=0;i<5;i++){const x=rnd()*W,y=18+rnd()*46;q.fillStyle='#dff3f4';disc(q,x,y+3,9);disc(q,x+12,y+5,7);q.fillStyle='#fff';disc(q,x,y,9);disc(q,x+12,y+2,7);disc(q,x-11,y+3,6)}
 const strip=(f)=>{const c=mk(640,260);f(c.getContext('2d'));return c};
 const far=strip(z=>{for(let k=0;k<2;k++){z.fillStyle=t.far[k];for(let x=0;x<640;x++){const a=x/640*Math.PI*2,h=(lv===1?Math.abs(Math.sin(a*5+k))*34+Math.sin(a*9)*6:Math.sin(a*3+k*2)*16+Math.sin(a*7+k)*7)+(k?18:44);z.fillRect(x,Math.round(92-h+k*18),1,260)}
   if(lv===2)for(let i=0;i<46;i++){const x=rnd()*640|0,h=14+rnd()*20|0,y=70+k*20;for(let j=0;j<h;j++)z.fillRect(x-(j*.34|0),y-h+j,(j*.34|0)*2+1,1)}}});
 const mid=strip(z=>{for(let i=0;i<13;i++){const x=Math.round(i*49+rnd()*20),top=26+rnd()*26|0,lean=(rnd()-.4)*30;
   if(lv===2){const h=100+rnd()*40|0;for(let j=0;j<h;j++){const w=(((j%17)/17*.5+.5)*j*.25)|0;z.fillStyle=(j%17)<4?t.mid[2]:t.mid[(i%2)?0:1];z.fillRect(x-w,190-h+j-30,w*2+1,1)}z.fillStyle=t.trunk;z.fillRect(x-2,158,5,102);continue}
   z.fillStyle=t.trunk;for(let j=0;j<220;j++){const w=5+(j>120?2:0);z.fillRect(Math.round(x+lean*(1-j/200)),top+20+j,w,1)}
   for(let k=0;k<4;k++)for(let b=0;b<16;b++){z.fillStyle=t.mid[k];const a=rnd()*6.28,r=rnd()*(24-k*3);disc(z,x+lean+Math.cos(a)*r*1.35,top+10-k*3+Math.sin(a)*r*.8,(7-k*1.6)|0)}
   for(let b=0;b<60;b++){z.fillStyle=t.mid[rnd()*4|0];z.fillRect(x+lean+(rnd()-.5)*70|0,top+10+(rnd()-.5)*44|0,2,1)}}
  z.fillStyle=t.hill;for(let x=0;x<640;x++){const a=x/640*Math.PI*2;z.fillRect(x,Math.round(150+Math.sin(a*4)*7+Math.sin(a*11)*3),1,120)}});
 bg={sky,far,mid}}
const wrap=(im,o,y)=>{o=((o%640)+640)%640;for(let x=-Math.floor(o);x<W;x+=640)g.drawImage(im,x,y)};

/* ---------- game state ---------- */
let mode='title',p,cam,parts=[],pops=[],fr=0,shake=0,flash=0,pic=0,res=null,titleT=0,trans=0,hist=[],got=[];
const held={l:0,r:0,a:0,b:0};let pa=0,pb=0;
function start(n){lv=n;L=build(n);bg=null;parts=[];pops=[];hist=[];got=[];pic=0;res=null;
 p={fall:0,x:46,y:at(46),vx:0,vy:0,vg:0,air:0,ang:0,wh:0,wt:0,wcd:0,tr:null,co:0,jb:0,inv:0,crash:0,st:0,score:0,bank:0,mul:0,ct:0,best:0,crashes:0,safe:46,spin:0,land:0,tricks:0,t:0,intro:n===0&&!save.seen?70:0};
 cam={x:0,y:p.y-118};mode='play';trans=1;show(null);stage.classList.add('play');Snd.play(TH[n].song);Snd.duck(false)}
const pop=(s,x,y,c='#ffd23e')=>pops.push({s,x,y,c,t:0});
const puff=(x,y,n,c,v=1.4)=>{for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*v*2,vy:-Math.random()*v,c:Array.isArray(c)?c[Math.random()*c.length|0]:c,t:18+Math.random()*16|0,s:Math.random()>.6?2:1})};
const surf=(x,y)=>{let b=at(x);for(const q of L.p)if(x>=q.x&&x<=q.x+q.w&&q.y>=y-4&&q.y<b)b=q.y;return b};
function crash(why){
 if(p.inv||p.crash||pic)return;p.crash=52;p.crashes++;p.tr=null;p.wh=0;p.bank=0;p.mul=0;p.vy=-2.4;p.air=1;p.vx*=.45;shake=calm?0:8;Snd.fx('crash');
 const n=Math.min(5,p.st);p.st-=n;for(let i=0;i<n;i++)parts.push({x:p.x,y:p.y-14,vx:(Math.random()-.5)*4,vy:-2-Math.random()*2,star:1,t:45});puff(p.x,p.y-4,12,['#fff6dc',L.th.soil[1]],2);pop(why||'OOPS!',p.x,p.y-50,'#ff8a70')}
function jump(v){p.vy=v+clamp(p.vg,-2.2,0)*.75;p.air=1;p.co=0;p.jb=0;p.wh=0;p.hold=1;p.airT=0;Snd.fx('jump');puff(p.x-8,p.y,5,L.th.soil[1],1)}
function award(name,pts){p.mul++;p.bank+=pts;p.ct=30;p.tricks++;pop(name+' +'+pts,p.x,p.y-54);Snd.fx('nice')}
function endCombo(){if(p.bank>0){const s=Math.round(p.bank)*Math.max(1,p.mul);p.score+=s;if(s>p.best)p.best=s;if(p.mul>1)pop(p.mul+'X COMBO '+s,p.x,p.y-66,'#c2e234')}p.bank=0;p.mul=0}
function step(){
 fr++;p.t++;if(p.intro){p.intro--;return}
 if(p.inv)p.inv--;if(p.wcd)p.wcd--;if(p.land)p.land--;if(p.jb)p.jb--;if(pa)p.jb=8;
 if(pic){photo();return}
 const dir=p.crash?0:(held.r?1:0)-(held.l?1:0);
 if(p.crash){p.crash--;p.spin+=.24;if(!p.crash){p.inv=80;p.spin=0}}
 /* ---- ground ---- */
 if(!p.air){
  const a=at(p.x-9),b=at(p.x+9),h=surf(p.x,p.y),onP=h<at(p.x)-.5;let sl=0;
  if(!onP&&a<9000&&b<9000&&Math.abs(b-a)<34)sl=(b-a)/18;
  p.vx+=sl*.085;
  if(dir>0)p.vx+=p.vx<2.75?.085:0;else if(dir<0)p.vx-=p.vx>.2?.13:p.vx>-1.5?.07:0;else p.vx*=.985;
  if(p.vx>2.8)p.vx=Math.max(2.8,p.vx*.992);p.vx=clamp(p.vx,-1.7,4.3);
  const nx=clamp(p.x+p.vx,12,L.len-60),ny=surf(nx,p.y);
  if(ny<p.y-10){p.vx=p.vx>1.6?-.5:0;puff(p.x+8,p.y-6,2,'#fff6dc')}
  else{const by=p.y+p.vg+.24;p.x=nx;
   if(ny>by+1.1){p.air=1;p.vy=p.vg+.1;p.y=by;p.co=p.vg>-.6?7:0;p.hold=1;p.airT=0;p.wh=0}
   else{p.vg=clamp(ny-p.y,-3.4,3);p.y=ny}}
  p.ang=lerp(p.ang,clamp(Math.atan(sl),-.7,.7),.35);
  /* wheelie */
  if(held.b&&!p.wcd&&!p.air&&p.vx>.5){if(!p.wh&&p.ct)p.mul++;p.wh=Math.min(1,p.wh+.12);p.wt++;p.bank+=1.5;p.ct=30;if(p.wt%12===0)puff(p.x-10,p.y,1,'#fff6dc',.6);
   if(p.wt===60){pop('WHEELIE!',p.x,p.y-52);Snd.fx('trick')}
   if(p.wt>210){p.wcd=50;pop('WHOA!',p.x,p.y-52,'#ff8a70')}}
  else{p.wh=Math.max(0,p.wh-.15);if(p.wh===0){if(p.wt>30&&!p.mul)p.mul=1;p.wt=0}if(p.ct){if(!--p.ct)endCombo()}}
  if(!p.air&&at(p.x+50)<9000&&at(p.x-24)<9000&&at(p.x+24)<9000&&!onP&&!p.inv)p.safe=p.x;
  if(p.jb&&!p.air)jump(-4.5);
 }else{
 /* ---- air ---- */
  p.airT=(p.airT||0)+1;if(p.co){p.co--;if(p.jb&&!p.crash)jump(-4.5)}
  if(!held.a)p.hold=0;p.vy+=p.vy<0&&(p.hold||p.crash)?.135:.25;p.vy=Math.min(p.vy,5.5);
  if(!p.tr&&!p.crash){if(dir>0&&p.vx<2.7)p.vx+=.06;if(dir<0&&p.vx>-1.4)p.vx-=.07}
  if(pb&&!p.tr&&!p.crash&&!p.co){p.tr={k:held.l?'BACKFLIP':held.r?'FRONTFLIP':'SUPERMAN',t:0,n:held.l||held.r?32:26};Snd.fx('trick')}
  const nx=clamp(p.x+p.vx,12,L.len-60);
  if(at(nx)<p.y-7&&at(nx)<9000){p.vx*=-.15}else p.x=nx;
  const oy=p.y;p.y+=p.vy;
  if(p.tr&&++p.tr.t>=p.tr.n){award(p.tr.k,p.tr.k==='BACKFLIP'?300:p.tr.k==='FRONTFLIP'?250:150);p.tr=null}
  if(!p.tr)p.ang=lerp(p.ang,clamp(Math.atan2(p.vy,Math.abs(p.vx)+2.5)*.7,-.6,.5),.12);
  const s=surf(p.x,oy);
  if(p.vy>=0&&p.y>=s&&oy<=s+8||p.y>=at(p.x)&&at(p.x)<9000){
   const vy=p.vy;p.y=s;p.air=0;p.vg=0;p.vy=0;p.land=7;
   if(p.tr){const f=p.tr.t/p.tr.n;if(f>.78||p.tr.t<4){if(f>.78){pop('SKETCHY!',p.x,p.y-50);p.bank+=60;p.mul++;p.ct=30}p.tr=null}else{p.tr=null;crash('TOO LATE!')}}
   else if(!p.crash){Snd.fx('land');puff(p.x,p.y,Math.min(12,vy*3),L.th.soil[1],1);if(p.mul&&p.ct){p.vx=Math.min(4,p.vx+.5);puff(p.x-10,p.y-6,8,['#ffd23e','#f96a22'],1.6)}}
   if(p.crash)p.vx*=.8}
  if(p.y>L.b[Math.round(p.x)]+120){const n=Math.min(3,p.st);p.st-=n;p.crashes++;p.bank=0;p.mul=0;p.tr=null;p.crash=0;p.spin=0;Snd.fx('crash');p.x=p.safe;p.y=surf(p.safe,0);p.vx=0;p.vy=0;p.vg=0;p.air=0;p.inv=80;p.ang=0;trans=.6;hist=[];pop('TRY AGAIN!',p.x,p.y-50,'#ff8a70')}
 }
 /* ---- things ---- */
 for(const o of L.o){
  if(o.off||Math.abs(o.x-p.x)>300)continue;
  if(o.t==='hog'||(o.t==='wolf'&&!o.sit)){const s=o.t==='wolf'?.75:.3,nx=o.x+o.d*s;if(Math.abs(nx-o.x0)>(o.r||20)||at(nx)>9000)o.d*=-1;else o.x=nx;o.y=at(o.x)}
  if(o.t==='crow'){o.x=o.x0+Math.sin((fr+o.x0)*.03)*8;o.y=o.y0+Math.sin((fr+o.x0*3)*.05)*5+(o.dip=(o.dip||0)*.9)}
  const dx=Math.abs(o.x-p.x),py=p.y;
  if(o.t==='star'){if(dx<15&&o.y>py-46&&o.y<py+8&&!p.crash){o.off=1;p.st++;p.score+=10;Snd.fx('star');puff(o.x,o.y,5,['#fff','#ffd23e'],1.2)}}
  else if(o.t==='piece'){if(dx<18&&o.y>py-50&&o.y<py+10){o.off=1;take(o.k);puff(o.x,o.y,18,['#fff','#c2e234','#ffd23e'],2.4)}}
  else if(o.t==='tire'){if(dx<18&&p.air&&p.vy>0&&py>o.y-9){p.y=o.y-9;p.vy=held.a?-6.7:-5.8;p.hold=1;p.airT=0;p.tr=null;o.sq=8;Snd.fx('boing')}if(o.sq)o.sq--}
  else if(o.t==='log'){if(dx<15&&py>o.y-8&&!o.hit){if(p.wh>.4){o.hit=1;p.bank+=50;p.ct=30;p.mul++;pop('ROLLED IT +50',p.x,p.y-54);puff(o.x,o.y-4,10,['#8a5a34','#caa06a'],2);Snd.fx('bop');o.off=1}else crash('CLONK!')}}
  else if(!o.sit&&dx<(o.t==='wolf'?17:14)){const top=o.y-(o.t==='crow'?8:o.t==='wolf'?12:9),lo=o.t==='crow'?o.y+4:o.y;
   if(o.t!=='hog'&&p.air&&p.vy>-.5&&py>top-4&&py<top+12&&!p.crash){p.vy=held.a?-5:-4.2;p.y=top-4;p.hold=1;Snd.fx('bop');p.bank+=100;p.mul++;p.ct=30;pop('BOP! +100',o.x,o.y-28);if(o.t==='wolf')o.sit=1;else o.dip=22}
   else if(py>top+2&&py-24<lo)crash(o.t==='hog'?'OUCH!':'BONK!')}
 }
 if(p.x>=L.fin&&!p.crash){p.x=L.fin;if(!p.air){pic=1;p.vx=0;p.wh=0;p.tr=null;p.inv=0;endCombo();Snd.duck(true)}else p.vx=0}
 hist.push([p.x,p.y,p.ang]);if(hist.length>26)hist.shift()}
function take(k){got.push(k);if(!save.pieces.includes(k)){save.pieces.push(k);store()}Snd.fx('piece');pop('PHOTO PIECE!',p.x,p.y-60,'#c2e234')}
/* the finish: strike the pose from the photo */
function photo(){
 p.ang=lerp(p.ang,0,.2);
 if(pic===1){if(pb||(held.b&&p.t%8===0)){pic=2;p.pt=0;Snd.fx('trick')}}
 else if(pic===2){p.pt++;p.wh=Math.min(1.75,p.wh+.09);if(p.pt===46){flash=1;Snd.fx('snap');take(lv*3+2);p.score+=500}if(p.pt===70)Snd.fx('win');if(p.pt===150){pic=3;finish()}}
}
function finish(){
 if(lv<2)save.open=Math.max(save.open,lv+2);save.seen=true;const nb=p.score>save.best[lv];if(nb)save.best[lv]=p.score;store();
 stage.classList.remove('play');$('dT').textContent=['PARK: CLEARED!','ROCKS: CONQUERED!','THE WOLVES HOWL FOR YOU!'][lv];
 const mine=[0,1,2].filter(k=>save.pieces.includes(lv*3+k)).length;
 $('dS').innerHTML=[['STARS',p.st+' / '+L.stars],['TRICKS',p.tricks],['BEST COMBO',p.best],['SPILLS',p.crashes],['SCORE',p.score+(nb?' BEST!':'')]].map(r=>`<span>${r[0]}</span><span>${r[1]}</span>`).join('');
 $('dP').textContent=save.pieces.length===9?'ALL 9 PHOTO PIECES FOUND!':`PHOTO PIECES HERE: ${mine} / 3`;
 $('dN').style.display=lv<2||save.pieces.length===9?'':'none';$('dN').textContent=save.pieces.length===9?'OPEN THE PHOTO':'NEXT RIDE';mode='done';show('done')}

/* ---------- drawing ---------- */
const pix=new Image();pix.src='pixel.png';
function drawRider(x,y,ang,o){
 const sp=o.sp||0;let c,a=ang;
 if(o.crash){c=R.roll[0];a=sp}
 else if(o.tr){const f=o.tr.t/o.tr.n,e=f*f*(3-2*f);if(o.tr.k==='SUPERMAN')c=R.super[0];else{c=R.roll[0];a=ang+(o.tr.k==='BACKFLIP'?-1:1)*e*Math.PI*2}}
 else if(o.wh>.15){c=R.wheelie[(x>>3)&1]}
 else if(o.air)c=R.roll[(fr>>2)&1];else c=Math.abs(o.vx)<.15?R.ride[0]:R.ride[Math.floor(x/9)%6];
 g.save();
 if(o.wh>.05&&!o.tr&&!o.crash){g.translate(Math.round(x-10),Math.round(y-7));g.rotate(Math.round((a-o.wh*.62)*16)/16);g.drawImage(c,-18,-39)}
 else{g.translate(Math.round(x),Math.round(y-16));a=o.tr||o.crash?Math.round(a/.3927)*.3927:Math.round(a*14)/14;g.rotate(a);g.drawImage(c,-28,-30+(o.land>3?1:0))}
 g.restore()}
function lampPost(x,y,on){g.fillStyle='#1a1420';g.fillRect(x-2,y-64,5,64);g.fillStyle=lv===2?'#5d6c90':'#b4b2a8';g.fillRect(x-1,y-63,3,63);g.fillStyle=lv===2?'#7e8fb4':'#dad8cc';g.fillRect(x-1,y-63,1,63);
 g.fillStyle='#1a1420';g.fillRect(x-1,y-68,17,7);g.fillStyle='#8d8a94';g.fillRect(x,y-67,15,3);g.fillStyle=on?'#ffe680':'#cfd6d8';g.fillRect(x+3,y-64,12,2);
 if(on&&(lv||0)){g.fillStyle='rgba(255,230,128,.16)';g.beginPath();g.moveTo(x+3,y-62);g.lineTo(x+15,y-62);g.lineTo(x+34,y);g.lineTo(x-14,y);g.fill()}}
function draw(){
 if(!bg)makeBg();
 const tx=clamp(p.x-W*.36+clamp(p.vx,-1,3)*14,0,L.len-W-10),ty=clamp(p.y-(p.air?122:116),0,L.H-H);
 if(trans>.55||Math.abs(tx-cam.x)>260){cam.x=tx;cam.y=ty}
 cam.x=lerp(cam.x,tx,.12);const dy=ty-cam.y;if(!p.air||dy>14||dy<-34)cam.y=lerp(cam.y,ty,p.air?.1:.09);
 const sx=shake?(Math.random()*shake-shake/2)|0:0;if(shake)shake--;
 const X=Math.round(cam.x)+sx,Y=Math.round(cam.y);
 g.drawImage(bg.sky,0,0);const par=clamp((Y-L.H*.4)*-.12,-26,26);wrap(bg.far,X*.18,Math.round(44+par*.6));wrap(bg.mid,X*.42,Math.round(14+par));
 L.lamps.forEach(x=>{if(x>X-40&&x<X+W+20)lampPost(x-X,Math.round(at(x)-Y)+1,p.x>x-6)});
 /* photographer at the finish */
 const fx=L.fin-X;if(fx<W+80){const cy=Math.round(at(L.fin-72)-Y);g.drawImage(S.cam,fx-78,cy-33);g.fillStyle='#1a1420';g.fillRect(fx-72,cy-25,2,14);for(let i=0;i<12;i++){g.fillRect(fx-72-(i>>1),cy-12+i,1,1);g.fillRect(fx-71+(i>>1),cy-12+i,1,1)}}
 for(let i=X>>8;i<=(X+W)>>8;i++)if(i>=0&&i*256<L.len)g.drawImage(chunk(i),i*256-X,-Y);
 for(const q of L.p){const x=q.x-X,y=Math.round(q.y-Y);if(x>W||x+q.w<0)continue;g.fillStyle='#1a1420';g.fillRect(x-1,y-1,q.w+2,8);g.fillStyle='#c98a4a';g.fillRect(x,y,q.w,3);g.fillStyle='#8a5a34';g.fillRect(x,y+3,q.w,3);g.fillStyle='#5d3a20';for(let i=14;i<q.w;i+=18)g.fillRect(x+i,y,1,6);g.fillStyle='#1a1420';g.fillRect(x+7,y+7,3,5);g.fillRect(x+q.w-10,y+7,3,5)}
 for(const o of L.o){if(o.off)continue;const x=Math.round(o.x-X),y=Math.round(o.y-Y);if(x<-30||x>W+30)continue;
  const flip=(c,f,yy)=>{if(!f)return g.drawImage(c,x-(c.width>>1),yy);g.save();g.translate(x,yy);g.scale(-1,1);g.drawImage(c,-(c.width>>1),0);g.restore()};
  if(o.t==='star'){const w=[1,.8,.35,.8][((fr>>3)+(o.x>>4))&3],c=S.star;g.drawImage(c,Math.round(x-c.width*w/2),y-6,Math.round(c.width*w),c.height)}
  else if(o.t==='piece'){const b=Math.round(Math.sin(fr*.07)*3),k=o.k%9;g.fillStyle='rgba(255,255,255,.35)';const r=13+((fr>>3)&3);g.fillRect(x-r,y-1+b,r*2,2);g.fillRect(x-1,y-r+b,2,r*2);g.fillStyle='#1a1420';g.fillRect(x-11,y-10+b,22,22);g.fillStyle='#fffdf5';g.fillRect(x-10,y-9+b,20,20);if(pix.complete)g.drawImage(pix,(k%3)*107,(k/3|0)*80,106,80,x-8,y-7+b,16,13)}
  else if(o.t==='hog')flip(S.hog[(fr>>3)&1],o.d<0,y-9);
  else if(o.t==='wolf')o.sit?(flip(S.sit,p.x>o.x,y-11),g.drawImage(S.heart,x-4,y-24+((fr>>4)&1))):flip(S.wolf[(fr>>3)&1],o.d<0,y-12);
  else if(o.t==='crow')flip(S.crow[(fr>>3)&1],true,y-5);
  else if(o.t==='log')g.drawImage(S.log,x-8,y-8);
  else if(o.t==='tire')g.drawImage(S.tire,x-10,y-7+(o.sq>4?2:0),20,o.sq>4?6:8)}
 /* the black dog from the photo tags along */
 const d=hist[0];if(d&&!pic){const back=p.vx<-.1;const x=Math.round(d[0]-X-26),gy=surf(d[0]-26,d[1]-14),y=Math.round((gy>9000||gy<d[1]-12?d[1]:p.air||d[1]<gy-20?Math.min(d[1]+8,gy):gy)-Y);g.save();g.translate(x,y);if(back)g.scale(-1,1);g.drawImage((lv===2?dog2:S.dog)[Math.abs(p.vx)>.3?(fr>>2)&1:0],-8,-9);g.restore()}
 else if(pic){const x=Math.round(L.fin-X-46);g.drawImage((lv===2?dog2:S.dog)[(fr>>4)&1],x,Math.round(at(L.fin-40)-Y)-9)}
 if(!(p.inv&&(fr>>2)&1))drawRider(p.x-X,p.y-Y,p.ang,{air:p.air,tr:p.tr,crash:p.crash,sp:p.spin,wh:p.intro?1.5:p.wh,vx:p.vx,land:p.land});
 parts=parts.filter(q=>{q.x+=q.vx;q.y+=q.vy;q.vy+=.1;if(q.star)g.drawImage(S.star,q.x-X-5,q.y-Y-5);else{g.fillStyle=q.c;g.fillRect(Math.round(q.x-X),Math.round(q.y-Y),q.s,q.s)}return--q.t>0});
 if(!calm){seed=9;for(let i=0;i<14;i++){const a=rnd(),b=rnd(),x=((a*W*1.4-X*(.6+b*.3)-(lv===2?0:fr*.4))%(W+20)+W+20)%(W+20)-10,y=(b*H+(lv===2?Math.sin(fr*.02+i)*12:fr*(.25+a*.2)))%H;g.fillStyle=lv===2?(Math.sin(fr*.06+i*2)>0?'#e8ff8a':'#5b8a5a'):L.th.mid[i&3];g.fillRect(x|0,y|0,lv===2?1:3,lv===2?1:2)}}
 pops=pops.filter(q=>{q.t++;text(q.s,clamp(q.x-X,q.s.length*4+4,W-q.s.length*4-4),Math.max(26,q.y-Y-q.t*.35),q.c,1,1);return q.t<62});
 /* hud */
 g.drawImage(S.star,8,6);text(''+p.st,21,6);text(String(p.score).padStart(6,'0'),W/2,6,'#fff6dc',1,1);
 for(let k=0;k<3;k++){const h=save.pieces.includes(lv*3+k);g.fillStyle='#1a1420';g.fillRect(54+k*13,5,11,12);g.fillStyle=h?'#fffdf5':'#6d6872';g.fillRect(55+k*13,6,9,10);g.fillStyle=h?'#62ad2e':'#4c4954';g.fillRect(56+k*13,7,7,6)}
 if(p.bank>20&&p.mul)text(Math.round(p.bank)+(p.mul>1?' X'+p.mul:''),W/2,18,'#ffd23e',1,1);
 if(p.wt>8&&!pic){const x=Math.round(p.x-X-15),y=Math.round(p.y-Y+8),f=1-p.wt/210;g.fillStyle='#1a1420';g.fillRect(x,y,30,5);g.fillStyle=f<.3?'#e23b2e':'#c2e234';g.fillRect(x+1,y+1,28*f,3)}
 const s=L.signs.find(s=>p.x>=s.x-20&&p.x<s.x+s.w);if(s&&!pic&&!p.intro&&p.t>=110){const n=Math.max(s.a.length,s.b.length)*8+14,x=Math.round(W/2-n/2),h=s.b?27:16;g.fillStyle='#1a1420';g.fillRect(x-1,31,n+2,h+2);g.fillStyle='#fff6dc';g.fillRect(x,32,n,h);text(s.a,W/2,35,'#1a1420',1,1,null);if(s.b)text(s.b,W/2,46,'#a3241f',1,1,null)}
 if(pic===1){text('PHOTO SPOT!',W/2,30,['#fff6dc','#ffd23e','#f96a22'],2,1);if((fr>>4)&1)text('PRESS B: STRIKE THE POSE',W/2,56,'#fff6dc',1,1)}
 if(pic===2&&p.pt>60){text('GOT IT!',W/2,30,['#fff6dc','#c2e234','#62ad2e'],2,1)}
 if(p.t<110&&!pic){text(['1','2','3'][lv]+'. '+L.th.name,W/2,p.intro?34:30,['#fff6dc','#ffd23e','#f96a22'],2,1)}
 if(flash>0){g.fillStyle=`rgba(255,255,255,${flash})`;g.fillRect(0,0,W,H);flash-=calm?.2:.04}}
function mosaic(src,b){const w=Math.max(1,Math.ceil(W/b)),h=Math.max(1,Math.ceil(H/b)),c=mk(w,h),q=c.getContext('2d');q.drawImage(src,0,0,w,h);return[c,b]}
const snap=()=>{const c=mk(W,H);c.getContext('2d').drawImage(cv,0,0);return c};
function drawTitle(){
 titleT++;const pan=calm?0:Math.round(Math.sin(titleT*.012)*4),x=W-320,y=-36+pan;
 if(pix.complete&&pix.width){g.drawImage(pix,x,y);if(x>0){g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(pix,0,0);g.restore()}}
 const b=titleT<100&&!calm?[40,32,24,16,12,8,6,4,3,2,1][Math.min(10,titleT/9|0)]:1;
 if(b>1){const[c]=mosaic(snap(),b);g.imageSmoothingEnabled=false;g.drawImage(c,0,0,c.width*b,c.height*b);return}
 for(let i=0;i<190;i+=2){const a=clamp((190-i)/120,0,1);for(let yy=0;yy<H;yy+=2)if([[1,3],[4,2]][(yy>>1)&1][(i>>1)&1]/5<=a){g.fillStyle='rgba(20,28,16,.8)';g.fillRect(i,yy,2,2)}}
 const e=Math.min(1,(titleT-(calm?0:95))/24),k=calm?1:1-(1-e)**3;
 text('AMBRUS',lerp(-200,14,k),22,['#ffffff','#fff2a0','#ffd23e','#f9a022','#f4641e'],4);
 text('ROCK RIDER',lerp(-220,15,k),68,['#fff6dc','#c2e234','#8bb01e'],2);
 text(save.pieces.length+'/9 PHOTO PIECES',16,94,'#fff6dc')}

/* ---------- loop ---------- */
let last=0,acc=0;
function render(){
 if(mode==='title')drawTitle();
 else if(L){draw();if(trans>0){trans-=calm?.2:.04;const b=Math.max(1,Math.round(trans*26));if(b>1){const[c]=mosaic(snap(),b);g.imageSmoothingEnabled=false;g.drawImage(c,0,0,c.width*b,c.height*b)}}}}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(60,t-last);last=t;acc+=dt;let n=0;
 if(acc<15)return;
 while(acc>=15&&n<4){acc-=16.667;n++;if(mode==='play'){step();pa=pb=0}else if(mode==='done')fr++}if(acc<-16)acc=0;
 if(mode!=='pause')render()}

/* ---------- input: thumbs anywhere on their half of the screen ---------- */
const keys={};
function set(l,r,a,b){if(a&&!held.a)pa=1;if(b&&!held.b)pb=1;held.l=l;held.r=r;held.a=a;held.b=b;$('kl').classList.toggle('on',!!l);$('kr').classList.toggle('on',!!r);$('ka').classList.toggle('on',!!a);$('kb').classList.toggle('on',!!b)}
const mid=e=>{const r=e.getBoundingClientRect();return[(r.left+r.right)/2,(r.top+r.bottom)/2]};
function touches(e){
 if(mode!=='play')return;let l=0,r=0,a=0,b=0;const s=stage.getBoundingClientRect(),K=mid($('kl')),Q=mid($('kr')),A=mid($('ka')),B=mid($('kb'));
 for(const t of e.touches){if(t.target.closest&&t.target.closest('button'))continue;
  const x=rot?(t.clientY-s.top)/s.height:(t.clientX-s.left)/s.width;
  if(x<.5){const m=rot?(K[1]+Q[1])/2:(K[0]+Q[0])/2;(rot?t.clientY:t.clientX)<m?l=1:r=1}
  else{const da=Math.hypot(t.clientX-A[0],t.clientY-A[1]),db=Math.hypot(t.clientX-B[0],t.clientY-B[1]);da<db?a=1:b=1}}
 set(l,r,a,b)}
for(const k of['touchstart','touchmove','touchend','touchcancel'])stage.addEventListener(k,e=>{const ui=e.target.closest('button,label,input');if(!ui&&e.cancelable)e.preventDefault();touches(e)},{passive:false});
for(const k of['gesturestart','dblclick','contextmenu'])document.addEventListener(k,e=>e.preventDefault());
for(const k of['pointerdown','touchend','click','keydown'])addEventListener(k,()=>Snd.init(),{passive:true});
const map={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'a',Space:'a',KeyZ:'a',KeyW:'a',KeyX:'b',KeyB:'b',ShiftLeft:'b',ShiftRight:'b',ArrowDown:'b'};
const kset=()=>set(+!!keys.l,+!!keys.r,+!!keys.a,+!!keys.b);
addEventListener('keydown',e=>{if(e.code==='Escape'&&mode==='play')return pause();const k=map[e.code];if(!k||mode!=='play')return;e.preventDefault();keys[k]=1;kset()});
addEventListener('keyup',e=>{const k=map[e.code];if(k){keys[k]=0;kset()}});
/* mouse on desktop */
for(const[i,k]of[['kl','l'],['kr','r'],['ka','a'],['kb','b']]){const e=$(i);e.style.pointerEvents='auto';e.addEventListener('mousedown',()=>{keys[k]=1;kset()})}
addEventListener('mouseup',()=>{if(keys.l||keys.r||keys.a||keys.b){keys.l=keys.r=keys.a=keys.b=0;kset()}});

/* ---------- screens ---------- */
function show(i){document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id===i))}
const home=()=>{mode='title';stage.classList.remove('play');set(0,0,0,0);Snd.play('title');Snd.duck(false);show('title')};
function pause(){if(mode!=='play')return;mode='pause';set(0,0,0,0);Snd.duck(true);labels();show('paused')}
function labels(){const s='SOUND: '+(Snd.on?'ON':'OFF');$('pM').textContent=s;$('muM').textContent=s;$('muS').style.display=Snd.has?'':'none';$('muS').textContent=Snd.mine?'CHIPTUNE':'ROCK RIDER THEME';
 $('muT').textContent=Snd.mine?'NOW PLAYING: ROCK RIDER THEME. VOCALS: AMBRUS.':'NOW PLAYING: THE ROCK RIDER CHIPTUNE.'}
const on=(i,f)=>$(i).addEventListener('click',()=>{Snd.init();Snd.fx('tap');f()});
on('go',()=>start(Math.min(save.open-1,2)));
on('bLv',()=>{$('lvs').innerHTML=TH.map((t,i)=>`<button class="lv" data-l="${i}" ${i<save.open?'':'disabled'}><b>${i+1}</b><span>${i<save.open?t.name:'LOCKED'}</span><small>${[0,1,2].filter(k=>save.pieces.includes(i*3+k)).length}/3 PIECES</small></button>`).join('');show('levels')});
$('lvs').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(b&&!b.disabled){Snd.init();start(+b.dataset.l)}});
on('bMu',()=>{labels();show('music')});on('bAl',()=>album());
document.querySelectorAll('.back').forEach(b=>b.addEventListener('click',()=>{Snd.fx('tap');home()}));
on('pause',pause);on('pR',()=>{mode='play';Snd.duck(false);show(null)});on('pS',()=>start(lv));on('pQ',home);
const snd=()=>{Snd.toggle();labels()};on('pM',snd);on('muM',snd);on('muS',()=>{Snd.use(!Snd.mine);labels()});
on('dN',()=>save.pieces.length===9?album(true):start(lv+1));on('dR',()=>start(lv));on('dA',()=>album());
addEventListener('song',labels);

/* ---------- the photo ---------- */
let rev=0;
function album(play){
 mode='album';stage.classList.remove('play');Snd.play('title');Snd.duck(false);const all=save.pieces.length===9;clearInterval(rev);
 $('grid').innerHTML=[...Array(9)].map((_,i)=>{const h=save.pieces.includes(i);return`<div class="${h?'got':'no'}" style="background-image:url(${h?'photo.jpg':'pixel.png'});background-position:${(i%3)*50}% ${(i/3|0)*50}%"></div>`}).join('');
 $('aP').style.display=all?'':'none';$('full').style.display='none';$('mos').style.display='none';
 $('aT').textContent=all?'':`${save.pieces.length} OF 9 PIECES. FIND THEM ALL TO SEE WHERE THIS GAME CAME FROM.`;show('album');if(all)reveal()}
function reveal(){
 clearInterval(rev);const m=$('mos'),f=$('full'),q=[6,8,12,16,24,32,48,64,96,128,192,320];let i=0;m.style.display='block';f.style.display='none';$('aT').textContent='';
 const tick=()=>{if(i<q.length){m.width=q[i];m.height=Math.round(q[i]*.75);m.getContext('2d').drawImage(f,0,0,m.width,m.height);Snd.fx('star');i++}
  else{clearInterval(rev);m.style.display='none';f.style.display='block';Snd.fx('win');$('aT').textContent='AMBRUS, YOU WERE THE ORIGINAL ROCK RIDER. KEEP DOING TRICKS. LOVE, DAD'}};
 rev=setInterval(tick,300);tick()}
on('aP',reveal);

document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();Snd.hush(true)}else Snd.hush(false)});
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));
layout();show('title');Snd.play('title');
const boot=()=>{tc.clear();requestAnimationFrame(t=>{last=t;loop(t)})};
document.fonts.load('8px PS2P').then(boot,boot);
/* used for play-testing */
window.__game={get p(){return p},get L(){return L},get mode(){return mode},get pic(){return pic},save,set,start,step(){step();pa=pb=0},at,render,R,S,finish,album};
}
