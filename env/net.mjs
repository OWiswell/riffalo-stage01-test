// Three.js dependency injected by host. Dimensions in feet; scale root to stage units.
export function createPickleballNet(THREE,{feetToUnits=1}={}) {
 const root=new THREE.Group(); root.name='ENV-11C_net'; root.scale.setScalar(feetToUnits);
 const mat=c=>new THREE.MeshBasicMaterial({color:c});
 const purple=mat(0x653b9a), dark=mat(0x3b1f6b), yellow=mat(0xffd323), cream=mat(0xfff2d6);
 function box(name,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.name=name;o.position.set(x,y,z);root.add(o);return o;}
 for(const s of [-1,1]){box('post_'+s,.25,2.88,.25,s*11,1.44,0,purple);box('cap_'+s,.28,.12,.28,s*11,2.94,0,yellow);box('post_base_'+s,.38,.08,.38,s*11,.04,0,dark);}
 const top=x=>34/12+(2/12)*(x/11)**2;
 const segments=[]; const nx=88,ny=12;
 const point=(i,j)=>{const x=-11+22*i/nx;return [x,.08+(top(x)-.08)*j/ny,0]};
 for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){if(i<nx)segments.push(...point(i,j),...point(i+1,j));if(j<ny)segments.push(...point(i,j),...point(i,j+1));}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(segments,3));const mesh=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x3b1f6b}));mesh.name='deformable_mesh';mesh.frustumCulled=false;root.add(mesh);
 const tape=[];const idx=[];for(let i=0;i<=nx;i++){const x=-11+22*i/nx; tape.push(x,top(x),0,x,top(x)-.1667,0);if(i<nx){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
 const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(tape,3));tg.setIndex(idx);cream.side=THREE.DoubleSide;const tm=new THREE.Mesh(tg,cream);tm.name='top_tape';tm.frustumCulled=false;root.add(tm);
 let age=Infinity,hitX=0,strength=0;
 function impact(x=0,amplitude=.45){hitX=Math.max(-10,Math.min(10,x));strength=amplitude;age=0;}
 function update(dt){age+=Math.max(0,dt);const wave=age<3?strength*Math.exp(-3.5*age)*Math.sin(24*age):0;for(const [geo,base] of [[g,segments],[tg,tape]]){const p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=base[3*i],y=base[3*i+1];p.setZ(i,wave*Math.exp(-((x-hitX)**2)/12)*Math.max(0,1-(x/11)**2)*Math.min(1,y/.8));}p.needsUpdate=true;}}
 return {root,impact,update};
}
