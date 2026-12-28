import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import {clone as cloneRig} from './vendor/three/examples/jsm/utils/SkeletonUtils.js';
import {Cache} from './vendor/three/build/three.module.min.js';

const templates=new Map();
Cache.enabled=true;
function assetUrl(path){return globalThis.FOUNDRY_ASSETS?.[path]||new URL('./assets/'+path,import.meta.url).href;}
function relativeAsset(folder,path){return new URL(folder+'/'+path,'https://assets.invalid/').pathname.slice(1);}
async function template(path){
  const response=await fetch(assetUrl(path));if(!response.ok)throw Error('Could not load sculpted part: '+path);
  const data=await response.json(),folder=path.slice(0,path.lastIndexOf('/'));
  for(const b of data.buffers||[])if(b.uri&&!b.uri.startsWith('data:'))b.uri=assetUrl(relativeAsset(folder,b.uri));
  for(const im of data.images||[])if(im.uri&&!im.uri.startsWith('data:'))im.uri=assetUrl(relativeAsset(folder,im.uri));
  return new GLTFLoader().parseAsync(JSON.stringify(data),'');
}
export async function loadAsset(path){
  if(!templates.has(path))templates.set(path,template(path).catch(e=>{templates.delete(path);throw e;}));
  const source=await templates.get(path),scene=cloneRig(source.scene);
  // Cached originals never receive a character's colors, dimensions or poses.
  // Every live character owns its disposable geometry, skeleton and materials.
  scene.traverse(n=>{if(!n.isMesh)return;n.geometry=n.geometry.clone();
    const copy=m=>{const out=m.clone();for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(out[key])out[key]=out[key].clone();return out;};
    n.material=Array.isArray(n.material)?n.material.map(copy):copy(n.material);
    if(n.isSkinnedMesh)n.skeleton.boneInverses=n.skeleton.boneInverses.map(m=>m.clone());
  });
  return {scene,animations:source.animations};
}
export const assetCacheInfo=()=>({decodedTemplates:templates.size});
