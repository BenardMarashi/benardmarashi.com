import { t as tt } from '../lang.js';
let R=11;const rnd=()=>(R=R*16807%2147483647)/2147483647,N='#10284a';
const mk=()=>{const o=[];const a=s=>o.push(s);return{o,a,r:(x,y,w,h,f,rx=0,e='')=>a(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${rx}" ${e}/>`),p:(d,f='none',s='none',w=0,e='')=>a(`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" ${e}/>`),c:(x,y,q,f,e='')=>a(`<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${e}/>`),t:(x,y,s,f=N,z=15,w=600,e='')=>a(`<text x="${x}" y="${y}" fill="${f}" font-size="${z}" font-weight="${w}" ${e}>${s}</text>`)}};
const AIR='#f0532d',RET='#8ccbe6',CW='#2563c9',HW='#c91f45',DR='#7d8c84';
function pine(g,x,y,h,f,s){for(let i=0;i<4;i++){const w=h*(.17+.085*i),t=y-h+i*h*.2;g.p(`M${x} ${t}L${x+w} ${t+h*.36}Q${x} ${t+h*.3} ${x-w} ${t+h*.36}z`,f);g.p(`M${x} ${t}L${x+w*.55} ${t+h*.2}Q${x+w*.1} ${t+h*.14} ${x-w*.5} ${t+h*.18}z`,s)}g.r(x-3,y-h*.06,6,h*.07,'#3b2a2a')}
// ================= TANK
export function tank(T,list){const g=mk(),{r,p,c,t,a}=g,x=640,w=300,y=170,h=690;
 a(`<defs><linearGradient id="wt" x1="0" y1="0" x2="0" y2="1"><stop class="gs" offset="0" stop-color="#f0532d"/><stop class="gs" offset=".42" stop-color="#f58f72"/><stop class="gs" offset=".7" stop-color="#7fb2e6"/><stop offset="1" stop-color="#2563c9"/></linearGradient><pattern id="fo" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#ffc94d"/><circle cx="3" cy="3" r="1.500" fill="#e0a52a"/><circle cx="9" cy="8" r="2" fill="#ffdf94"/></pattern><clipPath id="tc"><rect x="${x+30}" y="${y+34}" width="${w-60}" height="520" rx="40"/></clipPath></defs>`);
 p(`M-900 884H2400V980H-900z`,'#6fb3d3');p('M-900 884H2400','none',N,3);
 a(`<ellipse cx="${x+w/2}" cy="892" rx="210" ry="14" fill="#10284a" opacity=".25"/>`);
 r(x+20,862,26,24,N);r(x+w-46,862,26,24,N);
 r(x,y,w,h,'#fff',44,`stroke="${N}" stroke-width="5"`);r(x+11,y+11,w-22,h-22,'url(#fo)',36);
 r(x+30,y+34,w-60,520,'url(#wt)',40,`stroke="${N}" stroke-width="4"`);
 a('<g clip-path="url(#tc)">');for(let i=0;i<7;i++)p(`M${x+30} ${y+90+i*62}q30 -12 60 0t60 0t60 0t60 0`,'none','#ffffff40',2.500);
 a('<g class="sed">'); p(`M${x+30} ${y+530}q50 -20 120 -8t120 -4V${y+760}H${x+30}z`,'#c9a36a');for(let i=0;i<330;i++)c((x+34+rnd()*232).toFixed(0),(y+530+rnd()**2*150).toFixed(0),(1.500+rnd()*3).toFixed(1),rnd()<.5?'#e6c896':'#97713e');a('</g>');a('</g>');
 // flue
 r(x+128,40,44,y+554-40,'#dbe5ea',0,`stroke="${N}" stroke-width="4"`);for(let i=0;i<9;i++)p(`M${x+134} ${y+70+i*52}l32 18l-32 18`,'none','#93a8b6',4);
 p(`M${x+112} 76h76l-16 34h-44z`,'#c9d6dd',N,4);r(x+128,-10,44,86,'#dbe5ea',0,`stroke="${N}" stroke-width="4"`);
 // dip tube, cold in
 r(x+66,20,16,y+20,'#2563c9',0,`stroke="${N}" stroke-width="3"`);r(x+68,y+34,12,430,'#fff',0,`stroke="${N}" stroke-width="3"`);p(`M${x+74} ${y+476}v26m-9 -10l9 11 9 -11`,'none','#fff',4);
 r(x+58,92,32,16,'#c9d6dd',3,`stroke="${N}" stroke-width="3"`);p(`M${x+74} 92V76M${x+52} 74h44`,'none',AIR,8,'stroke-linecap="round"');
 // hot out
 r(x+218,20,16,y+20,'#c91f45',0,`stroke="${N}" stroke-width="3"`);r(x+220,y+34,12,22,'#fff',0,`stroke="${N}" stroke-width="3"`);p(`M${x+226} ${y+92}v-26m-9 10l9 -11 9 11`,'none','#fff',4);
 // anode
 r(x+192,y+4,18,16,'#93a8b6',2,`stroke="${N}" stroke-width="3"`);p(`M${x+197} ${y+34}h8v90l-3 12 4 20-4 22 3 24-3 30 2 40-4 34-4 -30 3 -44-4 -30 3 -26-4 -26 4 -30-2 -18z`,'#e9eef1',N,2.500);
 // T&P valve
 r(x+w-34,y+92,56,18,'#d9a441',2,`stroke="${N}" stroke-width="3"`);r(x+w+10,y+78,22,38,'#d9a441',4,`stroke="${N}" stroke-width="3"`);p(`M${x+w+21} ${y+78}l20 -14`,'none',N,5,'stroke-linecap="round"');r(x+w+14,y+116,14,520,'#dbe5ea',0,`stroke="${N}" stroke-width="3"`);
 // burner chamber
 r(x+40,y+570,w-80,96,N,10);r(x+70,y+640,w-140,10,'#93a8b6',4);a('<g class="fire">');for(let i=0;i<9;i++){const fx=x+82+i*17,k=i%2?30:40;p(`M${fx} ${y+638}q-10 -${k*.45} 0 -${k}q10 ${k*.55} 0 ${k}z`,'#2f8fff');p(`M${fx} ${y+638}q-5 -${k*.25} 0 -${k*.55}q5 ${k*.3} 0 ${k*.55}z`,'#ffc94d')}
a('</g>');
 // gas valve
 r(x-44,y+536,48,60,'#e9eef1',6,`stroke="${N}" stroke-width="4"`);c(x-20,y+560,13,AIR,`stroke="${N}" stroke-width="3"`);p(`M${x-20} ${y+596}V${y+644}H${x+70}`,'none',N,7);p(`M${x-20} ${y+596}V${y+644}H${x+70}`,'none','#ffc94d',3);
 // drain
 r(x+w-20,y+520,40,14,'#d9a441',2,`stroke="${N}" stroke-width="3"`);
 const notes=[];const cl=(px,py,ty,h1,l1,l2)=>{notes.push([h1,l1,l2]);const k=notes.length;a(`<g class="num"><circle cx="${px}" cy="${py}" r="17" fill="#10284a"/><text x="${px}" y="${py+7}" text-anchor="middle" font-size="21" font-weight="800" fill="#fff">${k}</text></g><g class="call">`);p(`M${px} ${py}L1030 ${ty}H1052`,'none',N,2);c(px,py,6,'#fff',`stroke="${N}" stroke-width="3"`);a(`<text class="d" x="1064" y="${ty+8}" font-size="27" fill="${N}">${h1}</text>`);t(1064,ty+34,l1,N,17,500);if(l2)t(1064,ty+57,l2,N,17,500);a('</g>')};
 cl(x+226,140,130,tt('Hot outlet', 'Dalja e ngrohtë'),tt('Rust here means the pipe,', 'Ndryshku këtu tregon tubin,'),tt('not always the tank.', 'jo gjithmonë bojlerin.'));
 cl(x+w+21,y+96,252,tt('Relief valve', 'Valvula e sigurisë'),tt('Opens if pressure climbs.', 'Hapet kur rritet presioni.'),tt('A steady drip needs a look.', 'Nëse pikon vazhdimisht, duhet parë.'));
 cl(x+202,y+190,374,tt('Anode rod', 'Anoda'),tt('Corrodes so the tank won\'t.', 'Gërryhet ajo, që të shpëtojë bojleri.'),tt('Replace it every few years.', 'Ndërrohet çdo disa vjet.'));
 cl(x+74,y+330,496,tt('Dip tube', 'Tubi i brendshëm'),tt('Sends cold water to the bottom.', 'E çon ujin e ftohtë në fund.'),tt('Cracked: short, lukewarm showers.', 'I çarë: dushe të shkurtra, të vakëta.'));
 cl(x+220,y+536,680,tt('Sediment', 'Llumi'),tt('Hard water leaves it behind.', 'E lë uji i fortë.'),tt('It rumbles. Flush it once a year.', 'Gjëmon. Shpëlajeni një herë në vit.'));
 cl(x+200,y+622,802,tt('Burner', 'Djegësi'),tt('Should burn blue. Yellow flames', 'Flaka duhet të jetë blu. E verdhë'),tt('mean call us today.', 'do të thotë: telefononi sot.'));
 T.innerHTML=g.o.join('');list.innerHTML=notes.map((n,i)=>`<li><i>${i+1}</i><b>${n[0]}</b><span>${n[1]} ${n[2]||''}</span></li>`).join('')}

// ================= FOOTER STREET
export function street(F){const g=mk(),{r,p,c,t,a}=g,G=770;
 for(let i=0;i<120;i++){const sx=rnd()*1440,sy=20+rnd()*700;if(sy>84&&sy<450&&sx<1330)continue;c(sx.toFixed(0),sy.toFixed(0),(.8+rnd()*2).toFixed(1),'#fff',`opacity="${(.25+rnd()*.45).toFixed(2)}"`)}
 p('M0 660Q300 600 700 640T1440 610V850H0z','#1b3b66');
 const win=(x,y,w,h,on)=>{r(x,y,w,h,on?'#ffc94d':'#35598a',2);p(`M${x+w/2} ${y}v${h}M${x} ${y+h/2}h${w}`,'none',N,2.500)};
 const house=(x,w,h,rh,col,k)=>{r(x,G-h,w,h,col);if(k%2)r(x+w*.7,G-h-rh-14,22,rh,'#7e2a2a');p(`M${x-14} ${G-h+6}L${x+w/2} ${G-h-rh}L${x+w+14} ${G-h+6}z`,'#7e2a2a');p(`M${x-20} ${G-h+8}L${x+w/2-6} ${G-h-rh-7}q6 -5 12 0L${x+w+20} ${G-h+8}q-8 4 -16 -4L${x+w/2} ${G-h-rh+14}L${x-4} ${G-h+4}q-8 8 -16 4z`,'#f3f9fb');
  const n=Math.floor(w/52);for(let i=0;i<n;i++){if(!(n<3&&i===1))win(x+w/n*i+(w/n-28)/2,G-h+24,28,34,(i+k)%3!==0);if(h>110&&i!==1)win(x+w/n*i+(w/n-28)/2,G-h+84,28,34,(i*k)%2===0)}if(n>1){const dx=x+w/n+(w/n-28)/2;r(dx,G-54,28,54,k%2||k===2?AIR:'#2c7a6b',2);c(dx+22,G-26,2.500,'#fff')}};
 [[30,110],[250,130],[474,95],[1010,120],[1238,145],[1420,110]].forEach(([x,h])=>pine(g,x,G+4,h,'#173a5c','#d9e9f0'));
 house(66,160,138,70,'#4c74a6',1);house(292,150,94,66,'#2c7a6b',2);house(504,168,146,60,'#d98a5b',3);house(1048,162,132,74,'#4c74a6',4);house(1268,124,96,60,'#b9546a',5);
 p(`M0 ${G-4}Q360 ${G-16} 720 ${G-4}T1440 ${G-8}V850H0z`,'#eef5f7');
 // van
 a('<g class="van">');const vx=742,vy=G+2;a(`<ellipse cx="${vx+124}" cy="${vy+3}" rx="142" ry="8" fill="#10284a" opacity=".2"/>`);
 p(`M${vx} ${vy-12}V${vy-108}q0 -10 10 -10H${vx+168}q10 0 18 10L${vx+214} ${vy-66}L${vx+240} ${vy-54}q8 4 8 12V${vy-12}z`,'#fff',N,3.500);p(`M${vx+2} ${vy-46}H${vx+247}V${vy-30}H${vx+2}z`,AIR);p(`M${vx+164} ${vy-104}h10q6 0 11 7l20 30h-41z`,'#8ccbe6',N,3);p(`M${vx+152} ${vy-114}V${vy-14}`,'none',N,2);
 a(`<text class="d" x="${vx+14}" y="${vy-66}" font-size="21" fill="${N}">Pilot &amp; Main</text>`);[46,200].forEach(d=>{c(vx+d,vy-10,20,N);c(vx+d,vy-10,9,'#c9d6dd')});r(vx+238,vy-44,10,10,'#ffc94d',3);[30,80,130].forEach(d=>r(vx+d,vy-128,4,11,'#93a8b6'));r(vx+18,vy-131,130,5,'#c9d6dd',2);
 a('</g>');F.innerHTML=g.o.join('')}
