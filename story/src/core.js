// Story Foundry: persistent cast and scene records. MIT.
export const VERSION = '0.3.0';
export const SCHEMA = 'story-foundry/1';
export const STAGES = Object.freeze([
  ['body','Body & anatomy'], ['face','Face & features'], ['surface','Colours & hair'],
  ['wardrobe','Clothing'], ['personality','Personality']
].map(([id,label])=>Object.freeze({id,label})));
export const VIEWS = Object.freeze(['head','body'].flatMap(set=>
  ['front','left-45','left','left-rear','back','right-rear','right','right-45'].map(angle=>({id:`${set}-${angle}`,label:`${set==='head'?'Head':'Body'} · ${angle.replaceAll('-',' ')}`}))));
export const clone = value=>structuredClone(value);
export const uid = ()=>crypto.randomUUID();
export function stable(value) {
  if(Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if(value&&typeof value==='object') return `{${Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+stable(value[key])).join(',')}}`;
  return JSON.stringify(value);
}
function object(value,label) {if(!value||Array.isArray(value)||typeof value!=='object')throw Error(`${label} must be an object.`);return value;}
function text(value,label) {if(typeof value!=='string'||!value.trim())throw Error(`${label} is required.`);return value;}
function json(value) {
  if(value===null||typeof value==='string'||typeof value==='boolean')return;
  if(typeof value==='number'&&Number.isFinite(value))return;
  if(Array.isArray(value)){for(const x of value)json(x);return;}
  if(value&&Object.getPrototypeOf(value)===Object.prototype){for(const [key,x]of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(key))throw Error('Invalid record key.');json(x);}return;}
  throw Error('Records must contain plain JSON data.');
}
export function seedFor(masterSeed,stage) {
  // Versioned FNV-1a over UTF-8. Each channel has its own random seed.
  let h=2166136261;
  for(const b of new TextEncoder().encode(stable(['cast-seed/1',String(masterSeed),stage])))h=Math.imul(h^b,16777619);
  return h>>>0;
}
export function newProject(title='Untitled story') {
  return {schema:SCHEMA,version:VERSION,id:uid(),title,style:'Clean cel illustration',characters:[],scenes:[],events:[],assets:[],createdAt:Date.now()};
}
export function newCharacter({name='Unnamed character',species='',description='',masterSeed=String(Date.now())}={}) {
  return {characterId:uid(),designId:uid(),designVersion:1,parentDesignId:null,status:'draft',
    identity:{name,species,description},recipe:{masterSeed:String(masterSeed),algorithm:'cast-seed/1',creatorVersion:VERSION,
      stageSeeds:Object.fromEntries(STAGES.map(s=>[s.id,seedFor(masterSeed,s.id)]))},
    stages:Object.fromEntries(STAGES.map(s=>[s.id,''])),models:{body:null,face:null},references:[],approvedAt:null,approvalKey:null};
}
export function signature(character) {
  return stable({characterId:character.characterId,designId:character.designId,designVersion:character.designVersion,
    identity:character.identity,recipe:character.recipe,stages:character.stages,models:character.models,
    references:character.references.map(r=>({view:r.view,assetId:r.assetId}))});
}
export function updateCharacter(character,patch) {
  if(character.status==='approved')throw Error('This baseline is locked. Create a revised design to change it.');
  const next=clone(character);
  for(const key of ['identity','stages','models'])if(patch[key])Object.assign(next[key],clone(patch[key]));
  // A seed is fixed once a character draft exists. Design edits store their actual result.
  if(patch.recipe)throw Error('Create a new character for a new master seed.');
  if(stable({...next, references:[]})!==stable({...character,references:[]}))next.references=[];
  json(next);return next;
}
export function reviseCharacter(character) {
  if(character.status!=='approved')throw Error('Finish or edit this draft before revising it.');
  return {...clone(character),designId:uid(),designVersion:character.designVersion+1,parentDesignId:character.designId,
    status:'draft',references:[],approvedAt:null,approvalKey:null};
}
export function setReference(character,view,assetId) {
  if(character.status==='approved')throw Error('This baseline is locked.');
  if(!VIEWS.some(v=>v.id===view))throw Error('Unknown reference view.');
  text(assetId,'Reference asset');
  return {...clone(character),references:[...character.references.filter(r=>r.view!==view),{view,assetId}]};
}
export function readiness(character) {
  const missing=[];
  if(!character.identity.name.trim())missing.push('name');
  if(!character.identity.species.trim())missing.push('species or being description');
  for(const stage of STAGES)if(!character.stages[stage.id]?.trim())missing.push(stage.label.toLowerCase());
  for(const view of VIEWS)if(!character.references.some(r=>r.view===view.id))missing.push(view.label);
  return missing;
}
export function approveCharacter(project,character,reviewed=false) {
  if(!reviewed)throw Error('Review the face, body and sixteen reference views before approving.');
  const missing=readiness(character);if(missing.length)throw Error(`Still needed: ${missing.join(', ')}.`);
  for(const ref of character.references)if(!project.assets.some(a=>a.id===ref.assetId&&a.kind==='image'))throw Error('A reference image is missing.');
  for(const id of Object.values(character.models))if(id&&!project.assets.some(a=>a.id===id&&a.kind==='model'))throw Error('A model asset is missing.');
  const next={...clone(character),status:'approved',approvedAt:Date.now()};next.approvalKey=signature(next);return next;
}
export function putCharacter(project,character) {
  const p=clone(project),index=p.characters.findIndex(c=>c.designId===character.designId);
  if(p.characters.some(c=>c.characterId===character.characterId&&c.designVersion===character.designVersion&&c.designId!==character.designId))throw Error('That design version already exists. Revise the latest design.');
  if(index>=0&&p.characters[index].status==='approved'&&stable(p.characters[index])!==stable(character))throw Error('Cannot overwrite an approved baseline.');
  if(index>=0)p.characters[index]=clone(character);else p.characters.push(clone(character));
  return p;
}
export function latestCharacters(project) {
  const map=new Map();for(const c of project.characters){const old=map.get(c.characterId);if(!old||c.designVersion>old.designVersion)map.set(c.characterId,c);}return [...map.values()];
}
export function findDesign(project,pin) {
  const result=project.characters.find(c=>c.characterId===pin.characterId&&c.designId===pin.designId);
  if(!result)throw Error('This scene refers to a missing character design.');return result;
}
export function appendEvent(project,{id=uid(),characterId,at,changes,note=''}) {
  if(!project.characters.some(c=>c.characterId===characterId))throw Error('Unknown character.');
  if(!Number.isFinite(at)||at<0)throw Error('Story day must be zero or greater.');
  object(changes,'State changes');json(changes);
  const reserved=['characterId','designId','recipe','masterSeed','identity','stages','models','references'];
  if(Object.keys(changes).some(key=>reserved.includes(key)))throw Error('Events change story state. Baseline changes need a reviewed design revision.');
  const event={id,characterId,at,changes:clone(changes),note};
  const prior=project.events.find(e=>e.id===id);if(prior){if(stable(prior)!==stable(event))throw Error('A different event already uses this ID.');return clone(project);}
  const next={...clone(project),events:[...clone(project.events),event]};
  next.scenes=next.scenes.map(scene=>scene.artApproved&&!isArtApproved(next,scene)?{...scene,artApproved:false,artKey:null,artCastKeys:[]}:scene);
  return next;
}
export function stateAt(project,characterId,day) {
  let state={};for(const event of project.events.filter(e=>e.characterId===characterId&&e.at<=day).sort((a,b)=>a.at-b.at))state={...state,...clone(event.changes)};return state;
}
export function characterPacket(project,pins,day) {
  return pins.map(pin=>{const c=findDesign(project,pin);return {characterId:c.characterId,designId:c.designId,designVersion:c.designVersion,
    approved:c.status==='approved',identity:clone(c.identity),recipe:clone(c.recipe),stages:clone(c.stages),models:clone(c.models),
    references:clone(c.references),state:stateAt(project,c.characterId,day),
    history:project.events.filter(e=>e.characterId===c.characterId&&e.at<=day).map(clone)};});
}
export function sceneArtKey(scene) {return stable({day:scene.day,title:scene.title,text:scene.text,cast:scene.cast});}
function castArtKeys(project,scene) {return scene.cast.map(pin=>{const c=findDesign(project,pin);if(c.status!=='approved')throw Error('Draft baseline.');return stable({baseline:signature(c),state:stateAt(project,c.characterId,scene.day)});});}
export function newScene({title='New scene',text='',day=1,cast=[]}={}) {
  if(!Number.isFinite(day)||day<0)throw Error('Story day must be zero or greater.');
  return {id:uid(),revision:1,title,text,day,cast:clone(cast),artAssetId:null,artApproved:false,artKey:null,artCastKeys:[],createdAt:Date.now()};
}
export function saveScene(project,scene) {
  text(scene.id,'Scene ID');if(!Number.isFinite(scene.day)||scene.day<0)throw Error('Invalid story day.');
  if(new Set(scene.cast.map(p=>p.characterId)).size!==scene.cast.length)throw Error('Choose one design per character in a scene.');
  for(const pin of scene.cast)findDesign(project,pin);
  if(scene.artAssetId&&!project.assets.some(a=>a.id===scene.artAssetId&&a.kind==='image'))throw Error('Missing scene illustration asset.');
  const p=clone(project),index=p.scenes.findIndex(s=>s.id===scene.id),next=clone(scene);
  if(index>=0){const old=p.scenes[index];next.revision=old.revision+(sceneArtKey(old)!==sceneArtKey(next)?1:0);}
  if(!isArtApproved(project,next)){next.artApproved=false;next.artKey=null;next.artCastKeys=[];}
  if(index>=0)p.scenes[index]=next;else p.scenes.push(next);return p;
}
export function approveArt(project,scene,reviewed=false) {
  if(!reviewed)throw Error('Review this illustration against the saved cast before approving.');
  if(!project.assets.some(a=>a.id===scene.artAssetId&&a.kind==='image'))throw Error('Add a scene illustration first.');
  const designs=scene.cast.map(pin=>findDesign(project,pin));
  if(designs.some(c=>c.status!=='approved'))throw Error('Approve the character baselines before approving scene art.');
  const next={...clone(scene),artApproved:true,artKey:sceneArtKey(scene),artCastKeys:castArtKeys(project,scene)};
  return next;
}
export function isArtApproved(project,scene) {
  try {return !!(scene.artApproved&&scene.artAssetId&&scene.artKey===sceneArtKey(scene)&&
    project.assets.some(a=>a.id===scene.artAssetId&&a.kind==='image')&&
    stable(scene.artCastKeys)===stable(castArtKeys(project,scene)));}catch{return false;}
}
export async function makeAsset(bytes,{name,mime,kind}) {
  if(!(bytes instanceof Uint8Array))throw Error('Asset bytes must be a Uint8Array.');
  if(kind==='model') {
    if(bytes.length<20)throw Error('The GLB file is incomplete.');
    const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==bytes.length)throw Error('Use a valid GLB 2.0 file.');
    let offset=12,document=null;
    while(offset<bytes.length){if(offset+8>bytes.length)throw Error('Incomplete GLB chunk.');const length=dv.getUint32(offset,true),type=dv.getUint32(offset+4,true);if(length%4||offset+8+length>bytes.length)throw Error('Invalid GLB chunk length.');if(offset===12){if(type!==0x4e4f534a)throw Error('The first GLB chunk must be JSON.');document=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(offset+8,offset+8+length)).trim());}offset+=8+length;}
    if(document?.asset?.version!=='2.0'||!document.meshes?.length)throw Error('The GLB must contain a model mesh.');
    if([...(document.buffers||[]),...(document.images||[])].some(item=>item.uri&&!item.uri.startsWith('data:')))throw Error('Use a self-contained GLB with embedded textures and buffers.');
  }else if(kind==='image') {
    const png=bytes.length>=8&&[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n);
    const jpeg=bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
    const webp=bytes.length>=12&&new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP';
    if(!(png||jpeg||webp))throw Error('Use a PNG, JPEG or WebP image.');
    const detected=png?'image/png':jpeg?'image/jpeg':'image/webp';if(mime!==detected)throw Error('The image type does not match its contents.');
  }else throw Error('Unsupported asset kind.');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return {id:digest,sha256:digest,name,mime,kind,bytes:bytes.length,dataUrl:`data:${mime};base64,${btoa(binary)}`};
}
export function putAsset(project,asset) {return project.assets.some(a=>a.id===asset.id)?clone(project):{...clone(project),assets:[...clone(project.assets),clone(asset)]};}
export async function importProject(input) {
  const p=typeof input==='string'?JSON.parse(input):clone(input);json(p);
  if(p.schema!==SCHEMA)throw Error('Use a Story Foundry project export. Existing model files stay in the production tools.');
  text(p.id,'Project ID');text(p.title,'Project title');
  for(const key of ['characters','scenes','events','assets'])if(!Array.isArray(p[key]))throw Error('Incomplete project.');
  if(new Set(p.assets.map(a=>a.id)).size!==p.assets.length)throw Error('Duplicate asset IDs.');
  for(const a of p.assets) {
    const match=/^data:([^;,]+);base64,([A-Za-z0-9+/]*={0,2})$/.exec(a.dataUrl||'');
    if(!match||match[1]!==a.mime)throw Error('Invalid embedded asset.');
    const bytes=Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0));
    const checked=await makeAsset(bytes,a);if(checked.id!==a.id||a.sha256!==checked.sha256||a.bytes!==checked.bytes)throw Error('An asset changed after it was saved.');
  }
  if(new Set(p.characters.map(c=>c.designId)).size!==p.characters.length)throw Error('Duplicate design IDs.');
  const versions=new Set();
  for(const c of p.characters) {
    text(c.characterId,'Character ID');text(c.designId,'Design ID');object(c.identity,'Identity');object(c.stages,'Character stages');object(c.models,'Model references');object(c.recipe,'Seed recipe');
    for(const key of ['name','species','description'])if(typeof c.identity[key]!=='string')throw Error('Invalid character identity.');
    if(!Number.isInteger(c.designVersion)||c.designVersion<1)throw Error('Invalid design version.');
    const versionKey=stable([c.characterId,c.designVersion]);if(versions.has(versionKey))throw Error('Duplicate character version.');versions.add(versionKey);
    if(typeof c.recipe.masterSeed!=='string'||c.recipe.algorithm!=='cast-seed/1')throw Error('Unknown seed recipe.');
    for(const stage of STAGES)if(typeof c.stages[stage.id]!=='string'||c.recipe.stageSeeds[stage.id]!==seedFor(c.recipe.masterSeed,stage.id))throw Error('A character stage or seed recipe changed.');
    if(!Array.isArray(c.references)||new Set(c.references.map(r=>r.view)).size!==c.references.length)throw Error('Duplicate reference views.');
    for(const r of c.references)if(!VIEWS.some(v=>v.id===r.view)||!p.assets.some(a=>a.id===r.assetId&&a.kind==='image'))throw Error('Missing reference asset.');
    for(const id of Object.values(c.models))if(id!==null&&!p.assets.some(a=>a.id===id&&a.kind==='model'))throw Error('Missing model asset.');
    if(!['draft','approved'].includes(c.status))throw Error('Invalid character status.');
    if(c.status==='approved'&&(readiness(c).length||c.approvalKey!==signature(c)))throw Error('An approved baseline was changed.');
  }
  const eventIds=new Set();for(const e of p.events){if(eventIds.has(e.id))throw Error('Duplicate event ID.');eventIds.add(e.id);appendEvent({...p,events:[]},e);}
  if(new Set(p.scenes.map(s=>s.id)).size!==p.scenes.length)throw Error('Duplicate scene IDs.');
  for(const s of p.scenes){text(s.id,'Scene ID');if(typeof s.title!=='string'||typeof s.text!=='string'||!Array.isArray(s.cast)||!Number.isFinite(s.day)||s.day<0)throw Error('Invalid scene.');saveScene(p,s);if(s.artApproved&&!isArtApproved(p,s))throw Error('A scene illustration needs renewed review.');}
  return p;
}
