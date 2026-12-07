export function createCooler(T, {scale=1}={}) {
 const root=new T.Group(); root.scale.setScalar(scale);
 const mat=(color,extra={})=>new T.MeshBasicMaterial({color,...extra});
 const purple=mat(0x3b1f6b), cream=mat(0xfff2d6), blue=mat(0x398dc9), waterMat=mat(0x59c9ed,{transparent:true,opacity:.65,depthWrite:false});
 function mesh(g,m,x,y,z,p=root){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;}
 const box=(w,h,d,m,x,y,z,p)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p);
 const cyl=(r1,r2,h,m,x,y,z,p)=>mesh(new T.CylinderGeometry(r1,r2,h,16),m,x,y,z,p);
 box(.48,.65,.4,purple,0,.325,0); box(.43,.59,.42,cream,0,.36,0); box(.32,.23,.025,purple,0,.44,.222); box(.36,.035,.18,blue,0,.30,.28);
 const bottle=new T.Group();root.add(bottle);bottle.position.y=.67;
 cyl(.12,.12,.09,blue,0,.045,0,bottle); cyl(.23,.12,.12,blue,0,.15,0,bottle);
 const water=cyl(.225,.225,.38,waterMat,0,.40,0,bottle);
 cyl(.17,.23,.09,blue,0,.635,0,bottle);
 const shell=cyl(.235,.235,.47,mat(0x9ee8ff,{transparent:true,opacity:.19,depthWrite:false}),0,.405,0,bottle);shell.renderOrder=3;
 const bubbles=Array.from({length:6},(_,i)=>mesh(new T.SphereGeometry(.018+i%2*.009,8,6),mat(0xe8faff),Math.sin(i*4)*.12,.22,Math.cos(i*4)*.1,bottle));
 const lever=new T.Group();root.add(lever);lever.position.set(.08,.53,.25);box(.045,.12,.045,blue,0,-.05,.02,lever);
 const cups=new T.Group();root.add(cups);cups.position.set(.33,.58,0);for(let i=0;i<4;i++)cyl(.075,.045,.09,cream,0,i*.025,0,cups);
 const stream=cyl(.012,.012,.14,waterMat,.08,.39,.29);stream.visible=false;
 const anchors={};for(const [name,pos] of Object.entries({approach:[0,0,.8],hand:[.08,.53,.29],cup:[.08,.31,.29],cupStack:[.33,.72,0]})){const a=new T.Object3D();a.name=name;a.position.set(...pos);root.add(a);anchors[name]=a;}
 let level=1,start=-Infinity, duration=1,accent=-Infinity;
 return {root,anchors,setWaterLevel(v){level=Math.max(0,Math.min(1,v));},dispense(t,seconds=1){start=t;duration=Math.max(.1,seconds);},accent(t){accent=t;},update(t,beat=0){const active=t>=start&&t<start+duration;lever.rotation.x=active?-.65:0;stream.visible=active;const fill=Math.max(.001,level);water.scale.y=fill;water.position.y=.21+.19*fill; bubbles.forEach((b,i)=>{b.position.y=.21+((t*.22+i*.071)% .38);b.visible=b.position.y<.21+.38*fill;});const d=t-accent;bottle.rotation.z=d>=0&&d<2?Math.sin(d*18)*Math.exp(-4*d)*.08:Math.sin(beat*Math.PI)*.008;}};
}
