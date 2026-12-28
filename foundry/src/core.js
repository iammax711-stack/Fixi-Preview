/* Character Foundry 0.2.0 — original integration code, MIT. */
import {ASSET_REVISION} from './assets-manifest.js';
import {defaultAssembly,validateAssembly} from './parts.js';
export const VERSION = '0.2.0';
export const SPECIES = Object.freeze(['human', 'demon', 'dragonfolk']);
export const STYLE = Object.freeze({id:'cel-anime-v1',name:'Clean cel anime',shadingBands:3,outline:0.0017,background:'#e8e6e2',projection:'orthographic'});
export const ANGLES = Object.freeze([
  ['front',0,'Front'],['left-45',45,'Left three-quarter'],['left',90,'Left profile'],['left-rear',135,'Left rear'],
  ['back',180,'Back'],['right-rear',225,'Right rear'],['right',270,'Right profile'],['right-45',315,'Right three-quarter']
]);
export const VIEWS = Object.freeze(['head','body'].flatMap(set=>ANGLES.map(([angle,yaw,label])=>Object.freeze({id:`${set}-${angle}`,set,yaw,label:`${set==='head'?'Head':'Body'} · ${label}`}))));
export const clone = v=>structuredClone(v);
export function newId(provider=crypto){if(typeof provider.randomUUID==='function')return provider.randomUUID();const b=provider.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const h=Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;}
export function stable(v){ if(Array.isArray(v))return `[${v.map(stable).join(',')}]`;if(v&&typeof v==='object')return `{${Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')}}`;return JSON.stringify(v); }
export function seeded(seed){let x=2166136261;for(const c of String(seed))x=Math.imul(x^c.charCodeAt(0),16777619);return ()=>{x+=0x6D2B79F5;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const num=(r,a,b)=>Math.round((a+r()*(b-a))*1000)/1000;
export function makeProfile({seed='1',species='human',base='female'}={}){
  if(!SPECIES.includes(species)||!['female','male'].includes(base))throw Error('Unsupported construction template.');
  const r=seeded(`${seed}:${species}:${base}`);
  const skin=species==='human'?['#d8a88a','#a56c4b','#754d3c','#ebc8aa']:species==='demon'?['#9c5368','#a96854','#887095','#b27f77']:['#5e8d85','#708eae','#a68559','#758357'];
  return {
    schema:'foundry-character/2',id:newId(),version:1,assetRevision:ASSET_REVISION,seed:String(seed),name:'Unnamed character',species,base,age:18+Math.floor(r()*43),
    appearance:{height:num(r,1.6,1.95),width:num(r,.92,1.08),headWidth:num(r,.94,1.08),headDepth:num(r,.96,1.07),skin:pick(r,skin),hair:pick(r,['buzzed','parted','long','buns']),hairColor:pick(r,['#332d34','#7d5240','#c6ad81','#443a65','#a5adb8']),eyes:pick(r,['#68a99a','#8daac0','#a78550','#be956b'])},
    anatomy:{bodyPlan:'humanoid',heads:1,arms:2,legs:2,horns:species==='human'?0:pick(r,[2,2,4]),hornLength:num(r,.13,.24),tail:species==='human'?0:1,tailLength:num(r,.7,1.05),wings:species==='human'?0:pick(r,[0,2]),wingSpan:num(r,1.4,2.0),muzzle:species==='dragonfolk'?num(r,.09,.15):0},
    assembly:defaultAssembly(base),personality:{voice:'',values:'',motivation:''},style:clone(STYLE)
  };
}
const hex=/^#[0-9a-f]{6}$/i;
const bounded=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
export function validate(p){
  if(p?.schema==='foundry-character/1')throw Error('This is a Foundry 0.1 baseline. Open it with its original creator; the modular body requires a new reviewed baseline.');
  if(!p||p.schema!=='foundry-character/2'||typeof p.id!=='string'||p.id.length>100||!Number.isInteger(p.version)||p.version<1)throw Error('Invalid character identity.');
  if(p.assetRevision!==ASSET_REVISION)throw Error('This character requires a different version of the master assets. Keep its original source bundle.');
  if(!SPECIES.includes(p.species)||!['female','male'].includes(p.base)||!bounded(p.age,18,2000))throw Error('Unsupported character template.');
  if(typeof p.name!=='string'||p.name.length>100||typeof p.seed!=='string'||p.seed.length>1000)throw Error('Invalid character name or seed.');
  const a=p.appearance,t=p.anatomy;
  if(!a||!bounded(a.height,1.3,2.4)||!bounded(a.width,.7,1.3)||!bounded(a.headWidth,.8,1.2)||!bounded(a.headDepth,.8,1.2)||!['buzzed','parted','long','buns'].includes(a.hair)||![a.skin,a.hairColor,a.eyes].every(c=>hex.test(c)))throw Error('Invalid appearance values.');
  if(!t||t.bodyPlan!=='humanoid'||t.heads!==1||t.arms!==2||t.legs!==2||![0,2,4].includes(t.horns)||![0,1].includes(t.tail)||![0,2].includes(t.wings)||!bounded(t.hornLength,.08,.4)||!bounded(t.tailLength,.4,1.3)||!bounded(t.wingSpan,1,2.4)||!bounded(t.muzzle,0,.2))throw Error('Invalid anatomy.');
  if(p.species==='human'&&(t.horns||t.tail||t.wings||t.muzzle))throw Error('Human anatomy conflicts with the selected template.');
  if(p.species==='dragonfolk'&&t.muzzle<=0)throw Error('Dragonfolk require the stored muzzle anatomy.');
  if(!p.style||p.style.id!==STYLE.id||stable(p.style)!==stable(STYLE))throw Error('Unknown or modified rendering style. Create a versioned style preset first.');
  if(!p.personality||!['voice','values','motivation'].every(k=>typeof p.personality[k]==='string'&&p.personality[k].length<=1500))throw Error('Invalid personality data.');
  validateAssembly(p.assembly,p.base);
  return p;
}
export function visualKey(p){validate(p);return stable({renderer:VERSION,assets:p.assetRevision,baseline:p.version,base:p.base,species:p.species,appearance:p.appearance,anatomy:p.anatomy,assembly:p.assembly,style:p.style});}
export function newRecord(profile){return {schema:'foundry-record/1',profile:clone(validate(profile)),locked:false,references:[],concepts:[],createdAt:Date.now()};}
export function updateRecord(record,profile){
  if(record.locked)throw Error('This baseline is locked. Create a variant to change it.');
  if(profile.id!==record.profile.id||profile.version!==record.profile.version)throw Error('Identity cannot be replaced by an edit.');
  const next=clone(record);if(visualKey(profile)!==visualKey(record.profile))next.references=[];next.profile=clone(validate(profile));return next;
}
export function addReferences(record,refs){
  if(record.locked)throw Error('Approved references are locked.');
  const key=visualKey(record.profile);
  if(!Array.isArray(refs)||refs.length!==16||new Set(refs.map(x=>x.view)).size!==16)throw Error('All sixteen unique views are required.');
  for(const v of VIEWS){const ref=refs.find(x=>x.view===v.id);if(!ref||ref.visualKey!==key||ref.source!=='master-3d'||ref.pose!=='T'||ref.projection!=='orthographic'||ref.sourceId!==record.profile.id||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(ref.dataUrl)||!bounded(ref.width,128,2048)||!bounded(ref.height,128,2048))throw Error('A reference is missing or belongs to a different master.');}
  const out=clone(record);out.references=clone(refs);return out;
}
export function lockRecord(record,reviewed=false){
  if(!reviewed)throw Error('Review the complete reference set before approving.');
  addReferences({...record,locked:false},record.references);
  const out=clone(record);out.locked=true;out.approvedAt=Date.now();out.approval={reviewed:true,visualKey:visualKey(record.profile)};return out;
}
export function variant(record){const p=clone(record.profile);p.id=newId();p.name=p.name+' · variant';p.version=1;const out=newRecord(p);out.derivedFrom={id:record.profile.id,version:record.profile.version};return out;}
export function importRecord(value){
  const r=typeof value==='string'?JSON.parse(value):clone(value);
  if(r?.schema!=='foundry-record/1'||typeof r.locked!=='boolean')throw Error('This is not a Character Foundry file.');validate(r.profile);
  if(r.references?.length) addReferences({...r,locked:false},r.references);
  if(r.locked&&(!r.approval?.reviewed||r.approval.visualKey!==visualKey(r.profile)||r.references.length!==16))throw Error('The saved approval does not match this baseline.');
  r.concepts=Array.isArray(r.concepts)?r.concepts.filter(x=>typeof x.dataUrl==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.dataUrl)).slice(-12):[];
  return r;
}
export function conceptPrompt(p,view='front'){
  validate(p);const a=p.appearance,t=p.anatomy;
  return `Clean cel-shaded anime character concept, restrained facial features, natural adult proportions, plain neutral background, fully clothed in a simple fitted charcoal reference outfit. ONE ${p.age}-year-old adult ${p.species}, ${p.base} body template, height ${Math.round(a.height*100)} cm. Skin color ${a.skin}, ${a.hair} hair colored ${a.hairColor}, eyes colored ${a.eyes}. EXACT anatomy: one head, two arms, two legs, ${t.horns} horns, ${t.wings} wings, ${t.tail} tail. ${t.horns?`Horn length ${t.hornLength} m.`:''} ${t.muzzle?`Dragon muzzle length ${t.muzzle} m.`:''} ${view} view. Preserve asymmetry and appendage counts. This is a design candidate, not an approved reference.`;
}
