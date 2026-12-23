function planVersion(previous,markdown,count){
 const clean=s=>s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const changed=previous==null||clean(previous)!==clean(markdown);
 return {id:'v'+(count+Number(changed)),changed}
}

// Persistent history. Everything under .work travels with the Work.
const fs=require('node:fs'),{join}=require('node:path'),assert=require('node:assert/strict');
const normalize=s=>s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
const hash=s=>require('node:crypto').createHash('sha256').update(normalize(s)).digest('hex');
const read=f=>normalize(fs.readFileSync(f,'utf8'));
const data=obj=>JSON.stringify(obj,null,2)+'\n';
const file=(d,n)=>join(d,'.work',n);
function atomic(f,str){
 const t=f+'.'+process.pid+'.tmp';
 fs.writeFileSync(t,str,{flag:'wx'});fs.renameSync(t,f)
}
function init(d){
 fs.mkdirSync(file(d,'history'),{recursive:true});
 atomic(file(d,'manifest.json'),data({current:null,versions:[]}));
 atomic(file(d,'bindings.json'),data({}))
}
function load(d){
 const man=JSON.parse(read(file(d,'manifest.json'))),links=JSON.parse(read(file(d,'bindings.json')));
 const req=join(d,'board','requirements.md'),md=read(req);assert(md.trim(),'Empty requirements.md');
 const versions=man.versions.map((v,i)=>{
  assert.equal(v.id,'v'+(i+1),'Invalid version sequence');
  const path=file(d,'history/'+v.id+'.md'),body=read(path);
  assert(hash(body)===v.hash,'Snapshot changed: '+v.id);
  return {...v,path,body}
 });
 assert.equal(man.current,versions.at(-1)?.id||null,'Invalid current version');
 const dirty=planVersion(versions.at(-1)?.body,md,versions.length).changed;
 return {man,links,req,md,versions,dirty}
}
function locked(d,task){
 const lock=file(d,'write.lock');
 const fd=fs.openSync(lock,'wx');
 try{return task()}finally{fs.closeSync(fd);fs.unlinkSync(lock)}
}
function commit(d,node,message){
 const {man,links,md,dirty}=load(d);
 const id=dirty?'v'+(man.versions.length+1):man.current;
 const mf=file(d,'manifest.json'),bf=file(d,'bindings.json');
 const savedM=data(man),savedB=data(links);
 let snapshot,registered=false,recorded=false,created=false;
 if(node)assert(!Object.hasOwn(links,node.id)&&!fs.existsSync(node.path),'Node already exists');
 try{
  if(dirty){
   const path=file(d,'history/'+id+'.md');
   fs.writeFileSync(path,md,{flag:'wx'});snapshot=path;
   man.versions.push({id,hash:hash(md),source:node?'node':'snapshot',change:message||'',...(node?{node:node.id}:{})});
   man.current=id;atomic(mf,data(man));recorded=true
  }
  if(node){
   fs.mkdirSync(node.path);created=true;
   fs.writeFileSync(join(node.path,'index.md'),node.text,{flag:'wx'});
   links[node.id]={version:id};
   atomic(bf,data(links));registered=true
  }
 }catch(e){
  if(registered)atomic(bf,savedB);
  if(created){const f=join(node.path,'index.md');if(fs.existsSync(f))fs.unlinkSync(f);fs.rmdirSync(node.path)}
  if(recorded)atomic(mf,savedM);
  if(snapshot)fs.unlinkSync(snapshot);
  throw e
 }
 console.log(dirty?'SNAPSHOT':'REUSE',id,hash(md).slice(0,12));
 if(node)console.log('BOUND',node.id,'->',id);
 return id
}
module.exports={init,load,locked,commit}
