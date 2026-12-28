// Geometry integration test: the actual pinned glTF buffers and skin weights are
// loaded by GLTFLoader. Texture maps are omitted in this Node-only test; no claim
// is made about visual quality or browser GPU rendering from this test.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Box3,Vector3} from '../src/vendor/three/build/three.module.min.js';
import {makeProfile} from '../src/core.js';
import {assembleCharacter} from '../src/assembly.js';
import {CharacterRenderer} from '../src/renderer.js';
import {loadAsset,assetCacheInfo} from '../src/asset-library.js';

globalThis.ProgressEvent=class ProgressEvent{constructor(type,values){Object.assign(this,{type},values);}};
const assetRoot=fileURLToPath(new URL('../src/assets/',import.meta.url));
const data=(mime,b)=>`data:${mime};base64,${Buffer.from(b).toString('base64')}`;
globalThis.FOUNDRY_ASSETS={};
for(const file of fs.readdirSync(assetRoot,{recursive:true}).filter(f=>f.endsWith('.gltf'))){
  const absolute=path.join(assetRoot,file),g=JSON.parse(fs.readFileSync(absolute,'utf8'));
  for(const b of g.buffers)b.uri=data('application/octet-stream',fs.readFileSync(path.resolve(path.dirname(absolute),b.uri)));
  for(const m of g.materials||[]){delete m.normalTexture;delete m.occlusionTexture;delete m.emissiveTexture;delete m.pbrMetallicRoughness?.baseColorTexture;delete m.pbrMetallicRoughness?.metallicRoughnessTexture;}
  globalThis.FOUNDRY_ASSETS[file.split(path.sep).join('/')]=data('model/gltf+json',JSON.stringify(g));
}
function bounds(root){root.updateMatrixWorld(true);return new Box3().setFromObject(root);}
function stateOf(model){const state={root:model.scene,bones:model.bones,render(){}};state.setPose=CharacterRenderer.prototype.setPose;CharacterRenderer.prototype.captureCanonical.call(state);return state;}

test('actual meshes for all 32 part combinations share one usable T-pose rig',async()=>{
  for(const base of ['female','male'])for(let mask=0;mask<16;mask++){
    const p=makeProfile({base,seed:'parts-fit'});
    for(const [i,slot]of ['torso','arms','legs','feet'].entries())p.assembly.parts[slot]=`${base}-${mask&(1<<i)?'peasant':'ranger'}-${slot}`;
    const model=await assembleCharacter(p),state=stateOf(model);state.setPose('T');
    assert.equal(CharacterRenderer.prototype.poseCheck.call(state).isTPose,true,base+' '+mask+' T-pose');
    assert.equal(model.assemblyCheck.joins.length,4);
    model.scene.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;assert.ok(mesh.skeleton.bones.every(b=>model.bones[b.name.toLowerCase()]===b),'each part uses the master bones');
      const a=mesh.geometry.attributes.position,v=new Vector3();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);mesh.applyBoneTransform(i,v);assert.ok([v.x,v.y,v.z].every(Number.isFinite),'finite skinned vertex');}
    });
    const b=bounds(model.scene),size=b.getSize(new Vector3());assert.ok(size.y>1.4&&size.y<2.2,base+' '+mask+' body height');assert.ok(size.x>1.2&&size.x<2.2,base+' '+mask+' arm span');
  }
});
test('cached parts have independent skeletons, geometry and materials',async()=>{
  const file='parts/Female_Ranger_Arms.gltf',a=await loadAsset(file),b=await loadAsset(file);
  const meshes=root=>{const out=[];root.traverse(n=>{if(n.isMesh)out.push(n);});return out;},x=meshes(a.scene)[0],y=meshes(b.scene)[0];
  assert.notEqual(x.geometry,y.geometry);assert.notEqual(x.material,y.material);assert.notEqual(x.skeleton,y.skeleton);assert.notEqual(x.skeleton.bones[0],y.skeleton.bones[0]);
  const saved=y.geometry.attributes.position.getX(0);x.geometry.attributes.position.setX(0,999);assert.equal(y.geometry.attributes.position.getX(0),saved);assert.ok(assetCacheInfo().decodedTemplates>0);
});
test('posing a mixed body then reloading its recipe preserves the rest geometry',async()=>{
  const p=makeProfile({base:'male'});p.assembly.parts.torso='male-peasant-torso';
  const a=await assembleCharacter(p),state=stateOf(a),before=bounds(a.scene);
  for(const pose of ['relaxed','reach','turn','T'])state.setPose(pose);
  const restored=bounds(a.scene),b=await assembleCharacter(p),reloaded=bounds(b.scene);
  assert.ok(before.min.distanceTo(restored.min)<1e-6&&before.max.distanceTo(restored.max)<1e-6);
  assert.ok(before.min.distanceTo(reloaded.min)<1e-6&&before.max.distanceTo(reloaded.max)<1e-6);
});
