import test from 'node:test';
import assert from 'node:assert/strict';
import {PARTS,SLOTS,defaultAssembly,validateAssembly,choices} from '../src/parts.js';
import {makeProfile,newRecord,updateRecord,visualKey,addReferences,VIEWS} from '../src/core.js';
import fs from 'node:fs';
import path from 'node:path';
import {Matrix4,Vector3,Quaternion} from '../src/vendor/three/build/three.module.min.js';

test('every compatible slot has a real bundled source model',()=>{
  assert.equal(PARTS.length,18);
  for(const base of ['male','female'])for(const slot of SLOTS){assert.ok(choices(base,slot).length);for(const p of choices(base,slot))assert.ok(fs.existsSync(new URL('../src/assets/'+p.file,import.meta.url)));}
});
test('all 32 starter combinations have valid complete recipes',()=>{
  for(const base of ['female','male'])for(let mask=0;mask<16;mask++){
    const a=defaultAssembly(base);for(const [i,slot]of ['torso','arms','legs','feet'].entries())a.parts[slot]=`${base}-${mask&(1<<i)?'peasant':'ranger'}-${slot}`;
    assert.equal(validateAssembly(a,base),a);
  }
});
test('a mismatched body family, slot or unregistered source is rejected',()=>{
  for(const mutate of [a=>a.parts.arms='male-ranger-arms',a=>a.parts.arms='female-ranger-feet',a=>a.parts.arms='https://example.com/unverified.glb',a=>a.catalog='unknown',a=>a.parts.tail='unsupported']){
    const a=defaultAssembly('female');mutate(a);assert.throws(()=>validateAssembly(a,'female'));
  }
});
test('changing a torso invalidates the previous identity references',()=>{
  let r=newRecord(makeProfile());const key=visualKey(r.profile);
  const refs=VIEWS.map(v=>({view:v.id,source:'master-3d',sourceId:r.profile.id,visualKey:key,pose:'T',projection:'orthographic',width:512,height:512,dataUrl:'data:image/png;base64,iVBORw0KGgo='}));
  r=addReferences(r,refs);const p=structuredClone(r.profile);p.assembly.parts.torso='female-peasant-torso';
  const next=updateRecord(r,p);assert.notEqual(visualKey(next.profile),key);assert.equal(next.references.length,0);assert.throws(()=>addReferences(next,refs));
});
test('the renderer inputs keep one identical named rest skeleton per family',()=>{
  for(const base of ['female','male']){
    let expected;
    for(const p of PARTS.filter(p=>p.family===`qbc-${base}-2025`&&p.slot!=='head')){
      const g=JSON.parse(fs.readFileSync(new URL('../src/assets/'+p.file,import.meta.url),'utf8'));
      const parents={};g.nodes.forEach((n,i)=>(n.children||[]).forEach(j=>parents[j]=i));
      const world=i=>{const n=g.nodes[i],m=n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(new Vector3(...(n.translation||[0,0,0])),new Quaternion(...(n.rotation||[0,0,0,1])),new Vector3(...(n.scale||[1,1,1])));return parents[i]===undefined?m:world(parents[i]).multiply(m);};
      const joints=Object.fromEntries(g.skins[0].joints.map(i=>[g.nodes[i].name,world(i).elements]));
      if(!expected)expected=joints;else for(const [name,m]of Object.entries(joints)){assert.ok(expected[name],name+' missing');assert.ok(m.every((x,i)=>Math.abs(x-expected[name][i])<.0002),p.id+' '+name+' changed the rest rig');}
      const dir=path.dirname(new URL('../src/assets/'+p.file,import.meta.url).pathname);
      for(const b of g.buffers)assert.ok(fs.existsSync(path.resolve(dir,b.uri)),p.id+' missing buffer');
      for(const m of g.materials||[]){const t=m.pbrMetallicRoughness?.baseColorTexture;if(t){const im=g.images[g.textures[t.index].source];assert.ok(fs.existsSync(path.resolve(dir,im.uri)),p.id+' missing texture');}}
    }
  }
});
