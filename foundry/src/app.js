import { VERSION,VIEWS,STYLE,clone,stable,newId,makeProfile,validate,newRecord,updateRecord,addReferences,lockRecord,variant,importRecord,visualKey,conceptPrompt } from './core.js';
import { CharacterRenderer } from './renderer.js';
import {SLOTS,choices,PARTS} from './parts.js';

const el=id=>document.getElementById(id),status=el('statusEl');
let record=null,renderer=null,busy=false,aiRun=null,operation=0;
const notify=(text,kind='')=>{status.textContent=text;status.className='status '+kind;};
const safe=fn=>async(...args)=>{try{return await fn(...args);}catch(e){console.error(e);notify(e.message||String(e),'error');}};
const tick=()=>new Promise(r=>setTimeout(r,0));
const storage={
  async open(){return await new Promise((resolve,reject)=>{const req=indexedDB.open('character-foundry-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('characters',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});},
  async all(){if(window.root?.kv)return (await window.root.kv.characterFoundry.entries()).map(row=>row[1]);const db=await this.open();try{return await new Promise((resolve,reject)=>{const r=db.transaction('characters').objectStore('characters').getAll();r.onsuccess=()=>resolve(r.result.map(x=>x.record));r.onerror=()=>reject(r.error);});}finally{db.close();}},
  async set(value){if(window.root?.kv){await window.root.kv.characterFoundry.set(value.profile.id,clone(value));return;}const db=await this.open();try{await new Promise((resolve,reject)=>{const tx=db.transaction('characters','readwrite');tx.objectStore('characters').put({id:value.profile.id,record:clone(value)});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Save cancelled.'));});}finally{db.close();}}
};
function controls(refreshFields=true){
  if(!record)return;const p=record.profile,a=p.appearance,t=p.anatomy;
  if(refreshFields){
    for(const slot of SLOTS){const select=el(slot+'PartInput');select.replaceChildren();for(const part of choices(p.base,slot)){const opt=document.createElement('option');opt.value=part.id;opt.textContent=part.label;select.append(opt);}select.value=p.assembly.parts[slot];}
    for(const [id,value]of Object.entries({nameInput:p.name,speciesInput:p.species,baseInput:p.base,seedInput:p.seed,heightInput:Math.round(a.height*100),widthInput:Math.round(a.width*100),headInput:Math.round(a.headWidth*100),hairInput:a.hair,skinInput:a.skin,hairColorInput:a.hairColor,eyesInput:a.eyes,hornsInput:t.horns,wingsInput:t.wings,voiceInput:p.personality.voice,valuesInput:p.personality.values,motivationInput:p.personality.motivation}))el(id).value=value;
    el('tailInput').checked=!!t.tail;el('anatomyFields').hidden=p.species==='human';el('heightValue').textContent=Math.round(a.height*100)+' cm';el('widthValue').textContent=Math.round(a.width*100)+'%';el('headValue').textContent=Math.round(a.headWidth*100)+'%';}
  el('lockStateEl').textContent=record.locked?'Approved · locked':'Draft';el('nameInput').disabled=record.locked||busy;el('appearanceFields').disabled=record.locked||busy;
  for(const id of ['voiceInput','valuesInput','motivationInput'])el(id).disabled=record.locked||busy;
  for(const id of ['generateBtn','saveBtn','variantBtn','glbBtn','exportBtn','referencesBtn'])el(id).disabled=busy||!renderer?.root;
  el('referencesBtn').disabled=busy||record.locked||!renderer?.root;el('approveBtn').disabled=busy||record.locked||record.references.length!==16||!el('reviewedInput').checked;
  el('profileBtn').disabled=busy||record.locked||!window.root?.generateText;el('conceptBtn').disabled=busy||!window.root?.generateImage;
  el('masterLabelEl').textContent=`${p.species} · ${Math.round(a.height*100)} cm · version ${p.version} · ${p.id.slice(0,8)}`;
  el('referenceCountEl').textContent=record.references.length+' / 16';
}
function renderReferences(){
  const target=el('referencesEl');target.replaceChildren();
  if(!record.references.length){const p=document.createElement('p');p.className='empty';p.textContent='Eight head views and eight full-body views will appear here.';target.append(p);return;}
  for(const view of VIEWS){const ref=record.references.find(r=>r.view===view.id);if(!ref)continue;const figure=document.createElement('figure'),img=document.createElement('img'),caption=document.createElement('figcaption');img.src=ref.dataUrl;img.alt=view.label;img.loading='lazy';caption.textContent=view.label;img.onclick=()=>{el('fullImageEl').src=ref.dataUrl;el('fullImageLabelEl').textContent=view.label;el('imageDialog').showModal();};figure.append(img,caption);target.append(figure);}
}
function syncProfile(){
  if(record.locked)return;const p=clone(record.profile);p.name=el('nameInput').value.trim()||'Unnamed character';
  for(const k of ['voice','values','motivation'])p.personality[k]=el(k+'Input').value;
  record=updateRecord(record,p);
}
async function run(label,fn){
  if(busy)throw Error('Please wait for the current operation.');busy=true;controls(false);notify(label,'busy');
  try{return await fn();}finally{busy=false;controls();}
}
async function loadRecord(next){
  const n=++operation;await renderer.load(next.profile);if(n!==operation)return;record=clone(next);el('reviewedInput').checked=false;controls();renderReferences();renderConcepts();
}
async function savedList(){
  const all=await storage.all(),target=el('savedEl');target.replaceChildren();
  if(!all.length){const p=document.createElement('p');p.className='empty';p.textContent='No saved characters yet.';target.append(p);return;}
  for(const item of all.sort((a,b)=>(b.approvedAt||b.createdAt)-(a.approvedAt||a.createdAt))){const b=document.createElement('button');b.className='saved-card';if(item.references?.[0]){const im=document.createElement('img');im.src=item.references[0].dataUrl;im.alt='';b.append(im);}const text=document.createElement('span'),name=document.createElement('strong'),meta=document.createElement('small');name.textContent=item.profile.name;meta.textContent=`${item.profile.species} · ${item.locked?'Approved baseline':'Draft'}`;text.append(name,meta);b.append(text);b.onclick=safe(()=>run('Loading saved master…',async()=>{await loadRecord(importRecord(item));notify('Loaded the saved character identity.');}));target.append(b);}
}
function download(bytes,type,name){const blob=bytes instanceof Blob?bytes:new Blob([bytes],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);}
const fileName=()=>record.profile.name.replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,45)||'Character';
function aiText(result){return String(result?.text??result?.generatedText??result??'').trim();}
async function callAi(options){if(!window.root?.generateText)throw Error('AI features run inside Perchance. The 3D creator and references also work in this preview.');aiRun=window.root.generateText(options);el('cancelAiBtn').hidden=false;try{return await aiRun;}finally{aiRun=null;el('cancelAiBtn').hidden=true;}}
function parseJson(text){const s=text.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'').trim();return JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1));}
async function aiProfile(){
  syncProfile();const p=clone(record.profile),direction=el('directionInput').value;
  const result=await callAi({instruction:`Create a concise nonsexual fictional adult character profile for this saved design. Do not change its appearance or anatomy. Return ONLY JSON with exactly these string fields: name (under 50 characters), voice, values, motivation (each under 100 words). Design: ${stable({species:p.species,age:p.age,appearance:p.appearance,anatomy:p.anatomy})}. User direction: ${direction}`});
  const data=parseJson(aiText(result));for(const k of ['name','voice','values','motivation'])if(typeof data[k]!=='string')throw Error('AI returned an incomplete profile. The master is unchanged.');
  p.name=data.name.slice(0,100);for(const k of ['voice','values','motivation'])p.personality[k]=data[k].slice(0,1500);record=updateRecord(record,p);controls();notify('Profile added. The saved appearance and anatomy are unchanged.');
}
async function concept(){
  syncProfile();const p=clone(record.profile),result=await window.root.generateImage({prompt:conceptPrompt(p),negativePrompt:'photorealism, chibi, caricature, nudity, nsfw, text, watermark, extra limbs, extra heads',resolution:'512x768',seed:Math.floor(Number(p.seed)||12345),hideGalleryButtons:true});
  if(!result?.dataUrl?.startsWith('data:image/'))throw Error('The concept image was not returned.');
  record.concepts.push({id:newId(),dataUrl:result.dataUrl,visualKey:visualKey(p),status:'Unapproved concept',createdAt:Date.now()});record.concepts=record.concepts.slice(-12);renderConcepts();notify('Concept generated. It remains separate from the approved reference set.');
}
async function auditConcept(candidate){
  if(record.references.length!==16)throw Error('Render the sixteen master references before comparing a concept.');
  const images=[record.references.find(r=>r.view==='head-front').dataUrl,record.references.find(r=>r.view==='body-front').dataUrl,candidate.dataUrl];
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;const ctx=canvas.getContext('2d');ctx.fillStyle='#e8e6e2';ctx.fillRect(0,0,768,384);
  for(let i=0;i<images.length;i++){const image=await new Promise((resolve,reject)=>{const x=new Image();x.onload=()=>resolve(x);x.onerror=reject;x.src=images[i];});const scale=Math.min(240/image.width,340/image.height),w=image.width*scale,h=image.height*scale;ctx.drawImage(image,i*256+(256-w)/2,30+(340-h)/2,w,h);ctx.fillStyle='#20242c';ctx.font='14px sans-serif';ctx.fillText(['Master head','Master body','AI candidate'][i],i*256+10,20);}
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  const result=await callAi({instruction:[`Compare the labelled AI candidate against the master head and body. Report specific mismatches in face landmarks, proportions, colors, markings, and appendage counts. Profile anatomy: ${stable(record.profile.anatomy)}. Do not assume a match. Reply with a short, plain-language assessment; this is advisory visual QA, not automatic approval.`,blob]});candidate.audit=aiText(result);candidate.status='AI checked · human review required';renderConcepts();notify('Comparison complete. AI review cannot certify an exact match.');
}
function renderConcepts(){const target=el('conceptsEl');target.replaceChildren();for(const item of [...record.concepts].reverse()){const article=document.createElement('article'),img=document.createElement('img'),label=document.createElement('p'),button=document.createElement('button');img.src=item.dataUrl;img.alt='Unapproved AI character concept';label.textContent=item.status;button.textContent='Compare with master';button.disabled=!window.root?.generateText;button.onclick=safe(()=>run('Comparing the concept to the saved master…',()=>auditConcept(item)));article.append(img,label,button);if(item.audit){const text=document.createElement('p');text.textContent=item.audit;article.append(text);}target.append(article);}}

async function boot(){
  try{
    renderer=new CharacterRenderer(el('viewportEl'));await loadRecord(newRecord(makeProfile({seed:el('seedInput').value})));
    for(const [input,out,suffix]of [['heightInput','heightValue',' cm'],['widthInput','widthValue','%'],['headInput','headValue','%']])el(input).oninput=()=>el(out).textContent=el(input).value+suffix;
    el('generateBtn').onclick=safe(()=>run('Building a new saved master…',async()=>{const p=makeProfile({seed:el('seedInput').value||String(Date.now()),species:el('speciesInput').value,base:el('baseInput').value});p.name=el('nameInput').value.trim()||'Unnamed character';await loadRecord(newRecord(p));notify('Master created. Its dimensions, materials and anatomy are stored together.');}));
    el('shuffleBtn').onclick=()=>{el('seedInput').value=String(Math.floor(Math.random()*99999999));};
    el('applyBtn').onclick=safe(()=>run('Applying appearance to the master…',async()=>{syncProfile();const p=clone(record.profile),a=p.appearance;for(const slot of SLOTS)p.assembly.parts[slot]=el(slot+'PartInput').value;a.height=Number(el('heightInput').value)/100;a.width=Number(el('widthInput').value)/100;a.headWidth=Number(el('headInput').value)/100;a.hair=el('hairInput').value;a.skin=el('skinInput').value;a.hairColor=el('hairColorInput').value;a.eyes=el('eyesInput').value;if(p.species!=='human'){p.anatomy.horns=Number(el('hornsInput').value);p.anatomy.wings=Number(el('wingsInput').value);p.anatomy.tail=el('tailInput').checked?1:0;}const next=updateRecord(record,validate(p));await loadRecord(next);notify('Appearance updated. References must be rendered again for this version.');}));
    el('saveBtn').onclick=safe(()=>run('Saving character…',async()=>{syncProfile();await storage.set(record);await savedList();notify('Character saved in this browser.');}));
    el('variantBtn').onclick=safe(()=>run('Creating an independent variant…',async()=>{await loadRecord(variant(record));notify('Variant created with a new ID. The original baseline remains saved.');}));
    el('referencesBtn').onclick=safe(()=>run('Rendering reference views…',async()=>{syncProfile();const before=visualKey(record.profile),refs=await renderer.references((i,n)=>notify(`Rendering ${i} of ${n} views from the same master…`,'busy'));if(before!==visualKey(record.profile))throw Error('The master changed during rendering.');record=addReferences(record,refs);renderReferences();notify('Sixteen aligned views rendered from the same 3D master. Review them before locking.');}));
    el('reviewedInput').onchange=controls;
    el('approveBtn').onclick=safe(()=>run('Locking baseline…',async()=>{syncProfile();record=lockRecord(record,el('reviewedInput').checked);await storage.set(record);await savedList();notify('Approved baseline locked and saved.');}));
    el('poseInput').onchange=safe(()=>{if(busy)throw Error('Wait for rendering to finish.');renderer.setPose(el('poseInput').value);});
    el('bodyViewBtn').onclick=()=>{renderer.set='body';renderer.render();el('bodyViewBtn').classList.add('selected');el('headViewBtn').classList.remove('selected');};el('headViewBtn').onclick=()=>{renderer.set='head';renderer.render();el('headViewBtn').classList.add('selected');el('bodyViewBtn').classList.remove('selected');};
    el('frontBtn').onclick=()=>{renderer.yaw=0;renderer.render();};el('backBtn').onclick=()=>{renderer.yaw=180;renderer.render();};
    el('exportBtn').onclick=safe(()=>{syncProfile();download(JSON.stringify(record), 'application/json',fileName()+'.foundry.json');notify('Character export prepared, including saved references.');});
    el('glbBtn').onclick=safe(()=>run('Exporting master geometry…',async()=>{const data=await renderer.glb();download(data,'model/gltf-binary',fileName()+'.glb');notify('Master exported. Standard GLB viewers use its materials; cel shading is provided by Character Foundry.');}));
    el('importBtn').onclick=()=>el('importInput').click();el('importInput').onchange=safe(async()=>{const file=el('importInput').files[0];if(!file)return;if(file.size>64*1024*1024)throw Error('Character files must be under 64 MB.');await run('Importing character…',async()=>{const next=importRecord(await file.text()),existing=(await storage.all()).find(r=>r.profile.id===next.profile.id);if(existing&&stable(existing)!==stable(next))throw Error('A different saved record already uses this ID. Import into a separate browser or create a variant first.');await loadRecord(next);notify('Character imported. Save it here to retain it in this browser.');});el('importInput').value='';});
    el('profileBtn').onclick=safe(()=>run('Generating a profile without changing the master…',aiProfile));el('conceptBtn').onclick=safe(()=>run('Generating an unapproved design concept…',concept));el('cancelAiBtn').onclick=()=>{aiRun?.stop?.();notify('Stopping AI generation…','busy');};el('refreshBtn').onclick=safe(savedList);el('closeImageBtn').onclick=()=>el('imageDialog').close();
    for(const id of ['nameInput','voiceInput','valuesInput','motivationInput'])el(id).onchange=safe(syncProfile);
    await savedList();controls();notify('Ready. Choose compatible sculpted parts, apply them, then render the sixteen reference views.');
    window.Foundry={version:VERSION,parts:PARTS,getRecord:()=>clone(record),renderer,load:async value=>run('Loading master…',()=>loadRecord(importRecord(value))),makeProfile,newRecord,validate,visualKey,storage};
  }catch(e){console.error(e);notify('Could not start the creator: '+e.message,'error');window.FoundryError=e.message;}
}
boot();
