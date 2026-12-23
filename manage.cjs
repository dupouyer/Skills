#!/usr/bin/env node
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const repo=__dirname,src=path.join(repo,'skills'),home=path.join(os.homedir(),'.agents','skills');
const [cmd,...args]=process.argv.slice(2);
const git=(...xs)=>execFileSync('git',['-C',repo,...xs],{encoding:'utf8'}).trim();
function available(){
 return fs.readdirSync(src,{withFileTypes:true}).filter(e=>e.isDirectory()&&fs.existsSync(path.join(src,e.name,'SKILL.md'))).map(e=>e.name)
}
function status(name,install){
 if(!available().includes(name))throw Error('Unknown Skill: '+name);
 const from=path.join(src,name),to=path.join(home,name);
 const old=fs.lstatSync(to,{throwIfNoEntry:false});
 if(old){
  if(old.isSymbolicLink()&&fs.existsSync(to)&&fs.realpathSync(to)===fs.realpathSync(from)){
   console.log('LINKED',to,'->',from);return
  }
  console.log('CONFLICT (left untouched)',to);process.exitCode=1;return
 }
 if(!install){console.log('AVAILABLE',name);return}
 fs.mkdirSync(home,{recursive:true});
 fs.symlinkSync(from,to,process.platform==='win32'?'junction':'dir');
 status(name,false)
}
function run(){
 if(cmd==='update'){
  if(args.length)throw Error('update takes no arguments');
  if(fs.realpathSync(git('rev-parse','--show-toplevel'))!==fs.realpathSync(repo))throw Error('Use a standalone clone');
  if(git('status','--porcelain')||git('branch','--show-current')!=='main')throw Error('Expected a clean checkout on main');
  if(!/^(?:https:\/\/github\.com\/|git@github\.com:)dupouyer\/skills(?:\.git)?\/?$/i.test(git('remote','get-url','origin')))throw Error('Check origin before updating');
  console.log(git('pull','--ff-only','origin','main'));
  console.log('HEAD',git('rev-parse','--short','HEAD'))
 }
 if(cmd==='install'&&!args.length)throw Error('Choose a Skill: '+available().join(', '));
 if(!['status','install','update'].includes(cmd)){console.log('node manage.cjs status | install <skill> ... | update');return}
 for(const name of args.length?args:available())status(name,cmd==='install')
}
try{run()}catch(e){console.error(e.message);process.exitCode=1}
