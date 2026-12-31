// Local, byte-exact source checkpoints. Only explicit acceptance advances the baseline.
const fs=require('node:fs'),{join,basename,dirname}=require('node:path');
const {createHash}=require('node:crypto'),{gzipSync,gunzipSync}=require('node:zlib');
const assert=require('node:assert/strict'),trail=require('./trail.cjs');
const limit=2*1024*1024;
const digest=data=>createHash('sha256').update(data).digest('hex');
const stat=p=>fs.lstatSync(p,{throwIfNoEntry:false});
const excluded=/^(?:LocalAssets|node_modules|cache|__pycache__|venv|env|build|dist|target|outputs?|logs?|temp|tmp|coverage|vendor|generated|secrets?|credentials?|private|backups?)$/i;
const source=/\.(?:md|txt|html?|css|[cm]?js|jsx|tsx?|py|ps1|sh|lua|rs|c|cpp|h|hpp|hlsl|glsl|wgsl|ush|usf|shader|vert|frag)$/i;
function allowed(name){
 return typeof name==='string'&&source.test(name)&&name!=='index.html'&&
  !/(^|[./_-])(?:credentials?|secrets?|tokens?|passwords?|private|min|bundle|generated)(?:[./_-]|$)/i.test(name)&&
  name.split('/').every(p=>p&&!p.startsWith('.')&&!/[\\:*?"<>|\x00-\x1f]|[. ]$/.test(p)&&!excluded.test(p)&&
   !/^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(p))
}
function relative(s){
 const name=s.replaceAll('\\','/').replace(/^\.\//,'');
 assert(allowed(name),'Unsupported source path');
 return name
}
function directory(path,create=false){
 if(create&&!stat(path))fs.mkdirSync(path,{mode:0o700});
 assert(stat(path)?.isDirectory(),'Missing or linked directory: '+basename(path));
 return path
}
function regular(path){
 const s=stat(path);
 assert(!s||s.isFile()&&s.nlink===1,'Expected a regular unlinked file: '+basename(path));
 return s
}
function resolve(dir,name,create=false){
 assert(allowed(name),'Invalid checkpoint path');
 let parent=dir;
 for(const part of name.split('/').slice(0,-1)){
  parent=join(parent,part);
  if(!create&&!stat(parent))break;
  directory(parent,create)
 }
 return join(dir,name)
}
function atomic(path,data,replace=false,mode=0o600){
 const tmp=path+'.'+process.pid+'.tmp';
 fs.writeFileSync(tmp,data,{flag:'wx',mode});
 try{
  if(replace){regular(path);fs.renameSync(tmp,path)}
  else{fs.copyFileSync(tmp,path,fs.constants.COPYFILE_EXCL);fs.unlinkSync(tmp)}
 }catch(error){if(stat(tmp))fs.unlinkSync(tmp);throw error}
}
function readSource(dir,name,optional=false){
 const path=resolve(dir,name),s=regular(path);
 if(!s)return null;
 if(s.size>limit){if(optional)return null;throw Error('Oversized source: '+name)}
 const bytes=fs.readFileSync(path);
 let text;
 try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{}
 if(text===undefined||text.includes('\0')||/^\s*(?:<!doctype html>\s*)?<!--FIELDWORK-GENERATED-->/i.test(text)||
    /-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|(?:api[_-]?key|password|access[_-]?token)\s*[:=]\s*["'][^"'\r\n]{8,}["']/i.test(text)){
  if(optional)return null;
  throw Error('Not eligible for a private source checkpoint: '+name)
 }
 return bytes
}
function store(dir){
 const root=join(directory(join(dir,'.work')),'checkpoints'),index=join(root,'index.json'),objects=join(root,'objects');
 let entries=[];
 if(stat(root)){
  directory(root);
  if(regular(index)){
   const data=JSON.parse(fs.readFileSync(index,'utf8'));
   assert(data.version===1&&Array.isArray(data.entries)&&digest(JSON.stringify(data.entries))===data.hash,'Invalid checkpoint index');
   entries=data.entries;
   for(const [i,e] of entries.entries()){
    assert(['s','b'].includes(e.id?.[0])&&e.id.slice(1)===String(i+1)&&Array.isArray(e.files)&&e.files.length,'Invalid checkpoint entry');
    for(const [name,key] of e.files)assert(allowed(name)&&/^[a-f0-9]{64}$/.test(key),'Invalid checkpoint file')
   }
  }else if(stat(objects))throw Error('Missing checkpoint index')
 }
 const latest=new Map();
 for(const e of entries)if(e.id[0]==='s')for(const [name,key] of e.files)latest.set(name,{id:e.id,key});
 function load(key){
  const file=join(directory(objects),key+'.gz');
  assert(regular(file),'Missing checkpoint object: '+key.slice(0,12));
  const bytes=gunzipSync(fs.readFileSync(file),{maxOutputLength:limit});
  assert(digest(bytes)===key,'Checkpoint content mismatch');
  return bytes
 }
 function save(kind,sources){
  assert(sources.size,'No eligible sources');
  const files=[...sources].map(([name,bytes])=>[name,digest(bytes)]);
  const existing=entries.findLast(e=>e.id[0]===kind&&JSON.stringify(e.files)===JSON.stringify(files));
  if(existing&&(kind==='b'||files.every(([name,key])=>latest.get(name)?.key===key))){
   for(const key of new Set(files.map(x=>x[1])))load(key);
   console.log('REUSE',existing.id,files.length,'files, 0 new objects');return existing.id
  }
  directory(root,true);
  const ignore=join(root,'.gitignore');
  if(!regular(ignore))atomic(ignore,'*\n');
  if(!regular(index))atomic(index,JSON.stringify({version:1,entries:[],hash:digest('[]')})+'\n');
  directory(objects,true);
  let count=0,total=0;
  const seen=new Set();
  for(const [name,key] of files){
   if(seen.has(key))continue;
   seen.add(key);
   const path=join(objects,key+'.gz');
   if(!regular(path)){
    const data=gzipSync(sources.get(name));
    atomic(path,data);count++;total+=data.length
   }
   load(key)
  }
  const id=kind+(entries.length+1);
  entries.push({id,at:new Date().toISOString(),files});
  atomic(index,JSON.stringify({version:1,entries,hash:digest(JSON.stringify(entries))})+'\n',true);
  console.log(kind==='s'?'ACCEPT':'BACKUP',id,files.length,'files,',count,'new objects,',total,'compressed bytes');
  return id
 }
 return {entries,latest,load,save}
}

function accept(dir,args){
 assert(args.length,'Usage: work accept ID node:ID|FILE ...');
 const names=new Set(),required=new Set(['index.md','board/requirements.md']);
 const links=JSON.parse(fs.readFileSync(join(dir,'.work','bindings.json'),'utf8'));
 function scan(folder){
  const base=directory(join(dir,folder));
  for(const ent of fs.readdirSync(base,{withFileTypes:true})){
   if(ent.name.startsWith('.')||excluded.test(ent.name))continue;
   const name=folder+'/'+ent.name;
   if(ent.isDirectory())scan(name);
   else if(ent.isFile()&&allowed(name))names.add(name)
  }
 }
 for(const arg of args){
  if(!arg.startsWith('node:')){required.add(relative(arg));continue}
  const id=arg.slice(5);
  assert(/^[\w-][\w.-]*$/.test(id)&&Object.hasOwn(links,id),'Unknown node');
  directory(join(dir,'nodes'));
  required.add('nodes/'+id+'/index.md');
  scan('nodes/'+id)
 }
 const sources=new Map();
 for(const name of [...new Set([...required,...names])].sort()){
  const bytes=readSource(dir,name,!required.has(name));
  if(bytes)sources.set(name,bytes);
  else if(required.has(name))throw Error('Missing source: '+name);
  else console.log('SKIP',name)
 }
 store(dir).save('s',sources)
}
function inspect(dir,rows,strict=false){
 const {latest,load}=store(dir),warnings=[],missing=[];
 if(!latest.size)return warnings;
 const {active,history}=trail.indexEvidence(dir,rows);
 const retired=new Set(history.map(x=>x.name));
 const checked=new Set();
 for(const [name,{id,key}] of latest){
  if(retired.has(name)&&!active.has(name))continue;
  if(!checked.has(key)){load(key);checked.add(key)}
  const file=resolve(dir,name),s=regular(file),where=basename(dir)+' '+id;
  if(!s)missing.push(where+' Missing accepted source: '+name);
  else if(s.size>limit||digest(fs.readFileSync(file))!==key)warnings.push(where+' Changed since acceptance: '+name)
 }
 if(strict&&missing.length)throw Error([...missing,...warnings].join('\n'));
 return [...missing,...warnings]
}
function validate(dir,rows=trail(dir)){
 return [...trail.checkEvidence(dir,rows),...inspect(dir,rows,true)]
}
function status(dir){
 const warnings=inspect(dir,trail(dir));
 for(const warning of warnings)console.log('WARN',warning);
 const last=store(dir).entries.findLast(e=>e.id[0]==='s');
 if(last)console.log('Latest acceptance',last.id,warnings.length?'review changes':'unchanged')
}
function list(dir){
 for(const {id,at,files} of store(dir).entries){
  const nodes=new Set(files.map(([name])=>name.match(/^nodes\/([^/]+)\//)?.[1]).filter(Boolean));
  console.log(id,at,id[0]==='s'?'accepted':'pre-restore',files.length,'files',...[...nodes].map(n=>'node:'+n))
 }
}
function restore(dir,id,args){
 const apply=args.includes('--apply'),replace=args.includes('--replace');
 assert(!replace||apply,'--replace requires --apply');
 const selected=new Set(args.filter(a=>a!=='--apply'&&a!=='--replace').map(relative));
 const db=store(dir),entry=db.entries.find(e=>e.id===id);
 assert(entry,'Unknown checkpoint');
 const plan=[],backups=new Map();
 for(const [name,key] of entry.files){
  if(selected.size&&!selected.has(name))continue;
  const content=db.load(key),current=readSource(dir,name);
  if(current&&digest(current)===key)continue;
  if(current)backups.set(name,current);
  plan.push({name,content,current});
  console.log(current?'CHANGED':'MISSING',name)
 }
 for(const name of selected)assert(entry.files.some(f=>f[0]===name),'Path not in checkpoint: '+name);
 if(!apply||!plan.length){console.log(apply?'UNCHANGED':'PREVIEW',plan.length,'files');return}
 assert(replace||!backups.size,'Existing edits. Select missing paths or review before --apply --replace');
 if(backups.size)db.save('b',backups);
 for(const {name,current,content} of plan){
  const path=resolve(dir,name,true),now=readSource(dir,name);
  assert(current?now&&current.equals(now):!now,'Concurrent change: '+name);
  atomic(path,content,!!current,regular(path)?.mode);
  assert(fs.readFileSync(path).equals(content),'Restore mismatch: '+name)
 }
 console.log('RESTORED',id,plan.length,'files')
}
module.exports={accept,validate,status,list,restore};
