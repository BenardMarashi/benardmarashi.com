import { t as say } from '../lang.js';
// Flat drawings used below the hero, generated as SVG.
const N='#0e2a3b',RED='#cf4227',CR='#fdf3dc',AM='#f2b33d',BU='#f8d98f',MI='#c4ded0';
const R=(x,y,w,h,f,r=0,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${r}" ${e}/>`;
const C=(x,y,r,f,e='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const P=(d,f,e='')=>`<path d="${d}" fill="${f}" ${e}/>`;
const L=(d,s,w=2,e='')=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
const T=(x,y,t,s,f,e='')=>`<text x="${x}" y="${y}" font-size="${s}" fill="${f}" ${e}>${t}</text>`;
let sd=11;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
const leaf=(x,y,a,l,w,f)=>`<path d="M0 0Q${w} ${-l*.5} 0 ${-l}Q${-w} ${-l*.5} 0 0Z" fill="${f}" transform="translate(${x} ${y}) rotate(${a})"/>`;
const pend=(x,y,l,f,w=17)=>L(`M${x} ${y}V${y+l}`,N,1.6)+P(`M${x-w} ${y+l+15}Q${x-w} ${y+l} ${x} ${y+l-3}Q${x+w} ${y+l} ${x+w} ${y+l+15}Z`,f)+P(`M${x-6} ${y+l+15}a6 5 0 0 0 12 0Z`,'#fff')+P(`M${x-w} ${y+l+15}H${x+w}L${x+w+46} 0H${x-w-46}Z`,'none');
const cone=(x,y,b,w=17,sp=52)=>`<path d="M${x-w} ${y}H${x+w}L${x+w+sp} ${b}H${x-w-sp}Z" fill="#fff6d8" opacity=".32"/>`;
function tree(x,b,h,w,c1,c2,tr){let o=P(`M${x-5} ${b}L${x-2} ${b-h*.6}H${x+2}L${x+5} ${b}Z`,tr)+L(`M${x} ${b-h*.36}L${x-w*.24} ${b-h*.56}M${x} ${b-h*.44}L${x+w*.22} ${b-h*.62}`,tr,3);
 o+=`<ellipse cx="${x}" cy="${b-h*.68}" rx="${w*.5}" ry="${h*.34}" fill="${c1}"/>`;
 for(let i=0;i<54;i++){const a=rnd()*6.28,q=Math.sqrt(rnd())*.93;o+=leaf(x+Math.cos(a)*q*w*.47,b-h*.66+Math.sin(a)*q*h*.32,rnd()*120-60,13+rnd()*6,5,i%3?c2:c1)}return o}
function house(x,b,w,h,rf,f,lit){let o=P(`M${x} ${b}V${b-h}L${x+w/2} ${b-h-rf}L${x+w} ${b-h}V${b}Z`,f);const n=Math.max(1,Math.floor(w/34));for(let r=0;r<Math.floor(h/40);r++)for(let i=0;i<n;i++){const L1=rnd()<lit;o+=R(x+(w/n)*(i+.5)-6,b-h+12+r*40,12,18,L1?AM:'#0b2331',0,L1?'class="w" opacity=".85"':'opacity=".45"')}return o}
const pic=(x,y,w,h,f,g)=>R(x,y,w,h,N)+R(x+3,y+3,w-6,h-6,f)+(g||'');


/* ------------------------------------------------ sky behind the model */
(function(){let o='<svg class="hills" viewBox="0 0 1440 900" preserveAspectRatio="none">';
 [['M0 210C180 180 330 236 560 214S980 150 1440 196V900H0Z','#12364a'],['M0 340C240 300 420 372 690 338S1160 286 1440 330V900H0Z','#184857'],['M0 470C200 440 460 500 720 462S1220 430 1440 458V900H0Z','#256065'],['M0 580C260 556 420 606 700 570S1200 548 1440 572V900H0Z','#4c8374'],['M0 676C260 658 480 694 760 668S1240 654 1440 670V900H0Z','#e9b364'],['M0 722C90 700 170 716 260 700S420 722 520 716S760 690 900 712S1180 676 1300 698S1400 690 1440 684V900H0Z','#1d5058']].forEach(p=>o+=P(p[0],p[1]));
 o+='</svg><svg class="stars" viewBox="0 0 1440 400" preserveAspectRatio="xMidYMin slice">';
 for(let i=0;i<54;i++){const x=rnd()*1440,y=64+rnd()*230;if(x<830&&y>96&&y<345)continue;o+=C(x.toFixed(0),y.toFixed(0),(.8+rnd()*1.2).toFixed(1),CR,'class="st"')}
 o+='</svg><svg class="moon" viewBox="0 0 90 90">'+P('M45 1a44 44 0 1 0 40 62a35 35 0 1 1 -40 -62Z',BU)+'</svg>';
 document.getElementById('sky').innerHTML=o})();

/* ------------------------------------------------ blood pressure */
(function(){const v=[148,151,146,149,144,147,150,143,145,141,144,142,139,141],x=i=>44+i*30,y=n=>158-(n-115)*3.6;let o=R(34,y(130),418,y(115)-y(130),MI)+T(444,y(119),say('Where we want it: under 130', 'Ku e duam: nën 130'),13.5,N,'text-anchor="end" font-weight="600"');
 [130,140,150].forEach(n=>o+=L(`M34 ${y(n)}H452`,'#c9d6d2',1)+T(0,y(n)+5,n,14,N));
 o+=L('M'+v.map((n,i)=>x(i)+' '+y(n)).join('L'),RED,2.6,'class="ln"')+v.map((n,i)=>C(x(i),y(n),4.2,'#fffdf7',`stroke="${RED}" stroke-width="2.4" class="pt"`)).join('')+T(34,181,say('1 April', '1 prill'),13.5,N)+T(452,181,say('14 April', '14 prill'),13.5,N,'text-anchor="end"');
 document.getElementById('bp').innerHTML=o})();

/* ------------------------------------------------ map */
(function(){let o=R(0,0,820,660,'#b9d6c8');
 const st=(d,w)=>L(d,'#f3f8f5',w);
 o+=P('M-20 470C120 430 180 520 330 520S560 640 860 590V700H-20Z','#8fc3cf')+L('M-20 470C120 430 180 520 330 520S560 640 860 590','#7ab3bd',5);
 o+=P('M560 40h190v130H560Z','#7fb596');for(let i=0;i<26;i++)o+=C(575+rnd()*160,55+rnd()*100,6+rnd()*6,i%2?'#5c9c7b':'#4b8a6b');
 [[30,30,110,90],[30,150,110,80],[190,30,130,70],[190,130,60,100],[262,130,58,60],[370,30,140,60],[370,110,60,60],[445,110,65,60],[30,280,110,60],[30,356,110,60],[190,280,130,80],[190,380,60,80],[264,376,56,100],[560,230,90,60],[668,230,82,60],[560,330,190,56],[560,404,80,90],[656,404,94,60],[370,404,60,84],[446,404,64,110]].forEach(b=>o+=R(b[0],b[1],b[2],b[3],'#a3c6b6'));
 o+=st('M165 -20V432M345 -20V496M535 -20V690M-20 255H860M785 -20V690',22)+st('M345 100H535M-20 135H165M345 392H785M535 310H785',18);
 o+=L('M0 255H820',AM,5)+[90,300,512].map(x=>C(x,255,8,'#fff',`stroke="${N}" stroke-width="3"`)).join('');
 o+=R(30,290,110,56,N,2)+T(85,324,say('Bus station', 'Autobusët'),16,CR,'text-anchor="middle" font-weight="600"');
 o+=L('M140 318H165V275H410','#0e2a3b',5,'stroke-dasharray="1 11" opacity=".28"')+'<g id="steps">'+[...Array(27)].map((_,i)=>{const d=i*11.6,p=d<25?[140+d,318]:d<68?[165,318-(d-25)]:[165+d-68,275];return C(p[0],p[1],3.4,RED)}).join('')+'</g>';
 o+=R(372,276,136,92,RED)+R(384,288,30,24,BU)+R(420,288,30,24,BU)+R(456,288,40,24,BU)+R(384,320,66,36,BU)+R(456,320,40,36,BU)+L('M440 276v-44',N,3);
 o+=R(330,172,238,58,N)+T(349,198,'Wrenhollow',21,CR,'font-family="Besley Variable" font-weight="600"')+T(349,218,'402 Tannery Street',14.5,CR)+P('M430 229h20l-10 14Z',N);
 o+=R(446,404,64,110,'#dbeae2')+T(478,467,'P',34,N,'font-weight="700" text-anchor="middle"')+L('M448 430h14M448 446h14M494 430h14M494 446h14M494 480h14M448 480h14',N,1.6);
 const tt=(x,y,t,r=0,s=15)=>`<text x="${x}" y="${y}" font-size="${s}" font-weight="600" fill="${N}" transform="rotate(${r} ${x} ${y})">${t}</text>`;
 o+=tt(655,280,'Tannery Street')+tt(372,397,'Mill Lane',0,13.5)+tt(160,50,'Third',90,14)+tt(340,50,'Fourth',90,14)+tt(530,50,'Fifth',90,14)+tt(595,190,'Dyer’s Green')+`<text font-size="17" font-family="Besley Variable" fill="${N}" x="96" y="560" transform="rotate(12 96 560)">Hollow Creek</text>`;
 document.getElementById('map').innerHTML=o})();

/* ------------------------------------------------ town at night */
(function(){let o='',x=-10;o+=P('M0 250C200 200 420 262 700 226S1200 190 1440 232V330H0Z','#12364a');while(x<1440){const w=54+rnd()*70,h=34+rnd()*34;o+=house(x,330,w,h,rnd()<.6?18:0,'#184857',1);x+=w+6+rnd()*18}
 o+=R(1090,262,86,68,RED)+R(1096,268,34,26,AM)+R(1136,268,34,26,AM)+R(1096,300,34,30,AM)+R(1136,300,34,30,AM);
 document.getElementById('town').innerHTML=o})();
