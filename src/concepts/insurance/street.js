import { t as tt } from '../lang.js';
// The street drawing: axonometric SVG, one group per thing we insure.
const C={n:'#10233F',g:'#F9BC15',w:'#1C5BFF',wl:'#8DB2FF',p:'#fff',s:'#FFF1C2',y:'#FFD75E',o:'#D99A00',m:'#D3DCE6',m2:'#A9B8C8',sl:'#4A5C74',n2:'#1D3557',n3:'#2A4870'};
function cam(ox,oy,s,az,el){az*=Math.PI/180;el*=Math.PI/180;const ca=Math.cos(az),sa=Math.sin(az),se=Math.sin(el),ce=Math.cos(el);
 const P=(x,d,z)=>[ox+s*(x*ca+d*sa),oy+s*(x*sa*se-d*ca*se-z*ce)];
 const pt=a=>a.map(p=>P(...p).map(v=>v.toFixed(1)).join()).join(' ');
 let o='';const k={P,out:()=>o,raw:h=>{o+=h},
 poly(a,f,st=C.n,w=1.6,x=''){o+=`<polygon points="${pt(a)}" fill="${f}" stroke="${st}" stroke-width="${w}" stroke-linejoin="round" ${x}/>`},
 line(a,st=C.n,w=1.6,x=''){o+=`<polyline points="${pt(a)}" fill="none" stroke="${st}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`},
 front(x0,x1,z0,z1,d,f,st,w){k.poly([[x0,d,z0],[x1,d,z0],[x1,d,z1],[x0,d,z1]],f,st,w)},
 side(x,d0,d1,z0,z1,f,st,w){k.poly([[x,d0,z0],[x,d1,z0],[x,d1,z1],[x,d0,z1]],f,st,w)},
 top(x0,x1,d0,d1,z,f,st,w){k.poly([[x0,d0,z],[x1,d0,z],[x1,d1,z],[x0,d1,z]],f,st,w)},
 box(x0,x1,d0,d1,z0,z1,f,s,t){k.side(x1,d0,d1,z0,z1,s);k.front(x0,x1,z0,z1,d0,f);k.top(x0,x1,d0,d1,z1,t)},
 clip(id,a,fn){o+=`<clipPath id="${id}"><polygon points="${pt(a)}"/></clipPath><g clip-path="url(#${id})">`;fn();o+='</g>'},
 disc(x,d,z,r,f,st=C.n,w=1.6){const a=[];for(let i=0;i<28;i++){const t=i/28*6.2832;a.push([x+r*Math.cos(t),d+r*Math.sin(t),z])}k.poly(a,f,st,w)},
 fdisc(x,d,z,r,f,st=C.n,w=1.6){const a=[];for(let i=0;i<28;i++){const t=i/28*6.2832;a.push([x+r*Math.cos(t),d,z+r*Math.sin(t)])}k.poly(a,f,st,w)},
 cyl(x,d,r,z0,z1,f,t){const a=[],b=[];const n=20;for(let i=0;i<=n;i++){const th=-az+Math.PI+i/n*Math.PI;a.push([x+r*Math.cos(th),d+r*Math.sin(th),z0]);b.unshift([x+r*Math.cos(th),d+r*Math.sin(th),z1])}k.poly(a.concat(b),f);k.disc(x,d,z1,r,t)}
 };return k}
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const T=(x,y,t,z=16,w=400,f=C.n,a='')=>`<text x="${x}" y="${y}" font-size="${z}" font-weight="${w}" fill="${f}" ${a}>${t}</text>`;

export function drawStreet(){
 const k=cam(52,352,28,14,20),{P}=k;
 k.raw('<g>');
 k.poly([[-4,-3.6,0],[74,-3.6,0],[74,7,0],[-4,7,0]],C.s,C.s,0);
 k.poly([[-4,-3.6,0],[74,-3.6,0],[74,-9,0],[-4,-9,0]],C.n,C.n,0);
 k.poly([[-4,-3.6,0],[74,-3.6,0],[74,-2.4,0],[-4,-2.4,0]],C.m,C.n,1.4);
 for(let x=-3;x<74;x+=2)k.line([[x,-3.6,0],[x,-2.4,0]],C.m2,1.2);
 for(let x=-3;x<74;x+=3.4)k.line([[x,-6.4,0],[x+1.8,-6.4,0]],C.g,4,'class="dash"');
 k.raw('<path id="road"/>');k.poly([[-4,-8.8,0],[90,-8.8,0],[90,-9,-14],[-4,-9,-14]],C.n,C.n,0);
 const win=(x0,x1,z0,z1,d,f=C.n2)=>{k.front(x0-.12,x1+.12,z0-.12,z1+.12,d,C.p);k.front(x0,x1,z0,z1,d,f);k.line([[(x0+x1)/2,d,z0],[(x0+x1)/2,d,z1]],C.p,2);k.line([[x0,d,(z0+z1)/2],[x1,d,(z0+z1)/2]],C.p,2)};
 const tree=(x,d,h,r)=>{k.cyl(x,d,.14,0,h,C.n3,C.n3);const c=P(x,d,h+r*.7),q=r*27;k.raw(`<ellipse cx="${c[0]}" cy="${c[1]}" rx="${q*.85}" ry="${q*1.12}" fill="${C.y}" stroke="${C.n}" stroke-width="1.6"/><path d="M${c[0]} ${c[1]+q*1.1}v${-q*1.35}m0 ${q*.75}l${q*.35} ${-q*.4}m${-q*.35} ${q*.05}l${-q*.35} ${-q*.4}" stroke="${C.n}" fill="none" stroke-width="1.6"/>`)};
 const wheel=(x,d,r)=>{k.fdisc(x,d,r,r,C.n);k.fdisc(x,d-.02,r,r*.5,C.m);[0,1,2].forEach(i=>{const a=i*2.094;k.line([[x,d-.03,r],[x+r*.42*Math.cos(a),d-.03,r+r*.42*Math.sin(a)]],C.n,2)})};
 k.raw('</g><g data-thing="0">');
 tree(10.6,4.5,2,1.7);
 k.side(9,0,5,0,3.6,C.m);for(let z=.4;z<3.6;z+=.4)k.line([[9,0,z],[9,5,z]],C.m2,1);
 k.front(1,9,0,3.6,0,C.p);for(let z=.4;z<3.6;z+=.4)k.line([[1,0,z],[9,0,z]],C.m,1);
 k.poly([[9,0,3.6],[9,5,3.6],[9,2.5,6.4]],C.m);
 k.poly([[.5,-.5,3.3],[9.4,-.5,3.3],[9.4,2.5,6.6],[.5,2.5,6.6]],C.n2);
 for(let i=1;i<8;i++){const t=i/8;k.line([[.5,-.5+3*t,3.3+3.3*t],[9.4,-.5+3*t,3.3+3.3*t]],C.n,1.3)}
 k.box(6.6,7.5,1.6,2.4,5.6,7.8,C.g,C.o,C.y);
 win(1.7,2.9,1.1,2.7,-.02);win(6.9,8.2,1.1,2.7,-.02);
 k.front(4.2,5.3,0,2.5,-.02,C.g);k.box(3.6,5.9,-1.3,0,0,.25,C.p,C.m,C.p);
 [3.75,5.75].forEach(x=>k.line([[x,-1.2,.25],[x,-1.2,2.9]],C.n,5));[3.75,5.75].forEach(x=>k.line([[x,-1.2,.25],[x,-1.2,2.9]],C.p,2.4));
 k.poly([[3.4,-1.5,2.85],[6.1,-1.5,2.85],[6.1,0,3.35],[3.4,0,3.35]],C.n3);
 k.raw('</g><g data-thing="1">');
 (()=>{const x=12.2,d0=-1.6,d1=.4;
  k.top(11.6,19.4,-2.4,1.2,0,C.m,C.m2,1);k.raw('<g id="truck">');
  k.poly([[x+5.9,d0,.65],[x+5.9,d1,.65],[x+5.9,d1,1.7],[x+5.9,d0,1.7]],C.o);
  k.poly([[x,d1,1.7],[x+2.3,d1,1.7],[x+2.3,d0,1.7],[x,d0,1.7]],C.n);
  k.poly([[x+2.3,d0,2.75],[x+3.9,d0,2.75],[x+3.9,d1,2.75],[x+2.3,d1,2.75]],C.y);
  k.poly([[x+3.9,d0,2.75],[x+4.7,d0,1.72],[x+4.7,d1,1.72],[x+3.9,d1,2.75]],C.n3);
  k.top(x+4.7,x+5.9,d0,d1,1.7,C.y);
  k.poly([[x,d0,.6],[x+5.9,d0,.6],[x+5.9,d0,1.7],[x+4.7,d0,1.72],[x+3.9,d0,2.75],[x+2.3,d0,2.75],[x+2.3,d0,1.7],[x,d0,1.7]],C.g);
  k.poly([[x+2.55,d0-.01,1.75],[x+4.35,d0-.01,1.75],[x+3.75,d0-.01,2.5],[x+2.55,d0-.01,2.5]],C.n3);k.line([[x+3.25,d0,.7],[x+3.25,d0,2.5]],C.n,1.5);k.line([[x+3.0,d0,1.45],[x+2.7,d0,1.45]],C.n,2.4);
  k.side(x+5.9,d0+.15,d0+.5,1.1,1.45,C.p);k.side(x+5.9,d1-.5,d1-.15,1.1,1.45,C.p);k.side(x+5.9,d0+.65,d1-.65,.95,1.45,C.n);
  wheel(x+1.2,d0-.03,.58);wheel(x+4.75,d0-.03,.58);k.raw('</g>')})();
 k.raw('</g><g data-thing="2">');
 tree(20.6,5.4,2,1.5);
 k.side(29.4,0,6,0,5,C.o);k.front(21.8,29.4,0,5,0,C.g);k.top(21.8,29.4,0,6,5,C.n3);k.box(21.6,29.6,-.2,.2,4.6,5.5,C.p,C.m,C.p);
 {const p=P(25.6,-.22,4.83);k.raw(`<g transform="translate(${p[0]} ${p[1]}) skewY(4.900)"><text text-anchor="middle" font-size="15.5" font-weight="700" fill="${C.n}">${tt('Keys cut, saws sharpened', 'Çelësa, mprehje sharrash')}</text></g>`)}
 k.front(22.4,24.9,.7,3.1,-.02,C.n2);k.front(26.5,28.9,.7,3.1,-.02,C.n2);k.front(25.2,26.2,0,3,-.02,C.p);k.front(25.4,26,.9,2.8,-.03,C.n2);
 // window goods
 k.raw(`<g stroke="${C.s}" stroke-width="2.200" fill="none">`+[22.8,23.4,24,24.5].map((x,i)=>{const p=P(x,-.03,2.9);return `<path d="M${p[0]} ${p[1]}v${18+i%2*10}"/><circle cx="${p[0]}" cy="${p[1]+24+i%2*10}" r="5"/>`}).join('')+[26.9,27.5,28.1,28.6].map((x,i)=>{const p=P(x,-.03,.9);return `<path d="M${p[0]} ${p[1]}v${-26-i%3*6}m-5 0h10"/>`}).join('')+'</g>');
 for(let i=0;i<14;i++){const x=22.1+i*.5;k.poly([[x,-.05,3.9],[x+.5,-.05,3.9],[x+.5,-1.4,3.15],[x,-1.4,3.15]],i%2?C.p:C.n)}
 for(let i=0;i<14;i++){const x=22.1+i*.5;k.poly([[x,-1.4,3.15],[x+.5,-1.4,3.15],[x+.5,-1.4,2.85],[x+.25,-1.4,2.7],[x,-1.4,2.85]],i%2?C.p:C.n)}
 k.raw('</g><g data-thing="3">');
 k.side(39.4,0,6,0,8.6,C.m2);k.front(32,39.4,0,8.6,0,C.m);k.top(32,39.4,0,6,8.6,C.n3);k.box(31.8,39.6,-.25,.15,8.4,9,C.n,C.n,C.n3);
 for(let f=0;f<3;f++)for(let c=0;c<3;c++){if(f==0&&c==1)continue;win(32.9+c*2.2,34.1+c*2.2,.9+f*2.7,2.6+f*2.7,-.02,(f*3+c)%4==1?C.g:C.n2)}
 for(let f=1;f<3;f++){k.box(34.7,36.7,-.9,0,.35+f*2.7,.5+f*2.7,C.n,C.n,C.n3);for(let i=0;i<9;i++)k.line([[34.75+i*.24,-.9,.5+f*2.7],[34.75+i*.24,-.9,1.25+f*2.7]],C.n,1.5);k.line([[34.7,-.9,1.25+f*2.7],[36.7,-.9,1.25+f*2.7],[36.7,0,1.25+f*2.7]],C.n,2.5)}
 k.front(35.1,36.4,0,2.3,-.02,C.n);k.front(35.3,36.2,.2,2.1,-.03,C.g);
 k.raw('</g><g data-thing="4">');
 (()=>{const x=42,d0=-1.8,d1=.2,m=-.8;
  k.line([[x+.4,m,.5],[x+7.6,m,.5]],C.n,4);
  k.poly([[x,d0,1.05],[x,d0,1.9],[x+4.8,d0,2],[x+6.9,m,2.25],[x+5.8,m,1.2],[x+4.6,m-.5,.8],[x+.3,d0+.3,.75]],C.p);
  k.poly([[x,d0,1.9],[x+4.8,d0,2],[x+6.9,m,2.25],[x+4.8,d1,2],[x,d1,1.9]],C.m);
  k.poly([[x,d0,1.55],[x+4.9,d0,1.65],[x+6.75,m,1.98],[x+6.8,m,2.1],[x+4.9,d0,1.82],[x,d0,1.72]],C.g,C.n,1);
  k.poly([[x+2.2,d0+.3,1.95],[x+3.4,d0+.3,3],[x+3.4,d1-.3,3],[x+2.2+.0,d1-.3,1.95]],C.n3);
  k.box(x+.7,x+1.6,m-.5,m+.5,1.8,2.5,C.n2,C.n,C.n3);
  k.box(x-.6,x-.05,m-.3,m+.3,1.2,2.6,C.n,C.n,C.n3);
  wheel(x+2,d0-.05,.5)})();
 k.raw('</g>');
 const seat=[1.6,12,22,32,42].map(x=>P(x,-3.6,0));
 document.getElementById('row').innerHTML=k.out()+'<path id="brace" fill="none" stroke="#10233F" stroke-width="2.5"/>';
 return seat}
