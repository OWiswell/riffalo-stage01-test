// Rec Center | original movie coordinates, then the independent 1376 × 768 live plate.
window.CourtEnsemble = (() => {
  const ink='#321948', milk='#fff4d6', gold='#ffdd22', aqua='#55e8ee';
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  const bump=(u,w=1)=>u<0||u>w?0:Math.sin(Math.PI*u/w)**2;
  const arc=u=>4*u*(1-u);
  const paper=new Image(); paper.src='env/paper-toss.png';
  const movie=document.createElement('canvas');
  movie.width=960;movie.height=540;
  movie.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;z-index:2';
  movie.setAttribute('aria-hidden','true');
  movie.hidden=true;
  document.getElementById('opening-video').after(movie);
  function path(c,d,fill,line=3,edge=ink){
    const shape=new Path2D(d); c.fillStyle=fill;c.fill(shape);
    if(line){c.lineJoin='round';c.lineWidth=line;c.strokeStyle=edge;c.stroke(shape)}
  }
  function oval(c,x,y,w,h,color,border=0){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();
    if(border){c.strokeStyle=ink;c.lineWidth=border;c.stroke()}
  }
  function local(c,x,y,angle,fn){
    c.save();c.translate(x,y);c.rotate(angle);fn();c.restore()
  }
  function rays(c,x,y,u,color){
    if(u<=0)return;
    for(let i=-1;i<=1;i++)local(c,x,y,i*.77,()=>{
      c.translate(0,-16-13*u);c.scale(.55+.45*u,u);
      path(c,'M-5 -19 L5 -22 L2 0 L-2 0Z',color,1.6)
    })
  }
  function door(c,x,y,age,look){
    const u=smooth(age*6)*smooth((1-age)*5);
    const opening='M-22 24Q-55 9 -48 -33Q-40 -73 6 -69Q63 -66 49 -18Q45 9 21 24L24 100L-29 102Z';
    c.save();c.translate(x,y);c.clip(new Path2D(opening));
    c.translate(50*(1-u),0);
    const dark=c.createLinearGradient(0,-70,0,105);
    dark.addColorStop(0,'#381553');dark.addColorStop(.78,'#211036');dark.addColorStop(1,'#551b6b');
    path(c,'M50 -74H-32L-59 105H50Z',dark,4);
    c.restore();
    eyes(c,x+8,y,(age-.09)/.78,look)
  }
  function eyes(c,x,y,age,look){
    if(age<=0||age>=1)return;
    let h=16*smooth(age*8)*smooth((1-age)*6)*(1-.97*bump(age-.49,.06));
    for(const s of [-1,1]){
      oval(c,x+11*s,y,10,h,milk,2.8);
      if(h>6)oval(c,x+11*s+look*4,y+1,4,h*.54,ink)
    }
  }
  function jug(c,x,y,b,extra){
    for(let i=0;i<3;i++){
      const u=((b+.21*i)%2)/1.12;
      if(u>1)continue;
      const r=(4+2*i+extra*3)*Math.sin(Math.PI*u);
      const X=x+(i-1)*13+4*Math.sin(u*5+i),Y=y+18-34*u;
      oval(c,X,Y,r,r,'#b0ffff',1);oval(c,X+1,Y-1,r*.68,r*.68,'#4aa6da');
      oval(c,X-r*.3,Y-r*.25,r*.23,r*.23,'white');
    }
    rays(c,x,y-28,extra,milk)
  }
  // Lid swings about its left pin. The dark opening is behind both the lid and the paper.
  function bin(c,x,y,s,b,lift,gag,board){
    c.save();c.translate(x,y);c.scale(s,s);
    const u=(b-gag-.53)/1.78, fire=u>=0&&u<1;
    const sneeze=Math.max(0,smooth((b-gag-.28)*5)-.72*smooth((b-gag-.62)*3)
                 +.66*smooth((b-gag-1.77)*3)-.94*smooth((b-gag-2.29)*6));
    const angle=lift+.97*sneeze+.24*bump(b-gag-2.56,.34);
    if(angle>.001){
      // Clear just the old lid, retaining the fixed body and the wall behind it.
      path(c,'M-4 0L-4 -21L14 -23L18 -35L54 -35L59 -22L77 -20L77 1Z',board?'#f45b7f':'#f95a7b',0);
      path(c,'M0 -3Q32 -13 70 -3L68 2L1 2Z',ink);
      local(c,0,0,-angle,()=>{
        path(c,'M17 -15L23 -28L47 -28L54 -14L46 -14L42 -21L28 -21L25 -14Z','#6068af');
        path(c,'M-2 0L0 -15Q34 -20 71 -15L71 0Q37 -3 -2 0Z','#6678bc',4);
        path(c,'M5 -12L60 -13L53 -9L5 -8Z','#a2b7ee',0);
      });
    }
    if(fire&&paper.naturalWidth){
      const X=52-62*arc(u)**2,Y=-3-(board?128:98)*arc(u);
      c.save();c.beginPath();c.rect(-46,-180,181,179);c.clip();
      local(c,X,Y,u*6.28,()=>c.drawImage(paper,-16,-16,32,32));c.restore()
    }
    rays(c,64,-25,bump(b-gag-.52,.39),gold);
    c.restore()
  }
  // Coordinates relative to the live plate's (230,320) prop strip.
  function leaves(c,src,index,a){
    if(Math.abs(a)<.001)return;
    const d=index?'M592 147L582 116L594 120L594 101L610 110L627 94L633 117L652 114L647 131L652 130L642 145Z':
      'M529 150L522 119L538 126L553 101L564 125L582 116L577 132L585 130L577 150Z';
    const px=index?619:553,py=index?147:150;
    c.save();c.beginPath();c.rect(px-41,78,82,py-78);c.clip();
    path(c,d,index?'#ed597c':'#ef5878',2,index?'#ed597c':'#ef5878');
    c.translate(px,py);c.rotate(a);c.translate(-px,-py);
    c.clip(new Path2D(d));c.drawImage(src,-230,-320);c.restore()
  }
  // The two real bolts become eyes. Piano teeth answer the two- and three-word drills.
  function bench(c,b,start,fail){
    if(start==null)return;
    const t=b-start;
    const open=smooth(t*3)*smooth((4-t)*3);
    local(c,229,130,-.017,()=>{
      for(const x of [-48,48]){
        const h=10*open*(1-.94*bump(t-1.62,.27));
        oval(c,x,0,11,h,milk,3);
        if(h>5)oval(c,x+(fail?-3:3),0,4,h*.76,ink)
      }
      if(fail){
        c.strokeStyle=ink;c.lineWidth=4;c.beginPath();c.moveTo(-21,8);
        c.quadraticCurveTo(0,8-20*open,21,8);c.stroke();return
      }
      c.scale(1,open);
      path(c,'M-34 -9Q0 -5 34 -9L30 12Q0 18 -30 12Z',ink);
      for(let j=0;j<7;j++){
        const tap=bump(t-.26-j*.39,.54);
        local(c,-26+j*8.7,-6+2*Math.sin(j*.52),0,()=>{
          path(c,'M-3 0L3 0L3 '+(14-9*tap)+'L-3 '+(14-9*tap)+'Z',tap>.35?gold:milk,0)
        })
      }
    })
    for(let i=0;i<3;i++)rays(c,184+44*i,111,bump(t-.36-i*.92,.56),i===1?aqua:gold)
  }
  function cups(c,b,solo){
    for(let i=0;i<2;i++){
      const u=(b+4-i*.54)%4;
      const h=9*bump(u,.58)+solo*29*bump(u,.74);
      if(h<.05)continue;
      const x=i?82:60,y=i?140:122;
      local(c,x,y+18-h,(i?1:-1)*h*.011,()=>{
        path(c,'M-11 0L-8 -19L7 -19L11 0Z',milk,3);
        path(c,'M-8 -2L-5 -17L-1 -17L-3 -2Z','#f5b9ab',0)
      })
    }
  }
  function intro(t,off){
    movie.hidden=off;if(off)return;
    const c=movie.getContext('2d');c.clearRect(0,0,960,540);
    t=Math.floor(t*24+.001)/24;
    const e=smooth((t-.45)/1.25);
    const [x,y,w]=t>=7.29&&t<8.05?[190,409,1065]:[30+Math.round(275*e),278+Math.round(160*e),1360-Math.round(340*e)];
    c.save();c.scale(960/w,540/Math.round(w*9/16));c.translate(-x,-y);
    const b=t/.625;
    jug(c,295,543,b,bump(b-1,.56));
    eyes(c,731,512,(b-4)/3,-1);
    eyes(c,731,512,(b-16)/4,1);
    bin(c,558,626,1.17,b,.25*bump(b%4-1,.62),9,true);
    rays(c,422,378,bump(b%4,.65),milk);
    c.restore()
  }
  // ENV-05B high silhouettes. Only the cutouts move, under the original tower collar.
  function upper(c,src,b,e){
    const phase=b%8;
    const swish=.044*bump(phase,.98)-.019*bump(phase-.93,.85)
               -.038*bump(phase-4,1.14)+.017*bump(phase-5,.86);
    const lift=[26,58,80,112,138,168,200,232,248].find(t=>b>=t&&b<t+2);
    const rock=[32,67,93,127,151,175,206,236,252].find(t=>b>=t&&b<t+2);
    function cut(x,y,d,px,py,a,dy,fill,clip){
      c.save();c.translate(x,y);
      if(clip)c.clip(new Path2D(clip));
      path(c,d,fill,x===1036?14:x===0?6:3,fill);
      c.translate(px,py+dy);c.rotate(a);c.translate(-px,-py);
      c.clip(new Path2D(d));c.drawImage(src,-x,-y);
      if(!x)c.drawImage(src,0,0,400,1,0,-14,400,15);
      c.restore()
    }
    if(swish){
      // Rotate the projecting branch at the fork, keeping the trunk and canopy seam covered.
      cut(0,0,'M128 -18H370L370 28L308 28L327 78L255 69L263 104L200 83L161 129L131 121L145 76Z',
        141,68,e*swish,0,'#53c8d0','M136 0H399V143H137L158 59Z')
    }
    if(lift!=null){
      const t=b-lift,amount=e*(.36*bump(t,.38)-bump(t-.32,.74)+.23*bump(t-1,.48));
      cut(506,146,'M22 59Q58 32 123 37L149 20L215 30L242 44L284 44L313 59L308 86L329 99L344 135L318 175L280 169L232 151Q195 147 147 155L109 157L52 172L42 159L24 144L37 111Z',
        177,37,.025*amount,8*amount,'#902252')
    }
    if(rock!=null){
      const t=b-rock;
      cut(1036,0,'M74 195C-21 137 49 20 154 21C258 17 320 121 234 188Q165 158 74 195Z',
        159,173,.056*e*(bump(t,.84)-.51*bump(t-.79,.73)),0,'#4ac5cc',
        'M0 0H340V181L234 180Q171 150 74 191L0 165Z')
    }
  }
  function draw(c,src,t,failed=false,result=0){
    c.drawImage(src,0,0);
    const stop=t>=115&&t<115.875;
    const b=(stop?115:t)/.625,bar=Math.floor(b/4)+1;
    const tail=bar>=61,energy=tail&&failed?.28:bar>=51?1.22:bar>=35?1.06:bar>=21?.95:.79;
    upper(c,src,b,energy);
    const gag=[29.25,73,130,185.5,222,245].find(g=>b>=g&&b<g+3.1)??-100;
    const burst=stop?0:Math.max(...[34,76,135,199,236,250].map(q=>bump(b-q,.8)));
    c.save();c.translate(230,320);
    jug(c,112,76,b+.55,failed&&tail?0:burst);
    cups(c,b,bar===20||bar===34||bar===60?1:0);
    for(let i=0;i<2;i++){
      const u=(b+4-i*.98-.8)%4;
      const kick=.09*bump(u,.38)-.29*bump(u-.31,.77)+.065*bump(u-1.02,.47);
      leaves(c,src,i,(i?1:-1)*(kick*energy+(result>0?.18*result:0)))
    }
    const lid=.17*bump((b+1)%4,.57)*energy+.31*Math.max(result,0);
    bin(c,324,137,1,b,lid,tail&&failed?-100:gag,false);
    bench(c,b,[46,74,102,124,146,173,201,226,237,251].find(q=>b>q&&b<q+4),tail&&failed);
    // Someone peeks through the keyhole, tracks the call, then ducks.
    const peek=[37.3,78,137.6,190,233,241.8].find(q=>b>=q&&b<q+3);
    if(peek)door(c,462,91,(b-peek)/3,tail&&failed?-1:Math.sign(1.5-(b-peek)));
    if(result<0&&!peek)eyes(c,462,91,-result,-1);
    if(bar===50||bar===64&&!failed)rays(c,462,62,bump(b%1,.7),gold);
    c.restore();
    // The bridge alarm belongs to Dill. Relay its three ticks through the windows.
    for(let n=0;n<3;n++){
      const hit=bump(t-117.625-n,.36);
      if(hit)rays(c,n===1?815:566,345,hit,n===1?aqua:gold)
    }
    // Original paddle crest, never the gameplay ball.
    rays(c,443,278,bump(b%2,.62)*energy,milk);
    if(burst)rays(c,1190,100,burst,milk)
  }
  function attach(THREE,plane){
    const original=plane.material.map;
    const canvas=document.createElement('canvas');canvas.width=1376;canvas.height=768;
    const ctx=canvas.getContext('2d'),tex=new THREE.CanvasTexture(canvas);
    tex.encoding=original.encoding;tex.generateMipmaps=false;tex.minFilter=THREE.LinearFilter;
    let last=-1,event=null;
    function reset(){movie.hidden=true;last=-1;event=null;plane.material.map=original}
    return {intro,reset,react(t,hit){event={t,hit}},update(t,off,failed){
      movie.hidden=true;
      if(off||!original.image?.naturalWidth){reset();return}
      const f=Math.floor(t*24);if(f===last)return;last=f;
      const age=event?(t-event.t)/.56:-1;
      const result=t>=115&&t<115.875?0:age>=0&&age<1?(event.hit?bump(age):-age):0;
      draw(ctx,original.image,f/24,failed,result);
      tex.needsUpdate=true;plane.material.map=tex
    }}
  }
  return {attach,draw,intro}
})();
