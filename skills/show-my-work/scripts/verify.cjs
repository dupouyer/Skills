const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'fieldwork-'));
const id='001-check',dir=path.join(root,id),f=(...args)=>path.join(dir,...args);
function run(args,error){
 const r=cp.spawnSync(process.execPath,[path.join(__dirname,'work.cjs'),...args],{env:{...process.env,FIELDWORK_ROOT:root},encoding:'utf8'});
 if(error){assert.notEqual(r.status,0);assert.match(r.stderr,error);return}
 assert.equal(r.status,0,r.stderr);console.log(r.stdout.trim());return r.stdout
}
const load=n=>JSON.parse(fs.readFileSync(f('.work',n+'.json'),'utf8'));
const versions=()=>load('manifest').versions;
try{
 fs.writeFileSync(path.join(root,'_work.yaml'),'workspaceRoot: true\n');
 run(['build']);run(['check']);
 fs.mkdirSync(path.join(root,'001-partial'));
 run(['check'],/Incomplete Work/);
 fs.rmdirSync(path.join(root,'001-partial'));
 run(['init','bugfix','check','切换目标']);
 const guides=['AGENTS.md','GLOSSARY.md'];
 for(const name of guides){
  assert.equal(fs.readFileSync(f(name),'utf8'),fs.readFileSync(path.join(__dirname,'..','templates',name),'utf8'));
  fs.appendFileSync(f(name),'本地约定\n');
 }
 run(['init','bugfix','check'],/already exists/);
 run(['status',id]);
 for(const name of guides){
  assert(fs.readFileSync(f(name),'utf8').endsWith('本地约定\n'));
  fs.unlinkSync(f(name)); // Simulate a legacy Work in the temporary fixture.
 }
 run(['status',id]);run(['check',id]);
 for(const name of guides)assert(!fs.existsSync(f(name)));
 run(['build']);assert.equal(versions().length,0);
 const req=f('board','requirements.md');
 const a='# 封路\n\n清除旧路线。\n',b=a+'\n## 改选目标\n\n同侧仍然可达。\n';
 fs.writeFileSync(req,a);
 run(['node',id,'-','封路']);
 fs.writeFileSync(req,b);
 run(['node',id,'99','invalid'],/No such parent/);
 run(['build']);assert.equal(versions().length,1);
 assert(fs.readFileSync(f('index.html'),'utf8').includes('同侧仍然可达'));
 run(['node',id,'01','改选目标']);
 fs.writeFileSync(req,'\uFEFF'+b.replace(/\n/g,'\r\n'));
 run(['node',id,'02','重复试验']);
 assert.deepEqual(load('bindings'),{'01':{version:'v1'},'02':{version:'v2'},'03':{version:'v2'}});
 run(['snapshot',id]);assert.equal(versions().length,2);
 const v1=f('.work','history','v1.md');
 assert.equal(fs.readFileSync(v1,'utf8'),a);
 assert.equal(fs.readFileSync(f('.work','history','v2.md'),'utf8'),b);
 fs.writeFileSync(req,b+'下一项\n');run(['snapshot',id,'确认']);assert.equal(versions().length,3);
 run(['node',id,'02,03','汇合']);assert.equal(load('bindings')['04'].version,'v3');
 run(['init','feature','other','独立工作测试']);run(['build']);
 run(['export',id,path.join(root,'only.html')]);
 const out=fs.readFileSync(path.join(root,'only.html'),'utf8');assert(!out.includes('独立工作测试'));
 assert.equal(out,fs.readFileSync(f('index.html'),'utf8'));
 // A Work created before logging has no trail. Reading it must not migrate it.
 const log=f('.work','decisions.tsv'),privatePage=f('.work','private.html');
 const tree=()=>fs.readdirSync(dir,{recursive:true}).map(x=>[x,fs.statSync(f(x)).mtimeMs]);
 const before=tree();assert.equal(run(['timeline',id]),'');assert.deepEqual(tree(),before);
 assert(!fs.existsSync(log));
 run(['log',id,'feedback','PRIVATE_MARK',' =a\tb\nc','note','收到']);
 const first=fs.readFileSync(log,'utf8');
 assert(first.includes("'=a b c"));assert.equal(first.trim().split('\n')[1].split('\t').length,6);
 run(['log',id,'verify','x','y','node:99','z'],/Unknown log node/);
 assert.equal(fs.readFileSync(log,'utf8'),first);
 const saved=tree();assert.match(run(['timeline',id]),/#1 .*PRIVATE_MARK/);assert.deepEqual(tree(),saved);
 run(['log',id,'start','继续检查','上次仅收到','session-b','待验证']);
 run(['log',id,'correct','更正 #1','验证失败','node:02 index.md','未生效']);
 assert(fs.readFileSync(log,'utf8').startsWith(first));
 assert.match(run(['timeline',id]),/#3 .*更正 #1/);
 run(['check']);run(['preview',id]);run(['build']);run(['export',id,path.join(root,'only.html')]);
 const page=fs.readFileSync(privatePage,'utf8');
 assert(page.includes('PRIVATE_MARK')&&!page.includes('独立工作测试'));
 assert(page.includes('"nodes":["02"]'));
 for(const file of [f('index.html'),path.join(root,'index.html'),path.join(root,'only.html')]){
  assert(!fs.readFileSync(file,'utf8').includes('PRIVATE_MARK'))
 }
 assert.equal(fs.readFileSync(path.join(root,'only.html'),'utf8'),out);
 console.log('PASS: legacy read-only, append, resume, correction, node links, private preview and export');
 // A verified page may disappear after delivery. Old rows must stay readable.
 const evidenceLog=fs.readFileSync(log,'utf8');
 const pagePath=f('nodes','02','demo.html');
 fs.writeFileSync(pagePath,'<!doctype html>');
 run(['log',id,'verify','proof','old','node:02 nodes/02/demo.html#view nodes/02/index.md','ok']);
 run(['check',id]);
 fs.unlinkSync(pagePath);
 const missing=tree();
 run(['check',id],/001-check #4.*Missing evidence.*nodes\/02\/demo\.html/);
 run(['check'],/Missing evidence/);
 assert.deepEqual(tree(),missing);
 assert.match(run(['timeline',id]),/#4 .*demo\.html/);
 run(['log',id,'correct','move','renamed','replaces:nodes/02/demo.html nodes/02/new.html','see new page']);
 run(['check',id],/#5.*Missing evidence.*new\.html/);
 fs.writeFileSync(f('nodes','02','new.html'),'page');
 assert.match(run(['check',id]),/WARN.*#4.*Replaced.*demo\.html/);
 run(['log',id,'verify','proof','reuse','nodes/02/demo.html','check again']);
 run(['check',id],/#6.*Missing evidence.*demo\.html/);
 fs.writeFileSync(pagePath,'page');
 fs.writeFileSync(f('sheet A#.csv'),'value');
 run(['log',id,'verify','local','offline','./sheet%20A%23.csv LocalAssets/photo.png https://invalid.example/free node:01','local']);
 assert.match(run(['check',id]),/WARN.*#7.*LocalAssets.*photo\.png/);
 const valid=fs.readFileSync(log,'utf8');
 for(const bad of ['nodes/../outside.md','./%2e%2e/outside.md','./C:/x','./broken%xy']){
  run(['log',id,'verify','bad','outside',bad,'unsafe path'],/Invalid evidence path/);
 }
 run(['log',id,'correct','bad','typo','replaces:./wrong.html index.md','unknown'],/Invalid replacement/);
 assert.equal(fs.readFileSync(log,'utf8'),valid);
 run(['log',id,'verify','entry','must open','LocalAssets/demo.html','page']);
 run(['check',id],/#8.*Missing evidence.*demo\.html/);
 assert(fs.readFileSync(log,'utf8').startsWith(evidenceLog));
 // Restore this temporary fixture for the independent export tests below.
 fs.writeFileSync(log,evidenceLog);
 console.log('PASS: missing evidence, append-only correction, local media, path boundaries');
 // Local media must stay outside generated pages, including aggregate and private views.
 fs.writeFileSync(f('index.md'),'当前成果\n\n[历史归档](../../archive/example/)\n[演示](nodes/02/demo.html#view?a=1&b=2) [查看记录](nodes/02/index.md) [无效](nodes/02/missing.html)\n');
 run(['build']);run(['export',id,path.join(root,'only.html')]);
 assert(fs.readFileSync(f('index.html'),'utf8').includes('"browse":true'));
 assert(fs.readFileSync(path.join(root,'only.html'),'utf8').includes('"browse":false'));
 const pair=f('nodes','01','LocalAssets','compare-测试');
 fs.mkdirSync(pair,{recursive:true});fs.mkdirSync(f('LocalAssets'));
 const bytes=Buffer.from('TEST_ORIGINAL_MEDIA_BYTES');
 for(const name of ['a #.png','b.png'])fs.writeFileSync(path.join(pair,name),bytes);
 fs.writeFileSync(f('LocalAssets','video-demo.mp4'),bytes);
 run(['check',id]);run(['build']);run(['preview',id]);
 const url='nodes/01/LocalAssets/compare-%E6%B5%8B%E8%AF%95/a%20%23.png';
 for(const [file,prefix] of [[f('index.html'),''],[path.join(root,'index.html'),id+'/'],[privatePage,'../']]){
  const body=fs.readFileSync(file,'utf8');
  assert(body.includes('"'+prefix+url+'"')&&body.includes('"kind":"compare"'));
  assert(body.includes('"'+prefix+'LocalAssets/video-demo.mp4"'));
  assert(!body.includes(bytes.toString('base64')));
  // Render the generated Board with the real viewer, including node links.
  const screen={},noop=()=>{};
  const DATA=JSON.parse(body.match(/<script>const DATA=([\s\S]*?);<\/script>/)[1]);
  const viewer=fs.readFileSync(path.join(__dirname,'../assets/viewer/app.js'),'utf8');
  require('node:vm').runInNewContext(viewer,{
   DATA,location:{hash:'#'+id+'/board/',pathname:file},
   window:{addEventListener:noop,scrollTo:noop},
   document:{getElementById:key=>key==='screen'?screen:{},querySelector:()=>({}),currentScript:{},addEventListener:noop}
  });
  assert(screen.innerHTML.includes('href="'+prefix+'nodes/02/demo.html#view?a=1&amp;b=2"'));
  assert(screen.innerHTML.includes('data-node="02">查看记录'));
  assert(!screen.innerHTML.includes('href="'+prefix+'nodes/02/missing.html"'));
 }
 run(['export',id,path.join(root,'only.html')],/LocalAssets present/);
 run(['export',id,path.join(root,'only.html'),'--include-local'],/outside Works/);
 const dest=path.join(os.tmpdir(),path.basename(root)+'-portable.html');
 try{
  run(['export',id,dest,'--include-local']);
  const page=fs.readFileSync(dest,'utf8');
  assert(page.includes(bytes.toString('base64'))&&!page.includes('PRIVATE_MARK'));
 }finally{fs.rmSync(dest,{force:true})}
 console.log('PASS: linked local media, relative paths, explicit portable export');
 const n=f('nodes','02','index.md'),doc=fs.readFileSync(n,'utf8');
 assert(!doc.includes('brief:'));fs.writeFileSync(n,doc.replace('["01"]','["03"]'));run(['check'],/Cycle/);fs.writeFileSync(n,doc);
 fs.writeFileSync(v1,b);run(['check'],/Snapshot changed/);
 console.log('PASS: snapshots, unchanged content, historical binding, invalid parent, cycle, isolated export, snapshot integrity')
}finally{fs.rmSync(root,{recursive:true,force:true})}
require('./verify-checkpoints.cjs');
