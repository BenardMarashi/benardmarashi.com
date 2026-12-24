// Fallback for browsers without WebGL: the photograph on top, the original drawings (painted once on a 2D canvas) below.
/* Small software renderer: turned/milled solids, z-buffered, metal shading, inked edges. */
const TAU=Math.PI*2,A=40*Math.PI/180,E=35.5*Math.PI/180;
const D=[Math.cos(A),Math.sin(A)*Math.sin(E),-Math.sin(A)*Math.cos(E)],
      U=[0,Math.cos(E),Math.sin(E)],
      Sx=[-Math.sin(A),Math.cos(A)*Math.sin(E),-Math.cos(A)*Math.cos(E)];
const MAT={steel:[1.10,1.14,1.15],dark:[.80,.87,.88],alu:[1.24,1.26,1.25],pin:[1.2,1.22,1.22],black:[.30,.33,.34],raw:[1.0,.95,.89],red:null};
class Scene{
  constructor(W,H,S){Object.assign(this,{W,H,S});const n=W*H;this.z=new Float32Array(n).fill(-1e9);this.c=new Float32Array(n);this.n=new Float32Array(n*3);this.m=new Uint8Array(n);this.id=new Uint16Array(n);this.k=1;this.mats=[null]}
  view(o,x,y,z){return[(o.cx+(x*Sx[0]+y*U[0]+z*D[0])*o.s)*this.S,(o.cy-(x*Sx[1]+y*U[1]+z*D[1])*o.s)*this.S,(x*Sx[2]+y*U[2]+z*D[2])*o.s*this.S]}
  tri(a,b,c,na,nb,nc,la,lb,lc,f){
    const {W,H}=this,x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(W-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(H-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(d)<1e-9)return;const e=-1e-4;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d,w=1-u-v;
      if(u<e||v<e||w<e)continue;const z=u*a[2]+v*b[2]+w*c[2],i=y*W+x;if(z<=this.z[i])continue;
      const lx=u*la[0]+v*lb[0]+w*lc[0],ly=u*la[1]+v*lb[1]+w*lc[1],lz=u*la[2]+v*lb[2]+w*lc[2];
      if(f.cut&&f.cut(lx,ly,lz))continue;
      let nx=u*na[0]+v*nb[0]+w*nc[0],ny=u*na[1]+v*nb[1]+w*nc[1],nz=u*na[2]+v*nb[2]+w*nc[2];const q=1/Math.hypot(nx,ny,nz);nx*=q;ny*=q;nz*=q;
      this.z[i]=z;this.id[i]=f.id;this.m[i]=f.mi;this.n[i*3]=nx;this.n[i*3+1]=ny;this.n[i*3+2]=nz;
      const ry=2*nz*ny,rx=2*nz*nx,g=(p,s,q)=>Math.exp(-(((p-q)/s)**2));
      let s=.44+.2*ny-.08*nx+.46*g(ry,.2,.62)-.2*g(ry,.2,.05)+.2*g(ry,.18,-.62)+.14*g(rx,.2,-.75);
      if(f.face){const r=Math.hypot(lx,ly),t=Math.atan2(ly,lx)-.95,k=Math.abs(Math.cos(t)),k2=Math.abs(Math.cos(t-1.25));
        s=.5+.44*k**14+.2*k2**20-.1*Math.sin(t)**2*.6;const h=Math.sin(Math.floor(r*2.4)*78.23)*4375.5;s+=(h-Math.floor(h)-.5)*.055}
      else if(f.mill){s=.66+.09*Math.sin((lx+ly)*.021+.6)+.02*Math.sin((lx*.8+ly*.6)*.55)}
      else if(f.turn){const h=Math.sin(Math.floor(lz*1.7)*12.98)*4375.5;s+=(h-Math.floor(h)-.5)*.04}
      if(f.rough){const h=Math.sin(Math.floor(lx*.9)*12.9+Math.floor(ly*.35)*78.2+Math.floor(lz*.5)*3.1)*4375.5;s=s*.7+.12+(h-Math.floor(h)-.5)*.13}
      this.c[i]=s}
  }
  /* rings: [z, r | r(theta)] joined in order. Outside surfaces run +z, bores run -z. */
  solid(o,rings,opt={}){
    const N=opt.N||160,id=o.id||(o.id=this.k++),mi=this.mats.push(o.mat)-1,ox=o.x||0,oy=o.y||0,oz=o.z||0,R=(r,t)=>typeof r=='function'?r(t):r;
    const nv=n=>[n[0]*Sx[0]+n[1]*U[0]+n[2]*D[0],n[0]*Sx[1]+n[1]*U[1]+n[2]*D[1],n[0]*Sx[2]+n[1]*U[2]+n[2]*D[2]];
    for(let k=0;k<rings.length-1;k++){
      const[z0,r0]=rings[k],[z1,r1]=rings[k+1],flat=Math.abs(z0-z1)<1e-6,fn=typeof r0=='function'||typeof r1=='function';
      const f={id,mi,cut:opt.cut,face:flat&&!opt.mill,mill:flat&&opt.mill,turn:!flat&&!fn,rough:opt.rough};
      const col=t=>{const c=Math.cos(t),s=Math.sin(t),a=R(r0,t),b=R(r1,t),h=.004;
        const ra=(R(r0,t+h)+R(r1,t+h))/2,rb=(R(r0,t-h)+R(r1,t-h))/2;
        let T=[ra*Math.cos(t+h)-rb*Math.cos(t-h),ra*Math.sin(t+h)-rb*Math.sin(t-h),0],M=[(b-a)*c,(b-a)*s,z1-z0];
        if(flat){T=[-s,c,0];M=[Math.sign(b-a)*c,Math.sign(b-a)*s,0]}
        let n=[T[1]*M[2]-T[2]*M[1],T[2]*M[0]-T[0]*M[2],T[0]*M[1]-T[1]*M[0]],q=1/(Math.hypot(...n)||1);n=nv(n.map(v=>v*q));
        const la=[a*c,a*s,z0],lb=[b*c,b*s,z1];return{n,la,lb,a:this.view(o,la[0]+ox,la[1]+oy,z0+oz),b:this.view(o,lb[0]+ox,lb[1]+oy,z1+oz)}};
      let p=col(0);for(let i=1;i<=N;i++){const q=col(i/N*TAU);
        if(p.n[2]>-.02||q.n[2]>-.02){this.tri(p.a,q.a,p.b,p.n,q.n,p.n,p.la,q.la,p.lb,f);this.tri(q.a,q.b,p.b,q.n,q.n,p.n,q.la,q.lb,p.lb,f)}p=q}
    }return o}
  torus(o,R0,r){const a=[];for(let i=0;i<=20;i++){const t=-Math.PI/2+i/20*TAU;a.push([-Math.cos(t+Math.PI/2)*r,R0+Math.sin(t+Math.PI/2)*r])}
    return this.solid(o,a)}
  ball(o,r){const a=[];for(let i=0;i<=16;i++){const t=i/16*Math.PI;a.push([-Math.cos(t)*r,Math.sin(t)*r])}return this.solid(o,a,{N:36})}
  paint(cv,ink){const{W,H,z,id,n,m,c}=this,g=cv.getContext('2d'),im=g.createImageData(W,H),d=im.data;
    const of=[];for(let i=0;i<14;i++){const t=i*2.4,r=3+i*2.3;of.push(Math.round(Math.cos(t)*r)+Math.round(Math.sin(t)*r)*W)}
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;let e=0;
      for(const j of[i+1,i+W,i-1,i-W]){if(id[i]!=id[j])e=Math.max(e,id[i]&&id[j]&&z[i]<z[j]?.55:1);else if(id[i]){const dt=n[i*3]*n[j*3]+n[i*3+1]*n[j*3+1]+n[i*3+2]*n[j*3+2];if(dt<.86)e=Math.max(e,.62);if(Math.abs(z[i]-z[j])>9)e=Math.max(e,.7)}}
      if(!id[i])continue;let ao=0;for(const o of of){const q=(z[i+o]||-1e9)-z[i];if(q>5&&q<130)ao+=1-q/190}ao=1-Math.min(.62,ao/14*.95);
      let s=c[i],r,G,b;const M=this.mats[m[i]];
      if(M=='red'){const ny=n[i*3+1],k=Math.max(0,.62+.42*ny-.1*n[i*3])*ao,sp=Math.max(0,s-.78)*1.1;r=232*k+255*sp+22;G=62*k+230*sp+4;b=34*k+220*sp}
      else{const t=MAT[M];s=Math.min(1.06,Math.max(.05,s))*ao;r=246*s*t[0];G=250*s*t[1];b=250*s*t[2]}
      const L=e*.86;r=r*(1-L)+ink[0]*L;G=G*(1-L)+ink[1]*L;b=b*(1-L)+ink[2]*L;
      const p=i*4;d[p]=r;d[p+1]=G;d[p+2]=b;d[p+3]=255}
    g.putImageData(im,0,0)}
}
const gear=(n,rr,ra,ph=0)=>t=>{const p=((t*n/TAU+ph)%1+1)%1,f=Math.min(1,Math.max(0,(.25-Math.abs(p-.5))/.13+.5));return rr+(ra-rr)*f};
const sq=(a,p=7)=>t=>a/Math.pow(Math.abs(Math.cos(t))**p+Math.abs(Math.sin(t))**p,1/p);
const hex=a=>t=>a/Math.cos(((t%(TAU/6))+TAU/6)%(TAU/6)-TAU/12);
const circ=(n,r,ph=0)=>[...Array(n)].map((_,i)=>[Math.cos(i/n*TAU+ph)*r,Math.sin(i/n*TAU+ph)*r]);
function holes(sc,o,list,opt={}){return{...opt,cut:(x,y,z)=>{for(const h of list)if(z>=h.a-.01&&z<=h.b+.01&&(x-h.x)**2+(y-h.y)**2<h.r*h.r)return true;return false}}}
function walls(sc,o,list){for(const h of list)sc.solid({...o,x:(o.x||0)+h.x,y:(o.y||0)+h.y},[[h.b,h.r],[h.a,h.r]],{N:48})}

function screw(sc,o){sc.solid(o,[[7,0],[7,hex(6)]],{N:48});sc.solid(o,[[7,hex(6)],[0,hex(6)]],{N:96});sc.solid(o,[[0,hex(6)],[0,11.5],[1.5,13],[24,13],[24,7]],{N:72});
  const a=[];for(let i=0;i<=30;i++)a.push([24+i*2,i%2?6.1:7.6]);sc.solid(o,a,{N:40})}
function carrier(sc,o,st){const pc=62;
  if(st==1){sc.solid({...o,mat:'raw'},[[-8,0],[-8,108],[200,108],[200,0]],{rough:1});return}
  const l=[];if(st>=3){for(const[x,y]of circ(3,pc,Math.PI/2))l.push({x,y,r:14,a:-1,b:27});for(const[x,y]of circ(3,66,Math.PI/2+Math.PI/3))l.push({x,y,r:25,a:-1,b:27})}
  sc.solid(o,[[4,0],[4,20],[0,22],[0,99],[3,102],[23,102],[26,99],[26,42],[34,38],[60,38],[60,30],[150,30],[150,25],[196,25],[199,22],[199,0]],holes(sc,o,l));walls(sc,o,l);
  if(st>=4)for(const[x,y]of circ(3,pc,Math.PI/2))sc.solid({...o,id:0,mat:'pin',x,y},[[-44,0],[-44,11],[-42,13],[26,13]],{N:64})}

/* The gearhead without WebGL: its photograph, with the numbers where the live page puts them. */
export function hero(){
  const T=[[230,575,233,535,234,521],[347,544,354,501,357,488],[541,542,570,596,577,608],[696,456,713,505,718,518],[836,320,826,279,822,266],[996,215,984,176,980,163],[1085,312,1096,365,1099,378],[1189,274,1205,327,1209,340],[144,710,130,674,126,660]],box=document.querySelector('.hero'),im=new Image(),ball=document.getElementById('ball');
  im.className='shot';im.alt=document.getElementById('hero').getAttribute('aria-label');im.width=2720;im.height=1692;im.srcset='/work/manufacturing-photo-open-w-s.webp 1600w, /work/manufacturing-photo-open-w.webp 2720w';im.sizes='(max-width:1180px) 97vw, 1476px';im.src='/work/manufacturing-photo-open-w-s.webp';
  document.getElementById('hero').replaceWith(im);box.classList.add('flat');
  const seat=()=>box.style.setProperty('--c',box.querySelector('.gap').offsetTop+'px');seat();new ResizeObserver(seat).observe(box);
  document.querySelector('.run').hidden=true;ball.setAttribute('viewBox','0 0 1440 856');
  ball.innerHTML=T.map(([x,y,a,b,X,Y],i)=>{const r=i==1||i==6||i==8,c=r?'#d4351c':'#15302a';return`<path d="M${x} ${y}L${a} ${b}" stroke="${c}" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="3" fill="${c}"/><circle cx="${X}" cy="${Y}" r="15" fill="${r?c:'#bccbc0'}" stroke="${c}" stroke-width="1.6"/><text x="${X}" y="${Y+5.3}" fill="${r?'#fff':c}">${i+1}</text>`}).join('');ball.classList.add('on');
}

export function stages(){const sc=new Scene(2624,800,2);[1,2,3,4].forEach(i=>carrier(sc,{cx:98+(i-1)*328+(i==4?12:0),cy:252,s:1,z:0,mat:'steel'},i));const cv=document.getElementById('st');cv.width=2624;cv.height=800;sc.paint(cv,[9,24,20])}

export function rack(){const cv=document.getElementById('rk'),g=(cv.width=2880,cv.height=660,cv.getContext('2d'));g.scale(2,2);let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  g.fillStyle='#0f241f';g.fillRect(0,0,1440,330);
  const bay=[['#7f8b8c',[34,34,34,34],'c'],['#a9b3b2',[15],'c'],['#cdd6d8',[23],'h'],['#e6ecee',[26],'s'],['#d9b04e',[19],'h'],['#b9804a',[27],'c']];
  const face=(x,y,r,col,k)=>{g.save();g.translate(x,y);g.beginPath();if(k=='c')g.arc(0,0,r,0,TAU);else if(k=='h'){for(let i=0;i<6;i++){const t=i/6*TAU+Math.PI/6;g.lineTo(Math.cos(t)*r,Math.sin(t)*r)}g.closePath()}else g.rect(-r,-r,2*r,2*r);
    g.fillStyle=col;g.fill();g.clip();const a=rnd()*TAU,cg=g.createConicGradient(a,0,0);for(let i=0;i<=8;i++)cg.addColorStop(i/8,i%2?'rgba(10,30,26,.34)':'rgba(255,255,255,.42)');g.fillStyle=cg;g.globalAlpha=.55+rnd()*.4;g.fillRect(-r*1.5,-r*1.5,r*3,r*3);g.globalAlpha=1;
    g.strokeStyle='rgba(15,36,31,.16)';g.lineWidth=.6;for(let q=3;q<r*1.4;q+=3){g.beginPath();g.arc(0,0,q,0,TAU);g.stroke()}g.restore();
    g.save();g.translate(x,y);g.beginPath();if(k=='c')g.arc(0,0,r-.6,0,TAU);else if(k=='h'){for(let i=0;i<6;i++){const t=i/6*TAU+Math.PI/6;g.lineTo(Math.cos(t)*(r-.6),Math.sin(t)*(r-.6))}g.closePath()}else g.rect(-r+.6,-r+.6,2*r-1.2,2*r-1.2);g.strokeStyle='#0f241f';g.lineWidth=1.6;g.stroke();g.restore()};
  bay.forEach(([col,rs,k],i)=>{const x0=i*240+11,w=218,r=rs[0];
    if(k=='s'){const n=Math.floor(w/(2*r+1)),st=w/n;for(let y=0;y<5;y++)for(let x=0;x<n-(y==4?2:0);x++)face(x0+st*(x+.5),330-10-r-y*(2*r+1.5),r,col,k)}
    else{const dx=k=='h'?r*Math.sqrt(3)+1:2*r,n=Math.floor(w/dx+.02),st=w/n,dy=k=='h'?r*1.5+1:Math.sqrt(Math.max(0,4*r*r-(st/2)**2)),rows=Math.floor((276-2*r)/dy)+1;
      for(let y=0;y<rows;y++)for(let x=0;x<n-(y%2);x++){if(y==rows-1&&(x<1||rnd()<.35))continue;face(x0+st*(x+.5+(y%2)/2),330-10-(k=='h'?r:r)-y*dy,r,col,k)}}
    });
  g.fillStyle='#d4351c';for(let i=0;i<=6;i++){g.fillRect(i*240-5,0,10,330)}g.fillRect(0,320,1440,10);
  g.fillStyle='rgba(15,36,31,.5)';for(let i=0;i<=6;i++)for(let y=16;y<316;y+=24){g.beginPath();g.arc(i*240,y,2.4,0,TAU);g.fill()}
}

