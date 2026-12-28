import * as THREE from './vendor/three/build/three.module.min.js';
import {assemblyParts} from './parts.js';
import {loadAsset} from './asset-library.js';

function boneMap(root){const out={};root.traverse(n=>{if(n.isBone)out[n.name.toLowerCase()]=n;});return out;}
function keepHead(mesh,bones){
  const neck=bones.neck_01||bones.neck||bones.head,cut=neck.getWorldPosition(new THREE.Vector3()).y-.025;
  const geo=mesh.geometry,position=geo.attributes.position,source=geo.index?.array||Array.from({length:position.count},(_,i)=>i),keep=[];
  const worldY=[];for(let i=0;i<position.count;i++){const v=new THREE.Vector3().fromBufferAttribute(position,i);mesh.applyBoneTransform(i,v);v.applyMatrix4(mesh.matrixWorld);worldY.push(v.y);}
  for(let i=0;i<source.length;i+=3)if([source[i],source[i+1],source[i+2]].every(j=>worldY[j]>=cut))keep.push(source[i],source[i+1],source[i+2]);
  if(keep.length<300)throw Error('The source head could not be separated safely.');
  geo.setIndex(keep);geo.clearGroups();mesh.geometry=geo.toNonIndexed();geo.dispose();
  mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();
  mesh.name='SculptedHead';mesh.userData.partSlot='head';
}
function nearMatrix(a,b){return a.elements.every((v,i)=>Math.abs(v-b.elements[i])<.0002);}
export async function assembleCharacter(profile){
  const recipe=assemblyParts(profile.assembly,profile.base),head=await loadAsset(recipe.find(p=>p.slot==='head').file),root=head.scene;
  root.updateMatrixWorld(true);const bones=boneMap(root);if(!bones.head)throw Error('The sculpted head has no compatible rig.');
  const all=[];root.traverse(n=>{if(n.isMesh)all.push(n);});
  for(const mesh of all){
    if(/^(eyes|eyebrows)$/i.test(mesh.name)){mesh.userData.partSlot='head';continue;}
    if(mesh.isSkinnedMesh)keepHead(mesh,bones);else throw Error('Unexpected geometry in the head source.');
  }
  const loaded=await Promise.all(recipe.filter(p=>p.slot!=='head').map(async part=>({part,gltf:await loadAsset(part.file)})));
  // This registered donor head predates the modular male rig. Its original bind
  // inverses are retained: skinning adapts it into the outfit family's rest rig.
  // This adapter is only for these pinned sources, never arbitrary imported heads.
  const canonical=loaded.find(x=>x.part.slot==='torso').gltf.scene;
  canonical.updateMatrixWorld(true);const canonicalBones=boneMap(canonical);
  if(recipe.find(p=>p.slot==='head').adapter!=='qbc-head-to-body-rest-v1')throw Error('The selected head needs a registered rig adapter.');
  for(const [name,b]of Object.entries(bones)){const source=canonicalBones[name];if(!source)throw Error('The head adapter is missing a required joint.');b.position.copy(source.position);b.quaternion.copy(source.quaternion);b.scale.copy(source.scale);}
  root.updateMatrixWorld(true);
  const joins=[];
  for(const {part,gltf}of loaded){
    gltf.scene.updateMatrixWorld(true);const sourceBones=boneMap(gltf.scene),meshes=[];
    // Identical names alone are insufficient: the complete rest transforms must match.
    for(const [name,b]of Object.entries(sourceBones)){if(!bones[name]||!nearMatrix(b.matrixWorld,bones[name].matrixWorld))throw Error(`${part.label} has a different rest rig. It needs adaptation before mixing.`);}
    gltf.scene.traverse(n=>{if(n.isMesh)meshes.push(n);});if(!meshes.length)throw Error('The selected part has no sculpted mesh.');
    for(const mesh of meshes){
      if(!mesh.isSkinnedMesh)throw Error('A body part is missing its skin weights.');
      const original=mesh.skeleton,newBones=original.bones.map(b=>bones[b.name.toLowerCase()]);
      if(newBones.some(b=>!b))throw Error('A selected part uses an unsupported joint.');
      const skeleton=new THREE.Skeleton(newBones,original.boneInverses.map(m=>m.clone()));
      root.attach(mesh);mesh.bind(skeleton,mesh.bindMatrix.clone());mesh.frustumCulled=false;
      mesh.userData.partSlot=part.slot;mesh.userData.partId=part.id;
    }
    joins.push({slot:part.slot,part:part.id,bones:sourceBones?Object.keys(sourceBones).length:0,restRigMatches:true});
  }
  root.updateMatrixWorld(true);
  return {scene:root,bones,assemblyCheck:{family:profile.assembly.family,sharedRig:true,headAdapter:'qbc-head-to-body-rest-v1',parts:recipe.map(p=>p.id),joins}};
}
