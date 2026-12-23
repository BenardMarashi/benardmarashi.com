// Drawings carried over from the first round, now with parts that can be addressed.
export function draw() {
let sd=11;const R=()=>(sd=sd*16807%2147483647)/2147483647;
const I='#35101A',M='#F7F0EF',L='#FFD07A',G='#173F35';
const r=(x,y,w,h,f,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`;
const pa=(d,f='none',s='none',w=1,e='')=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" ${e}/>`;
const sh=(x,y,w,h,o=.28)=>r(x,y,w,h,I,`opacity="${o}"`);
const defs=(id,s=1)=>`<defs><pattern id="${id}" width="${16*s}" height="${10*s}" patternUnits="userSpaceOnUse"><path d="M0 ${.5*s}H${16*s}M0 ${5.5*s}H${16*s}M${4*s} 0v${5*s}M${12*s} ${5*s}v${5*s}" stroke="${I}" stroke-width="${.8*s}" opacity=".3" fill="none"/><rect x="${4*s}" y="${.8*s}" width="${8*s}" height="${4.4*s}" fill="#fff" opacity=".05"/></pattern><pattern id="${id}c" width="6" height="7" patternUnits="userSpaceOnUse"><path d="M0 .5H6" stroke="${I}" stroke-width=".8" opacity=".25"/></pattern></defs>`;
/* window: o.k arch|flat|stone, o.lit, o.sh shutters, o.dr shade */
function win(x,y,w,h,o={}){let s='';const t=o.trim||M,g=o.lit?L:(o.gl||'#2B2430');
 if(o.shut){const c=o.shut,sw=w*.42;[x-sw-3,x+w+3].forEach(a=>{s+=r(a,y,sw,h,c);for(let i=0;i<h/5-1;i++)s+=pa(`M${a+2.5} ${y+4+i*5}h${sw-5}`,'none',I,1,'opacity=".35"')})}
 const top=o.k=='arch'?`M${x-4} ${y+h}V${y}Q${x+w/2} ${y-w*.34} ${x+w+4} ${y}V${y+h}z`:null;
 if(top){s+=pa(`M${x-6} ${y+3}Q${x+w/2} ${y-w*.34-9} ${x+w+6} ${y+3}l0 -11Q${x+w/2} ${y-w*.34-22} ${x-6} ${y-8}z`,o.lin||M);s+=pa(top,t)}
 else{s+=pa(`M${x-9} ${y-15}h${w+18}l-4 13h${-w-10}z`,o.lin||M);if(o.key!==0)s+=pa(`M${x+w/2-5} ${y-19}h10l-2 17h-6z`,o.lin||M,I,.6);s+=r(x-3,y-2,w+6,h+3,t)}
 s+=r(x,y+1,w,h-1,g);
 if(o.lit){s+=pa(`M${x} ${y+1}h${w*.3}q-2 ${h*.5} ${-w*.3} ${h*.8}zM${x+w} ${y+1}h${-w*.3}q2 ${h*.5} ${w*.3} ${h*.8}z`,'#fff','none',0,'opacity=".55"');if(o.plant){const c=x+w*.5,b=y+h;s+=pa(`M${c} ${b-7}q-9-2-10-11q8 1 10 11q-3-10 0-17q4 7 0 17q2-9 10-11q-1 9-10 11z`,'#2F6B57')+pa(`M${c-5} ${b-8}h10l-1.500 8h-7z`,'#A63D2D')}}
 else{s+=r(x,y+1,w,h*(o.dr||.22),'#CBB4B4');s+=pa(`M${x+w*.15} ${y+h-4}L${x+w*.75} ${y+h*.55}`,'none','#fff',1.4,'opacity=".3"')}
 s+=r(x,y+h/2-1.5,w,3,t);s+=r(x+w/2-1,y,2,h,t);s+=sh(x,y+1,w,3,.35);s+=sh(x,y,2.500,h,.2);
 s+=r(x-7,y+h,w+14,5.5,o.lin||M)+sh(x-5,y+h+5.5,w+10,3,.3);
 if(o.box){s+=r(x-4,y+h-9,w+8,11,I);for(let i=0;i<w/5;i++){const a=x+i*5,b=y+h-10-R()*7;s+=`<circle cx="${a}" cy="${b}" r="4" fill="${i%3?'#4E8A6A':(o.box)}"/>`}}
 return s}
function cornice(x,y,w,c,k=0,m=1){let s='';const H=30*m;
 s+=sh(x,y+H,w,9*m,.35);s+=r(x,y+8*m,w,22*m,c);s+=r(x-4*m,y,w+8*m,5*m,c)+r(x-2*m,y+5*m,w+4*m,4*m,c)+sh(x-2*m,y+5*m,w+4*m,1.4*m,.5)+sh(x,y+9*m,w,2*m,.35);
 const n=Math.round(w/(k?24:34)/m);for(let i=0;i<=n;i++){const a=x+3*m+i*(w-14*m)/n;s+=pa(`M${a} ${y+9*m}h${8*m}v${10*m}q0 ${7*m} ${-4*m} ${13*m}q${-4*m} ${-6*m} ${-4*m} ${-13*m}z`,c,I,.9*m)}
 if(k)for(let a=x+14*m;a<x+w-14*m;a+=6*m)s+=r(a,y+12*m,3*m,5*m,I,'opacity=".4"');else for(let i=0;i<n;i++){const a=x+15*m+i*(w-14*m)/n;s+=r(a,y+14*m,(w-14*m)/n-16*m,9*m,I,'opacity=".28"')}
 return s}
function door(x,b,w,h,c,o={}){let s='';const y=b-h,st=o.steps??3;const fl=b-st*8;
 for(let i=0;i<st;i++){const e=i*6;s+=r(x-14-(st-1-i)*0-e,fl+i*8,w+28+e*2,8,'#fff')+sh(x-14-e,fl+i*8+6,w+28+e*2,2,.22)}
 const t=y-st*8;
 if(o.arch){s+=pa(`M${x-9} ${fl}V${t+w/2}a${w/2+9} ${w/2+9} 0 0 1 ${w+18} 0V${fl}z`,M);s+=pa(`M${x} ${t+w/2+4}a${w/2} ${w/2} 0 0 1 ${w} 0z`,L);for(let i=1;i<5;i++){const a=Math.PI*i/5;s+=pa(`M${x+w/2} ${t+w/2+4}L${x+w/2-Math.cos(a)*w/2} ${t+w/2+4-Math.sin(a)*w/2}`,'none',M,2)}}
 else{s+=r(x-8,t-14,w+16,fl-t+14,M)+r(x-13,t-22,w+26,9,M)+sh(x-9,t-13,w+18,3,.3)+r(x,t-6,w,24,L);if(o.no)s+=`<text x="${x+w/2}" y="${t+12}" text-anchor="middle" font-family="Libre Caslon Condensed Variable" font-weight="700" font-size="17" fill="${I}">${o.no}</text>`}
 const dy=o.arch?t+w/2+7:t+21,dh=fl-dy;s+=r(x,dy,w,dh,c)+sh(x,dy,w,3,.4);
 const pw=(w-15)/2;[[.06,.4],[.52,.18],[.76,.18]].forEach(([a,q])=>[0,1].forEach(i=>{const X=x+5+i*(pw+5),Y=dy+dh*a;s+=r(X,Y,pw,dh*q,I,'opacity=".22"')+pa(`M${X} ${Y+dh*q}h${pw}v${-dh*q}`,'none','#fff',1,'opacity=".35"')}));
 s+=`<circle cx="${x+w-5}" cy="${dy+dh*.49}" r="2.300" fill="${L}"/>`;return s}
const wall=(x,y,w,h,c,p)=>r(x,y,w,h,c)+(p?r(x,y,w,h,`url(#${p})`):'');
const base=(x,b,w,h,c)=>r(x,b-h,w,h,c)+r(x,b-h,w,4,'#fff','opacity=".45"')+[...Array(Math.ceil(w/26))].map((_,i)=>pa(`M${Math.min(x+w,x+i*26+(i%2)*4)} ${b-h+4}v${h-4}`,'none',I,.8,'opacity=".25"')).join('');
const spout=(x,y,b,c='#CDB9B8')=>r(x,y,5,b-y-6,c)+r(x-2,y,9,9,c)+[.3,.6,.85].map(t=>r(x-1.5,y+(b-y)*t,8,3,c)).join('')+sh(x+3.5,y+9,1.8,b-y-16,.4);
const chim=(x,y,w,h,p='bk')=>wall(x,y-h,w,h,'#8A3126',p)+r(x-3,y-h-5,w+6,6,'#6B1A26')+[.2,.6].map(t=>r(x+w*t,y-h-16,w*.24,12,'#C96A4C')).join('');

/* ---------- big elevation with dimensions ---------- */
(()=>{let s=defs('be',1.15);const x=44,w=284,y=60,B=790;s+=chim(x+212,y+4,44,44,'be')+wall(x,y,w,B-y,'#A63D2D','be')+base(x,B,w,60,M);
 const k=1.85;const W=(cx,wy,o)=>s+=`<g transform="translate(${cx} ${wy}) scale(${k})">${win(-14,0,28,o.h,o)}</g>`;
 [[132,{h:78,lit:1}],[346,{h:84,box:'#EFB8AC'}],[558,{h:74,lit:1,plant:1}]].forEach(([wy,o],i)=>{s+=`<g class="storey" data-floor="${3-i}">`;[.2,.5,.8].forEach((a,j)=>{if(i==2&&j==0)return;W(x+w*a,wy,{...o,lit:(i+j)%2==0,plant:1,dr:.3})});s+='</g>'});
 s+=`<g transform="translate(${x+w*.2} ${B}) scale(${k})">${door(-17,0,34,98,G,{no:'1918'})}</g>`;
 s+=[.5,.8].map(a=>r(x+w*a-24,B-44,48,26,'#2B2430')+pa(`M${x+w*a-12} ${B-44}v26m12-26v26m12-26v26`,'none','#CDB9B8',2.500)).join('');
 s+=cornice(x,y,w,G,1,1.9);
 s+=r(0,B,372,3,I);
 // dims
 const T=(X,Y,t,e='')=>`<text x="${X}" y="${Y}" font-size="14.500" font-weight="500" fill="${I}" font-family="Instrument Sans Variable" ${e}>${t}</text>`;
 s+=pa(`M${x} 812H${x+w}M${x} 806v12M${x+w} 806v12`,'none',I,1.300)+r(x+w/2-26,802,52,20,'#fff')+T(x+w/2,817,'14 ft','text-anchor="middle"');
 s+=pa(`M352 ${y}V${B}M346 ${y}h12M346 ${B-60}h12M346 ${B}h12`,'none',I,1.300)+r(342,402,20,64,'#fff')+T(0,0,'36 ft',`text-anchor="middle" transform="translate(357 434) rotate(-90)"`);
 document.getElementById('el').innerHTML=s})();

/* ---------- plans ---------- */
(()=>{let s='';const k=20.2;// px per ft ; 42 x 14 would be 848 x 283 – use half scale for upper floors
 const later=[];
 const plan=(ox,oy,q,title,fn)=>{s+=`<g class="floor" data-floor="${title||1}">`;const X=f=>ox+f*q,W=42*q,H=14*q,t=.75*q;
  s+=r(ox,oy,W,H,'#fff');fn(X,f=>oy+f*q,q);
  s+=pa(`M${ox} ${oy}h${W}v${H}h${-W}zM${ox+t} ${oy+t}v${H-2*t}h${W-2*t}v${-(H-2*t)}z`,'#6B1A26','none',0,'class="shell" fill-rule="evenodd"');
  later.forEach(f=>f());later.length=0;s+='</g>';
 };
 const hit=(id,x,y,w,h,X,Y,q)=>{s+=`<rect class="hit" data-room="${id}" x="${X(x)}" y="${Y(y)}" width="${w*q}" height="${h*q}"/>`};
 const W=(a,b,c,d,X,Y,q,t=.42)=>{s+=pa(`M${X(a)} ${Y(b)}L${X(c)} ${Y(d)}`,'none','#6B1A26',t*q)};
 const O=(x,y,w,h,X,Y,q)=>{s+=r(X(x),Y(y),w*q,h*q,'#fff')};
 const lbl=(x,y,t,d,z=17)=>{s+=`<text x="${x}" y="${y}" text-anchor="middle" font-family="Libre Caslon Condensed Variable" font-weight="600" font-size="${z+5}" fill="${I}">${t}</text>`+(d?`<text x="${x}" y="${y+19}" text-anchor="middle" font-family="Instrument Sans Variable" font-size="13.500" fill="#77545D">${d}</text>`:'')};
 const swing=(x,y,l,dx,dy,X,Y,q)=>{const sw=(dx*dy>0)?1:0;s+=pa(`M${X(x)} ${Y(y)}V${Y(y+dy*l)}A${l*q} ${l*q} 0 0 ${sw?0:1} ${X(x+dx*l)} ${Y(y)}`,'none','#A98088',1.200)};
 const stair=(x,y,n,X,Y,q)=>{s+=r(X(x),Y(y),n*.9*q,3*q,'#FBEAE6');for(let i=0;i<=n;i++)s+=pa(`M${X(x+i*.9)} ${Y(y)}v${3*q}`,'none','#A98088',1.200);s+=pa(`M${X(x+.4)} ${Y(y+1.5)}H${X(x+n*.9-.5)}m-6-4l6 4-6 4`,'none',I,1.300)};
 const glass=(x,y,h,X,Y,q)=>{s+=r(X(x),Y(y),.75*q,h*q,'#fff')+pa(`M${X(x)} ${Y(y)}h${.75*q}v${h*q}h${-.75*q}zM${X(x+.375)} ${Y(y)}v${h*q}`,'none','#6B1A26',1.300)};
 plan(10,20,k,'',(X,Y,q)=>{ // first floor; front = left
  s+=r(X(26.500),Y(.7),14.800*q,12.600*q,'#FDF1D8');for(let i=1;i<19;i++)s+=pa(`M${X(.75)} ${Y(.75+i*.7)}H${X(26.300)}`,'none','#F3E2DF',1);
  for(let i=1;i<15;i++)s+=pa(`M${X(26.500+i)} ${Y(.75)}v${12.500*q}`,'none','#F1DFB9',1);for(let i=1;i<13;i++)s+=pa(`M${X(26.500)} ${Y(.75+i)}h${14.800*q}`,'none','#F1DFB9',1);
  W(5,.7,5,4.600,X,Y,q);W(.7,4.600,5,4.600,X,Y,q);stair(15.200,.75,11,X,Y,q);W(15.200,3.950,25.200,3.950,X,Y,q,.3);W(26.500,.7,26.500,13.300,X,Y,q);O(26.200,6,.6,5,X,Y,q);
  // sofa, table
  const f=(x,y,w,h,rr=3,c='#fff')=>s+=`<rect x="${X(x)}" y="${Y(y)}" width="${w*q}" height="${h*q}" rx="${rr}" fill="${c}" stroke="#A98088" stroke-width="1.300"/>`;
  f(4.500,10.200,7,2.800,6);f(4.900,10.200,3,2,3);f(8.100,10.200,3,2,3);f(6,7.300,4,1.600,2);f(17,7,6,3.200,4);[17.500,19.300,21.100].forEach(x=>{f(x,5.700,1.300,1.100,2);f(x,10.400,1.300,1.100,2)});
  f(40.200-10,.8,11,2,0);f(39.200,2.800,2,7,0);f(33,.95,2.800,1.600,3);[[37,1.300],[38.200,1.300],[37,2.200],[38.200,2.200]].forEach(([a,b])=>s+=`<circle cx="${X(a)}" cy="${Y(b)}" r="${.38*q}" fill="none" stroke="#A98088" stroke-width="1.300"/>`);f(30.500,6,5,2.600,2);
  f(27,10.900,3.600,2.300,0,'#FBEAE6');
  later.push(()=>{glass(0,6.500,2.200,X,Y,q);glass(0,9.800,2.200,X,Y,q);s+=r(X(-.05),Y(1.200),.9*q,3*q,'#fff');swing(.4,1.200,3,1,1,X,Y,q);glass(41.250,4.500,5,X,Y,q);s+=r(X(41.200),Y(10.200),.9*q,2.600*q,'#fff');swing(41.600,12.800,2.600,-1,-1,X,Y,q)});
  lbl(X(11.500),Y(5.200)-6,'Living room','12 × 15 ft');lbl(X(20),Y(8.700),'Dining','');lbl(X(35.500),Y(11.300)-6,'Kitchen','12 × 14 ft');hit('living',.75,.75,14.4,12.5,X,Y,q);hit('dining',15.2,4,11.1,9.25,X,Y,q);hit('stair',15.2,.75,11,3.1,X,Y,q);hit('kitchen',26.7,.75,14.55,12.5,X,Y,q)});
 const cap=(x,y,t)=>s+=`<text x="${x}" y="${y}" font-family="Instrument Sans Variable" font-size="15" font-weight="600" fill="${I}">${t}</text>`;
 const q2=9.800;
 [[10,'2'],[446,'3']].forEach(([ox,n])=>plan(ox,346,q2,n,(X,Y,q)=>{
  W(14.500,.7,14.500,13.300,X,Y,q,.5);W(14.500,4.500,28,4.500,X,Y,q,.5);stair(16,.75,10,X,Y,q);W(28,.7,28,13.300,X,Y,q,.5);
  const f=(x,y,w,h,rr=3)=>s+=`<rect x="${X(x)}" y="${Y(y)}" width="${w*q}" height="${h*q}" rx="${rr}" fill="#fff" stroke="#A98088" stroke-width="1.200"/>`;
  if(n=='2'){W(21.500,7.400,21.500,13.300,X,Y,q,.5);W(14.500,7.400,28,7.400,X,Y,q,.5);O(12+2.100,5,.8,2,X,Y,q);O(27.600,5,.8,2,X,Y,q);O(18,7,2,.8,X,Y,q);
   s+=r(X(14.800),Y(7.700),6.400*q,5.500*q,'#FDF1D8');f(15.200,10.600,5.600,2.400,8);f(19.500,8,1.300,1.300,3);f(22.500,8.300,4.800,4.400,0)}
  else{O(14.100,6,.8,2.500,X,Y,q);O(27.600,6,.8,2.500,X,Y,q);f(17,8.500,7,3.500,3)}
  f(8.300,3.500,5.800,6.500,3);f(12.700,3.900,1.200,2.600,2);f(12.700,7,1.200,2.600,2);
  if(n=='2'){f(34.500,3.500,5.800,6.500,3);f(39,3.900,1.200,2.600,2);f(39,7,1.200,2.600,2)}
  later.push(()=>{glass(0,2.500,2.500,X,Y,q);glass(0,8.500,2.500,X,Y,q);glass(41.250,2.500,2.500,X,Y,q);glass(41.250,8.500,2.500,X,Y,q)});
  lbl(X(4.700),Y(6.900),n=='2'?'Bed 1':'Bed 3','',13);if(n=='2')lbl(X(31.200),Y(6.900),'Bed 2','',13);else lbl(X(34.700),Y(7.300),'Roof deck','',13);
  if(n=='2'){hit('bed1',.75,.75,13.5,12.5,X,Y,q);hit('bath',14.7,7.6,6.6,5.65,X,Y,q);hit('closet',21.7,7.6,6.1,5.65,X,Y,q);hit('bed2',28.3,.75,13,12.5,X,Y,q)}else{hit('bed3',.75,.75,13.5,12.5,X,Y,q);hit('landing',14.7,4.7,13,8.5,X,Y,q);hit('deck',28.3,.75,13,12.5,X,Y,q)}}));
 if(1){for(let i=1;i<13;i++)s+=pa(`M${446+(28.300+i)*q2} ${346+.8*q2}v${12.400*q2}`,'none','#A98088',1,'opacity=".35"')}
 cap(10,12,'First floor');cap(10,338,'Second floor');cap(446,338,'Third floor');
 document.getElementById('pl').innerHTML=s})();

/* ---------- row thumbs ---------- */
document.querySelectorAll('.rows svg').forEach((e,i)=>{let s=defs('t'+i,.5);const B=103;
 const th=(x,w,y,c,co,dc,f,cols,o={})=>{s+=wall(x,y,w,B-y,c,'t'+i);const n=f,fh=(B-y-14)/n;for(let a=0;a<n;a++)for(let b=0;b<cols;b++){const X=x+w*(b+.5)/cols-6;if(a==n-1&&b==0){s+=r(X-2,B-32,15,32,M)+r(X,B-30,11,28,dc)+r(X-4,B-4,19,4,'#fff');continue}s+=r(X-2,y+15+a*fh,15,fh*.62+2,M)+r(X,y+17+a*fh,11,fh*.62-2,(a+b+i)%2?L:'#2B2430')+r(X,y+16+a*fh+fh*.3,11,1.600,M)}s+=r(x-2,y,w+4,4,co)+r(x,y+4,w,5,co)+sh(x,y+9,w,2.500,.4)};
 [()=>th(16,60,22,'#C2705A',G,G,3,3),()=>th(4,84,6,'#B5523C','#EBDADA','#6B1A26',4,4),()=>{th(6,80,34,'#24564A',M,'#6B1A26',2,4);s+=r(6,B-34,80,34,M)+r(12,B-28,28,24,L)+r(52,B-28,28,24,L)+r(42,B-28,8,28,'#6B1A26')+r(6,B-36,80,6,'#6B1A26')},()=>th(14,64,14,'#6B2430','#EFB8AC','#EFB8AC',3,3)][i]();
 e.innerHTML=s});

/* ---------- lot map ---------- */
(()=>{let s=`<g transform="rotate(-11 720 440)">`;const bw=236,bh=150;let office='';const gy=q=>-52+q*(bh+30);
 for(let c=3;c<8;c++)for(let q=-3;q<7;q++){const x=-160+c*(bw+30),y=gy(q);
  if(c==5&&(q==0)){s+=r(x,y,bw,bh,'#24564A');for(let i=0;i<46;i++)s+=`<circle cx="${x+12+R()*(bw-24)}" cy="${y+12+R()*(bh-24)}" r="${5+R()*7}" fill="${i%2?'#2F6B57':'#4E8A6A'}"/>`;s+=pa(`M${x} ${y}L${x+bw} ${y+bh}M${x+bw} ${y}L${x} ${y+bh}`,'none',I,5)+`<circle cx="${x+bw/2}" cy="${y+bh/2}" r="17" fill="${I}"/><circle cx="${x+bw/2}" cy="${y+bh/2}" r="9" fill="#8FB9C4"/>`;continue}
  for(let side=0;side<2;side++){let X=x;while(X<x+bw-6){let w=12+Math.floor(R()*3)*2;if(R()<.07)w=34;if(X+w>x+bw)w=x+bw-X;const d=44+R()*18,off=c==4&&q==2&&side==0&&X==x;if(off)w=34;
   const near=Math.hypot(X-1000,y-420)<560,p=R();let f='#74353F';if(near&&p<.13)f=L;else if(near&&p<.165)f='#EFB8AC';if(off){f='#fff'}
   const Y=side?y+bh-d:y;const dist=Math.round(Math.hypot(X-899,Y-498));s+=r(X,Y,w-1.500,d,f,f=='#74353F'?'':`class="lot" data-k="${f==L?'run':f=='#fff'?'office':'open'}" data-d="${dist}"`)+r(X,side?y+bh/2+3:y+d+1.500,w-1.500,bh/2-d-4,'#4C1B27');X+=w;if(off)office=[X-17,y+20]}}
 }
 const nm=(x,y,t,v)=>s+=`<text transform="translate(${x} ${y})${v?' rotate(-90)':''}" font-family="Libre Caslon Condensed Variable" font-size="20" fill="#F3D9D5" text-anchor="middle">${t}</text>`;
 // street names: rows gap positions
 
 [['Pell Street',2],['Lathrop Street',3],['Vesper Street',4],['Orchard Street',5]].forEach(([t,q])=>{const y0=gy(q-1)+bh,y1=gy(q);nm(1022,(y0+y1)/2+6,t)});
 [['Cable Street',4],['Harrow Street',5],['Tilden Street',6]].forEach(([t,c])=>{nm(-160+c*(bw+30)-9,470,t,1)});
 s+='</g>';
 document.getElementById('mp').innerHTML=s;
 // office marker, unrotated
 const a=-11*Math.PI/180,[ox,oy]=office,dx=ox-720,dy=oy-440,X=720+dx*Math.cos(a)-dy*Math.sin(a),Y=440+dx*Math.sin(a)+dy*Math.cos(a);
 document.getElementById('mp').innerHTML+=`<circle cx="${X}" cy="${Y}" r="42" fill="none" stroke="#fff" stroke-width="3"/><circle id="walk" cx="${X}" cy="${Y}" r="42" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 7" opacity="0"/>`})();

/* ---------- door ---------- */
(()=>{let s=defs('dk',2.4);s+=wall(0,0,1440,780,'#A63D2D','dk');const x=196,w=300;
 s+=r(x-62,0,w+124,780,M)+r(x-62,0,8,780,I,'opacity=".12"')+r(x+w+50,0,12,780,I,'opacity=".18"');
 [x-44,x+w+12].forEach(a=>{s+=r(a,60,32,720,'#fff');for(let i=0;i<3;i++)s+=pa(`M${a+7+i*9} 76v704`,'none',I,2,'opacity=".18"')});
 s+=r(x-70,34,w+140,22,'#fff')+sh(x-70,56,w+140,7,.22);
 s+=r(x,72,w,118,L)+sh(x,72,w,8,.3)+`<text x="${x+w/2}" y="164" text-anchor="middle" font-family="Libre Caslon Condensed Variable" font-weight="600" font-size="100" letter-spacing="2" id="num" fill="${I}">1407</text>`;
 s+=r(x-6,190,w+12,14,'#fff')+sh(x,204,w,9,.4);
 s+=r(x,204,w,600,'#FFD79A')+pa(`M${x} 804L${x+70} 640H${x+w-70}L${x+w} 804z`,'#C9893B')+r(x+70,250,w-140,390,'#FBE3BE')+pa(`M${x} 204L${x+70} 250M${x+w} 204L${x+w-70} 250M${x+70} 250V640M${x+w-70} 250V640`,'none','#D9A45C',2)+r(x+112,360,76,280,'#6B1A26')+pa(`M${x+150} 204v52m-26 22l12-22h28l12 22z`,'#A87428','#A87428',4);
 s+='<g id="leaf">'+r(x,204,w,600,G)+sh(x,204,w,10,.45)+sh(x,204,9,600,.3);
 const P=(X,Y,W,H)=>{s+=r(X,Y,W,H,'#10322A')+pa(`M${X} ${Y+H}h${W}v${-H}`,'none','#3F7565',3)+r(X+14,Y+14,W-28,H-28,'#1E4F43')+pa(`M${X+14} ${Y+H-14}v${-H+28}h${W-28}`,'none','#4E8A78',2.500)};
 P(x+28,238,112,236);P(x+160,238,112,236);P(x+28,586,112,230);P(x+160,586,112,230);
 s+=`<rect x="${x+92}" y="508" width="116" height="42" rx="4" fill="#D9A24B"/><rect x="${x+104}" y="520" width="92" height="17" rx="2" fill="#A87428"/>`+pa(`M${x+94} 510h112`,'none','#FFE3A8',2.500);
 s+=`<circle cx="${x+w-22}" cy="536" r="15" fill="#D9A24B"/><circle cx="${x+w-26}" cy="531" r="5" fill="#FFE3A8"/><rect x="${x+w-28}" y="566" width="12" height="20" rx="5" fill="#D9A24B"/>`;
 s+=pa(`M${x+150-19} 300a19 19 0 1 0 38 0`,'none','#D9A24B',8,'id="knock"')+`<circle cx="${x+150}" cy="296" r="11" fill="#D9A24B"/>`;
 s+='</g>';
 // wall lamp
 s+=r(88,250,10,60,G)+pa('M66 316h54l-11 84h-32z',L,G,5)+pa('M58 316q35-46 70 0z',G);
 document.getElementById('dr').innerHTML=s})();

}
