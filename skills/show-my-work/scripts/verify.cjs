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
 run(['log',id,'correct','更正 #1','验证失败','node:02 report.md','未生效']);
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
 const n=f('nodes','02','index.md'),doc=fs.readFileSync(n,'utf8');
 assert(!doc.includes('brief:'));fs.writeFileSync(n,doc.replace('["01"]','["03"]'));run(['check'],/Cycle/);fs.writeFileSync(n,doc);
 fs.writeFileSync(v1,b);run(['check'],/Snapshot changed/);
 console.log('PASS: snapshots, unchanged content, historical binding, invalid parent, cycle, isolated export, snapshot integrity')
}finally{fs.rmSync(root,{recursive:true,force:true})}
