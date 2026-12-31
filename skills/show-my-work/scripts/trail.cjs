const fs=require('node:fs'),{join,basename}=require('node:path'),assert=require('node:assert/strict');
const header='ts\tphase\tdecision\twhy\tevidence\tresult';
function clean(value){
 const s=value.replace(/[\x00-\x1f\x7f\u2028\u2029]/g,' ').trim();
 assert(s,'Empty decision field');
 return /^[=+@-]/.test(s)?"'"+s:s
}
function trail(dir,fields){
 const folder=join(dir,'.work'),file=join(folder,'decisions.tsv');
 assert(fs.lstatSync(folder).isDirectory(),'Invalid .work directory');
 const stat=fs.lstatSync(file,{throwIfNoEntry:false});
 if(stat)assert(stat.isFile()&&stat.nlink===1,'Expected private log file');
 const text=stat?fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'):'';
 const lines=text?text.split('\n'):[];
 if(text)assert(lines.shift()===header&&lines.pop()==='','Invalid or incomplete log');
 const links=JSON.parse(fs.readFileSync(join(folder,'bindings.json'),'utf8'));
 function parse(line){
  const cells=line.split('\t');
  assert(cells.length===6&&cells.every(Boolean)&&Number.isFinite(Date.parse(cells[0])),'Invalid decision row');
  const nodes=[...cells[4].matchAll(/(?:^|\s)node:([^\s]+)/g)].map(m=>m[1]);
  for(const id of nodes)assert(Object.hasOwn(links,id),'Unknown log node '+id);
  return {cells,nodes}
 }
 const rows=lines.map(parse);
 if(fields){
  assert(fields.length===5,'log ID PHASE DECISION WHY EVIDENCE RESULT');
  const line=[new Date().toISOString(),...fields.map(clean)].join('\t');
  rows.push(parse(line));
  // Reject malformed paths before appending. A planned file need not exist yet.
  indexEvidence(dir,rows);
  fs.appendFileSync(file,(text?'':header+'\n')+line+'\n',{mode:0o600})
 }
 return rows
}

// Resolve only Work-relative evidence. Logs may also contain prose, repository
// references and remote URLs. Do not open files or traverse links to check them.
function evidencePath(token){
 const raw=token.split(/[?#]/,1)[0].replaceAll('\\','/');
 if(!/^(?:\.|nodes|board|assets|benchmarks|source|LocalAssets|\.work)\//i.test(raw)
    && !/^[^/:\s]+\.(?:html?|md|json|csv|png|jpe?g|pdf|mp4)$/i.test(raw))return null;
 const name=decodeURIComponent(raw.replace(/^\.\//,''));
 const parts=name.split('/');
 assert(parts.every(p=>p&&p!=='.'&&p!=='..'&&!/[\\:\x00-\x1f]/.test(p)&&!/[. ]$/.test(p)));
 return name
}
function present(dir,name){
 let path=dir;
 const parts=name.split('/');
 for(const [i,part] of parts.entries()){
  path=join(path,part);
  const s=fs.lstatSync(path,{throwIfNoEntry:false});
  if(!s)return false;
  assert(!s.isSymbolicLink(),'Linked evidence path: '+name);
  if(i===parts.length-1)return s.isFile();
  assert(s.isDirectory(),'Invalid evidence folder: '+name)
 }
}
function indexEvidence(dir,rows){
 const active=new Map(),history=[];
 for(const [i,{cells}] of rows.entries()){
  const where=basename(dir)+' #'+(i+1);
  const refs=new Set(),replaced=new Set();
  for(const token of cells[4].split(/\s+/)){
   const replace=token.startsWith('replaces:');
   try{
    const name=evidencePath(replace?token.slice('replaces:'.length):token);
    if(replace)assert(cells[1]==='correct'&&name);
    if(name)(replace?replaced:refs).add(name)
   }catch{throw Error(where+' Invalid evidence path: '+token)}
  }
  for(const name of replaced){
   assert(active.has(name)&&refs.size&&!refs.has(name),where+' Invalid replacement: '+name);
   history.push({name,where:active.get(name),by:i+1});
   active.delete(name)
  }
  for(const name of refs)active.set(name,where)
 }
 return {active,history}
}
function checkEvidence(dir,rows){
 const {active,history}=indexEvidence(dir,rows);
 const warnings=[],errors=[];
 for(const {name,where,by} of history){
  if(!present(dir,name))warnings.push(where+' Replaced by #'+by+': '+name)
 }
 for(const [name,where] of active){
  if(present(dir,name))continue;
  if(/(^|\/)LocalAssets\//i.test(name)&&!/\.html?$/i.test(name))
   warnings.push(where+' Missing local evidence: '+name);
  else errors.push(where+' Missing evidence: '+name)
 }
 if(errors.length)throw Error(errors.join('\n'));
 return warnings
}
trail.checkEvidence=checkEvidence;
trail.indexEvidence=indexEvidence;
module.exports=trail;
