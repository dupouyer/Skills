#!/usr/bin/env node
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),compile=require('./build.cjs');
function projectRoot(){
 if(process.env.FIELDWORK_ROOT)return path.resolve(process.env.FIELDWORK_ROOT);
 const start=process.cwd();
 for(let d=start;;d=path.dirname(d)){
  const here=path.join(d,'Works');
  if(fs.existsSync(here)&&fs.statSync(here).isDirectory())return here;
  if(fs.existsSync(path.join(d,'.git'))||d===path.dirname(d))break;
 }
 return path.join(start,'Works')
}
const root=projectRoot(),skill=path.resolve(__dirname,'..');
function outsideSkill(p){
 const target=fs.existsSync(p)?fs.realpathSync(p):path.resolve(p);
 const r=path.relative(skill,target);
 assert(path.isAbsolute(r)||r==='..'||r.startsWith('..'+path.sep),'Choose a project outside the Skill directory')
}
outsideSkill(root);
const j=path.join;
const [cmd,a,b,...rest]=process.argv.slice(2);
function safe(s){assert(s&&/^[\w-]+$/.test(s)&&s!=='index','Use a simple slug or Work ID');return s}
function put(f,s){fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s,{flag:'wx'})}
function emit(f,s){
 outsideSkill(f);assert(/\.html?$/i.test(f),'Use an HTML output filename');
 if(fs.existsSync(f)){
  assert(fs.lstatSync(f).isFile()&&fs.readFileSync(f,'utf8').includes('<!--FIELDWORK-GENERATED-->'),'Refusing to replace user file: '+f)
 }
 const tmp=f+'.'+process.pid+'.tmp';put(tmp,s);fs.renameSync(tmp,f);console.log('HTML',f)
}
function work(id){const d=j(root,safe(id));assert(fs.lstatSync(d).isDirectory());return d}
function list(){if(!fs.existsSync(root))return [];return fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isDirectory()&&fs.existsSync(j(root,e.name,'.work','manifest.json'))).map(e=>e.name).sort()}
function init(kind,slug,title){
 assert(['research','feature','bugfix','general'].includes(kind),'Unknown Work type');
 const prompt=fs.readFileSync(j(skill,'templates',kind,'requirements.md'),'utf8').trim();
 safe(slug);fs.mkdirSync(root,{recursive:true});
 const ids=list();assert(!ids.some(x=>x.endsWith('-'+slug)),'Work already exists');
 const seq=1+Math.max(0,...ids.map(id=>parseInt(id)||0));const id=String(seq).padStart(3,'0')+'-'+slug;
 const dir=j(root,id);fs.mkdirSync(dir);
 for(const sub of ['board/references','board/discussions','board/decisions','nodes','assets','tools','benchmarks'])fs.mkdirSync(j(dir,sub),{recursive:true});
 put(j(dir,'_work.yaml'),'title: '+JSON.stringify(title||slug)+'\ncategory: '+kind.toUpperCase()+'\n');
 put(j(dir,'index.md'),prompt+'\n');
 put(j(dir,'board','index.md'),'暂无公告。\n');
 put(j(dir,'board','requirements.md'),'# '+(title||slug)+'\n\n'+prompt+'\n');
 for(const name of ['AGENTS.md','GLOSSARY.md'])put(j(dir,name),fs.readFileSync(j(skill,'templates',name)));
 V.init(dir);
 console.log('INIT',id,kind)
}
const V=require('./history.cjs');
function run(){
 if(['log','timeline','preview'].includes(cmd)){
  const dir=work(a),trail=require('./trail.cjs');
  assert(fs.lstatSync(j(dir,'.work')).isDirectory(),'Invalid .work directory');
  if(cmd==='log')return V.locked(dir,()=>{
   const rows=trail(dir,[b,...rest]);console.log('LOG #'+rows.length)
  });
  if(cmd==='timeline')return trail(dir).forEach(({cells},i)=>console.log('#'+(i+1),cells.join('\t')));
  return emit(j(dir,'.work','private.html'),compile(root,a,true).html)
 }
 if(cmd==='root')return console.log(root);
 if(cmd==='init')return init(a,b,rest.join(' '));
 if(cmd==='list')return console.log(list().join('\n'));
 if(cmd==='status'){
  for(const name of a?[a]:list()){
   const s=V.load(work(name));
   console.log(name,'current:',s.man.current||'-',s.dirty?'(pending)':'(clean)');
   for(const v of s.versions)console.log(' ',v.id,v.hash.slice(0,12),'<-',Object.keys(s.links).filter(id=>s.links[id].version===v.id).sort().join(', ')||'-')
  }return
 }
 if(cmd==='snapshot'||cmd==='node'){
  const dir=work(a);
  return V.locked(dir,()=>{
   const pr=compile(root,a).projects[0];
   if(cmd==='snapshot')return V.commit(dir,null,[b,...rest].filter(Boolean).join(' '));
   const title=rest.join(' ');assert(b&&title.trim(),'work node ID PARENT|- TITLE');
   const parents=b==='-'?[]:b.split(',');
   assert(new Set(parents).size===parents.length,'Repeated parent');
   for(const parent of parents)assert(pr.nodes.some(n=>n.id===parent),'No such parent: '+parent);
   const seq=1+Math.max(0,...pr.nodes.map(n=>/^\d+$/.test(n.id)?+n.id:0));
   const id=String(seq).padStart(2,'0');
   const path=j(dir,'nodes',id);
   const text='---\nid: "'+id+'"\ntitle: '+JSON.stringify(title)+'\nparents: '+JSON.stringify(parents)+'\nstatus: 待验证\n---\n记录事实与证据。\n';
   return V.commit(dir,{id,path,text})
  })
 }

 if(cmd==='check'){compile(root,null,false,true);console.log('PASS');return}
 if(cmd==='export'){
  const dir=work(a),html=compile(root,a).html;emit(b?path.resolve(b):j(dir,'index.html'),html);return
 }
 if(cmd==='build'){
  const all=compile(root);
  const singles=all.projects.map(p=>[j(work(p.id),'index.html'),compile(root,p.id).html]);
  for(const [f,s] of singles)emit(f,s);emit(j(root,'index.html'),all.html);return
 }
 console.log('work timeline ID | log ID PHASE DECISION WHY EVIDENCE RESULT | preview ID | root | init <research|feature|bugfix|general> <slug> [title] | list | status [id] | snapshot <id> [message] | node <work-id> <parent|-> <title> | check | build | export <work-id> [output.html]');if(cmd&&cmd!=='--help'&&cmd!=='help')process.exitCode=1
}
try{run()}catch(e){console.error(e.message);process.exitCode=1}
