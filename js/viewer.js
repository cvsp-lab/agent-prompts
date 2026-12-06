(async()=>{
const $=id=>document.getElementById(id);
const url=p=>'prompt.html?id='+encodeURIComponent(p.id);
const NOT_FOUND='Prompt not found. Select a prompt from the navigation.',FAILED='Unable to load prompt content.';
let items,raw='',token=0,currentId;
const DATA=window.PROMPT_DATA||null;
try{if(DATA&&DATA.manifest)items=DATA.manifest;else{const res=await fetch('prompts/manifest.json',{cache:'no-cache'});if(!res.ok)throw Error();items=await res.json();}}
catch{$('content').textContent=FAILED;return;}

const side=$('side-list'),links=[];let g;
items.forEach(p=>{
  if(p.group&&p.group!==g){g=p.group;const h=document.createElement('div');h.className='side-group';h.textContent=p.group;side.append(h);}
  const a=document.createElement('a');a.href=url(p);a.textContent=p.label||p.name;side.append(a);links.push(a);
});
const nodes=[...document.querySelectorAll('.workflow-map .map-node')];

function updateMap(p){
  const state=(p&&p.state)||'MISS';
  nodes.forEach(n=>{
    const stage=n.dataset.stage,nState=n.dataset.state||(stage==='plan'?undefined:state);
    const target=items.find(q=>q.stage===stage&&q.state===nState);
    if(target)n.setAttribute('href',url(target));else n.removeAttribute('href');
    const on=!!p&&p.stage===stage&&(!n.dataset.state||n.dataset.state===p.state);
    n.classList.toggle('active',on);
    if(on)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');
    n.querySelectorAll('[data-s]').forEach(t=>t.classList.toggle('on',on&&t.dataset.s===p.state));
  });
}

async function show(id){
  currentId=id;const t=++token;
  const i=id===null?0:items.findIndex(p=>p.id===id),p=items[i];
  links.forEach((a,j)=>{if(j===i)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  $('prev').hidden=$('next').hidden=$('download').hidden=true;$('copy').disabled=true;$('feedback').textContent='';raw='';
  updateMap(p);
  if(!p){$('name').textContent='Agent Prompts';$('crumb').textContent='Agent Prompts';$('description').textContent='';$('filename').textContent='';document.title='Agent Prompts | RA-L';$('content').textContent=NOT_FOUND;return;}
  $('name').textContent=p.name;
  $('crumb').textContent='Agent Prompts / '+(p.group&&p.group!==p.name?p.group+' / ':'')+(p.label||p.name);
  $('description').textContent=p.description;$('filename').textContent=p.file;document.title=p.name+' | RA-L';
  if(i>0){$('prev').href=url(items[i-1]);$('prev').hidden=false;}
  if(i<items.length-1){$('next').href=url(items[i+1]);$('next').hidden=false;}
  $('content').textContent='Loading…';
  try{
    if(!/^[a-zA-Z0-9_.-]+\.txt$/.test(p.file))throw Error();
    const path='prompts/'+encodeURIComponent(p.file);let text;
    if(DATA&&DATA.texts&&typeof DATA.texts[p.file]==='string')text=DATA.texts[p.file];
    else{const r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error();text=await r.text();}
    if(t!==token)return;
    raw=text;$('content').textContent=raw;
    const dl=$('download');dl.href=path;
    if(String(self.origin)==='null'){dl.removeAttribute('download');dl.target='_blank';dl.rel='noopener';dl.textContent='Open TXT';}
    else{dl.download=p.file;}
    dl.hidden=false;$('copy').disabled=false;
  }catch{if(t===token)$('content').textContent=FAILED;}
}

async function copyText(s){try{await navigator.clipboard.writeText(s);return true;}catch{}
  try{const ta=document.createElement('textarea');ta.value=s;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return ok;}catch{return false;}}
$('copy').onclick=async()=>{$('feedback').textContent=(await copyText(raw))?'Prompt copied.':'Copy unavailable. Select the text or download the original file.';};

document.addEventListener('click',e=>{
  const a=e.target.closest('a');const href=a&&a.getAttribute('href');
  if(!href||!href.startsWith('prompt.html?id=')||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  const id=new URLSearchParams(href.slice(href.indexOf('?'))).get('id');
  if(id===currentId)return;
  show(id);
  try{history.pushState(null,'',href);}catch{location.hash='id='+encodeURIComponent(id);}
  if(window.scrollY>0)window.scrollTo({top:0});
});
const idFromUrl=()=>{const h=new URLSearchParams(location.hash.slice(1)).get('id');return h!==null?h:new URLSearchParams(location.search).get('id');};
window.addEventListener('popstate',()=>{const id=idFromUrl();if(id!==currentId)show(id);});
window.addEventListener('hashchange',()=>{const id=idFromUrl();if(id!==currentId)show(id);});

show(idFromUrl());
})();
