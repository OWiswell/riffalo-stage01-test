// ENV-12A — pass your existing Three.js namespace.
export function createWaterTower(THREE, {height=6}={}) {
 const root=new THREE.Group(); root.name='ENV-12A Water Tower'; root.scale.setScalar(height/6);
 const mat=c=>new THREE.MeshBasicMaterial({color:c});
 const purple=mat(0x7940b5), dark=mat(0x3b1f6b), light=mat(0xb77be8), yellow=mat(0xffd51a), hole=mat(0x704323);
 function mesh(g,m,p,parent=root){const o=new THREE.Mesh(g,m);o.position.set(...p);parent.add(o);return o;}
 function beam(a,b,w,m){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);const o=mesh(new THREE.BoxGeometry(w,d.length(),w),m,A.clone().add(B).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;}
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
 const point=(i,y)=>{const r=1.12-.13*y;return [corners[i][0]*r,y,corners[i][1]*r]};
 for(let i=0;i<4;i++){beam(point(i,0),point(i,3.65),.19,purple); const j=(i+1)%4;for(let y=0;y<3.6;y+=1.2){beam(point(i,y),point(j,y+1.2),.105,dark);beam(point(j,y),point(i,y+1.2),.105,light);beam(point(i,y),point(j,y),.12,purple);}}
 mesh(new THREE.CylinderGeometry(.91,1.02,.22,24),dark,[0,3.65,0]);mesh(new THREE.CylinderGeometry(.94,.94,.16,24),purple,[0,3.84,0]);
 const pivot=new THREE.Group();pivot.name='Reservoir animation pivot';pivot.position.y=3.92;root.add(pivot);
 const r=1.04;mesh(new THREE.SphereGeometry(r,32,20),yellow,[0,r,0],pivot);
 // Graphic dark perforation decals conform to the spherical surface.
 for(let row=0;row<5;row++){const theta=.48+row*.54;const count=[5,8,10,8,5][row];for(let i=0;i<count;i++){const phi=2*Math.PI*(i+(row%2)*.5)/count;const n=new THREE.Vector3(Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi));const geo=new THREE.BufferGeometry();const verts=[];const t=new THREE.Vector3(0,1,0).cross(n).normalize(),b=n.clone().cross(t);const sample=(a)=>n.clone().multiplyScalar(Math.cos(.115)).addScaledVector(t,Math.sin(.115)*Math.cos(a)).addScaledVector(b,Math.sin(.115)*Math.sin(a)).multiplyScalar(r+.008).add(new THREE.Vector3(0,r,0));const center=n.clone().multiplyScalar(r+.008).add(new THREE.Vector3(0,r,0));for(let k=0;k<16;k++)verts.push(...center.toArray(),...sample(k*Math.PI/8).toArray(),...sample((k+1)*Math.PI/8).toArray());geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));const decal=mesh(geo,hole,[0,0,0],pivot);decal.material.side=THREE.DoubleSide;}}
 let elapsed=0, impulse=0;
 return {root,pivot,accent(strength=1){impulse=Math.max(0,Math.min(1,strength));},update(dt,beatPhase=0){elapsed+=Math.max(0,dt);impulse*=Math.exp(-4*Math.max(0,dt));pivot.rotation.z=.025*Math.sin(beatPhase*2*Math.PI)+.12*impulse*Math.sin(elapsed*18);pivot.scale.set(1+.06*impulse,1-.09*impulse,1+.06*impulse);},reset(){elapsed=0;impulse=0;pivot.rotation.set(0,0,0);pivot.scale.set(1,1,1);}};
}
