(()=>{
'use strict';
function planVersion(previous,markdown,count){
 const clean=s=>s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const changed=previous==null||clean(previous)!==clean(markdown);
 return {id:'v'+(count+Number(changed)),changed}
}


const $=id=>document.getElementById(id),P=DATA.projects,esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const paths={home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',search:'M18 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M16 15l6 6',arrow:'M5 12h14M13 6l6 6-6 6',open:'M6 18 18 6M7 6h11v11',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',expand:'M3 10V3h7m4 0h7v7M3 14v7h7m4 0h7v-7',left:'M3 4h18v16H3z M9 4v16',right:'M3 4h18v16H3z M15 4v16',tree:'M6 3v12a4 4 0 1 0 4 4M6 13q12 0 12-7M18 6a2 2 0 1 0-.1 0',file:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h5',cross:'M5 5l14 14M5 19 19 5',swap:'M3 8h17l-4-4M21 16H4l4 4',next:'M12 5v14M5 12h14',info:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 11v6M12 7v.8'};
const ico=k=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const btn=(title,k,action,cl='')=>`<button title="${esc(title)}" aria-label="${esc(title)}" class="btn ${cl}" data-act="${action}">${k?ico(k):''}${cl.includes('icononly')?'':'<span>'+esc(title)+'</span>'}</button>`;
const tag=n=>`<span class="pill ${n.draft?'draft':/保留|结论|采用/.test(n.status)?'good':/舍弃|反例|否决/.test(n.status)?'bad':''}">${esc(n.status)}</span>`;
const source=a=>DATA.blobs[a.key];
const text=a=>new TextDecoder().decode(Uint8Array.from(atob(source(a).split(',')[1]),c=>c.charCodeAt(0)));
const down=(a,label='下载')=>`<a class="btn" href="${source(a)}" download="${esc(a.name)}">${ico('down')}${esc(label)}</a>`;
const select=(id,items,value,label)=>`<select aria-label="${esc(label)}" id="${id}">${items.map((s,i)=>`<option value="${i}" ${+value===i?'selected':''}>${esc(s)}</option>`).join('')}</select>`;
const seg=(name,opts,active)=>`<div class="seg">${Object.entries(opts).map(([k,v])=>`<button data-${name}="${k}" class="${active===k?'on':''}">${v}</button>`).join('')}</div>`;
const clip=(i,m)=>Math.min(m-1,Math.max(0,parseInt(i)||0)),lookup=(pr,id)=>pr.nodes.find(n=>n.id===id);
const counts=P.map(p=>p.nodes.length),slot='show-my-work:'+location.pathname+':'+P.map(p=>p.id).join('|');
const appSource=document.currentScript.textContent,styles=document.querySelector('style').textContent;
function exportWork(){
 const pr={...p,timeline:undefined,nodes:p.nodes.slice(0,counts[pi])},blobs={},raw=JSON.stringify(pr);
 for(const [key,data] of Object.entries(DATA.blobs))if(raw.includes('"key":"'+key+'"'))blobs[key]=data;
 if(Object.keys(blobs).some(key=>key.startsWith('local-')))return notify('含本机素材。核对文件后用 work export ID 路径 --include-local 导出。');
 const contents=JSON.stringify({defaults:DATA.defaults,projects:[pr],blobs,single:true}).replace(/</g,'\\u003c');
 const html='<!doctype html><!--FIELDWORK-GENERATED--><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fieldwork · 工作空间</title><style>'+styles+'</style></head><body><header id="top"></header><main id="screen"></main><dialog id="dialog"></dialog><div role="status" id="toast"></div><script>const DATA='+contents+';<\/script><script>'+appSource+'<\/script></body></html>';
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));a.download=pr.id+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 notify('已导出 '+pr.id+'，仅含构建时的记录和素材。')
}
let draftList=[];try{draftList=JSON.parse(localStorage.getItem(slot)||'[]')}catch{}
function adopt(d){
 let pr=P.find(p=>p.id===d.project),parent=pr&&lookup(pr,d.parents[0]);
 if(!parent||lookup(pr,d.id)||!pr.board.versions.some(v=>v.id===d.brief))return;
 pr.nodes.push({...d,files:[],views:parent.views,cover:parent.cover,view:parent.view,compare:parent.compare,graph:parent.graph})
}
draftList.forEach(adopt);
let p,n,pi,views=[],tab='preview',view,indexes={},chosen={},gmode='near',depth=1,focus=false,left=true,right=true,saveTimer,filter='all';
function notify(s){$('toast').textContent=s;clearTimeout(saveTimer);saveTimer=setTimeout(()=>$('toast').textContent='',3500)}
function top(){
 $('top').innerHTML=`<button class="logo" data-act="home"><svg viewBox="0 0 30 30" fill="none"><path d="M2 9L15 2 28 9 15 16Z" fill="#c3f28c"/><path d="M2 15l13 7 13-7M2 21l13 7 13-7" stroke="#c3f28c" stroke-width="2.4"/></svg>Fieldwork</button><div class="crumb">/　<button data-act="home">${esc(DATA.defaults.workspace||'工作空间')}</button>${p?'<span class="sep2">/</span><strong>'+esc(p.title)+'</strong>':''}</div><div class="grow"></div>${p?.timeline?'<button class="btn" data-act="timeline">决策时间线 · 私密</button>':''}${n?'<button class="btn boardBtn" data-brief="'+cur()+'">需求文档</button>':''}${p&&!DATA.single?btn('全部 Work','home','home'):''}<button class="btn" data-act="search" title="搜索节点 /">${ico('search')}<span>搜索节点</span><kbd>/</kbd></button>${btn('目录约定','info','guide')}`
}

let selectedBrief,compareTo,criteriaFilter='',pinned={},lastNodes={},boardMode=false;
function ver(id){return p.board.versions.find(v=>v.id===id)}
function cur(){return p.board.current}
function miniNode(x){
 return `<button data-node="${esc(x.id)}" class="jump row"><span class="id">${esc(x.id)}</span><span class="grow cut">${esc(x.title)}</span>${tag(x)}${ico('arrow')}</button>`
}
function imagePanel(){
 const arr=p.board.refs.filter(a=>a.type.startsWith('image/'));
 const other=p.board.refs.filter(a=>!a.type.startsWith('image/'));
 const pick=arr[pinned[p.id]??0];
 return `<div class="spread"><h3>固定参考</h3><span class="mono muted">${arr.length}</span></div>
 ${pick?`<div class="ref"><button data-image="${pick.key}" title="放大参考"><img src="${source(pick)}" alt="${esc(pick.name)}"></button></div>
 <div class="row wrap">${arr.map((a,i)=>`<button class="refbtn ${pick===a?'picked':''}" data-pin="${i}">${esc(a.name.replace(/\.\w+$/,''))}</button>`).join('')}</div>`:'<div class="hint">在 board/references/ 添加参考图。</div>'}
 ${other.map(a=>down(a,a.name)).join('')}`
}
function diff(from,to){
 const a=from.body.split('\n').filter(s=>s.trim()), b=to.body.split('\n').filter(s=>s.trim());
 function delta(a,b,cl,sign){
  const counts=new Map();
  b.forEach(s=>counts.set(s,(counts.get(s)||0)+1));
  return a.map(s=>{if(counts.get(s)){counts.set(s,counts.get(s)-1);return ''}
   return '<div class="'+cl+'">'+sign+' '+esc(s)+'</div>'}).join('')
 }
 return '<div class="change">'+(delta(a,b,'removed','−')+delta(b,a,'added','+')||'<p>正文行相同，仅有顺序或空行变化。</p>')+'</div>'
}
function versionName(id){return id==='draft'?'未归档':id}
function historyPanel(){
 const v=ver(selectedBrief);
 const versions=p.board.versions;
 const rows=versions.slice().reverse().map(t=>{
  const links=p.nodes.filter(x=>!x.draft&&x.brief===t.id);
  const desc=t.source==='node'?'创建节点 '+t.node+' 时自动保存':t.change||'手动保存快照';
  return `<section class="revision"><div class="spread"><b>${versionName(t.id)}　${esc(t.title)}</b>${t===v?'<small>正在阅读</small>':'<button class="inline" data-brief="'+t.id+'">读这一版 ↗</button>'}</div><p>${esc(desc)}</p>
  <div class="row wrap">${links.map(x=>`<button class="pinLink" data-node="${esc(x.id)}">${esc(x.id)} · ${esc(x.title)} ↗</button>`).join('')}</div></section>`
 }).join('');
 popup('版本历史',`<div class="row wrap histTools">${versions.length>1?btn('比较正文','swap','compareBrief'):''}${btn('试改需求','file','trial')}${btn('查看 Markdown','','rawText')}</div>${rows}`)
}
function rawText(){
 const v=ver(selectedBrief);
 popup('Markdown · '+versionName(v.id),'<pre style="white-space:pre-wrap">'+esc(v.body)+'</pre><div class="row">'+btn('返回历史','','historyPanel')+down(v.file,'下载')+'</div>')
}
function trial(){
 const saved=p.board.versions.filter(t=>t.id!=='draft');
 let count=saved.length,prev=saved.at(-1)?.body;
 let seq=Math.max(0,...p.nodes.map(x=>/^\d+$/.test(x.id)?Number(x.id):0));
 popup('试改需求',`<p class="muted">在副本里改一句话，创建节点。再创建一次，观察版本是否变化。关闭后试验记录会清空。</p>
 <label>board/requirements.md<textarea spellcheck="false" id="trialText" style="height:230px;font-size:14px;line-height:1.65">${esc(ver(cur()).body)}</textarea></label>
 <div class="row"><input class="grow" id="trialName" aria-label="节点标题" placeholder="节点标题（可选）"><button class="btn main" id="trialAdd">创建节点</button></div>
 <div id="trialState" role="status"></div><div id="trialLog"></div>`);
 const input=$('trialText'),status=$('trialState');
 const update=()=>{const plan=planVersion(prev,input.value,count);$('trialAdd').disabled=!input.value.trim();status.textContent=$('trialAdd').disabled?'请填写需求。':plan.changed?'正文有改动，下个节点会保存 '+plan.id:'正文未变，下个节点复用 '+plan.id};
 input.oninput=update;update();
 $('trialAdd').onclick=()=>{
  const md=input.value;if(!md.trim())return;
  const plan=planVersion(prev,md,count);
  const id=String(++seq).padStart(2,'0'),title=$('trialName').value.trim()||'新节点';
  const log=document.createElement('details');log.className='sample';
  log.innerHTML='<summary>'+esc(id+' · '+title)+'　→　'+(plan.changed?'新建 ':'复用 ')+plan.id+'</summary><pre style="white-space:pre-wrap">'+esc(md)+'</pre>';
  $('trialLog').prepend(log);if(plan.changed)count++;prev=md;$('trialName').value='';update()
 }
}

function briefCard(){
 const v=ver(n.brief),old=n.brief!==cur();
 return `<div class="binding ${old?'prior':''}"><div class="spread"><b>节点依据 ${v.id}</b><button class="inline" data-brief="${v.id}">查看原文 ↗</button></div><p>${esc(v.title)}</p>${(n.criteria||[]).map(k=>`<small class="criterion"><b>${esc(k)}</b> ${esc(v.rules[k])}</small>`).join('')}
 ${old?`<button class="inline" data-brief="${cur()}" data-from="${v.id}">对照当前 ${cur()} 的变更 ↗</button>`:'<small>与当前需求版本一致</small>'}</div>`
}
function board(i,id,from,track=true){
 pi=+i;p=P[pi];n=null;views=[];focus=false;boardMode=true;
 selectedBrief=ver(id)?.id||cur();const versions=p.board.versions,idx=versions.findIndex(v=>v.id===selectedBrief);
 compareTo=ver(from)?.id||versions[idx-1]?.id||null;criteriaFilter='';
 if(track)location.hash=p.id+'/board/'+selectedBrief;
 top();document.title=p.title+" · Board · "+selectedBrief;paintBoard();window.scrollTo(0,0);if(from)compareBrief()
}
function documentBody(v){
 const inline=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>');
 let first=true;
 const body=v.summary.split(/\n\s*\n/).map(block=>{
  const figures=block.split('\n').map(line=>line.trim().match(/^!\[([^\]]*)\]\((?:\.\/)?references\/([^)]+)\)$/));
  if(figures.every(Boolean))return '<div class="illustrations">'+figures.map(([,label,file])=>{
   const a=p.board.refs.find(a=>a.name===file&&a.type.startsWith('image/'));
   return a?'<figure><button data-image="'+a.key+'" aria-label="放大图片"><img src="'+source(a)+'" alt="'+esc(label)+'"></button><figcaption>'+esc(label)+'</figcaption></figure>':'<p>'+esc(label)+'</p>'
  }).join('')+'</div>';
  if(block.split('\n').every(l=>/^[-*] /.test(l)))return '<ul>'+block.split('\n').map(l=>'<li>'+inline(l.slice(2))+'</li>').join('')+'</ul>';
  return block.split('\n').map(line=>{
   if(/^#{1,4} /.test(line))return '<h2>'+inline(line.replace(/^#+ /,''))+'</h2>';
   if(!line.trim())return '';
   const cls=first?' class="lead"':'';first=false;
   return '<p'+cls+'>'+inline(line)+'</p>'
  }).join('')
 }).join('');
 return body||'<p>正文待补充。</p>'
}
function compareBrief(){
 const v=ver(selectedBrief),versions=p.board.versions.filter(t=>t!==v);
 const prev=ver(compareTo)||versions[0];if(!prev)return;
 popup('比较正文 · 新增与删除的行','<div class="row revision"><select id="fromVer" aria-label="参照版本">'+versions.map(t=>'<option '+(t===prev?'selected':'')+'>'+t.id+'</option>').join('')+'</select> → '+v.id+'</div>'+diff(prev,v));
 $('fromVer').onchange=e=>{compareTo=e.target.value;compareBrief()}
}
function evidence(){
 const v=ver(selectedBrief),linked=p.nodes.filter(x=>x.brief===v.id),matches=linked.filter(x=>!criteriaFilter||x.criteria?.includes(criteriaFilter));
 popup('关联节点 · '+v.id,(criteriaFilter?'<p>'+esc(v.rules[criteriaFilter])+'</p><button class="inline" data-rule="">查看本版全部节点</button>':'<p class="muted">这些节点采用了这版需求，验证结果请查看各节点记录。</p>')+
 '<div class="links">'+(matches.map(miniNode).join('')||'<p>尚无关联节点。</p>')+'</div>')
}
function timeline(){
 const items=p.timeline.map(({cells:[ts,phase,decision,why,evidence,result],nodes},i)=>
  '<section class="log"><small>#'+(i+1)+' · '+esc(ts)+' · '+esc(phase)+'</small><h3>'+esc(decision)+'</h3><p>依据　'+esc(why)+'</p><p>结果　'+esc(result)+'</p><p>证据　'+esc(evidence)+'</p>'+
  nodes.map(id=>'<button class="inline" data-node="'+esc(id)+'">'+esc(id+' · '+lookup(p,id).title)+' ↗</button>').join(' ')+'</section>');
 popup('决策时间线 · 仅供本地复核','<div class="records" style="overflow-wrap:anywhere">'+(items.join('')||'尚无记录')+'</div>')
}
function records(){
 const B=p.board;
 const section=(title,arr)=>arr.length?'<h3>'+title+'</h3>'+arr.map(r=>'<div class="log"><button class="pill" data-brief="'+r.brief+'">'+r.brief+'</button> <b>'+esc(r.title)+'</b><p>'+esc(r.body)+'</p><div class="row wrap">'+(r.nodes||[]).map(id=>'<button class="inline" data-node="'+esc(id)+'">'+esc(lookup(p,id).title)+' ↗</button>').join('')+'</div></div>').join(''):'';
 popup('工作记录','<div class="records"><h3>当前公告</h3><p>'+esc(B.body)+'</p>'+section('讨论',B.discussions)+section('结论',B.decisions)+'<hr>'+imagePanel()+'</div>')
}
function workLinks(){
 if(!DATA.browse||!DATA.defaults.workspaceRoot)return '';
 const links=p.body.split('\n').filter(row=>/^\[[^\]]+\]\([^)]+\)/.test(row)).map(row=>linkText(row,true));
 return links.length?'<nav class="row wrap" aria-label="Work">'+links.join(' · ')+'</nav>':''
}
function paintBoard(){
 const B=p.board,v=ver(selectedBrief),latest=v.id===cur(),entries=Object.entries(v.rules);
 const linked=p.nodes.filter(x=>x.brief===v.id);
 // A new snapshot may have no nodes. Keep older work reachable without rebinding it.
 const pool=latest&&!linked.length?p.nodes:linked;
 const choose=[lastNodes[p.id],p.start].find(id=>pool.some(x=>x.id===id))||pool[0]?.id;
 const back=lastNodes[p.id]===choose;
 $('screen').innerHTML=`<div class="reader">
 <div class="paper"><div class="spread wrap docTools"><div class="row"><strong>需求文档</strong><span>·</span>
 ${latest?'<span>当前 '+versionName(v.id)+'</span>':'<span class="oldVersion">历史 '+versionName(v.id)+'</span><button class="inline" data-brief="'+cur()+'">返回当前版</button>'}
 </div><div class="row"><button class="quiet" data-act="historyPanel">版本历史</button>
 ${choose?`<button class="btn main" data-node="${esc(choose)}">${!linked.length?'浏览已有节点':back?'回到节点':'进入工作区'} ${ico('arrow')}</button>`:''}</div></div>
 <article aria-label="需求文档">
 <h1>${esc(v.headline||v.title)}</h1>
 ${documentBody(v)}
 </article>
 ${latest?workLinks():''}
 ${entries.length?`<details class="tests"><summary>验收细则</summary>
 ${entries.map(([k,s])=>`<div class="spec"><span>${esc(s)}</span>${linked.some(x=>x.criteria?.includes(k))?'<button class="quiet" data-rule="'+k+'">相关节点 ↗</button>':''}</div>`).join('')}</details>`:''}
 <footer class="docFoot"><div class="spread wrap"><div class="row wrap"><button class="quiet" data-rule="">关联节点</button><button class="quiet" data-act="records">公告与讨论</button></div>
 <div class="row wrap">${down(v.file,'需求原文')}${DATA.single?'':btn('导出此 Work','down','exportWork')}</div></div>
 <small>${esc(B.origin||p.title)}</small></footer>
 </div></div>`
}


function home(){if(DATA.single)return board(0);boardMode=false;
 p=n=null;focus=false;top();document.title='Fieldwork · 工作空间';
 $('screen').innerHTML=`<div class="home"><div class="spread"><div><div class="overline">Work index</div><h1>${esc(DATA.defaults.workspace||'工作空间')}</h1></div><div class="stats"><div><strong>${P.length}</strong> Work</div><div><strong>${counts.reduce((a,b)=>a+b,0)}</strong> 工作节点</div><div><strong>${P.reduce((s,x)=>s+x.nodes.filter(y=>y.draft).length,0)}</strong> 草稿</div></div></div>
 <div class="cards">${P.length?'':'<p>尚无 Work。用 work init 创建第一项工作，再运行 work build。</p>'}${P.map((x,i)=>{
 const a=x.cover||x.nodes.find(y=>y.cover)?.cover;
 return `<button class="project" data-project="${i}"><div class="cover">${a?'<img alt="" src="'+source(a)+'">':''}<div class="chip">${esc(x.category||x.id)}　 /　${x.nodes.length} 节点　/　需求文档</div></div><div class="pcopy"><div class="spread"><h2>${esc(x.title)}</h2><div class="enter" style="background:${accent(x)}">${ico('open')}</div></div><p>${esc(x.body.split('\n')[0]||x.nodes[0]?.title||"")}</p></div></button>`}).join('')}</div>
 <div class="spread wrap"><h3>节点索引</h3>${seg('filter',{all:'全部',kept:'保留与结论',draft:'草稿'},filter)}</div><div id="results" class="index"></div>
 <div class="homefoot spread"><small>由工作目录生成 · 离线浏览</small>${btn('查看目录约定','file','guide','plain')}</div></div>`;results()
}
function accent(pr){return /^#[a-f0-9]{6}$/i.test(pr.accent)?pr.accent:'#bdf285'}
function rows(query,search=false){
 return P.map((pr,i)=>pr.nodes.filter(x=>(search||filter==='all'||(filter==='kept'?/保留|结论|采用/.test(x.status):x.draft))&&[x.id,x.title,x.body,pr.title,x.status,x.next].join(' ').toLowerCase().includes(query.toLowerCase())).map(x=>`<button class="result" data-go="${i}/${esc(x.id)}"><span class="id">${esc(x.id)}</span><div class="cut"><small>${esc(pr.title)} · ${esc(x.brief)}</small><br><strong>${esc(x.title)}</strong></div>${search?'':'<div class="cut muted">'+esc(x.body.split('\n')[0])+'</div>'}${tag(x)}${search?'':ico('arrow')}</button>`).join('')).join('')||'<p class="pad muted">暂无匹配节点。</p>'
}
function results(){$('results').innerHTML=rows('')}
function go(i,id,track=true){
 const pr=P[i];if(!pr)return;if(!pr.nodes.length)return board(i);if(boardMode)right=true;boardMode=false;
 const node=lookup(pr,id||pr.start)||pr.nodes[0];if(p!==pr){focus=false;left=true;right=true;gmode='near'}
 pi=+i;p=pr;n=node;
 if(track)location.hash=p.id+'/node/'+n.id;lastNodes[p.id]=n.id;
 depth=Math.max(1,Math.min(5,+n.graph?.depth||1));
 views=[...n.views,...p.views];
 const snaps=p.nodes.filter(x=>!x.draft).flatMap(x=>{
  const pics=x.views.filter(v=>v.kind==='image').map(v=>v.items[0]);
  if(!pics.length&&x.cover)pics.push(x.cover);
  return pics.map(a=>({...a,caption:x.id+' · '+x.title+(pics.length>1?' / '+a.name:'')}))
 });
 if(snaps.length>1)views.push({title:'跨节点快照',kind:'compare',path:p.id+'/nodes/*/preview-*',items:snaps,config:{left:0,right:Math.max(1,snaps.findIndex(a=>a.caption.startsWith(n.id+' · '))),note:'按节点汇集的独立快照。比较前请核对记录中的场景和输入条件。'}});
 indexes={};for(const [i,v] of views.entries()){const k=group(v);if(indexes[k]==null||v.title===n.view?.open)indexes[k]=i}
 let initial=views.find(v=>v.title===n.view?.open)||views.find(v=>v.kind!=='compare'||!v.path.includes('/*/'));tab=initial?group(initial):'report';chosen={};
 if(n.draft&&n.session){const s=n.session;const idx=views.findIndex(v=>v.path===s.path);if(idx>=0){tab=group(views[idx]);indexes[tab]=idx;chosen[idx]={...s.settings}}}
 top();document.title=n.title+' · '+p.title;drawShell();window.scrollTo(0,0)
}
function group(v){return ({compare:'compare',chart:'chart',code:'files',data:'files',report:'report'})[v.kind]||'preview'}
function drawShell(){
 $('screen').innerHTML=`<div id="workspace" style="--accent:${accent(p)}"><aside class="left"><div class="overline">Work / Board</div>
 ${P.map((x,i)=>`<button data-project="${i}" class="pj ${i===pi?'current':''}"><i style="background:${accent(x)}" class="dot"></i><span class="cut grow">${esc(x.title)}</span><small>${x.nodes.length}</small></button>`).join('')}
 <hr><div class="overline">Nodes / ${p.nodes.length}</div>${p.nodes.map(x=>`<button class="nodeitem ${x===n?'active':''}" data-node="${esc(x.id)}" title="${esc(x.title)}"><span class="id">${esc(x.id)}</span><span class="cut">${esc(x.title)}</span><small>${x.brief}</small></button>`).join('')}
 <div class="grow"></div><div class="note">${linkText(p.body.split('\n\n').slice(1).join(' '),true)}</div></aside>
 <div class="center"><div class="spread"><div class="grow"><h2 class="cut"><span class="id">${esc(n.id)}</span>${esc(n.title)}</h2></div><div class="tools">${btn('切换目录','left','left','icononly narrowhide')}${btn('切换记录','right','right','icononly narrowhide')}${btn('专注模式','expand','focus','icononly')}${btn('继续','next','new','main')}</div></div>
 <section class="panel"><nav class="tabs" id="tabs"></nav><div id="body"></div></section><section class="dag" id="dag"></section></div>
 <aside class="right" id="info"></aside></div>`;
 layout();render();notes();
 const current=document.querySelector('.nodeitem.active');if(current&&innerWidth<=970)current.parentElement.scrollLeft=current.offsetLeft-100;
}
function layout(){
 $('workspace').className='workspace'+(focus||!left?' hideleft':'')+(focus||!right?' hideright':'')+(focus?' focus':'');
 if(!focus)graph()
}
function linkText(row,workOnly=false){
 return esc(row).replace(/\[([^\]]+)\]\(([^)]+)\)/g,(raw,title,href)=>{
  // Local navigation is relative to the Work, including from aggregate and private pages.
  const base=DATA.single?(p.timeline?'../':''):encodeURIComponent(p.id)+'/';
  const local=DATA.browse&&DATA.defaults.workspaceRoot;
  const open=(path,suffix='')=>'<a class="inline" target="_blank" rel="noopener noreferrer" href="'+esc(base+path)+suffix+'">'+title+' ↗</a>';
  if(local&&/^\.\.\/\.\.\/[\w-]+\/[\w-]+\/$/.test(href))return open(href);
  // href was HTML-escaped with the row. Match only known files and keep the escaped suffix.
  const suffix=href.match(/(?:\?|(?<!&)#).*$/)?.[0]||'';
  const relative=href.slice(0,href.length-suffix.length).replace(/^\.\//,'').replace(/\/$/,'');
  const paths=(workOnly?[p.id]:[n.path,p.id]).map(k=>esc(k)+'/'+relative);
  const i=views.findIndex(v=>paths.includes(esc(v.path)));
  if(i>=0)return '<button class="inline" data-reveal="'+i+'">'+title+' ↗</button>';
  const owner=p.nodes.find(x=>x.path&&paths.some(path=>path.startsWith(esc(x.path)+'/')));
  const a=owner?.files?.find(x=>paths.includes(esc(x.path)))||p.files.find(x=>paths.includes(esc(x.path)));
  if(owner&&a?.path===owner.path+'/index.md')return '<button class="inline" data-node="'+esc(owner.id)+'">'+title+' ↗</button>';
  if(local&&a&&a.x==='html')return open(a.path.split('/').slice(1).map(encodeURIComponent).join('/'),suffix);
  return a?'<a class="inline" download="'+esc(a.name)+'" href="'+source(a)+'">'+title+' ↓</a>':raw
 })
}
function markdown(body){return String(body).split(/\n{2,}/).map(part=>part.split('\n').map(row=>/^#{1,4} /.test(row)?'<h4>'+esc(row.replace(/^#+ /,''))+'</h4>':'<p>'+linkText(row).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>')+'</p>').join('')).join('')}
function notes(){
 const relation=(items,label)=>items.length?`<hr><small>${label}</small><div class="row wrap">${items.map(x=>`<button class="rel" data-node="${esc(x.id)}">${esc(x.id)} · ${esc(x.title)}</button>`).join('')}</div>`:'';
 $('info').innerHTML=`<div class="spread"><h3>${n.draft?'续接草稿':'节点记录'}</h3>${tag(n)}</div>${briefCard()}${markdown(n.body)}
 ${n.next?'<div class="next"><b>下一步</b>'+esc(n.next)+'</div>':''}
 ${btn('从这里继续','tree','new','main')}<div class="row wrap">${btn('导出 Markdown','down','save','plain')}${btn('交接文本','file','context','plain')}</div>
 <hr>${imagePanel()}${relation(n.parents.map(id=>lookup(p,id)),'上游节点')}${relation(p.nodes.filter(x=>x.parents.includes(n.id)),'下游节点')}${relation((n.references||[]).map(k=>lookup(p,k)).filter(Boolean),'交叉引用')}
 <hr><small>来源</small><div class="mono muted">${esc(n.path||'浏览器草稿')}</div>${n.commit?'<details><summary>原研究提交</summary><div class="mono">'+esc(n.commit)+'</div></details>':''}
 <details><summary>项目说明</summary>${markdown(p.body)}</details>`
}
function graph(){
 let set=new Set([n.id]);
 if(gmode==='all')set=new Set(p.nodes.map(x=>x.id));
 else for(let k=0;k<(gmode==='near'?depth:p.nodes.length);k++){
  const before=new Set(set);
  for(let x of p.nodes){
   if(before.has(x.id))x.parents.forEach(y=>set.add(y));
   if(gmode==='near'&&x.parents.some(y=>before.has(y)))set.add(x.id)
  }
  if(set.size===before.size)break
 }
 $('dag').innerHTML=`<div class="spread bar"><div class="row"><h3>节点路径</h3><small>${set.size} / ${p.nodes.length}</small></div><div class="row">${gmode==='near'?'<select id="depth" aria-label="关系深度" style="padding:4px;font-size:12px">'+[1,2,3,4,5].map(x=>'<option value="'+x+'" '+(x===depth?'selected':'')+'>'+x+' 层</option>').join('')+'</select>':''}${seg('graph',{near:'局部',path:'来路',all:'全局'},gmode)}</div></div><div class="graphscroll" id="sc"><div id="graph" class="graph"></div></div><footer class="hint">从左到右 · 点击切换节点　/　仅显示演进关系，交叉引用见记录</footer>`;
 if($('depth'))$('depth').onchange=e=>{depth=+e.target.value;graph()};
 const levels=new Map(),cols=[],xy=new Map();
 function rank(x){if(!levels.has(x.id))levels.set(x.id,Math.max(0,...x.parents.filter(id=>set.has(id)).map(id=>rank(lookup(p,id))+1)));return levels.get(x.id)}
 for(const x of p.nodes.filter(x=>set.has(x.id)))(cols[rank(x)]??=[]).push(x);
 let dx=Math.min(215,Math.max(159,$('sc').clientWidth/cols.length)),w=dx*cols.length,h=24+Math.max(...cols.map(c=>c.length))*61,buttons='',lines='';
 cols.forEach((c,i)=>c.forEach((x,j)=>{let a=dx*(i+.5),b=h/2+(j-(c.length-1)/2)*61;xy.set(x.id,[a,b]);
 buttons+=`<button class="${x===n?'selected':''} ${x.draft?'local':''}" style="left:${a-61}px;top:${b-24}px" data-node="${esc(x.id)}" title="${esc(x.title)}"><small>${esc(x.id)}　${x.brief}　${esc(x.status)}</small><div class="cut">${esc(x.title)}</div></button>`}));
 for(const x of p.nodes.filter(x=>set.has(x.id)))for(const pr of x.parents.filter(id=>set.has(id))){
 let [a,b]=xy.get(pr),[u,v]=xy.get(x.id);a+=61;u-=61;const m=(a+u)/2,hi=x===n||pr===n.id,stroke=hi?'#3d8b72':'#a9b8b5',y=b>h/2?h-5:5;
 let d=u-a>dx?`M${a} ${b}h9 V${y} H${u-10} V${v} H${u}`:`M${a} ${b}C${m} ${b} ${m} ${v} ${u} ${v}`;
 lines+=`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${hi?2:1.3}"/><path d="M${u} ${v}l-6 -4v8Z" fill="${stroke}"/>`
 }
 $('graph').style.cssText=`width:${w}px;height:${h}px`;$('graph').innerHTML=`<svg width="${w}" height="${h}">${lines}</svg>${buttons}`;
 $('sc').scrollLeft=xy.get(n.id)[0]-$('sc').clientWidth/2;$('sc').scrollTop=xy.get(n.id)[1]-$('sc').clientHeight/2
}
function render(){
 const tabs={preview:'预览',compare:'对比',chart:'测量',report:'报告',files:'文件'};
 const all=Object.keys(tabs).filter(k=>indexes[k]!=null||['files','report'].includes(k));
 if(!all.includes(tab))tab=all[0];
 $('tabs').innerHTML=all.map(k=>`<button data-tab="${k}" class="${tab===k?'on':''}">${tabs[k]}</button>`).join('');
 const box=$('body');box.scrollTop=0;
 if(tab==='files'){
  const list=(title,files)=>!files.length?'':`<h4>${title} · ${files.length}</h4>${files.map(a=>`<div class="file">${ico('file')}<div class="grow"><div>${esc(a.name)}</div><span class="mono muted">${esc(a.path)}</span></div>${!a.local&&['yaml','json','js','txt','md','csv','ts','py','hlsl','glsl','cjs','html','css'].includes(a.x)?'<button class="btn" data-source="'+a.key+'">查看</button>':''}${down(a)}</div>`).join('')}`;
  box.innerHTML='<div class="pad">'+(views.length?'<h3>文件如何变成视图</h3>'+views.filter(v=>!['files','report'].includes(group(v))).map(v=>'<button class="file" style="width:100%" data-reveal="'+views.indexOf(v)+'"><span class="grow mono">'+esc(v.path)+'</span><span class="pill">'+esc(v.kind)+'</span>'+ico('arrow')+'</button>').join(''):'')+list('节点文件',n.files)+list('项目共享',p.files)+'</div>';return
 }
 if(tab==='report'){
  box.innerHTML=`<div class="md"><div class="overline">${esc(p.title)} / ${esc(n.id)}</div><h2>${esc(n.title)}</h2>${markdown(n.body)}${views.filter(v=>v.kind==='report').map(v=>markdown(text(v.items[0]))).join('')}<hr>${markdown(p.body)}${btn('导出 Markdown','down','save')}</div>`;return
 }
 const idx=indexes[tab],v=view=views[idx],a=v.items[0],items=views.map((x,i)=>({...x,i})).filter(x=>group(x)===tab);
 box.innerHTML=`<div class="controls"><select class="picker" id="pick" aria-label="切换成果">${items.map(x=>`<option value="${x.i}" ${x.i===idx?'selected':''}>${esc(x.title)}</option>`).join('')}</select><div class="grow"></div><span id="mode"></span><small class="mono narrowhide">${v.items.length>1?v.items.length+' FILES':a.x.toUpperCase()}</small></div><div id="stage"></div><div class="spread bottom"><div class="mono muted grow">${esc(v.path)}</div>${v.items.length===1?down(a,'原文件'):btn('全部文件','file','files')}</div>`;
 $('pick').onchange=e=>{indexes[tab]=+e.target.value;render()};
 let st=$('stage'),conf={...n.compare,...v.config};
 let state=chosen[idx]??={l:+conf.left||0,r:conf.right==null?1:+conf.right,mode:conf.default||'swipe',split:50,zoom:Math.min(4,Math.max(1,+conf.zoom||1))};
 if(v.kind==='html'){
   st.innerHTML='<iframe title="交互实验" sandbox="allow-scripts"></iframe>';
   const frame=st.firstChild,restoring=state.snapshot;
   frame.onload=()=>{if(restoring)frame.contentWindow.postMessage({type:'fieldwork:restore',value:restoring},'*')};
   if(a.local){frame.src=source(a);return}
   frame.srcdoc=`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; form-action 'none'; base-uri 'none'">`+text(a).replace(/<!doctype html>/i,"");return
 }
 if(v.kind==='chart'){chart(st,a,state);return}
 if(v.kind==='compare'){compare(st,v,state);return}
 if(v.kind==='video'){st.innerHTML=`<video controls playsinline src="${source(a)}"></video>`;return}
 if(v.kind==='gallery'){st.innerHTML=`<div class="gallery pad">${v.items.map(x=>`<button data-image="${x.key}"><img src="${source(x)}" alt="">${esc(x.name)}</button>`).join('')}</div>`;return}
 st.innerHTML=`<div class="visual"><img class="solo" alt="${esc(v.title)}" src="${source(a)}"></div>`
}
window.addEventListener('message',e=>{
 const frame=document.querySelector('#stage iframe');
 if(!frame||frame.contentWindow!==e.source||e.data?.type!=='fieldwork:state')return;
 const s=chosen[indexes[tab]];
 if(!s)return;
 try{
  const json=JSON.stringify(e.data.value);
  if(json.length<=24000){s.snapshot=JSON.parse(json);s.summary=String(e.data.summary||'自定义视图').slice(0,240)}
  if(e.data.height)frame.style.height=Math.min(970,Math.max(240,+e.data.height+2))+'px'
 }catch{}
});
function compare(st,v,s){
 const imgs=v.items, labels=imgs.map(x=>x.caption||x.name.replace(/^\d+-/,'').replace(/\.\w+$/,''));
 s.l=clip(s.l,imgs.length);s.r=clip(s.r,imgs.length);
 if(!['swipe','side','blend'].includes(s.mode))s.mode='swipe';
 $('mode').innerHTML=seg('cmp',{swipe:'分屏',side:'并排',blend:'叠加'},s.mode);
 st.innerHTML=`<div class="visual comparison ${s.mode}" id="compare">
 <div class="frame" id="f1"><img alt="左图" src="${source(imgs[s.l])}" draggable="false"></div>
 <div class="frame" id="f2"><img alt="右图" src="${source(imgs[s.r])}" draggable="false"></div>
 <div class="tagL">${esc(labels[s.l])}</div><div class="tagR">${esc(labels[s.r])}</div>${s.mode==='swipe'?'<div class="divider" id="divider"></div>':''}</div>
 <div class="controls">${select('a',labels,s.l,'左图')}${btn('交换','swap','swap','icononly')}${select('b',labels,s.r,'右图')}
 ${seg('zoom',{'1':'1×','2':'2×','4':'4×'},String(s.zoom))}</div>
 ${s.mode!=='side'?`<div class="row subnote"><small>${s.mode==='blend'?'右图透明度':'分屏位置'}</small><input aria-label="对比进度" type="range" class="grow" id="range" value="${s.split}"><small id="pct"></small></div>`:''}
 <div class="hint subnote">${s.l===s.r?'两侧是同一文件。':esc(v.config?.note||'选择两个文件进行视觉对照。')} ${s.zoom>1?'移动指针查看局部。':''}</div>`;
 const canvas=$('compare');
 function draw(){
  if(s.mode==='swipe'){$('f2').style.clipPath='inset(0 0 0 '+s.split+'%)';$('divider').style.left=s.split+'%'}
  if(s.mode==='blend')$('f2').style.opacity=s.split/100;
  if($('range')){$('range').value=s.split;$('pct').textContent=s.split+'%'}
  for(const im of canvas.querySelectorAll('img')){im.style.transform='scale('+s.zoom+')';im.style.transformOrigin=(s.x??50)+'% '+(s.y??50)+'%'}
 }
 $('a').onchange=e=>{s.l=+e.target.value;render()};$('b').onchange=e=>{s.r=+e.target.value;render()};
 if($('range'))$('range').oninput=e=>{s.split=+e.target.value;draw()};
 function move(e){
  const r=canvas.getBoundingClientRect(),x=Math.max(0,Math.min(100,Math.round(100*(e.clientX-r.left)/r.width)));
  if(canvas.hasPointerCapture(e.pointerId)&&s.mode==='swipe')s.split=x;
  else if(s.zoom>1){s.x=s.mode==='side'?x*2%100:x;s.y=Math.max(0,Math.min(100,(e.clientY-r.top)*100/r.height))}
  draw()
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);move(e)};canvas.onpointermove=move;draw()
}
function chart(st,a,s){
 const [head,...rows]=text(a).trim().split(/\r?\n/).map(l=>l.split(',').map(v=>v.trim()));
 if(!rows.length||rows.some(r=>r.length!==head.length||r.slice(1).some(x=>!x||!Number.isFinite(+x)))){st.innerHTML='<pre>'+esc(text(a))+'</pre>';return}
 const labels=rows.map(x=>x[0]),l=s.l=clip(s.l,rows.length),r=s.r=clip(s.r,rows.length);
 const pct=(x,y)=>+x===0?'—':((y/x-1)*100>0?'+':'')+((y/x-1)*100).toFixed(2)+'%';
 const max=head.map((_,i)=>Math.max(1e-10,...rows.map(x=>Math.abs(+x[i]))));
 st.innerHTML=`<div class="chart"><div class="row wrap">${select('a',labels,l,'参照')}→ ${select('b',labels,r,'候选')}<small>相对变化</small></div>
 <div class="delta wrap">${head.slice(1).map((h,i)=>`<div><small>${esc(h)}</small><h2>${pct(rows[l][i+1],rows[r][i+1])}</h2></div>`).join('')}</div>
 <div style="overflow:auto"><table><thead><tr>${head.map(h=>'<th>'+esc(h)+'</th>').join('')}</tr></thead><tbody>${rows.map((row,j)=>`<tr class="${j===r||j===l?'mark':''}"><td>${esc(row[0])}</td>${row.slice(1).map((x,i)=>`<td>${Number((+x).toFixed(5))}<i style="width:${Math.abs(+x)/max[i+1]*100}%"></i></td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p class="hint" style="margin-top:12px">每列独立缩放。比值以左侧为参照，分母为零时留空。</p></div>`;
 $('a').onchange=e=>{s.l=+e.target.value;render()};$('b').onchange=e=>{s.r=+e.target.value;render()}
}
function popup(title,content){
 const d=$('dialog');d.innerHTML=`<div class="spread"><h2>${esc(title)}</h2>${btn('关闭','cross','close','icononly')}</div>${content}`;if(!d.open)d.showModal();d.scrollTop=0
}
function guide(){
 popup('从 Markdown 到工作记录','<p>在项目目录用 Show My Work 的 scripts/work.cjs 操作工作区。先用 root 确认位置。创建节点时自动保存新的需求版本，旧记录继续使用原来的快照。</p><pre>Works/\n  工作编号与名称/\n    board/requirements.md   现行需求\n    board/references/      参考图\n    nodes/                 节点记录\n    .work/                 快照和版本关联</pre><p>打开需求的「版本历史」可比较正文、跳转节点或试改。试改只在弹窗内生效。</p>')
}
function search(){
 popup('搜索项目与节点','<input id="query" type="search" placeholder="标题、结论、ID、状态…" aria-label="搜索"><div id="hits"></div>');
 $('query').oninput=()=>{$('hits').innerHTML=rows($('query').value,true)};$('query').focus();$('query').oninput()
}
function session(){
 let idx=indexes[tab],v=views[idx],s=chosen[idx]||{},desc=v?.path||n.path||n.id;
 if(v?.kind==='compare')desc+=' · '+v.items[s.l].path+' / '+v.items[s.r].path+' · '+s.mode+' '+s.split+'% · '+s.zoom+'×';
 if(v?.kind==='chart'&&$('a')&&$('b'))desc+=' · '+$('a').selectedOptions[0].text+' → '+$('b').selectedOptions[0].text;
 if(v?.kind==='html')desc+=' · '+(s.snapshot?s.summary:'仅记录入口，交互页面内的临时编辑未保存');
 return {path:v?.path,settings:{...s},desc}
}
function handoff(){
 return [p.title+' / '+n.title,'节点 '+(n.path||n.id),'需求版本 '+n.brief+' · 当前 '+cur(),'依据 '+session().desc,n.commit?'提交 '+n.commit:'',n.body,'下一步 '+(n.next||'待明确')].filter(Boolean).join('\n\n')
}
function fork(){
 if(cur()==='draft'){notify('请先用 work snapshot 保存当前需求，再从这里继续。');return}
 const s=session();
 popup('从这里继续',`<p class="hint">${esc(p.title)}　/　${esc(n.id)}　${esc(n.title)}</p><div class="hint" style="overflow-wrap:anywhere">${esc(s.desc)}</div><p>从 ${n.brief} 续接，新增分支依据当前 ${cur()}。</p><form id="draft"><label>分支标题<input id="newTitle" required maxlength="65" placeholder="本次要探索的方向"></label><label>待验证问题<textarea id="goal" required maxlength="2000">${esc(n.next)}</textarea></label><p class="hint">只在当前浏览器保存草稿，不执行实验。要写回磁盘，请用 work node 创建正式节点，再复制草稿正文。</p><button class="btn main" type="submit">创建分支草稿　↗</button></form>`);
 $('newTitle').focus();
 $('draft').onsubmit=e=>{e.preventDefault();
 const title=$('newTitle').value.trim(),next=$('goal').value.trim();if(!title||!next){alert('请填写标题和待验证问题');return}
 let i=1;while(lookup(p,'D'+i))i++;
 const x={id:'D'+i,title,brief:cur(),criteria:[],parents:[n.id],status:'待验证',draft:true,project:p.id,session:s,next,body:'承接 '+n.id+' · '+n.title+'。尚未产生新结果。\n\n## 上游证据\n'+s.desc+'\n\n## 已有判断\n'+n.body.split('\n\n')[0],commit:n.commit};
 draftList.push(x);adopt(x);let saved=true;
 try{localStorage.setItem(slot,JSON.stringify(draftList))}catch{saved=false}
 $('dialog').close();gmode='near';focus=false;right=true;go(pi,x.id);notify(saved?'草稿已加入节点路径，可导出 Markdown':'无法持久保存，请立即导出草稿')
 }
}
function save(){
 let md=n.files.find(a=>a.name==='index.md'&&a.path===n.path+'/index.md');
 let doc=md?text(md):'---\n'+['id','title','parents','status','next','commit'].filter(k=>n[k]!=null).map(k=>k+': '+JSON.stringify(n[k])).join('\n')+'\n---\n'+n.body+'\n'+(n.session?'\n## 续接参数\n\n'+JSON.stringify(n.session,null,2)+'\n':'');
 let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([doc],{type:'text/markdown;charset=utf-8'}));link.download=n.id+'-index.md';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
const actions={timeline,trial,rawText,exportWork,records,historyPanel,compareBrief,
 home(){location.hash='';home();window.scrollTo(0,0)},guide,search,save,new:fork,close(){$('dialog').close()},
 left(){left=!left;focus=false;layout()},right(){right=!right;focus=false;layout()},focus(){focus=!focus;layout()},
 swap(){const s=chosen[indexes[tab]];[s.l,s.r]=[s.r,s.l];render()},
 files(){tab='files';render()},context(){popup('交接文本','<p class="hint">可复制给下一位接手者。</p><textarea style="height:290px" id="summary" readonly>'+esc(handoff())+'</textarea>');$('summary').select()}
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.act){actions[d.act]();return}
 if(d.project!=null)board(+d.project);
 if(d.brief||d.node)$('dialog').close();if(d.brief)board(pi,d.brief,d.from);
 if(d.rule!=null){criteriaFilter=d.rule;evidence()}
 if(d.pin!=null){pinned[p.id]=+d.pin;if(boardMode)records();else notes()}
 if(d.node)go(pi,d.node);
 if(d.reveal!=null){const i=+d.reveal;tab=group(views[i]);indexes[tab]=i;render();$('tabs').scrollIntoView({block:'nearest'})}
 if(d.go){$('dialog').close();const [i,id]=d.go.split('/');go(+i,id)}
 if(d.filter){filter=d.filter;home()}
 if(d.graph){gmode=d.graph;graph()}
 if(d.tab){tab=d.tab;render()}
 if(d.cmp){chosen[indexes[tab]].mode=d.cmp;render()}
 if(d.zoom){let s=chosen[indexes[tab]];s.zoom=+d.zoom;s.x=s.y=50;render()}
 if(d.source)popup('原始文件','<pre>'+esc(text({key:d.source}))+'</pre>');
 if(d.image)popup('预览','<img style="width:100%" src="'+DATA.blobs[d.image]+'">')
});
document.onkeydown=e=>{if($('dialog').open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if(e.key==='/'){e.preventDefault();search()}if(e.key==='Escape'&&focus){focus=false;layout()}
};
function route(){if($('dialog').open&&(!$('fromVer')||!boardMode))$('dialog').close();
 const [key,type,id]=location.hash.slice(1).split('/');let i=P.findIndex(pr=>pr.id===key||encodeURIComponent(pr.id)===key);
 if(i<0){if(DATA.single)board(0,null,null,false);else home();return}
 if(type==='board'){if(!boardMode||pi!==i||selectedBrief!==id)board(i,id,null,false)}
 else if(!n||pi!==i||n.id!==id)go(i,id,false)
}
window.onhashchange=route;window.onresize=()=>{if(n&&!focus)graph()};route();
})();
