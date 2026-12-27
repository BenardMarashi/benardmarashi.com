import { t as tt } from '../lang.js';
// Fallback without WebGL: the flat drawing of the same yard.
const $=i=>document.getElementById(i),INK='#161d33',BLUE='#1f45c9',RED='#d93a1f',YEL='#f9c31f';
/* ---------- yard, seen from above ---------- */
export default function drawn(){
  const old=$("yard"),svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.id="yard";svg.setAttribute("viewBox","0 0 1440 900");old.closest(".hero").style.background=YEL;old.replaceWith(svg);
  let s=`<defs><pattern id="seam" width="36" height="300" patternUnits="userSpaceOnUse"><path d="M.5 0V300" stroke="#dfe5ef" stroke-width="1.5"/></pattern></defs>`;
  const P=136.44,W=92,x0=60,dock=606;
  // asphalt: tyre tracks and stall lines
  s+=`<path d="M0 118H1440" stroke="${'#eab30c'}" stroke-width="62"/>`;
  for(let i=0;i<=10;i++)s+=`<path d="M${x0-20+i*P} 226V${dock}" stroke="#fff" stroke-width="5"/>`;
  s+=`<path d="M0 82H1440" stroke="#fff" stroke-width="5" stroke-dasharray="46 34"/>`;
  const tractor=(x,y,c,cd)=>{ // nose up; y = bottom of frame, 5th wheel under trailer
    const w=84,L=x+(W-w)/2;return`<g><rect x="${L+12}" y="${y-60}" width="${w-24}" height="66" fill="#39415c"/>
    <g fill="${INK}"><rect x="${L-1}" y="${y-42}" width="15" height="34" rx="4"/><rect x="${L+w-14}" y="${y-42}" width="15" height="34" rx="4"/><rect x="${L+1}" y="${y-141}" width="12" height="29" rx="4"/><rect x="${L+w-13}" y="${y-141}" width="12" height="29" rx="4"/></g>
    <circle cx="${L+w-6}" cy="${y-58}" r="5" fill="#c6cede"/><circle cx="${L+6}" cy="${y-58}" r="5" fill="#c6cede"/>
    <path d="M${L+14} ${y-108}V${y-150}q0-10 12-11h${w-52}q12 1 12 11V${y-108}z" fill="${c}"/><path d="M${L+27} ${y-110}V${y-153}M${L+w-27} ${y-110}V${y-153}" stroke="${cd}" stroke-width="2.5"/>
    <path d="M${L+9} ${y-103}L${L+15} ${y-117}Q${x+W/2} ${y-125} ${L+w-15} ${y-117}L${L+w-9} ${y-103}z" fill="${INK}"/>
    <rect x="${L+4}" y="${y-104}" width="${w-8}" height="50" rx="5" fill="${c}"/><path d="M${L+12} ${y-60}Q${x+W/2} ${y-88} ${L+w-12} ${y-60}z" fill="${cd}"/><rect x="${L+24}" y="${y-98}" width="${w-48}" height="9" rx="3" fill="${cd}"/>
    <rect x="${L-7}" y="${y-114}" width="13" height="7" rx="2" fill="${INK}"/><rect x="${L+w-6}" y="${y-114}" width="13" height="7" rx="2" fill="${INK}"/></g>`};
  const T=[['L','w',0,'b'],['O','w',0],['U','b',0,'w'],['D','w',0,'r'],['E','w',46,'b'],['R','r',0],['M','w',0,'w'],['I','w',0],['L','b',0,'b'],['E','w',0,'r']];
  const C={w:['#fff',INK,'#e3e8f1'],b:[BLUE,'#fff','#1a3bb0'],r:[RED,'#fff','#cf3a20']},K={b:[BLUE,'#142f91'],r:[RED,'#b93219'],w:['#fff','#c3ccdd']};
  const H=374;
  // shadows first
  T.forEach(([l,c,o,t],i)=>{const x=x0+i*P,y=dock-H-o;s+=`<path d="M${x} ${y}l16 16V${dock-o+4}h${W}V${y+16}l-16 -16z" fill="#c98f00" opacity=".75"/>`;if(t)s+=`<path d="M${x+8} ${y-98}l14 14v90h${W-14}v-90l-14-14z" fill="#c98f00" opacity=".75"/>`});
  T.forEach(([l,c,o,t],i)=>{const x=x0+i*P,y=dock-H-o,[f,k,m]=C[c];
    if(t)s+=tractor(x,y+22,...K[t]);
    else s+=`<rect x="${x+14}" y="${y-5}" width="${W-28}" height="6" fill="#39415c"/>`;
    s+=`<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="3" fill="${f}"/>`;
    for(let q=1;q<12;q++)s+=`<path d="M${x+2} ${y+q*31.2}h${W-4}" stroke="${m}" stroke-width="1.5"/>`;
    s+=`<rect x="${x+2}" y="${y+2}" width="${W-4}" height="${H-4}" rx="2" fill="none" stroke="${m}" stroke-width="4"/>`;
    s+=`<text class="lt" data-x="${x+W/2}" data-y="${y+H/2}" font-family="Overpass Variable" font-weight="900" font-size="100" fill="${k}">${l}</text>`;
    if(o)s+=`<rect x="${x+4}" y="${y+H}" width="${W-8}" height="5" fill="${INK}"/>`;
  });
  // dock face and building roof
  for(let i=0;i<10;i++){const x=x0+i*P;s+=`<rect x="${x-9}" y="${dock-8}" width="${W+18}" height="26" fill="${INK}"/>`}
  s+=`<rect y="${dock+6}" width="1440" height="300" fill="#fff"/><rect y="${dock+6}" width="1440" height="26" fill="${INK}"/>`;
  for(let i=0;i<10;i++)s+=`<text x="${x0+i*P+W/2}" y="${dock+25.5}" text-anchor="middle" font-family="Overpass Variable" font-weight="800" font-size="17" fill="#fff">${tt('Door', 'Porta')} ${i+1}</text>`;
  $('yard').innerHTML=s;
  const fit=()=>document.querySelectorAll('.lt').forEach(t=>{t.removeAttribute('transform');const w=document.createElement('canvas').getContext('2d');w.font='900 100px "Overpass Variable"';const e=w.measureText('E'),m=w.measureText(t.textContent),bw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,rd='OU'.includes(t.textContent),bh=rd?(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)*318/(t.textContent=='O'?328:323):e.actualBoundingBoxAscent;
    const I=t.textContent=='I',tw=I?24:70,sx=tw/bw,sy=318/bh;t.setAttribute('transform',`translate(${t.dataset.x-tw/2+m.actualBoundingBoxLeft*sx} ${+t.dataset.y+159-(rd?m.actualBoundingBoxDescent*sy-5:0)}) scale(${sx} ${sy})`)});
  fit();document.fonts.load('900 100px "Overpass Variable"').then(fit);document.fonts.ready.then(fit);
}
