import * as THREE from './vendor/three/build/three.module.min.js';
import {loadAsset,assetCacheInfo} from './asset-library.js';
import {assembleCharacter} from './assembly.js';
import { GLTFExporter } from './vendor/three/examples/jsm/exporters/GLTFExporter.js';
import { VIEWS, STYLE, VERSION, visualKey, validate } from './core.js';

const hairFiles={buzzed:'Hair_Buzzed',parted:'Hair_SimpleParted',long:'Hair_Long',buns:'Hair_Buns'};
function recolor(texture,color,kind){
  if(!texture?.image)return null;
  const image=texture.image,canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),d=pixels.data;
  const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  for(let i=0;i<d.length;i+=4){
    const warm=d[i]>d[i+1]*1.08&&d[i+1]>d[i+2]*.82&&d[i]>35;
    if(kind==='hair'||warm){const lum=(d[i]+d[i+1]+d[i+2])/765;const shade=.86+.14*lum;for(let k=0;k<3;k++)d[i+k]=Math.round(rgb[k]*shade);}
  }
  ctx.putImageData(pixels,0,0);const out=new THREE.CanvasTexture(canvas);out.flipY=texture.flipY;out.colorSpace=THREE.SRGBColorSpace;out.wrapS=texture.wrapS;out.wrapT=texture.wrapT;return out;
}
function disposeObject(root){
  const geometries=new Set(),materials=new Set(),textures=new Set();
  root.traverse(n=>{if(n.geometry)geometries.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material])if(m){materials.add(m);if(m.map)textures.add(m.map);}});
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();
}
export class CharacterRenderer {
  constructor(container){
    this.container=container;this.scene=new THREE.Scene();this.scene.background=new THREE.Color(STYLE.background);
    this.webgl=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});this.webgl.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
    this.webgl.outputColorSpace=THREE.SRGBColorSpace;this.webgl.toneMapping=THREE.NoToneMapping;this.webgl.domElement.setAttribute('aria-label','Saved 3D character preview');container.append(this.webgl.domElement);
    this.camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,100);this.camera.up.set(0,1,0);
    this.scene.add(new THREE.AmbientLight(0xffffff,1.25));const key=new THREE.DirectionalLight(0xffffff,2.0);key.position.set(3,4,5);this.scene.add(key);
    const gradient=new Uint8Array([45,125,235]);this.gradient=new THREE.DataTexture(gradient,3,1,THREE.RedFormat);this.gradient.minFilter=this.gradient.magFilter=THREE.NearestFilter;this.gradient.needsUpdate=true;
    this.baseMaterials=[];this.bones={};this.yaw=0;this.set='body';this.poseName='T';this.style='cel';
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(container);this.resize();
    let drag=null;container.addEventListener('pointerdown',e=>{if(!this.busy){drag={x:e.clientX,yaw:this.yaw};container.setPointerCapture(e.pointerId);}});
    container.addEventListener('pointermove',e=>{if(drag){this.yaw=drag.yaw-(e.clientX-drag.x)*.45;this.render();}});container.addEventListener('pointerup',()=>drag=null);container.addEventListener('pointercancel',()=>drag=null);
    this.webgl.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.contextLost=true;container.dispatchEvent(new CustomEvent('foundry-error',{detail:'The graphics context was lost. Reload your saved character to restore it.'}));});
  }
  resize(){if(this.busy)return;const r=this.container.getBoundingClientRect();this.webgl.setSize(Math.max(1,r.width),Math.max(1,r.height));if(this.root)this.render();}
  material(color){return new THREE.MeshToonMaterial({color,gradientMap:this.gradient,side:THREE.DoubleSide});}
  async load(profile){
    validate(profile);if(this.busy)throw Error('Please wait for the current render to finish.');this.busy=true;
    try{
      const gltf=await assembleCharacter(profile);
      const hair=await loadAsset(`hair/${hairFiles[profile.appearance.hair]}.gltf`);
      const root=new THREE.Group();root.name='FoundryMaster';root.add(gltf.scene);this.scene.add(root);
      const box=new THREE.Box3().setFromObject(gltf.scene),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
      gltf.scene.position.sub(new THREE.Vector3(center.x,box.min.y,center.z));root.updateMatrixWorld(true);
      const bones={};root.traverse(n=>{if(n.isBone)bones[n.name.toLowerCase()]=n;});
      if(!bones.head||!bones.upperarm_l||!bones.upperarm_r)throw Error('The bundled rig is missing its required head or arm bones.');
      // Save native joint transforms before any posing. These are restored on every pose change.
      const rest={};for(const [k,b] of Object.entries(bones))rest[k]={p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()};
      bones.head.scale.multiply(new THREE.Vector3(profile.appearance.headWidth,1,profile.appearance.headDepth));
      root.scale.set(profile.appearance.width,1,profile.appearance.width);root.scale.multiplyScalar(profile.appearance.height/size.y);root.updateMatrixWorld(true);
      const headPos=bones.head.getWorldPosition(new THREE.Vector3());
      // Unrigged CC0 hair comes aligned at the body origin. Fit its actual bounds to this skull.
      const hbox=new THREE.Box3().setFromObject(hair.scene),hc=hbox.getCenter(new THREE.Vector3()),hs=hbox.getSize(new THREE.Vector3());
      const desiredWidth=profile.appearance.height*.15*profile.appearance.headWidth;
      const hairScale=desiredWidth/Math.max(hs.x,.01);hair.scene.scale.setScalar(hairScale);
      hair.scene.position.set(headPos.x-hc.x*hairScale,headPos.y+profile.appearance.height*.12-hbox.max.y*hairScale,headPos.z-hc.z*hairScale);
      this.scene.add(hair.scene);bones.head.attach(hair.scene);root.updateMatrixWorld(true);
      const materials=[];
      root.traverse(n=>{if(!n.isMesh)return;n.castShadow=false;n.receiveShadow=false;
        n.material=(Array.isArray(n.material)?n.material:[n.material]).map(old=>{
          const kind=/Peasant|Ranger/.test(old.name)?'outfit':/eye/i.test(old.name)&&!/brow/i.test(n.name)?'eyes':/hair/i.test(old.name)||/hair|brow/i.test(n.name)?'hair':'skin';
          const color=kind==='eyes'?profile.appearance.eyes:kind==='hair'?profile.appearance.hairColor:profile.appearance.skin;
          const m=new THREE.MeshToonMaterial({color:old.map?0xffffff:color,map:kind==='outfit'?old.map:recolor(old.map,color,kind),gradientMap:this.gradient,side:THREE.DoubleSide,alphaTest:.35,transparent:false});
          m.name=old.name;materials.push(m);return m;
        });if(n.material.length===1)n.material=n.material[0];n.frustumCulled=false;
      });
      const previous=this.root;
      this.assemblyCheck=gltf.assemblyCheck;this.root=root;this.profile=structuredClone(profile);this.bones=bones;this.rest=rest;this.baseMaterials=materials;this.poseName='T';this.style='cel';
      this.addAnatomy();this.captureCanonical();this.addOutlines();this.computeFraming();
      if(previous){this.scene.remove(previous);disposeObject(previous);}this.setPose('T');
    }finally{this.busy=false;this.resize();}
  }
  captureCanonical(){this.canonicalBones={};for(const [name,b]of Object.entries(this.bones))this.canonicalBones[name]={p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()};}
  attachAt(bone,object,point){this.scene.add(object);object.position.copy(point);this.scene.updateMatrixWorld(true);bone.attach(object);}
  addAnatomy(){
    const p=this.profile,a=p.anatomy,h=p.appearance.height,head=this.bones.head.getWorldPosition(new THREE.Vector3()),skin=p.appearance.skin;
    const hornMat=this.material('#d1bd94'),skinMat=this.material(skin),darkMat=this.material('#535169');this.baseMaterials.push(hornMat,skinMat,darkMat);
    for(let i=0;i<a.horns;i++){
      const side=i%2===0?1:-1,row=Math.floor(i/2),length=a.hornLength*(row?.7:1);
      const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(side*.025,length*.45,-.025),new THREE.Vector3(side*.06,length,-.10)]);
      const g=new THREE.TubeGeometry(curve,12,.035,8,false);const pos=g.attributes.position;
      // Taper cross-sections without changing their centerline.
      for(let j=0;j<pos.count;j++){const t=Math.floor(j/9)/12,c=curve.getPointAt(Math.min(1,t)),v=new THREE.Vector3().fromBufferAttribute(pos,j);v.sub(c).multiplyScalar(Math.max(.015,1-t)).add(c);pos.setXYZ(j,v.x,v.y,v.z);}g.computeVertexNormals();
      const horn=new THREE.Mesh(g,hornMat);horn.name=`Horn_${side===1?'L':'R'}_${row}`;this.attachAt(this.bones.head,horn,head.clone().add(new THREE.Vector3(side*h*.055,h*.085,-row*.06)));
    }
    if(a.muzzle){const muzzle=new THREE.Group();muzzle.name='DragonMuzzle';
      const snout=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),skinMat);snout.scale.set(h*.065,h*.035,a.muzzle);muzzle.add(snout);
      const ridge=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),skinMat);ridge.scale.set(h*.025,h*.035,.07);ridge.position.set(0,.035,-.03);muzzle.add(ridge);
      const nostrilMat=this.material('#28333b');this.baseMaterials.push(nostrilMat);
      for(const s of [-1,1]){const nostril=new THREE.Mesh(new THREE.SphereGeometry(.012,8,6),nostrilMat);nostril.position.set(s*.045,.015,a.muzzle*.87);muzzle.add(nostril);}
      this.attachAt(this.bones.head,muzzle,head.clone().add(new THREE.Vector3(0,-h*.018,h*.065)));
    }
    if(a.tail){
      const start=this.bones.pelvis.getWorldPosition(new THREE.Vector3());
      const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(0,-.15,-a.tailLength*.3),new THREE.Vector3(.08,-.34,-a.tailLength*.72),new THREE.Vector3(.16,-.22,-a.tailLength)]);
      const geo=new THREE.TubeGeometry(curve,22,.065,10,false),pos=geo.attributes.position;
      for(let j=0;j<pos.count;j++){const t=Math.floor(j/11)/22,c=curve.getPointAt(Math.min(1,t)),v=new THREE.Vector3().fromBufferAttribute(pos,j);v.sub(c).multiplyScalar(Math.max(.035,1-t)).add(c);pos.setXYZ(j,v.x,v.y,v.z);}geo.computeVertexNormals();
      const tail=new THREE.Mesh(geo,skinMat);tail.name='Tail';this.attachAt(this.bones.pelvis,tail,start.add(new THREE.Vector3(0,0,-h*.075)));
    }
    if(a.wings){
      const anchor=this.bones.spine_03.getWorldPosition(new THREE.Vector3());
      for(const s of [-1,1]){const wing=new THREE.Group();wing.name=s===1?'Wing_L':'Wing_R';const span=a.wingSpan*.5;
        const points=[[0,0,0],[s*span*.58,.40,-.18],[s*span,.12,-.23],[s*span*.73,-.18,-.18],[s*span*.44,-.27,-.12],[0,-.30,0]];
        const vertices=[];for(let i=1;i<points.length-1;i++)vertices.push(...points[0],...points[i],...points[i+1]);
        const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();wing.add(new THREE.Mesh(geo,darkMat));
        for(const i of [1,2,3,4]){const c=new THREE.CatmullRomCurve3([new THREE.Vector3(...points[0]),new THREE.Vector3(...points[i])]);wing.add(new THREE.Mesh(new THREE.TubeGeometry(c,2,.013,6,false),skinMat));}
        this.attachAt(this.bones.spine_03,wing,anchor.clone().add(new THREE.Vector3(s*.09,0,-h*.10)));
      }
    }
  }
  addOutlines(){
    const list=[];this.root.traverse(n=>{if(n.isMesh)list.push(n);});
    for(const mesh of list){
      const old=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
      const mat=new THREE.MeshBasicMaterial({color:'#242535',side:THREE.BackSide,map:old.map,alphaTest:old.alphaTest||0});
      mat.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed += normal * 0.0017;');};
      mat.customProgramCacheKey=()=>`foundry-outline-${VERSION}`;
      const outline=mesh.isSkinnedMesh?new THREE.SkinnedMesh(mesh.geometry,mat):new THREE.Mesh(mesh.geometry,mat);
      outline.name='Outline';outline.userData.outline=true;outline.position.copy(mesh.position);outline.quaternion.copy(mesh.quaternion);outline.scale.copy(mesh.scale);
      if(mesh.isSkinnedMesh){outline.skeleton=mesh.skeleton;outline.bindMatrix.copy(mesh.bindMatrix);outline.bindMatrixInverse.copy(mesh.bindMatrixInverse);outline.bindMode=mesh.bindMode;}
      outline.frustumCulled=false;mesh.parent.add(outline);
    }
  }
  computeFraming(){
    this.root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(this.root),size=box.getSize(new THREE.Vector3());
    this.bodyCenter=box.getCenter(new THREE.Vector3());this.bodySize=Math.max(size.y,Math.hypot(size.x,size.z))*1.12;
    const head=this.bones.head.getWorldPosition(new THREE.Vector3());this.headCenter=head.add(new THREE.Vector3(0,this.profile.appearance.height*.045,this.profile.anatomy.muzzle*.22));
    this.headSize=Math.max(this.profile.appearance.height*.285,this.profile.anatomy.hornLength*1.85+.20)*1.12;
  }
  setPose(name){
    if(!this.root)return;if(!['T','relaxed','reach','turn'].includes(name))throw Error('Unsupported pose.');
    for(const [k,t]of Object.entries(this.canonicalBones)){const b=this.bones[k];b.position.copy(t.p);b.quaternion.copy(t.q);b.scale.copy(t.s);}
    const rotateWorld=(bone,axis,angle)=>{const q=bone.getWorldQuaternion(new THREE.Quaternion()),p=bone.parent.getWorldQuaternion(new THREE.Quaternion());q.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,angle));bone.quaternion.copy(p.invert().multiply(q));this.root.updateMatrixWorld(true);};
    this.root.updateMatrixWorld(true);
    if(name==='relaxed')for(const s of ['l','r'])rotateWorld(this.bones['upperarm_'+s],new THREE.Vector3(0,0,1),(s==='l'?-1:1)*1.15);
    if(name==='reach')rotateWorld(this.bones.upperarm_l,new THREE.Vector3(0,1,0),-Math.PI*.5);
    if(name==='turn')rotateWorld(this.bones.head,new THREE.Vector3(0,1,0),.65);
    this.poseName=name;this.render();
  }
  poseCheck(){
    const tests=[];for(const s of ['l','r']){const start=this.bones['upperarm_'+s].getWorldPosition(new THREE.Vector3()),end=this.bones['hand_'+s].getWorldPosition(new THREE.Vector3()),d=end.sub(start).normalize();tests.push(Math.abs(d.y)<.12&&Math.abs(d.x)>.96);}
    return {isTPose:this.poseName==='T'&&tests.every(Boolean),armsHorizontal:tests.every(Boolean),bodyPlan:'humanoid'};
  }
  render(){
    if(!this.root||this.contextLost)return;const c=this.set==='head'?this.headCenter:this.bodyCenter,base=this.set==='head'?this.headSize:this.bodySize;
    const size=this.webgl.getSize(new THREE.Vector2()),aspect=size.x/Math.max(1,size.y),v=base/Math.min(1,aspect),yaw=this.yaw*Math.PI/180;
    this.camera.left=-v*aspect/2;this.camera.right=v*aspect/2;this.camera.top=v/2;this.camera.bottom=-v/2;this.camera.position.set(c.x+Math.sin(yaw)*5,c.y,c.z+Math.cos(yaw)*5);this.camera.lookAt(c);this.camera.updateProjectionMatrix();this.webgl.render(this.scene,this.camera);
  }
  async references(progress=()=>{},size=512){
    if(this.busy||!this.root)throw Error('A master must be loaded before reference rendering.');this.busy=true;
    const before={yaw:this.yaw,set:this.set,pose:this.poseName,ratio:this.webgl.getPixelRatio(),size:this.webgl.getSize(new THREE.Vector2())},refs=[],key=visualKey(this.profile);
    try{
      this.setPose('T');if(!this.poseCheck().isTPose)throw Error('The rig is not in a verified horizontal T-pose.');this.webgl.setPixelRatio(1);this.webgl.setSize(size,size,false);
      for(let i=0;i<VIEWS.length;i++){const v=VIEWS[i];this.set=v.set;this.yaw=v.yaw;this.render();refs.push({view:v.id,source:'master-3d',sourceId:this.profile.id,visualKey:key,pose:'T',projection:'orthographic',width:size,height:size,dataUrl:this.webgl.domElement.toDataURL('image/png'),renderer:VERSION});progress(i+1,16);await new Promise(r=>setTimeout(r,0));}
      return refs;
    }finally{this.yaw=before.yaw;this.set=before.set;this.setPose(before.pose);this.webgl.setPixelRatio(before.ratio);this.webgl.setSize(before.size.x,before.size.y,false);this.busy=false;this.render();}
  }
  fingerprint(){return {visualKey:visualKey(this.profile),assembly:structuredClone(this.assemblyCheck),cache:assetCacheInfo(),meshes:this.root?this.root.getObjectsByProperty('isMesh',true).filter(n=>!n.userData.outline).map(n=>({name:n.name,vertices:n.geometry.attributes.position.count})):[]};}
  async glb(){
    if(this.busy||!this.root)throw Error('The master is busy.');this.busy=true;const before=this.poseName;this.setPose('T');
    const removed=[],changed=[];try{
      const outlines=[];this.root.traverse(n=>{if(n.userData.outline)outlines.push(n);});for(const n of outlines){removed.push([n,n.parent]);n.parent.remove(n);}
      this.root.traverse(n=>{if(!n.isMesh)return;const mats=Array.isArray(n.material)?n.material:[n.material];changed.push([n,n.material]);const converted=mats.map(m=>new THREE.MeshStandardMaterial({name:m.name,color:m.color,map:m.map,roughness:1,metalness:0,side:m.side,alphaTest:m.alphaTest}));n.material=Array.isArray(n.material)?converted:converted[0];});
      this.root.userData.foundry={schema:'foundry-master/1',profile:this.profile,style:STYLE,renderer:VERSION};
      return await new GLTFExporter().parseAsync(this.root,{binary:true,onlyVisible:true});
    }finally{for(const [n,m]of changed){for(const x of Array.isArray(n.material)?n.material:[n.material])x.dispose();n.material=m;}for(const [n,p]of removed)p.add(n);this.setPose(before);this.busy=false;this.render();}
  }
}
