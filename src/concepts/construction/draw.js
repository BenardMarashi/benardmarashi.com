import { t as tt } from '../lang.js';
let R=7;const rnd=()=>(R=(R*16807)%2147483647)/2147483647;
const pick=a=>a[Math.floor(rnd()*a.length)];
// ---------- elevations
export function elevation(elev){const o=[],G=372,r=(x,y,w,h,f,ex='')=>o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${ex}/>`),l=(a,b,c,d,s='#12191c',w=1,ex='')=>o.push(`<path d="M${a} ${b}L${c} ${d}" stroke="${s}" stroke-width="${w}" ${ex}/>`);
 [0,40,80,120].forEach(f=>{const y=G-f*2.3;l(f?64:-900,y,2400,y,'#12191c',1,f?'opacity=".18"':'');o.push(`<text x="64" y="${y-6}" font-size="13" fill="#51626a">${f?f+' ft':''}</text>`)});
 const BOX=[[110,204,130],[350,190,300],[576,230,235],[842,210,165],[1090,360,100]];const K='#12191c',gl=['#8fb0b8','#7b9fa9','#a7c2c8','#6b909b'];
 const tree=(x,h)=>{l(x,G,x,G-h*.6,'#4d4636',2);o.push(`<ellipse cx="${x}" cy="${G-h*.68}" rx="${h*.3}" ry="${h*.36}" fill="#4f7358"/><path d="M${x} ${G-h*.32}a${h*.3} ${h*.36} 0 0 1 0 ${-h*.72}z" fill="#76997a"/>`)};
 // school 104-314
 {o.push('<g class="bld" data-b="0"><g clip-path="url(#ec0)">');const x=110,w=204;r(x,G-76,w,76,'#b5492c');for(let i=0;i<19;i++)l(x,G-4*i-2,x+w,G-4*i-2,'#0000001c',1);r(x,G-80,w,5,'#e8ecea');
  for(const y of[G-66,G-31])for(let i=0;i<5;i++){r(x+10+i*26,y,20,21,'#e8ecea');for(let m=0;m<2;m++)r(x+12+i*26+m*8.5,y+2,7.5,17,pick(gl))}
  r(x+144,G-108,60,108,'#dfe4e1',`stroke="${K}" stroke-width="1"`);for(let i=1;i<6;i++)l(x+144+i*10,G-108,x+144+i*10,G,'#12191c22');r(x+150,G-98,48,22,'#7b9fa9');for(let i=1;i<4;i++)l(x+150+i*12,G-98,x+150+i*12,G-76,'#e8ecea',1.500);
  r(x+138,G-30,30,30,'#24404b');r(x+134,G-34,38,5,'#e8451c');o.push('</g></g>');}
 // medical
 {o.push('<g class="bld" data-b="1"><g clip-path="url(#ec1)">');const x=350,w=190,h=8*32;r(x,G-h,w,h,'#eef1ee',`stroke="${K}"`);r(x+130,G-h-26,44,26,'#98a6a7');
  for(let k=0;k<8;k++){const y=G-(k+1)*32;r(x,y+27,w,5,'#c4cdcc');if(k===0){r(x+6,y+4,w-12,26,'#24404b');for(let i=0;i<9;i++)r(x+9+i*20,y+6,17,24,i%4===1?'#f3c766':pick(gl));continue}
   for(let i=0;i<12;i++)r(x+44+i*12,y+6,(i*7+k*3)%5===0?6:10,19,rnd()<.1?'#f3c766':pick(gl))}
  r(x,G-h,36,h,'#e8451c');for(let k=0;k<8;k++)r(x+12,G-(k+1)*32+7,12,19,'#7a200a');r(x+60,G-34,80,5,K);o.push('</g></g>');}
 // lab
 {o.push('<g class="bld" data-b="2"><g clip-path="url(#ec2)">');const x=576,w=230,fl=36;r(x,G-4*fl,w,4*fl,'#33464d');r(x+16,G-4*fl-38,w-32,38,'#98a6a7');for(let i=0;i<33;i++)l(x+18+i*6,G-4*fl-36,x+18+i*6,G-4*fl-2,'#5f6b6e',1.4);
  [40,58,76,150,168].forEach(d=>{r(x+d,G-4*fl-74,8,36,'#c4cdcc',`stroke="${K}" stroke-width=".8"`);r(x+d-2,G-4*fl-76,12,4,K)});
  for(let k=0;k<4;k++){const y=G-(k+1)*fl;r(x+8,y+7,w-16,22,'#1c2b31');for(let i=0;i<18;i++)r(x+9+i*11.9,y+8,10.6,20,rnd()<.14?'#f3c766':pick(gl));for(let i=0;i<36;i++)l(x+10+i*6,y+4,x+10+i*6,y+13,'#dfe4e1',1.6)}
  r(x+w-46,G-4*fl,6,4*fl,'#e8451c');r(x+w-40,G-30,34,30,'#a7c2c8');o.push('</g></g>');}
 // parking
 {o.push('<g class="bld" data-b="3"><g clip-path="url(#ec3)">');const x=842,w=210,fl=25;for(let k=0;k<5;k++){const y=G-(k+1)*fl;r(x,y+9,w,16,'#26353a');if(k<5)for(let c=0;c<5;c++){if((c*3+k)%4){const cx=x+18+c*38;o.push(`<path d="M${cx} ${y+24}v-5l5 -1 4 -5h11l5 5 5 1v5z" fill="${pick(['#98a6a7','#c4cdcc','#e8451c','#6b909b'])}"/>`)}}}
  for(let k=0;k<5;k++){const y=G-(k+1)*fl;r(x,y,w,10,'#dfe4e1',`stroke="${K}" stroke-width=".7"`)}
  for(let i=0;i<=5;i++)r(x+i*41-(i===5?1:0),G-5*fl,6,5*fl,'#c4cdcc',`stroke="${K}" stroke-width=".7"`);
  r(x+w-34,G-5*fl-26,34,5*fl+26,'#b9c9ce',`stroke="${K}"`);for(let k=0;k<5;k++)r(x+w-28,G-(k+1)*fl+4,22,17,'#6b909b');o.push('</g></g>');}
 // distribution
 {o.push('<g class="bld" data-b="4"><g clip-path="url(#ec4)">');const x=1090,h=88;r(x,G-h,360,h,'#eef1ee',`stroke="${K}"`);r(x,G-h+14,360,9,'#e8451c');for(let i=1;i<7;i++)l(x+i*54,G-h,x+i*54,G,'#12191c44');
  for(let i=0;i<7;i++){const d=x+14+i*50;r(d,G-38,30,30,'#98a6a7',`stroke="${K}" stroke-width=".8"`);for(let q=1;q<5;q++)l(d,G-38+q*6,d+30,G-38+q*6,'#5f6b6e',.8);r(d-3,G-43,36,5,K);r(d-3,G-38,3,30,K);r(d+30,G-38,3,30,K)}
  [1,3,4].forEach(i=>{const d=x+12+i*50;r(d,G-39,34,32,'#f6f8f7',`stroke="${K}"`);l(d+17,G-39,d+17,G-7,K);r(d+3,G-7,8,7,K);r(d+23,G-7,8,7,K)});o.push('</g></g>');}
 tree(86,50);tree(330,64);tree(558,58);tree(824,54);tree(1070,60);
 r(-900,G,3300,7,K);for(let i=-75;i<200;i++)l(i*12+6,G+7,i*12-4,G+17,'#12191c55');
 elev.innerHTML=`<defs>${BOX.map((b,i)=>`<clipPath id="ec${i}"><rect class="ecr" x="${b[0]-30}" y="${G-b[2]}" width="${b[1]+60}" height="${b[2]}"/></clipPath>`).join('')}</defs><g id="elevAll">${o.join('')}</g>`;return{BOX,G}}

// ---------- slab edge detail
export function slabEdge(det,parts){const o=[],a=s=>o.push(s),M='#8fb0b8',U='#ff6a3d',W='#e9efee';
 a(`<defs><pattern id="ins" width="16" height="22" patternUnits="userSpaceOnUse"><path d="M0 0C16 4 16 7 0 11S0 18 16 22M16 0C0 4 0 7 16 11S16 18 0 22" fill="none" stroke="#8fb0b8" stroke-width="1"/></pattern>
 <pattern id="fs" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#8fb0b8"/><path d="M0 0v7" stroke="#17262c" stroke-width="3"/></pattern><clipPath id="cl"><rect x="560" y="70" width="520" height="760"/></clipPath></defs>`);
 a(`<g clip-path="url(#cl)">`);
 // slab + deck
 let d='M700 360H1080V438';for(let x=1080;x>760;x-=60)d+=`L${x-6} 438L${x-14} 414H${x-40}L${x-48} 438H${x-60}`;d+='L754 438H700V360z';
 a('<g class="slab">');a(`<path d="${d}" fill="#ff6a3d2e" stroke="${U}" stroke-width="2.4" stroke-linejoin="round"/>`);
 for(let i=0;i<150;i++){const x=706+rnd()*370,y=365+rnd()*44;a(rnd()<.5?`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1+rnd()*2).toFixed(1)}" fill="none" stroke="#ff6a3d" stroke-width=".9"/>`:`<path d="M${x.toFixed(0)} ${y.toFixed(0)}l4 1-2 3z" fill="#ff6a3d99"/>`)}
 a(`<path d="M712 380H1080" stroke="${W}" stroke-width="2.500"/>`);for(let x=730;x<1080;x+=40)a(`<circle cx="${x}" cy="386" r="4" fill="${W}"/>`);
 // pour stop
 a(`<path d="M698 356V442H770" fill="none" stroke="${U}" stroke-width="5"/>`);
 a('</g>');
 // beam
 a(`<path d="M762 446h132v17H838v146h56v17H762v-17h56V463h-56z" fill="${U}"/>`);
 a(`<path d="M752 446v28q0 4 6 4h48v117h-48q-6 0-6 6v36h152v-36q0-6-6-6h-48V478h48q6 0 6-4v-28" fill="none" stroke="${W}" stroke-width="1.6" stroke-dasharray="2 4"/>`);
 [800,856].forEach(x=>a(`<path d="M${x} 446V392M${x-8} 391h16" stroke="${W}" stroke-width="5"/>`));
 // glass + mullion
 a(`<rect x="588" y="70" width="7" height="760" fill="#cfe3e8"/><rect x="606" y="70" width="7" height="760" fill="#cfe3e8" opacity=".75"/><path d="M588 340h26M588 700h26" stroke="#17262c" stroke-width="7"/><rect x="580" y="334" width="96" height="13" fill="none" stroke="${M}" stroke-width="2.500"/><rect x="580" y="694" width="96" height="13" fill="none" stroke="${M}" stroke-width="2.500"/>`);
 a(`<path d="M622 70V830M676 70V830" stroke="${M}" stroke-width="2.4"/>`);
 a(`<rect x="626" y="352" width="44" height="338" fill="url(#ins)" stroke="${M}"/>`);
 // anchor
 a(`<g class="anchor"><path d="M646 320v26H762v-9H660v-17z" fill="${W}" stroke="#17262c"/><path d="M735 326v52M722 330h26" stroke="${W}" stroke-width="6"/></g>`);
 // firestop
 a(`<rect class="fire" x="678" y="362" width="17" height="74" fill="url(#fs)"/><path d="M676 359h22" stroke="${W}" stroke-width="4"/>`);
 // floor finish
 a(`<path d="M770 350H1080" stroke="${M}" stroke-width="7"/>`);
 // duct
 a(`<rect x="940" y="486" width="150" height="112" fill="none" stroke="${M}" stroke-width="2.400"/><rect x="928" y="474" width="170" height="136" fill="none" stroke="${M}" stroke-width="1" stroke-dasharray="5 4"/><path d="M940 486L1080 598M940 598L1080 486" stroke="${M}" stroke-width="1"/><path d="M960 438V486M1050 438V486" stroke="${M}" stroke-width="1.500"/>`);
 // ceiling
 a(`<path d="M690 702H1080" stroke="${M}" stroke-width="10"/><path d="M690 712V664H716V697" fill="none" stroke="${M}" stroke-width="2.400"/><path d="M790 698V637M1000 698V610" stroke="${M}" stroke-width="1.500"/><circle cx="703" cy="680" r="8" fill="none" stroke="${M}" stroke-width="2"/><path d="M695 680V770" stroke="${M}" stroke-width="1.4"/>`);
 a(`</g>`);
 // break lines
 a(`<path d="M1080 340V395l-9 8 18 12-9 8V630" fill="none" stroke="#8fb0b8" stroke-width="1"/>`);
 a(`<text x="574" y="120" font-size="15" fill="#b9c8cb" text-anchor="end">${tt('Outside', 'Jashtë')}</text><text x="1064" y="120" font-size="15" fill="#b9c8cb" text-anchor="end">${tt('Level', 'Kati')} 4</text><text x="1064" y="770" font-size="15" fill="#b9c8cb" text-anchor="end">${tt('Level', 'Kati')} 3</text>`);
 // dimension
 a(`<path d="M595 232H699M595 222v20M699 222v20" stroke="${W}" stroke-width="1"/><path d="M699 240V352" stroke="${W}" stroke-width=".8" stroke-dasharray="3 4"/><text x="706" y="237" font-size="15" fill="${W}" font-weight="600">${tt('Tolerance here: ½ in.', 'Toleranca këtu: ½ inç')}</text>`);
 const call=[[164,650,150,M,tt('Glass and aluminum frame', 'Xhami dhe korniza alumini'),tt('Glazier', 'Xhamtari')],[262,742,334,W,tt('Anchor, cast into the slab', 'Ankora, e derdhur në soletë'),tt('Set by us, used by the glazier', 'E vendosim ne, e përdor xhamtari')],[360,1010,372,U,tt('Concrete slab on steel deck', 'Soletë betoni mbi llamarinë'),tt('Our concrete crew', 'Ekipi ynë i betonit')],[458,686,420,M,tt('Firestop at the gap', 'Izolimi kundër zjarrit'),tt('Firestopping', 'Mbrojtja nga zjarri')],[556,832,540,U,tt('Edge beam', 'Trari i skajit'),tt('Our ironworkers', 'Ekipi ynë i çelikut')],[654,1076,560,M,tt('Supply duct', 'Kanali i ajrit'),tt('Mechanical', 'Instalimet mekanike')],[752,1040,702,M,tt('Ceiling and shade pocket', 'Tavani dhe foleja e perdes'),tt('Interiors', 'Punimet e brendshme')]];
 call.forEach(([y,x,py,c,t,s],i)=>{const cc=c===W?U:c;a(`<g class="call" data-i="${i}"><path class="lead" pathLength="1" d="M${x} ${py}L1112 ${y-6}H1128" fill="none" stroke="${W}" stroke-width="1" opacity=".75"/><circle cx="${x}" cy="${py}" r="4.500" fill="#17262c" stroke="${W}" stroke-width="2"/><rect x="1136" y="${y-20}" width="5" height="44" fill="${cc}"/><text x="1154" y="${y-2}" font-size="18" font-weight="650" fill="#fff">${t}</text><text x="1154" y="${y+20}" font-size="15.500" fill="#b9c8cb">${s}</text></g><g class="num"><circle cx="${x}" cy="${py}" r="17" fill="#fff"/><text x="${x}" y="${py+8}" text-anchor="middle" font-size="22" font-weight="750" fill="#17262c">${i+1}</text></g>`)});
 det.innerHTML=o.join('');parts.innerHTML=call.map(([,,,c,t,s],i)=>`<li><i>${i+1}</i><b>${t}</b><span>${s}</span></li>`).join('')}

