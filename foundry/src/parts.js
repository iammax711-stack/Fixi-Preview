/* Character Foundry part catalog — original integration, MIT. */
export const PARTS_VERSION='qbc-modular-2025-v1';
export const SLOTS=Object.freeze(['head','torso','arms','legs','feet']);
const assets=[];
for(const base of ['female','male']){
  const sex=base==='female'?'Female':'Male',family=`qbc-${base}-2025`;
  assets.push({id:`${base}-head-01`,slot:'head',family,label:'Sculpted human head',file:`base/Superhero_${sex}_FullBody.gltf`,adapter:'qbc-head-to-body-rest-v1',revision:1});
  for(const set of ['Peasant','Ranger'])for(const [slot,suffix]of [['torso','Body'],['arms','Arms'],['legs','Legs'],['feet',base==='male'&&set==='Ranger'?'Feet_Boots':'Feet']])
    assets.push({id:`${base}-${set.toLowerCase()}-${slot}`,slot,family,label:`${set} ${slot==='torso'?'torso':slot}`,file:`parts/${sex}_${set}_${suffix}.gltf`,revision:1});
}
export const PARTS=Object.freeze(assets.map(Object.freeze));
export const familyFor=base=>`qbc-${base}-2025`;
export function choices(base,slot){return PARTS.filter(p=>p.family===familyFor(base)&&p.slot===slot);}
export function defaultAssembly(base,set='ranger'){
  return {schema:'foundry-assembly/1',catalog:PARTS_VERSION,family:familyFor(base),parts:Object.fromEntries(SLOTS.map(slot=>[slot,slot==='head'?`${base}-head-01`:`${base}-${set}-${slot}`]))};
}
export function validateAssembly(assembly,base){
  if(!assembly||assembly.schema!=='foundry-assembly/1'||assembly.catalog!==PARTS_VERSION||assembly.family!==familyFor(base))throw Error('This character requires a different compatible parts library.');
  if(!assembly.parts||Object.keys(assembly.parts).length!==SLOTS.length||Object.keys(assembly.parts).some(k=>!SLOTS.includes(k)))throw Error('The body recipe must contain one part for every supported slot.');
  for(const slot of SLOTS){const p=PARTS.find(p=>p.id===assembly.parts[slot]);if(!p||p.slot!==slot||p.family!==assembly.family)throw Error(`The selected ${slot} does not fit this body family.`);}
  return assembly;
}
export function assemblyParts(assembly,base){validateAssembly(assembly,base);return SLOTS.map(slot=>PARTS.find(p=>p.id===assembly.parts[slot]));}
