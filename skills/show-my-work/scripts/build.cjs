// Compiler for the work CLI
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert');
const crypto = require('node:crypto');
module.exports=function compile(workdir,only,privateView=false,validateLog=false,mode="browse"){
const root=fs.realpathSync(workdir);
const join=path.join, ext=f=>path.extname(f).slice(1).toLowerCase();
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
const rel=f=>path.relative(root,f).split(path.sep).join('/');
function inside(f){
 const p=rel(fs.realpathSync(f));
 assert(!p.startsWith('../')&&p!=='..'&&!path.isAbsolute(p),'Outside workspace: '+f);
 return f;
}
const exists=f=>fs.existsSync(f)&&!fs.lstatSync(f).isSymbolicLink();
const ls=d=>fs.readdirSync(inside(d),{withFileTypes:true}).filter(e=>!e.isSymbolicLink()&&!/^[._]/.test(e.name)).sort((a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true}));
// Small YAML subset: scalar values, nested mappings, inline lists.
function parse(text,file) {
 const out=Object.create(null), stack=[[-1,out]];
 for(const line of text.split('\n')){
  if(!line.trim()||line.trim().startsWith('#'))continue;
  const m=line.match(/^( *)([\w-]+):\s*(.*)$/);
  assert(m,'Invalid key in '+file+': '+line);
  const level=m[1].length,key=m[2],s=m[3].trim();
  while(stack.at(-1)[0]>=level)stack.pop();
  const parent=stack.at(-1)[1];
  assert(!Object.hasOwn(parent,key)&&!['__proto__','prototype','constructor'].includes(key),'Bad key '+key+' in '+file);
  if(!s){parent[key]=Object.create(null);stack.push([level,parent[key]])}
  else if(s.startsWith('"')||/^(true|false)$/.test(s))parent[key]=JSON.parse(s);
  else if(s.startsWith('[')){
   try{parent[key]=JSON.parse(s)}catch{assert(s.endsWith(']'));parent[key]=s.slice(1,-1).split(',').map(x=>x.trim()).filter(Boolean)}
   assert(Array.isArray(parent[key]));parent[key]=parent[key].map(String)
  }else parent[key]=s.replace(/^'(.*)'$/,'$1');
 }
 return out;
}
function config(d){const f=join(d,'_work.yaml');return exists(f)?parse(read(inside(f)),f):{}}
function merge(base,override){
 const r={...base};
 for(const [k,v] of Object.entries(override))
  r[k]=v&&typeof v==='object'&&!Array.isArray(v)?merge(r[k]||{},v):v;
 return r
}
const types={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',svg:'image/svg+xml',webp:'image/webp',gif:'image/gif',avif:'image/avif',mp4:'video/mp4',webm:'video/webm',html:'text/html',csv:'text/csv',json:'application/json',md:'text/markdown',pdf:'application/pdf'};
const blobs={},cache=new Map();
function asset(f){
 inside(f);
 if(cache.has(f))return cache.get(f);
 const x=ext(f),type=types[x]||'application/octet-stream';
 // Never read the bytes of local originals during check, snapshot or build.
 if(rel(f).split('/').some(part=>part.toLowerCase()==='localassets')&&mode!=='portable'){
  assert(mode!=='export','LocalAssets present: review files, then export outside Works with --include-local');
  const base=only?join(root,only,privateView?'.work':''):root;
  const key='local-'+crypto.createHash('sha256').update(rel(f)).digest('hex').slice(0,24);
  blobs[key]=path.relative(base,f).split(path.sep).map(encodeURIComponent).join('/');
  return {key,path:rel(f),name:path.basename(f),x,type,local:true};
 }
 let bytes=fs.readFileSync(f);
 if(x==='svg'){
  // Make relative raster references portable. Never run project JS at build time.
  bytes=Buffer.from(read(f).replace(/(<image\b[^>]*?\bhref=")([^"]+)"/g,(all,p,url)=>{
   if(url.startsWith('data:'))return all;
   const src=inside(path.resolve(path.dirname(f),url));
   assert(/^(png|jpg|jpeg|webp|gif)$/.test(ext(src)),url);
   const image=asset(src);assert(!image.local,'Place SVG alongside its LocalAssets images: '+f);
   return p+blobs[image.key]+'"'
  }));
 }
 const key=crypto.createHash('sha256').update(type).update(bytes).digest('hex').slice(0,24);
 blobs[key]='data:'+type+';base64,'+bytes.toString('base64');
 const a={key,path:rel(f),name:path.basename(f),x,type};cache.set(f,a);return a
}
function raw(d){return ls(d).flatMap(e=>e.isDirectory()?raw(join(d,e.name)):e.isFile()?[asset(join(d,e.name))]:[])}
const registry=[
 ['compare',/^compare-/i,'image'],['gallery',/^gallery-/i,'image'],
 ['preview',/^preview-/i,'image'],['video',/^video-/i,'video'],
 ['chart',/^chart-/i,'csv'],['data',/^data-/i,'json csv txt'],
 ['report',/^report-/i,'md txt'],['code',/^code-/i,'*']
];
function scan(d){
 const files=[],views=[];let cover;
 if(exists(join(d,'_work.yaml')))files.push(asset(join(d,'_work.yaml')));
 // LocalAssets uses the same view names as its parent.
 const items=ls(d).flatMap(item=>{
  const file=join(d,item.name);
  if(item.isDirectory()&&item.name.toLowerCase()==='localassets')
   return ls(file).map(child=>[child,join(file,child.name)]);
  return [[item,file]];
 });
 for(const [item,f] of items){
  const name=item.name;
  if(item.isDirectory()){
   if(path.dirname(f)===d&&['research','nodes','board','node_modules'].includes(name))continue;
   const list=raw(f);files.push(...list);
   if(/^(compare|gallery)-/i.test(name)){
    if(exists(join(f,'_work.yaml')))files.push(asset(join(f,'_work.yaml')));
    const imgs=list.filter(a=>a.type.startsWith('image/'));
    if(imgs.length)views.push({kind:name.toLowerCase().startsWith('compare-')&&imgs.length>1?'compare':'gallery',title:name.slice(name.indexOf('-')+1),items:imgs,path:rel(f),config:config(f)})
   }
   continue
  }
  if(!item.isFile()||(name==='index.html'&&path.dirname(f)===d))continue;
  let a=asset(f);files.push(a);
  if(/^cover\./i.test(name)&&a.type.startsWith('image/')){cover=a;continue}
  const rule=registry.find(([,r])=>r.test(name));
  if(!rule)continue;
  const [kind,,fmt]=rule;
  if(a.local&&!/^(image|video)\//.test(a.type)&&a.x!=='html')continue;
  let renderer=a.x==='html'?'html':a.type.startsWith('image/')?'image':a.type.startsWith('video/')?'video':fmt==='*'||fmt.split(' ').includes(a.x)?kind:null;
  if(renderer)views.push({kind:renderer,title:name.slice(name.indexOf('-')+1,-a.x.length-1),items:[a],path:a.path})
 }
 return {cover,files,views}
}
function documentAt(d){
 const file=join(d,'index.md');
 if(!exists(file))return {meta:{},body:''};
 const s=read(inside(file)),m=s.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
 assert(!s.startsWith('---\n')||m,'Invalid frontmatter: '+file);
 return {meta:m?parse(m[1],file):{},body:s.slice(m?.[0].length||0).trim()}
}
function readDoc(f){
 const s=read(inside(f)),m=s.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
 return {...(m?parse(m[1],f):{}),body:s.slice(m?.[0].length||0).trim(),file:asset(f)}
}
function board(d){
 const dir=join(d,'board'),main=readDoc(join(dir,'index.md'));
 function docs(folder){
  const path=join(dir,folder);if(!exists(path))return [];
  return ls(path).filter(e=>e.isFile()&&e.name.endsWith('.md')).map(e=>readDoc(join(path,e.name)))
 }
 const state=require('./history.cjs').load(d);
 const rows=state.versions.slice();
 if(state.dirty)rows.push({id:'draft',body:state.md,path:state.req,change:'尚未创建节点或保存快照。'});
 const versions=rows.map(v=>{
  const {id,body,change,source,node}=v;
  const heading=body.match(/^\s*#\s+([^\n]+)/);
  const title=heading?.[1].trim()||'需求文档';
  let summary=heading?body.slice(heading[0].length).trim():body.trim();
  // Ordinary lists work everywhere. A final acceptance list is optionally collapsible.
  const rules={},m=summary.match(/(?:^|\n)##\s+(?:验收标准|验收条件|验收细则)\s*\n((?:\s*[-*] [^\n]+\n?)+)$/);
  if(m){
   const items=m[1].split('\n').map(s=>s.trim()).filter(Boolean);
   items.forEach((s,i)=>rules['R'+(i+1)]=s.slice(2).trim());
   summary=summary.slice(0,m.index).trim()
  }
  const file=asset(v.path);
  return {id,body,title,summary,rules,change,source,node,file:id===state.man.current&&!state.dirty?asset(state.req):file}
 });
 const current=versions.at(-1).id;
 const has=id=>versions.some(v=>v.id===id);
 const discussions=docs('discussions'),decisions=docs('decisions');
 for(const x of [...discussions,...decisions])assert(has(x.brief),'Unknown record version '+x.file.path);
 const r=join(dir,'references');
 return {...main,origin:state.man.origin,current,versions,discussions,decisions,bindings:state.links,refs:exists(r)?raw(r):[]}
}
const defaults=config(root),projects=[],warnings=[];
for(const entry of ls(root).filter(e=>e.isDirectory())){
 if(only&&entry.name!==only)continue;
 const d=join(root,entry.name),research=join(d,'nodes');
 if(!exists(research)||!exists(join(d,'.work','manifest.json'))){
  assert(!only&&!(defaults.workspaceRoot&&/^\d+-/.test(entry.name)),'Incomplete Work: '+entry.name);
  continue;
 }
 const trail=require('./trail.cjs'),rows=(privateView||validateLog)?trail(d):[];
 if(validateLog)warnings.push(...require('./checkpoints.cjs').validate(d,rows));
 const doc=documentAt(d),conf=merge(merge(defaults,config(d)),doc.meta);
 const project={id:entry.name,title:entry.name,...conf,body:doc.body,...scan(d),nodes:[]};
 project.id=entry.name;project.board=board(d);
 for(const e of ls(research).filter(e=>e.isDirectory())){
  const dir=join(research,e.name);
  if(!exists(join(dir,'index.md')))continue;
  const {meta,body}=documentAt(dir);
  const n={status:'记录',parents:[],references:[],...merge(merge({view:conf.view,compare:conf.compare,graph:conf.graph},config(dir)),meta),body,path:rel(dir),...scan(dir)};
  assert(typeof n.id==='string'&&/^[\w.-]+$/.test(n.id)&&!['.','..'].includes(n.id)&&typeof n.title==='string'&&n.title.trim()&&Array.isArray(n.parents)&&Array.isArray(n.references),'Expected id, title and optional lists: '+dir);
  assert(new Set(n.parents).size===n.parents.length,'Repeated parent '+n.id);
  const bindings=project.board.bindings;
  assert(Object.hasOwn(bindings,n.id),'Unregistered node '+n.id+'. Use work node to create a node.');
  n.brief=bindings[n.id].version;n.criteria=bindings[n.id].criteria||[];
  assert(n.brief!=='draft','Invalid node binding');
  project.nodes.push(n)
 }
 const nodes=new Map(project.nodes.map(n=>[n.id,n]));
 assert(nodes.size===project.nodes.length,'Missing nodes or duplicate ID in '+entry.name);
 for(const id of Object.keys(project.board.bindings))assert(nodes.has(id),'Binding without node: '+id);
 delete project.board.bindings;
 const visiting=new Set(),done=new Set();
 function verify(id){
  if(done.has(id))return;
  assert(nodes.has(id),'Unknown parent '+id);assert(!visiting.has(id),'Cycle at '+id);
  visiting.add(id);nodes.get(id).parents.forEach(verify);visiting.delete(id);done.add(id)
 }
 for(const n of project.nodes){
  verify(n.id);
  const ver=project.board.versions.find(x=>x.id===n.brief);
  assert(ver,'Missing or unknown brief in '+n.path);
  assert(Array.isArray(n.criteria||[]),'Expected criteria list: '+n.id);
  for(const c of n.criteria||[])assert(Object.hasOwn(ver.rules,c),'Unknown criterion '+c+' in '+n.id);
  for(const v of n.references)assert(nodes.has(v),'Unknown reference '+v);
  if(n.view?.open)assert([...n.views,...project.views].some(v=>v.title===n.view.open),'Missing view '+n.view.open+' in '+n.path);
 }
 if(project.start)assert(nodes.has(project.start),'Unknown start '+project.start);
 for(const note of [...project.board.discussions,...project.board.decisions])for(const id of note.nodes||[])assert(nodes.has(id),'Bad Board link '+id);
 delete project.timeline;
 if(privateView&&only)project.timeline=rows;
 projects.push(project);
 console.log(entry.name,nodes.size,'nodes',project.nodes.reduce((s,n)=>s+n.views.length,0)+project.views.length,'views')
}
assert(projects.length||(!only&&defaults.workspaceRoot),'No projects under '+root);
const browse=mode==='browse'&&!!defaults.workspaceRoot&&projects.some(p=>/^\[[^\]]+\]\([^)]+\)/m.test(p.body));
const html=read(join(__dirname,'../assets/viewer/shell.html'))
 .replace('/*STYLE*/',()=>read(join(__dirname,'../assets/viewer/style.css')))
 .replace('/*APP*/',()=>read(join(__dirname,'../assets/viewer/app.js')))
 .replace('/*DATA*/',()=>JSON.stringify({defaults,projects,blobs,single:!!only,browse}).replace(/</g,'\\u003c'));
return {html,projects,warnings};
}
