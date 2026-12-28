const {T:DUR,L}=window.TIEMPOS, W=1080,H=1920,INK='#1d1420',G=1290;
const cv=document.getElementById('lienzo'),c=cv.getContext('2d');
const wt=(i,k)=>L[i].w[k][1], st=i=>L[i].s, en=i=>L[i].e;
/* ── tiempo ── */
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,u)=>a+(b-a)*u;
const io=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2, out=u=>1-Math.pow(1-u,3), back=u=>1+2.4*Math.pow(u-1,3)+1.4*Math.pow(u-1,2), lin=u=>u;
const p=(t,a,d,e=io)=>e(cl((t-a)/d));                     /* 0→1 desde a, en d s */
const K=(t,ks)=>{if(t<=ks[0][0])return ks[0][1];for(let i=1;i<ks.length;i++){const[b,v,d=.35,e=back]=ks[i];const nx=ks[i+1];if(!nx||t<nx[0]){let pv=ks[i-1][1];if(t<b)return pv;const u=e(cl((t-b)/d));return Array.isArray(v)?v.map((q,j)=>mix(pv[j],q,u)):mix(pv,v,u)}}return ks[ks.length-1][1]};
const S=(t,ks)=>{let v=ks[0][1];for(const k of ks)if(t>=k[0])v=k[1];return v};
/* salto: devuelve [altura, estiramiento] con anticipación y aterrizaje */
const hop=(t,a,d=.5,h=110)=>{const u=(t-a)/d;if(u<-.28||u>1.5)return[0,1];if(u<0){const q=(u+.28)/.28;return[0,1-.13*Math.sin(q*Math.PI/2)]}if(u<=1)return[4*h*u*(1-u),1+.1*Math.cos(u*Math.PI)*Math.cos(u*Math.PI)];const q=(u-1)/.5;return[0,1-.13*Math.sin(q*Math.PI)*(1-q)]};
const hops=(t,l)=>{let h=0,s=1;for(const x of l){const r=hop(t,...x);h+=r[0];s*=r[1]}return[h,s]};
const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
/* ── trazo ── */
const lw=(w,col=INK)=>{c.lineWidth=w;c.strokeStyle=col;c.lineJoin='round';c.lineCap='round'};
const rr=(x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)};
const box=(x,y,w,h,r,f,s=9)=>{rr(x,y,w,h,r);c.fillStyle=f;c.fill();if(s){lw(s);c.stroke()}};
const el=(x,y,a,b,f,s=8,rot=0)=>{c.beginPath();c.ellipse(x,y,a,b,rot,0,7);if(f){c.fillStyle=f;c.fill()}if(s){lw(s);c.stroke()}};
const poly=(pts,f,s=9,close=true)=>{c.beginPath();pts.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));if(close)c.closePath();if(f){c.fillStyle=f;c.fill()}if(s){lw(s);c.stroke()}};
const txt=(s,x,y,z,f='#fff',o=0,fam='Bowlby',al='center')=>{c.font=`${fam==='Baloo'?800:400} ${z}px ${fam}`;c.textAlign=al;c.textBaseline='middle';if(o){lw(o);c.strokeText(s,x,y)}c.fillStyle=f;c.fillText(s,x,y)};
const at=(x,y,sx,sy,rot,f)=>{c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(sx,sy);f();c.restore()};
const pop=(t,a,b=1e9,d=.32)=>{const u=cl((t-a)/d);const v=u<=0?0:back(u);const w=1-p(t,b,.18,lin);return Math.max(0,v*w)};
/* ── personajes ── */
const CH={13:{m:'#18a873',d:'#0c6b4b',l:'#4fd3a3'},14:{m:'#f7b32b',d:'#b8720a',l:'#ffd77a'},15:{m:'#e31e24',d:'#8e0f16',l:'#ff6a5e'}};
function arm(x0,y0,hx,hy,bend,col){const mx=(x0+hx)/2+bend,my=(y0+hy)/2+Math.abs(bend)*.55;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(mx,my,hx,hy);lw(36);c.stroke();lw(19,col);c.stroke();}
function hand(x,y,dir,thumb=1){if(thumb)el(x+dir*17,y-15,9,15,'#ffe9cf',7,dir*.6);el(x,y,23,22,'#ffe9cf',8)}
function face(t,o){const[lx,ly]=o.look,b=o.blink?.08:o.wide||1;
  for(const s of[-1,1]){const x=s*49;if(o.eyes==='feliz'){c.beginPath();c.arc(x,-372,27,Math.PI*1.12,Math.PI*1.88);lw(11);c.stroke();continue}
    el(x,-376,31,38*b,'#fff',8);if(!o.blink){el(x+lx*13,-374+ly*15,16,19,INK,0);el(x+lx*13+6,-383+ly*15,6,6,'#fff',0)}}
  const br=o.brow;for(const s of[-1,1]){c.beginPath();c.moveTo(s*24,-430-br[0]);c.lineTo(s*74,-430-br[1]);lw(11);c.stroke()}
  const y=-308,m=o.mouth;c.beginPath();
  if(m==='rie'){c.moveTo(-42,y-10);c.quadraticCurveTo(0,y-2,42,y-10);c.quadraticCurveTo(36,y+42,0,y+42);c.quadraticCurveTo(-36,y+42,-42,y-10);c.closePath();c.fillStyle='#5a0d18';c.fill();c.save();c.clip();el(0,y+40,26,18,'#ff7d7d',0);c.restore();c.beginPath();c.moveTo(-42,y-10);c.quadraticCurveTo(0,y-2,42,y-10);c.quadraticCurveTo(36,y+42,0,y+42);c.quadraticCurveTo(-36,y+42,-42,y-10);c.closePath();lw(8);c.stroke()}
  else if(m==='o')el(0,y+8,17,22,'#5a0d18',8);
  else if(m==='mal'){c.moveTo(-28,y+14);c.quadraticCurveTo(0,y-10,28,y+14);lw(10);c.stroke()}
  else if(m==='lado'){c.moveTo(-22,y+6);c.quadraticCurveTo(12,y+14,32,y-8);lw(10);c.stroke()}
  else{c.moveTo(-32,y-4);c.quadraticCurveTo(0,y+26,32,y-4);lw(10);c.stroke()}
  if(m==='rie'||m==='feliz'||o.eyes==='feliz')for(const s of[-1,1])el(s*88,-326,15,9,'rgba(255,255,255,.35)',0)}
function phone(t,n,x,o={}){o=Object.assign({y:0,s:1,sq:1,rot:0,look:[0,0],brow:[4,4],mouth:'feliz',hl:[-170,-150],hr:[170,-150],giro:1,espalda:0,panza:null,num:1,paso:0},o);
  const C=CH[n],ph=n*.71,blink=((t+ph)%2.9)<.11,br=1+.011*Math.sin(t*3.6+ph*4),sy=o.sq*br,sx=1/Math.sqrt(sy);
  const k=1-cl(o.y/420)*.55;el(x,G+8,135*o.s*k,17*o.s*k,'rgba(29,20,32,.28)',0);
  c.save();c.translate(x,G-o.y);c.scale(o.s,o.s);
  const vuelo=o.y>6?1:0,q=o.paso?Math.sin(t*16+ph):0;
  for(const s of[-1,1]){const fx=s*50+(vuelo?s*14:0)+q*s*16,fy=-14+(vuelo?-8:0)-Math.max(0,q*s)*22;c.beginPath();c.moveTo(s*50,-100);c.quadraticCurveTo(s*58,-56,fx,fy-8);lw(34);c.stroke();lw(17,C.d);c.stroke();
    at(fx,fy,1,1,s*(vuelo?.3:0),()=>{c.beginPath();c.moveTo(-26,-20);c.lineTo(12,-20);c.quadraticCurveTo(44,-14,42,12);c.lineTo(-28,12);c.closePath();if(s<0){c.save();c.scale(-1,1)}c.fillStyle='#fff';c.fill();lw(8);c.stroke();if(s<0)c.restore();c.beginPath();c.moveTo(-27,12);c.lineTo(41*s>0?41:27,12);lw(11);c.stroke()})}
  c.rotate(o.rot);c.scale(sx*o.giro,sy);
  if(!o.delante)arm(-124,-262,o.hl[0],o.hl[1],-34,C.d),arm(124,-262,o.hr[0],o.hr[1],34,C.d);
  box(-130,-560+70,260,-70+480-0,54,C.d,11);
  if(o.espalda){box(-117,-477,234,384,44,C.m,0);box(-100,-462,120,120,34,C.l,8);el(-68,-430,24,24,INK,0);el(-68,-430,11,11,'#4d5b78',0);el(-12,-374,24,24,INK,0);el(-12,-374,11,11,'#4d5b78',0);el(-10,-432,9,9,'#fff3c4',5);at(0,-190,o.giro<0?-1:1,1,0,()=>txt(n,0,0,96,'#fff',16))}
  else{box(-116,-476,232,382,42,C.m,7);c.save();rr(-113,-473,226,376,40);c.clip();
    if(n===13)for(let i=-3;i<6;i++)poly([[i*70-60,-90],[i*70-26,-90],[i*70+90,-480],[i*70+56,-480]],'rgba(255,255,255,.09)',0);
    if(n===14)for(let i=0;i<4;i++){c.beginPath();c.moveTo(-130,-250+i*50);for(let z=-130;z<=130;z+=10)c.lineTo(z,-250+i*50+13*Math.sin(z*.045+i));lw(15,'rgba(255,255,255,.22)');c.stroke()}
    if(n===15)for(let i=0;i<14;i++){const a=i*Math.PI/7;poly([[0,-190],[420*Math.cos(a),-190+420*Math.sin(a)],[420*Math.cos(a+.2),-190+420*Math.sin(a+.2)]],'rgba(255,255,255,.09)',0)}
    c.restore();
    if(n===15)box(-32,-464,64,18,9,INK,0);else{c.beginPath();c.moveTo(-46,-476);c.lineTo(46,-476);c.lineTo(46,-462);c.quadraticCurveTo(46,-452,34,-452);c.lineTo(-34,-452);c.quadraticCurveTo(-46,-452,-46,-462);c.closePath();c.fillStyle=INK;c.fill()}
    if(o.num)txt(n,0,-155,104*o.num,'#fff',17);
    face(t,{...o,blink});if(o.panza)o.panza()}
  /* lo que distingue a cada uno */
  if(n===13){c.beginPath();c.moveTo(-112,-470);c.bezierCurveTo(-112,-590,100,-594,106,-478);c.closePath();c.fillStyle='#1f4fbf';c.fill();lw(10);c.stroke();if(!o.espalda){c.beginPath();c.moveTo(40,-486);c.quadraticCurveTo(170,-506,190,-466);c.quadraticCurveTo(120,-462,34,-464);c.closePath();c.fillStyle='#e31e24';c.fill();lw(10);c.stroke()}el(-6,-566,11,8,'#e31e24',6)}
  if(n===14&&!o.espalda)at(0,-478,1,1,-.05,()=>{for(const s of[-1,1])box(s*52-42,-26,84,50,20,'#2b2140',9);c.beginPath();c.moveTo(-10,-8);c.quadraticCurveTo(0,-18,10,-8);lw(9);c.stroke();for(const s of[-1,1])poly([[s*52-20,-14],[s*52-2,-14],[s*52-18,10]],'rgba(255,255,255,.5)',0)});
  if(n===15&&!o.espalda){for(let i=0;i<=12;i++){const u=i/12*2-1;el(u*112,-272+36*(1-u*u),10,10,'#ffd23f',5)}at(0,-186,1,1,.08*Math.sin(t*5),()=>0)}
  if(o.delante)arm(-124,-262,o.hl[0],o.hl[1],-34,C.d),arm(124,-262,o.hr[0],o.hr[1],34,C.d);
  hand(o.hl[0],o.hl[1],1);hand(o.hr[0],o.hr[1],-1);if(o.mano)o.mano();
  c.restore()}
/* ── calle ── */
const PAL=['#ff8a5b','#2fb5a8','#ffd166','#f47c9b','#6fb1ff','#a6d854'];
function casa(i,x){const w=420,h=430+Math.round(rnd(i)*90),y=G-70-h,col=PAL[((i%6)+6)%6],tr='#fff8ea';
  box(x+10,y,w-20,h,4,col,9);for(let k=1;k<9;k++){c.beginPath();c.moveTo(x+16,y+k*52);c.lineTo(x+w-16,y+k*52);lw(3,'rgba(29,20,32,.13)');c.stroke()}
  poly([[x-14,y+8],[x+w/2,y-120],[x+w+14,y+8]],i%2?'#c9503f':'#8f9bb0',9);for(let k=-4;k<5;k++){c.beginPath();c.moveTo(x+w/2+k*8,y-104+Math.abs(k)*3);c.lineTo(x+w/2+k*48,y);lw(4,'rgba(29,20,32,.22)');c.stroke()}
  for(let k=0;k<11;k++){c.beginPath();c.arc(x+22+k*37.6,y+12,18.8,0,Math.PI);c.fillStyle=tr;c.fill();lw(5);c.stroke()}
  box(x+w/2-52,G-70-250,104,250,6,tr,8);box(x+w/2-38,G-70-236,34,222,3,i%2?'#2a6f97':'#1f7a5c',5);box(x+w/2+4,G-70-236,34,222,3,i%2?'#2a6f97':'#1f7a5c',5);
  for(const s of[0,1]){const vx=x+(s?w-128:44);box(vx,G-70-250,84,130,5,tr,8);for(let k=0;k<5;k++)box(vx+10,G-70-240+k*23,64,14,3,'#3c4a6b',0)}}
function palma(x,h,t){c.beginPath();c.moveTo(x,G-60);c.quadraticCurveTo(x+34,G-60-h*.55,x+8,G-60-h);lw(38);c.stroke();lw(22,'#a86f3d');c.stroke();
  for(let i=0;i<7;i++){const a=-Math.PI+i*Math.PI/6+.05*Math.sin(t*1.5+i),L=170,ex=x+8+Math.cos(a)*L,ey=G-60-h+Math.sin(a)*L*.6+46;c.beginPath();c.moveTo(x+8,G-60-h);c.quadraticCurveTo(x+8+Math.cos(a)*L*.6,G-60-h+Math.sin(a)*L*.95-22,ex,ey);c.quadraticCurveTo(x+8+Math.cos(a)*L*.45,G-60-h+Math.sin(a)*L*.5+20,x+8,G-60-h);c.fillStyle=i%2?'#1f8a4d':'#2ba75f';c.fill();lw(7);c.stroke()}}
const TIENDA=11900;
function fondo(t,cx){c.fillStyle='#58c3e0';c.fillRect(-900,-900,2900,3800);
  el(860-cx*.02,330,120,120,'#fff2b8',0);
  for(let i=0;i<14;i++){const x=i*620-cx*.12-t*6-200,y=210+rnd(i+3)*250;if(x>-500&&x<1500){c.fillStyle='#fff';c.beginPath();c.ellipse(x,y,110,34,0,0,7);c.ellipse(x-34,y-26,54,40,0,0,7);c.ellipse(x+40,y-18,46,32,0,0,7);c.fill()}}
  c.beginPath();c.moveTo(-900,G);for(let x=-900;x<=2000;x+=30){const u=x+cx*.3;c.lineTo(x,G-560-70*Math.sin(u*.0031)-40*Math.sin(u*.0077))}c.lineTo(2000,G);c.closePath();c.fillStyle='#3f9d6b';c.fill();
  c.save();c.translate(-cx,0);const a=Math.floor((cx-900)/440),b=Math.ceil((cx+2000)/440);
  for(let i=a;i<=b;i++){const x=i*440;if(x+430>TIENDA-440&&x<TIENDA+440)continue;casa(i,x);}
  for(let i=a;i<=b;i++)if(((i%3)+3)%3===1&&Math.abs(i*440-TIENDA)>640)palma(i*440-10,560+rnd(i)*120,t);
  if(Math.abs(cx+540-TIENDA)<2000)tienda(t);
  c.restore();
  c.fillStyle='#e9dcc3';c.fillRect(-900,G-74,2900,130);c.fillStyle=INK;c.fillRect(-900,G-78,2900,8);
  for(let i=Math.floor((cx-900)/180);i<=(cx+2000)/180;i++){c.beginPath();c.moveTo(i*180-cx,G-70);c.lineTo(i*180-cx-46,G+54);lw(4,'rgba(29,20,32,.16)');c.stroke()}
  c.fillStyle=INK;c.fillRect(-900,G+52,2900,9);c.fillStyle='#ffd23f';for(let i=Math.floor((cx-900)/200);i<=(cx+2000)/200;i++)if(i%2)c.fillRect(i*200-cx,G+61,200,24);c.fillStyle='#4a4658';c.fillRect(-900,G+61,2900,2200);
  c.fillStyle='#ffd23f';for(let i=Math.floor((cx-900)/200);i<=(cx+2000)/200;i++)if(((i%2)+2)%2)c.fillRect(i*200-cx,G+61,200,26);c.fillStyle=INK;c.fillRect(-900,G+87,2900,7);
  c.fillStyle='#fff8ea';for(let i=Math.floor((cx-900)/330);i<=(cx+2000)/330;i++)poly([[i*330-cx,G+330],[i*330+170-cx,G+330],[i*330+140-cx,G+362],[i*330-30-cx,G+362]],'#fff8ea',0)}
function frente(t,cx){const f=cx*1.28;for(let i=Math.floor((cx-900)/1300);i<=(cx+2000)/1300;i++){const x=i*1300+420-cx;el(x,G+215,92,30,'#5d586e',8);el(x,G+215,62,18,'#4a4658',5)}
  c.fillStyle='#2ba75f';for(let i=Math.floor((f-300)/150);i<=(f+1500)/150;i++){const x=i*150-f,h=rnd(i+50)*70,w=6*Math.sin(t*1.7+i);el(x+w,1960-h,120,140,i%2?'#1f8a4d':'#2ba75f',10)}
  for(let i=Math.floor((f-300)/75);i<=(f+1500)/75;i++){const x=i*75-f+rnd(i)*40,y=1845+rnd(i+9)*80-rnd(Math.floor(i/2)+50)*40,w=6*Math.sin(t*1.7+i/2),q=rnd(i+4);if(q<.62){const k=q<.3?'#ff5fa2':'#ffd23f';for(let a=0;a<5;a++)el(x+w+Math.cos(a*1.257)*15,y+Math.sin(a*1.257)*15,12,12,k,5);el(x+w,y,8,8,'#fff8ea',0)}}}
const logo=document.getElementById('logo');
function tienda(t){const x=TIENDA,a=st(14);box(x-430,G-70-738,860,738,10,'#fff8ea',11);box(x-430,G-70-738,860,64,8,'#e31e24',10);{const k=t>en(15)-.35?1+.22*Math.exp(-(t-en(15)+.35)*5)*Math.cos((t-en(15)+.35)*16):1;at(x,G-70-702,k,k,0,()=>txt('bayolcell.com',0,2,50,'#fff',0,'Baloo'))}
  const s=t<a?0:1,k=1+.12*Math.exp(-(t-a)*7)*Math.cos((t-a)*22)*s;at(x,G-70-541,k,k,0,()=>{box(-380,-128,760,256,26,'#1d1420',11);c.drawImage(logo,0,176,700,300,-292,-125,584,250)});
  for(let i=0;i<12;i++)poly([[x-400+i*66.6,G-70-420],[x-400+(i+1)*66.6,G-70-420],[x-400+(i+1)*70-20,G-70-340],[x-400+i*70-20,G-70-340]],i%2?'#fff':'#e31e24',6);
  box(x-390,G-70-330,520,270,8,'#bfe9f2',9);for(let r=0;r<2;r++){for(let i=0;i<7;i++)box(x-362+i*70,G-70-306+r*122,44,80,9,PAL[(i+r*3)%6],5);box(x-384,G-70-220+r*122,508,12,2,'#b98a57',0)}
  box(x+168,G-70-330,200,330,8,'#bfe9f2',9);el(x+192,G-70-160,9,9,INK,0);poly([[x+230,G-390],[x+270,G-390],[x+210,G-150],[x+180,G-150]],'rgba(255,255,255,.5)',0)}
/* ── cámara: una sola toma por la calle ── */
const X=[0,4300,6200,8000,9800,TIENDA-540];
const cam=t=>K(t,[[0,X[0]],[st(3)-.25,1690,en(3)>0?wt(3,2)+.34-st(3)+.25:1,lin],[st(4)-.5,X[2],.62,io],[st(7)-.32,X[3],.6,io],[st(12)-.38,X[4],.6,io],[st(13)-.42,X[5],.62,io]]);
const CHOQUE=()=>wt(3,2)+.34, SUBE=st(3)-.02;
const carroX=t=>t<SUBE?mix(-460,752,p(t,SUBE-.95,.75,out)):mix(752,2140,Math.pow(cl((t-SUBE)/(CHOQUE()-SUBE)),1.35));
function carro(t,x,y,rot){at(x,G+18+y,1,1,rot,()=>{const g=t<CHOQUE()?t*22:CHOQUE()*22;
  box(-300,-190,600,140,34,'#e8481c',11);
  for(const s of[-190,190]){el(s,-46,60,60,INK,0);el(s,-46,32,32,'#dfe4ee',7);for(let k=0;k<4;k++){const a=g+k*Math.PI/2;c.beginPath();c.moveTo(s,-46);c.lineTo(s+Math.cos(a)*26,-46+Math.sin(a)*26);lw(6);c.stroke()}}
  box(-322,-104,70,30,10,'#dfe4ee',8);box(252,-104,70,30,10,'#dfe4ee',8);el(270,-146,22,24,'#fff2b8',8);box(-306,-164,24,44,8,'#ffd23f',7);
  c.beginPath();c.moveTo(-60,-176);c.lineTo(-60,-66);lw(6);c.stroke();box(-24,-140,46,14,7,'#fff8ea',6);box(-250,-124,150,46,8,'#fff8ea',7);txt('TAXI',-175,-99,34,INK,0)})}
function platanos(t){const a=CHOQUE(),x=1500+1050,u=t-a;/* carretilla */
  const r=t<a?0:Math.min(.42,u*2.4),dx=t<a?0:90*out(cl(u/.5));at(x+dx,G,1,1,r,()=>{poly([[-130,-150],[140,-150],[110,-70],[-100,-70]],'#b98a57',10);el(-66,-34,36,36,'#6c4a2c',10);c.beginPath();c.moveTo(130,-140);c.lineTo(220,-190);lw(22);c.stroke();lw(10,'#b98a57');c.stroke();c.beginPath();c.moveTo(96,-70);c.lineTo(96,-4);lw(18);c.stroke()});
  for(let i=0;i<11;i++){let px=x-96+(i%6)*40,py=G-170-Math.floor(i/6)*34,ro=.2;if(t>=a){const vx=(rnd(i)-.35)*620,vy=900+rnd(i+20)*700,tt=Math.min(u,1.6);px+=vx*tt;py-=vy*tt-1500*tt*tt;ro+=tt*(rnd(i+7)-.5)*16;if(py>G-16){py=G-16}}
    at(px,py,1,1,ro,()=>{c.beginPath();c.moveTo(-36,-4);c.quadraticCurveTo(0,28,38,-10);c.quadraticCurveTo(2,8,-36,-4);c.closePath();c.fillStyle='#7cc142';c.fill();lw(20,'#7cc142');c.stroke();lw(6);c.beginPath();c.moveTo(-44,-10);c.quadraticCurveTo(0,42,48,-16);c.stroke()})}}
function ambulancia(t,x){at(x,G+20,1,1,0,()=>{box(-250,-300,360,250,18,'#fff',11);poly([[108,-250],[190,-250],[250,-160],[262,-50],[108,-50]],'#fff',11);poly([[130,-228],[180,-228],[222,-160],[130,-160]],'#bfe9f2',8);c.fillStyle='#e31e24';c.fillRect(-244,-130,500,28);for(const s of[-140,160]){el(s,-46,54,54,INK,0);el(s,-46,27,27,'#dfe4ee',7)}
  const on=Math.floor(t*7)%2;box(-90,-338,60,36,10,on?'#ff3b3b':'#8e0f16',8);box(-28,-338,60,36,10,on?'#173a8f':'#4d8dff',8);c.fillStyle='#e31e24';c.fillRect(-160,-258,34,96);c.fillRect(-191,-227,96,34);txt('911',10,-212,62,INK,0)})}
function rayos(x,y,r0,r1,n,col,wd=14){for(let i=0;i<n;i++){const a=i/n*Math.PI*2+.2;c.beginPath();c.moveTo(x+Math.cos(a)*r0,y+Math.sin(a)*r0);c.lineTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1);lw(wd+9);c.stroke();lw(wd,col);c.stroke()}}
const estallido=(x,y,t,a,r=260,col='#ffd23f')=>{const u=(t-a)/.42;if(u>0&&u<.82)rayos(x,y,r*(.35+.65*out(u))*.9,r*(.6+.75*out(u)),11,col,14*(1-u)+1)};
function letrero(x,y,k,s,f='#fff',tc=INK,z=46,cola=1){if(k<=.01)return;c.font=`800 ${z}px Baloo`;const w=c.measureText(s).width+62;at(x,y,k,k,0,()=>{if(cola){poly([[-20,z*.7],[20,z*.7],[0,z*.7+38]],f,9)}box(-w/2,-z*.86,w,z*1.72,24,f,9);if(cola){c.fillStyle=f;c.fillRect(-15,z*.55,30,18)}txt(s,0,4,z,tc,0,'Baloo')})}
/* fotografía: una cotorra que pasa de cuadritos a nítida */
const lz=document.createElement('canvas');lz.width=lz.height=360;const pz=document.createElement('canvas');pz.width=pz.height=18;
function cotorra(){const o=c;const k=lz.getContext('2d');window.__c=o;return k}
{const k=lz.getContext('2d');const e=(x,y,a,b,f,r=0,s=6)=>{k.beginPath();k.ellipse(x,y,a,b,r,0,7);k.fillStyle=f;k.fill();if(s){k.lineWidth=s;k.strokeStyle=INK;k.stroke()}};
 k.fillStyle='#ffd166';k.fillRect(0,0,360,360);for(let i=0;i<9;i++){k.save();k.translate(180,400);k.rotate((i-4)*.33);k.fillStyle=i%2?'#ff8a5b':'#ffb14a';k.beginPath();k.moveTo(-60,0);k.lineTo(0,-560);k.lineTo(60,0);k.fill();k.restore()}
 e(180,330,118,140,'#2fa84f');for(let i=0;i<4;i++)for(let j=0;j<5;j++){k.beginPath();k.arc(108+j*36+(i%2)*16,256+i*30,18,0,Math.PI);k.lineWidth=4;k.strokeStyle='#1c7a36';k.stroke()}
 e(94,320,34,96,'#1c8a40',.24);e(268,320,34,96,'#1c8a40',-.24);e(180,150,98,98,'#37bd5c');e(180,96,58,34,'#fff',0,5);k.beginPath();k.ellipse(180,232,44,22,0,0,7);k.fillStyle='#e31e24';k.fill();
 e(136,142,30,32,'#fff',0,5);e(224,142,30,32,'#fff',0,5);e(140,146,14,16,INK,0,0);e(220,146,14,16,INK,0,0);e(145,140,5,5,'#fff',0,0);e(225,140,5,5,'#fff',0,0);
 k.beginPath();k.moveTo(148,164);k.quadraticCurveTo(180,140,212,164);k.quadraticCurveTo(206,222,180,230);k.quadraticCurveTo(154,222,148,164);k.fillStyle='#ffe9b0';k.fill();k.lineWidth=6;k.strokeStyle=INK;k.stroke();k.beginPath();k.moveTo(156,186);k.quadraticCurveTo(180,198,204,186);k.lineWidth=4;k.stroke();
 const q=pz.getContext('2d');q.imageSmoothingEnabled=true;q.drawImage(lz,0,0,18,18)}
function foto(t,x,y,k){const n=wt(5,2)+.12,niti=t>=n;at(x,y,k,k,.035,()=>{box(-202,-202,404,470,16,'#fff',11);c.save();rr(-176,-176,352,352,6);c.clip();c.imageSmoothingEnabled=niti;c.drawImage(niti?lz:pz,-176,-176,352,352);c.imageSmoothingEnabled=true;const u=(t-n)/.5;if(u>0&&u<1){c.fillStyle=`rgba(255,255,255,${.95*(1-u)})`;c.fillRect(-176,-176,352,352)}c.restore();rr(-176,-176,352,352,6);lw(7);c.stroke();const b=niti?1+.25*Math.exp(-(t-n)*8):1;at(0,222,b,b,0,()=>txt(niti?'48 MP':'12 MP',0,0,56,niti?'#e31e24':'#8b8594',0))})}
const bateria=(v,s,y=-226)=>()=>{box(-80,y-30,150,60,14,INK,0);box(72,y-13,14,26,5,INK,0);box(-71,y-21,132*v,42,8,v>.25?'#5be37d':'#ff5b4d',0);if(s)txt(s,-5,y+2,34,'#fff',8,'Baloo')};
function simbolo(x,y,k,s){if(k<=.01)return;at(x,y,k,k,0,()=>{el(0,0,56,56,'#fff',10);for(const d of[-15,15]){c.beginPath();if(s==='='){c.moveTo(-26,d);c.lineTo(26,d)}else{c.moveTo(-28,d+5);c.bezierCurveTo(-12,d-16,10,d+18,28,d-5)}lw(12,'#e31e24');c.stroke()}})}
function amigo(t,x,feliz){const s=feliz;at(x,G,1,1,0,()=>{
  for(const q of[-1,1]){c.beginPath();c.moveTo(q*44,-226);c.quadraticCurveTo(q*98,-200,q*84,-30);lw(76);c.stroke();lw(56,'#2f5fb0');c.stroke();box(q*84-(q>0?34:62),-30,96,36,16,'#fff',9)}
  box(-104,-448,208,240,54,'#ffd23f',10);
  const br=s?0:Math.sin(t*9)*8;for(const q of[-1,1]){const hx=s?q*190:q*96,hy=s?-600-20*Math.sin(t*12+q):-590+br*q;c.beginPath();c.moveTo(q*92,-412);c.quadraticCurveTo(q*(s?170:206),s?-450:-470,hx,hy);lw(56);c.stroke();lw(37,'#8a5535');c.stroke();el(hx,hy,29,28,'#8a5535',9)}
  box(-26,-490,52,60,10,'#8a5535',9);el(0,-560,92,98,'#8a5535',10);
  c.beginPath();c.moveTo(-98,-566);c.bezierCurveTo(-120,-700,120,-700,98,-566);c.quadraticCurveTo(72,-622,0,-622);c.quadraticCurveTo(-72,-622,-98,-566);c.fillStyle='#241812';c.fill();lw(10);c.stroke();
  for(const q of[-1,1]){if(s){c.beginPath();c.arc(q*34,-556,18,Math.PI*1.1,Math.PI*1.9);lw(9);c.stroke()}else{el(q*34,-562,19,22,'#fff',7);const a=t*3.4;el(q*34+Math.cos(a)*7,-566+Math.sin(a)*7,9,10,INK,0)}
    c.beginPath();c.moveTo(q*16,s?-600:-606+q*8);c.lineTo(q*52,s?-602:-600-q*8);lw(9);c.stroke()}
  c.beginPath();if(s){c.moveTo(-34,-524);c.quadraticCurveTo(0,-468,34,-524);c.closePath();c.fillStyle='#fff';c.fill();lw(8);c.stroke()}else{c.moveTo(-24,-508);c.quadraticCurveTo(-8,-520,4,-508);c.quadraticCurveTo(16,-498,26,-510);lw(8);c.stroke()}})}
/* ── subtítulos ── */
function subt(t){let i=0;for(let k=0;k<L.length;k++)if(t>=L[k].s-.12)i=k;if(t>L[L.length-1].e+2)return;const ws=L[i].w,mx=770;const Z0=ws.length<=5?84:68,N=ws.length;let Z=Z0,sp,A,mejor=null;
  const arma=(z,ns)=>{Z=z;sp=z*.32;c.font=`800 ${z}px Baloo`;A=ws.map(q=>c.measureText(q[0]).width);const an=(a,b)=>A.slice(a,b).reduce((m,v)=>m+v+sp,-sp);
    const pr=(a,k)=>k===1?{m:an(a,N),c:[[a,N]]}:Array.from({length:Math.max(0,N-a-k+1)},(_,q)=>a+1+q).map(b=>{const r=pr(b,k-1);return{m:Math.max(an(a,b),r.m),c:[[a,b],...r.c]}}).sort((u,v)=>u.m-v.m)[0];
    for(const n of ns)if(N>=n&&!mejor){const r=pr(0,n);if(r.m<=mx)mejor=r.c}};
  for(let z=Z0;z>=60&&!mejor;z-=2)arma(z,[1,2]);if(!mejor)arma(Z0,[3]);
  const f=(mejor||[[0,N]]).map(([a,b])=>ws.slice(a,b).map((q,j)=>[q,A[a+j],a+j]));
  const y0=392-(f.length-1)*Z*.5,k=i?mix(.86,1,back(cl((t-L[i].s+.12)/.24))):1;at(500,y0,k,k,0,()=>{f.forEach((ln,r)=>{const lw0=ln.reduce((a,q)=>a+q[1]+sp,-sp);let x=-lw0/2;for(const[q,a,j]of ln){const on=t>=q[1]&&(j===ws.length-1||t<ws[j+1][1]);const b=on?1+.1*Math.exp(-(t-q[1])*9):1;at(x+a/2,r*Z*1.02,b,b,0,()=>{txt(q[0],0,0,Z,on?'#ffd23f':'#fff',20,'Baloo')});x+=a+sp}})})}
/* ── película ── */
function draw(t){c.setTransform(1,0,0,1,0,0);
  const cx=cam(t),ch=CHOQUE(),i15=wt(4,5);
  let z=K(t,[[0,1.06],[wt(0,4),1,.9,io],[wt(1,0),1.05,.4,io],[wt(1,3),1,.4,io],[st(3)-.25,.94,.5,io],[ch,1.12,.12,out],[wt(3,4),1,.6,io],[i15-.5,.95,.4,io],[i15+.05,1.1,.12,out],[st(5)-.1,1,.5,io],[wt(5,2),1.05,.14,out],[st(6)-.2,1,.4,io],[wt(11,0),1.03,.4,io],[st(12)-.3,1,.4,io]]);
  const sh=(a,m,d=.4)=>t>a&&t<a+d?m*(1-(t-a)/d):0,q=sh(ch,26)+sh(i15,30),dx=q*Math.sin(t*95),dy=q*Math.cos(t*81);
  c.translate(540+dx,1000+dy);c.scale(z,z);c.translate(-540,-1000);fondo(t,cx);c.save();c.translate(-cx,0);
  /* 1 · casi iguales */
  if(t<st(3)+1.1){const x=540,m=wt(0,6),g=wt(1,3),b=wt(1,8),ne=st(2);
    const a13=hops(t,[[wt(0,9)-.12,.46,100],[m-.02,.42,60]]),a14=hops(t,[[wt(0,2)-.1,.46,110],[m+.03,.42,60]]);
    const gx=s=>{const u=p(t,g-.05+s*.05,.4,io),v=p(t,b-.42+s*.05,.4,io);return Math.cos((u-v)*Math.PI)},es=t>g+.15&&t<b-.22;
    const sa=t<ne?1:0,ola=Math.sin(t*11)*16,L1=K(t,[[0,[-196,-452]],[wt(0,4),[-176,-150]],[ne,[-150,-190]]]),chh=p(t,m,.16,out)*(1-p(t,m+.5,.25,io));
    const inA=K(t,[[0,[196,-300]],[wt(0,4),[176,-150]],[m,[208,-420],.2],[m+.55,[176,-150]],[wt(2,1),[214,-250],.25]]),inB=K(t,[[0,[-196,-300]],[wt(0,4),[-176,-150]],[m,[-208,-420],.2],[m+.55,[-176,-150]],[wt(2,2),[-120,-150]],[wt(2,4)-.1,[-70,-150]]]);
    const mo=S(t,[[0,'rie'],[wt(0,4),'lado'],[m,'rie'],[wt(1,0),'feliz'],[wt(1,1),'o'],[wt(1,3),'feliz'],[b,'feliz'],[b+.5,'rie'],[ne,'o']]),mb=S(t,[[0,'rie'],[wt(0,4),'lado'],[m,'rie'],[wt(1,0),'feliz'],[b,'rie'],[ne,'lado'],[wt(2,4),'rie']]);
    const bat=p(t,b,.6,out)*(1-p(t,ne-.15,.2,lin)),ly=t>wt(0,4)&&t<m?0:0;
    const lA=S(t,[[0,[.2,0]],[wt(0,2),[1,0]],[m+.6,[0,0]],[b,[.5,.6]],[ne,[1,-.1]]]),lB=S(t,[[0,[-.2,0]],[wt(0,2),[0,0]],[wt(0,4),[-1,0]],[m+.6,[0,0]],[b,[-.5,.6]],[ne,[-1,0]],[wt(2,4),[0,0]]]);
    const med=(s)=>t>wt(1,1)-.05&&t<g?()=>{const u=p(t,wt(1,1)-.05+s*.06,.3,out);c.beginPath();c.moveTo(-84,-110);c.lineTo(-84+168*u,-110-140*u);lw(20);c.stroke();lw(9,'#fff');c.stroke();if(u>.9){box(-52,-206,104,52,12,'#fff',8);txt('6.1″',0,-178,38,INK,0,'Baloo')}}:t>b-.05&&bat>.02?bateria(.93+.03*s,s?'20 h':'19 h',-168):null;
    const oc=t>wt(1,1)-.05&&t<g||t>b-.05&&bat>.02;
    const ir=p(t,st(3)-.4,.38,lin);
    phone(t,13,x-212,{y:a13[0],sq:a13[1],s:1.13,rot:.05*Math.sin(t*2.2)+(t>ne?.05:0),look:lA,mouth:mo,brow:t>ne?[2,16]:[6,8],hl:[L1[0],L1[1]+(t<wt(0,4)?ola:0)],hr:inA,giro:gx(0),espalda:es,panza:med(0),num:oc?0:1});
    if(t<SUBE)phone(t,14,x+212,{y:a14[0]+(t>st(3)-.4?96*ir+330*Math.sin(ir*Math.PI):0),sq:a14[1],s:mix(1.13,.88,ir),rot:-.05*Math.sin(t*2.2+.4)*(1-ir)+.28*Math.sin(ir*Math.PI),look:lB,mouth:mb,brow:t>ne?[14,4]:[6,8],hl:inB,hr:[-L1[0],L1[1]+(t<wt(0,4)?-ola:0)],giro:gx(1),espalda:es,panza:med(1),num:oc?0:1});
    if(chh>.5)estallido(x,G-476,t,m,150);
    const y=G-640;simbolo(x+22,y-42,1.15*pop(t,wt(1,0),g-.12),'=');simbolo(x+22,y-42,1.15*pop(t,wt(1,3)+.1,b-.4),'≈');simbolo(x+22,y-42,1.15*pop(t,b,ne-.15),'≈');
    letrero(x-200,G-690,pop(t,wt(2,1),st(3)-.25),'¿Qué trae?')}
  /* 2 · el choque */
  if(t>SUBE-.95&&t<st(4)+.3){const u=cl((t-(st(3)-.25))/(ch-st(3)+.25)),px=carroX(t),bo=t<ch?-Math.abs(Math.sin(t*15))*9:0,rb=t<ch?0:-60*Math.sin(cl((t-ch)/.5)*Math.PI)-16*p(t,ch,.3,out);
    platanos(t);const sos=wt(3,4),ay=wt(3,7);
    if(t>ay-.4)ambulancia(t,mix(1690-460,1690+70,p(t,ay-.38,.75,out)));
    const fuera=p(t,sos-.12,.5,io),hx=px+rb-10,cab=Math.sin(cl((t-ch)/.5)*Math.PI);
    const fig=()=>phone(t,14,mix(hx,1690+350,fuera),{y:mix(96+(-bo),0,fuera)+230*Math.sin(fuera*Math.PI),s:mix(.88,1.12,fuera),rot:t<ch?.03*Math.sin(t*9):.32*cab*(1-fuera),look:t<ch?[1,0]:t<sos?[0,0]:t>ay?[-1,0]:[0,.5],mouth:S(t,[[0,'rie'],[ch-.1,'o'],[sos,'lado'],[ay,'rie']]),brow:t>ch-.15&&t<sos?[20,20]:[6,8],wide:t>ch-.15&&t<sos?1.2:1,hl:fuera>.5?[-172,t>ay?-430+14*Math.sin(t*14):-150]:[-60,-200],hr:fuera>.5?[172,-150]:[110,-205],num:fuera>.5?0:1,panza:fuera>.5?()=>{const k=pop(t,sos+.3);at(0,-172,k,k,0,()=>{box(-98,-62,196,124,20,'#fff',8);txt('¡Choque!',0,-30,42,'#e31e24',0,'Baloo');box(-78,-6,156,54,27,t>ay&&Math.floor(t*6)%2?'#ff6a5e':'#e31e24',7);txt(t>ay?'Llamando':'SOS',0,23,t>ay?32:40,'#fff',0,'Baloo')})}:null});
    if(fuera<.5&&t>=SUBE)fig();carro(t,px+rb,bo,t<ch?0:-.05*cab);if(fuera>=.5)fig();
    if(t>ch)for(let i=0;i<4;i++){const v=((t-ch)*.8+i*.25)%1;el(px+rb+235+20*Math.sin(i*3+t),G-180-v*230,24+34*v,22+30*v,`rgba(255,255,255,${.75*(1-v)})`,0)}
    estallido(px+300,G-190,t,ch,330)}
  /* 3 · el 15 */
  if(t>st(4)-.6&&t<st(7)+.35){const x=X[2]+540,i=i15,fo=st(5)-.12,ca=t<i?mix(1500,0,Math.pow(cl((t-i+.42)/.42),2)):0,aq=t<i?1.12:1-.22*Math.exp(-(t-i)*9)*Math.cos((t-i)*24);
    const sal=p(t,fo-.1,.55,io);
    for(const s of[-1,1]){const n=s<0?13:14,h=hops(t,[[i+.02,.6,150],[fo-.12,.5,70]]);phone(t,n,x+s*(mix(180,300,p(t,i-.05,.25,out))+sal*640),{y:h[0],sq:h[1],s:.96,rot:s*.09*p(t,i,.2,out),look:t<i-.4?[0,-1]:[-s,-.2],mouth:t<i-.1?'o':'o',wide:1.12,brow:[16,20],hl:[-168,t>i?-400:-170],hr:[168,t>i?-400:-170],paso:t>fo-.1?1:0})}
    const usb=st(6)-.1,xx=mix(x,x-205,p(t,fo,.5,io)),pl=wt(6,3)+.02,vv=p(t,pl+.12,.5,io);
    if(t>i-.42){estallido(xx,G-20,t,i,430);phone(t,15,xx,{y:ca+hops(t,[[wt(5,2),.42,70]])[0],sq:aq*hops(t,[[wt(5,2),.42,70]])[1]*(t>pl?1+.09*Math.exp(-(t-pl)*7)*Math.sin((t-pl)*26):1),s:1.18,look:t<fo?[0,0]:t<usb?[1,-.1]:t<pl?[1,.6]:[0,0],mouth:S(t,[[0,'feliz'],[i+.05,'rie'],[fo+.2,'feliz'],[wt(5,2),'rie'],[usb,'feliz'],[pl,'rie']]),eyes:t>pl+.1?'feliz':'',brow:[10,14],hl:K(t,[[0,[-190,-420]],[i+.1,[-120,-150]],[wt(5,2),[-190,-430]],[usb,[-120,-150]],[pl+.1,[-190,-430]]]),hr:K(t,[[0,[190,-420]],[i+.1,[120,-150]],[fo+.1,[206,-330]],[usb,[180,-170]],[pl+.1,[190,-430]]]),num:t>usb?0:1,panza:t>usb?()=>{bateria(mix(.16,1,vv),'',-176)();if(t>pl)poly([[-2,-208],[-24,-170],[-6,-170],[-12,-142],[16,-182],[-2,-182]],'#ffd23f',6)}:null});
      for(let k=0;k<9;k++){const u=(t-i)/.7;if(u>0&&u<1){const s=k%2?1:-1;el(x+s*(60+k*46*out(u)),G-10-40*Math.sin(u*Math.PI)*rnd(k),26*(1-u)+6,22*(1-u)+5,`rgba(255,248,234,${1-u})`,0)}}}
    const fk=pop(t,fo+.2,usb,.4);if(fk>.01)foto(t,x+215,G-480,fk*.98);
    if(t>usb){const u=p(t,usb+.1,.5,out),v=p(t,pl-.16,.18,io),kx=mix(x+760,x+150,u)-v*176,ky=G-150;c.beginPath();c.moveTo(kx+90,ky);c.bezierCurveTo(kx+300,ky,x+260,G+330,x+900,G+240);lw(34);c.stroke();lw(18,'#fff');c.stroke();box(kx-38,ky-15,50,30,8,'#c6ccd8',7);box(kx,ky-33,100,66,18,'#fff',10);letrero(x+232,G-420,pop(t,wt(6,3)-.05),'USB-C','#ffd23f',INK,72,0);estallido(kx-20,ky,t,pl,150)}}
  /* 4 · ¿cuál le conviene? */
  if(t>st(7)-.5&&t<st(12)+.4){const x=X[3]+540,a=st(8),b=st(9),d=st(10),e=st(11),eq=wt(11,6)+.05;
    const P=[[13,-292],[14,0],[15,292]].map(([n,ox],k)=>{const foc=n===13?p(t,a+.05,.35,back)*(1-p(t,b-.05,.3,io)):n===15?p(t,b+.05,.35,back)*(1-p(t,d-.05,.3,io)):p(t,d,.35,back)*(1-p(t,e-.05,.3,io));return{n,ox,foc}});
    const bal=p(t,e-.1,.4,io);
    P.sort((q,r)=>q.foc-r.foc).forEach(({n,ox,foc})=>{const w=n===13?wt(8,3):n===15?wt(9,3):wt(10,2),h=hops(t,[[st(7)+.02+(n-13)*.11,.42,64],[w-.05,.44,90],...(n!==15?[[eq+.05+(n-13)*.06,.42,60]]:[])]);
      const lk=t<a?[Math.sin(t*2+n)*.4,0]:t<b?(n===13?[0,0]:[-1,0]):t<d?(n===15?[0,0]:[1,0]):t<e?(n===14?[Math.sin(t*7)*.8,.1]:[n===13?1:-1,0]):[n===15?-1:0,-.8];
      phone(t,n,x+ox*(1-.0*bal),{y:h[0],sq:h[1],s:.86+.2*foc-.04*bal,look:lk,mouth:foc>.5?(n===14?'mal':'rie'):t>eq&&n!==15?'rie':t>=e&&n===14?'o':'feliz',brow:n===14&&t>d&&t<eq?[-2,14]:[6,8],eyes:n===13&&t>w&&t<b||n===15&&t>w&&t<d||n!==15&&t>eq+.2?'feliz':'',hl:foc>.4&&n===13?[-190,-420]:t>eq&&n!==15?[-190,-400]:[-164,-160],hr:foc>.4&&n===15?[190,-430]:t<a?[164,-160-(n===14?120:0)]:t>eq&&n!==15?[190,-400]:[164,-160]})});
    letrero(x-248,G-672,pop(t,wt(8,1),e-.15),'Gastar menos','#fff',CH[13].d,46);letrero(x+248,G-672,pop(t,wt(9,1),e-.15),'Mejores fotos','#fff',CH[15].d,46);
    letrero(x,G-782,pop(t,wt(10,0),e-.2),'¿Y yo?','#ffd23f',INK,54);
    if(bal>0){const inc=mix(.2,0,p(t,eq-.25,.6,back))+.02*Math.sin(t*6)*(1-p(t,eq,.3)),k=pop(t,e-.05);at(x-40,G-700,k,k,0,()=>{c.beginPath();c.moveTo(0,-20);c.lineTo(0,175);lw(30);c.stroke();lw(14,'#ffd23f');c.stroke();for(const s of[-1,1]){const ex=s*225*Math.cos(inc),ey=s*225*Math.sin(inc);const n=s<0?13:14;c.beginPath();c.moveTo(ex,ey);c.lineTo(ex-62,ey+88);c.moveTo(ex,ey);c.lineTo(ex+62,ey+88);lw(8);c.stroke();const mon=s<0?3:4;for(let m=0;m<mon;m++)el(ex-34,ey+74-m*17,27,10,'#ffd23f',6);box(ex-4,ey+20,68,62,12,CH[n].m,7);txt(n,ex+30,ey+53,38,'#fff',9);box(ex-86,ey+84,172,20,10,'#dfe4ee',8)}c.save();c.rotate(inc);box(-236,-11,472,22,11,'#ffd23f',9);c.restore();el(0,0,24,24,'#e31e24',9)});
      const ok=pop(t,eq+.3);if(ok>.01)at(x-40,G-588,ok,ok,0,()=>{el(0,0,50,50,'#18a873',10);c.beginPath();c.moveTo(-22,2);c.lineTo(-6,18);c.lineTo(24,-16);lw(13,'#fff');c.stroke()})}}
  /* 5 · el amigo */
  if(t>st(12)-.5&&t<st(13)+.35){const x=X[4]+560,ll=wt(12,3)+.12,fe=t>ll+.06,a=st(12)-.1;
    estallido(x+30,G-520,t,ll,430);amigo(t,x+30,fe);const u=p(t,a+.1,ll-a-.1,io);
    for(let k=0;k<3;k++){const n=13+k,an=t*2.2+k*2.094,q=fe?p(t,ll+.05,.4,io):0,rx=mix(210,0,q),px=x+30+Math.cos(an)*rx+(k-1)*225*q,py=G-752+Math.sin(an)*mix(34,0,q)-(fe?8*Math.sin(t*9+k):0),kk=pop(t,st(12)-.3+k*.07);at(px,py,kk*.27,kk*.27,.12*Math.sin(t*4+k),()=>{c.translate(0,285);const G0=0;box(-130,-490,260,410,54,CH[n].d,16);box(-112,-472,224,374,40,CH[n].m,8);txt(n,0,-285,150,'#fff',28)})}
    if(!fe){const px=mix(x-760,x+20,u),py=G-420-330*Math.sin(u*Math.PI)+40*u;for(let k=1;k<8;k++){const v=cl(u-k*.035);if(v>0)el(mix(x-760,x+20,v),G-420-330*Math.sin(v*Math.PI)-40*v,6,6,'#fff',0)}at(px,py,1.15,1.15,-.25+u*.7,()=>{poly([[-70,-34],[80,0],[-70,42],[-44,4]],'#fff',10);poly([[80,0],[-44,4],[-52,44]],'#dfe4ee',8)})}
}
  /* 6 · la tienda */
  if(t>st(13)-.6){const x=TIENDA,e=wt(13,1),n=st(14);
    [[13,-268],[14,0],[15,268]].forEach(([k,ox],i)=>{const bt=t-n+i*.13,mv=t>n?Math.abs(Math.sin(bt*5.6)):0,h=hops(t,[[st(13)-.02+i*.12,.45,70]]);phone(t,k,x+ox,{y:h[0]+mv*34,sq:h[1]*(1+.05*(mv-.5)*(t>n?1:0)),s:.72,rot:t>n?.09*Math.sin(bt*5.6):0,look:t<n?[0,-.3]:[0,0],mouth:'rie',eyes:t>n&&i!==1?'feliz':'',hl:t>n?[-188,-330-90*Math.sin(bt*11.2)]:[-164,-160],hr:t>n?[188,-330+90*Math.sin(bt*11.2)]:i===1&&t>e?[188,-430+18*Math.sin(t*13)]:[164,-160]})});
    letrero(x,G-556+92,pop(t,e,st(14)-.2),'¿Cuál me conviene?','#fff',INK,50);
    [['Santiago',2],['Moca',3],['Navarrete',5]].forEach(([s,k],i)=>{const q=pop(t,wt(15,k)-.04);if(q>.01)at(x+[-250,-10,236][i],G-452,q,q,0,()=>{const w=[238,176,262][i];box(-w/2,-37,w,74,37,'#ffd23f',9);txt(s,0,4,44,INK,0,'Baloo')})})}
  c.restore();frente(t,cx);c.setTransform(1,0,0,1,0,0);subt(t);
}
window.renderAt=t=>draw(cl(t,0,DUR-.001));
