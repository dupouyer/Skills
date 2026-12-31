// Exercise the public CLI with synthetic data only.
const fs=require('node:fs'),os=require('node:os'),{join,dirname}=require('node:path');
const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const root=fs.mkdtempSync(join(os.tmpdir(),'work-accept-')),id='002-sample';
const f=(...p)=>join(root,id,...p),read=p=>fs.readFileSync(p),put=(p,s)=>fs.writeFileSync(p,s);
function run(args,error){
 const r=spawnSync(process.execPath,[join(__dirname,'work.cjs'),...args],{encoding:'utf8',env:{...process.env,FIELDWORK_ROOT:root}});
 if(error){assert.notEqual(r.status,0);assert.match(r.stderr,error);return}
 assert.equal(r.status,0,r.stderr);return r.stdout
}
try{
 put(join(root,'_work.yaml'),'workspaceRoot: true\n');
 run(['init','research','other']);
 run(['init','research','sample']);
 run(['node',id,'-','baseline']);
 const n=name=>f('nodes','01',name),cp=f('.work','checkpoints'),objects=join(cp,'objects');
 const count=()=>fs.readdirSync(objects).length;
 const accept=['accept',id,'node:01','./tools/test.py'];
 const page=n('review.html'),other=join(root,'001-other','index.html');
 const pages=[join(root,'index.html'),other,f('index.html'),f('.work','private.html')];
 const marker='SYNTHETIC_FIRST_VERSION';
 const original=Buffer.from('\uFEFF'+marker+'\r\n');
 put(page,original);put(n('same.html'),original);put(f('tools','test.py'),'print(1)\n');
 for(const dir of ['LocalAssets','.cache','node_modules','build','secrets']){
  fs.mkdirSync(n(dir));put(n(dir+'/omitted.js'),'excluded')
 }
 put(n('credentials.txt'),'excluded');put(n('binary.py'),Buffer.from([0,255]));
 put(n('compiled.html'),'<!doctype html><!--FIELDWORK-GENERATED-->irrelevant');
 put(n('large.txt'),Buffer.alloc(2*1024*1024+1,65));
 run(['log',id,'verify','review','fixed','node:01 nodes/01/review.html','passed']);
 run(['build']);run(['preview',id]);
 run(['status',id]);assert(!fs.existsSync(cp));
 assert.match(run(accept),/ACCEPT s1 6 files, 5 new objects/);
 assert.equal(count(),5);
 assert.equal(read(join(cp,'.gitignore')).toString().trim(),'*');
 const index=join(cp,'index.json'),first=read(index);
 assert.match(run(accept),/REUSE s1/);assert.deepEqual(read(index),first);
 assert.match(run(['checkpoints',id]),/s1 .*node:01/);
 const names=JSON.parse(first).entries[0].files.map(x=>x[0]);
 assert(!names.some(s=>s.includes('omitted')));assert(!first.includes(root));
 for(const unsafe of ['../escape.py','./nodes/../file.py','.work/private.html','index.html','./nodes/01/LocalAssets/omitted.js'])
  run(['accept',id,unsafe],/Unsupported source/);
 const pagesBefore=pages.map(read);
 fs.appendFileSync(join(root,'001-other','index.md'),'\nnew work');
 fs.unlinkSync(page);
 for(const args of [['check',id],['preview',id],['build'],['export',id,other]])run(args,/Missing evidence/);
 assert.deepEqual(pages.map(read),pagesBefore);
 assert.match(run(['status',id]),/Missing accepted source/);
 assert.match(run(['log',id,'start','resume','pending','node:01','check']),/Missing accepted source/);
 put(n('same.html'),'uncommitted');
 const restore=['restore',id,'s1'];
 assert.match(run(restore),/PREVIEW 2/);assert(!fs.existsSync(page));
 run([...restore,'--apply'],/Existing edits/);assert(!fs.existsSync(page));
 run([...restore,'../escape.md','--apply'],/Unsupported source/);
 run([...restore,'tools/unrelated.py','--apply'],/Path not in checkpoint/);
 assert.match(run([...restore,'nodes/01/review.html','--apply']),/RESTORED s1 1/);
 assert.deepEqual(read(page),original);
 assert.match(run(['status',id]),/Changed since acceptance/);
 assert.match(run(['check',id]),/PASS with warnings/);
 assert.match(run([...restore,'--apply','--replace']),/BACKUP b2/);
 assert.deepEqual(read(n('same.html')),original);
 assert.match(run(['status',id]),/s1 unchanged/);
 run(['restore',id,'b2','--apply','--replace']);
 assert.equal(read(n('same.html')).toString(),'uncommitted');
 run([...restore,'--apply','--replace']);
 assert.match(run(['checkpoints',id]),/b2 .*pre-restore/);
 console.log('PASS: preflight, read-only status, reuse, partial restore and recovery of local edits');
 const prior=count();
 put(page,'revision');put(n('same.html'),'revision');
 assert.match(run(accept),/1 new objects/);assert.equal(count(),prior+1);
 const portable=join(root,'portable.html');
 run(['build']);run(['preview',id]);
 // Inspect the public and private pages here.
 for(const p of pages){
  const body=read(p).toString();
  assert(!body.includes(marker)&&!body.includes(original.toString('base64')));
  assert(!body.includes('.work/checkpoints/')&&!body.includes(read(index).toString().trim()))
 }
 const tool=f('tools','test.py');
 fs.unlinkSync(tool);
 for(const args of [['build'],['preview',id],['check'],['accept',id,'node:01']])
  run(args,/Missing accepted source: tools\/test.py/);
 run([...restore,'tools/test.py','--apply']);
 const payload=join(objects,JSON.parse(first).entries[0].files.find(([name])=>name.endsWith('review.html'))[1]+'.gz');
 const good=read(payload);
 put(payload,require('node:zlib').gzipSync('corrupt'));
 run([...restore,'--apply','--replace'],/Checkpoint content mismatch/);
 assert.equal(read(page).toString(),'revision');
 put(payload,good);
 fs.linkSync(tool,f('tools','alias.py'));
 run([...restore,'--apply','--replace'],/unlinked file/);
 fs.unlinkSync(f('tools','alias.py'));
 const guest=join(root,'other-source');
 fs.mkdirSync(guest);
 fs.renameSync(f('tools'),f('moved'));
 fs.symlinkSync(guest,f('tools'),process.platform==='win32'?'junction':'dir');
 run([...restore,'--apply','--replace'],/linked directory/);
 assert.deepEqual(fs.readdirSync(guest),[]);
 fs.unlinkSync(f('tools'));fs.renameSync(f('moved'),f('tools'));
 const temp=n('LocalAssets');
 fs.unlinkSync(n('LocalAssets/omitted.js'));fs.rmdirSync(temp);
 run(['export',id,portable]);
 assert(!read(portable).includes(original.toString('base64')));
 const validIndex=read(index);
 put(index,validIndex.toString().replace('review.html','escape.html'));
 run(['build'],/Invalid checkpoint index/);
 put(index,validIndex);
 console.log('PASS: source allowlist, changed-only compression, output isolation, integrity and path boundaries')
}finally{
 const real=fs.realpathSync(root);
 assert.equal(dirname(real),fs.realpathSync(os.tmpdir()));
 fs.rmSync(real,{recursive:true,force:true})
}
