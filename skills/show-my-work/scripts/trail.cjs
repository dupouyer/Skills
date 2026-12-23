const fs=require('node:fs'),{join}=require('node:path'),assert=require('node:assert/strict');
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
  fs.appendFileSync(file,(text?'':header+'\n')+line+'\n',{mode:0o600})
 }
 return rows
}
module.exports=trail;
