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
 run(['init','bugfix','check'],/already exists/);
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
 const n=f('nodes','02','index.md'),doc=fs.readFileSync(n,'utf8');
 assert(!doc.includes('brief:'));fs.writeFileSync(n,doc.replace('["01"]','["03"]'));run(['check'],/Cycle/);fs.writeFileSync(n,doc);
 fs.writeFileSync(v1,b);run(['check'],/Snapshot changed/);
 console.log('PASS: snapshots, unchanged content, historical binding, invalid parent, cycle, isolated export, snapshot integrity')
}finally{fs.rmSync(root,{recursive:true,force:true})}
