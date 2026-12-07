import * as THREE from 'three';

// Y up, +Z faces the court. Dimensions in Riffalo-height units.
export function createBench({width=2.4, seatHeight=0.48, depth=0.62, seats=3}={}) {
  if (!(width>0 && seatHeight>0 && depth>0 && Number.isInteger(seats) && seats>0)) throw new Error('Invalid bench dimensions');
  const root=new THREE.Group(); root.name='ENV_12C_Bench';
  const frame=new THREE.Group(), moving=new THREE.Group();
  root.add(frame,moving); moving.position.y=seatHeight;
  const materials={orange:new THREE.MeshBasicMaterial({color:0xff921c}), highlight:new THREE.MeshBasicMaterial({color:0xffbd38}), purple:new THREE.MeshBasicMaterial({color:0x3b1f6b}), dark:new THREE.MeshBasicMaterial({color:0x291442})};
  function box(parent,name,w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),materials[mat]);m.name=name;m.position.set(x,y,z);parent.add(m);return m;}
  for(const x of [-width*.36,width*.36]){
    for(const z of [-depth*.32,depth*.32]) box(frame,'Leg',.12,seatHeight,.13,x,seatHeight/2,z,'purple');
    box(frame,'Cross support',.13,.12,depth,x,seatHeight-.10,0,'dark');
    box(moving,'Back support',.12,.65,.12,x,.30,-depth*.43,'purple');
  }
  for(let i=0;i<3;i++){
    const z=(i-1)*depth/3;
    box(moving,`Seat slat ${i+1}`,width,.085,depth/3-.018,0,-.0425,z,'orange');
    box(moving,`Seat edge ${i+1}`,width,.018,.018,0,-.009,z+depth/6-.018,'highlight');
  }
  for(let i=0;i<2;i++){
    box(moving,`Back slat ${i+1}`,width,.22,.085,0,.27+i*.25,-depth*.45,'orange');
    box(moving,`Back highlight ${i+1}`,width,.025,.012,0,.37+i*.25,-depth*.45+.047,'highlight');
  }
  const anchors=[];
  for(let i=0;i<seats;i++){
    const x=width*((i+.5)/seats-.5)*.88;
    const hip=new THREE.Object3D();hip.name=`Seat_${i+1}_Hip`;hip.position.set(x,0,0);moving.add(hip);
    const feet=new THREE.Object3D();feet.name=`Seat_${i+1}_Feet`;feet.position.set(x,0,depth*.72);root.add(feet);
    const approach=new THREE.Object3D();approach.name=`Seat_${i+1}_Approach`;approach.position.set(x,0,depth*1.7);root.add(approach);
    anchors.push({hip,feet,approach});
  }
  let amplitude=0, elapsed=0;
  function react(strength=1){amplitude=Math.min(.045,Math.max(0,strength)*.035);elapsed=0;}
  function update(dt){elapsed+=Math.max(0,dt);const a=amplitude*Math.exp(-7*elapsed);moving.rotation.z=a*Math.sin(22*elapsed);moving.position.y=seatHeight-Math.abs(a*Math.sin(22*elapsed))*.12;}
  function reset(){amplitude=0;elapsed=0;moving.rotation.z=0;moving.position.y=seatHeight;}
  function dispose(){root.traverse(o=>{if(o.isMesh)o.geometry.dispose();});Object.values(materials).forEach(m=>m.dispose());root.removeFromParent();}
  return {root,frame,moving,anchors,react,update,reset,dispose};
}
