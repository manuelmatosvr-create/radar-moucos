const feedEl=document.querySelector('#feed');
const searchEl=document.querySelector('#searchInput');
const categoryEl=document.querySelector('#categoryFilter');
let allItems=[];
let deferredInstall=null;
const seenKey='radar-moucos-seen';
function fmtDate(value){if(!value)return 'Data não indicada';const d=new Date(value);return isNaN(d)?'Data não indicada':d.toLocaleDateString('pt-PT',{day:'2-digit',month:'short',year:'numeric'});}
function safeText(v){return String(v??'').replace(/[<>]/g,'');}
function render(){
 const q=searchEl.value.trim().toLocaleLowerCase('pt-PT'),cat=categoryEl.value;
 const items=allItems.filter(x=>(!cat||x.category===cat)&&(!q||[x.title,x.summary,x.source,x.location].join(' ').toLocaleLowerCase('pt-PT').includes(q)));
 feedEl.innerHTML='';
 document.querySelector('#emptyState').hidden=items.length!==0;
 items.forEach(item=>{
  const card=document.createElement('article');card.className='news-card';
  const meta=document.createElement('div');meta.className='card-meta';
  const tag=document.createElement('span');tag.className='tag';tag.textContent=item.category||'Notícia';
  const date=document.createElement('span');date.textContent=fmtDate(item.date);
  meta.append(tag,date);
  const title=document.createElement('h3');title.textContent=safeText(item.title);
  const summary=document.createElement('p');summary.textContent=safeText(item.summary||'Consulte a publicação original para mais informação.');
  const link=document.createElement('a');link.href=item.url||'#';link.target='_blank';link.rel='noopener noreferrer';link.textContent='CONSULTAR FONTE ↗';
  card.append(meta,title,summary,link);feedEl.append(card);
 });
 document.querySelector('#totalCount').textContent=allItems.length;
 const recent=allItems.filter(x=>x.date&&Date.now()-new Date(x.date).getTime()<7*86400000).length;
 document.querySelector('#todayCount').textContent=recent;
}
async function load(){
 try{
  const response=await fetch('./data/news.json?ts='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error('Ainda sem arquivo de notícias');
  const data=await response.json();allItems=Array.isArray(data.items)?data.items:[];
  document.querySelector('#updatedAt').textContent=data.updated_at?new Date(data.updated_at).toLocaleString('pt-PT'):'—';
  render();notifyNewItems();
 }catch(e){feedEl.innerHTML='<div class="loading">O painel está instalado, mas ainda não recebeu notícias. A primeira pesquisa automática será executada pelo serviço de recolha.</div>';document.querySelector('#totalCount').textContent='0';document.querySelector('#todayCount').textContent='0';}
}
function notifyNewItems(){
 if(!('Notification'in window)||Notification.permission!=='granted')return;
 const ids=allItems.slice(0,20).map(x=>x.id||x.url).filter(Boolean);
 const old=JSON.parse(localStorage.getItem(seenKey)||'[]');
 const fresh=allItems.filter(x=>ids.includes(x.id||x.url)&&!old.includes(x.id||x.url));
 if(old.length)fresh.slice(0,3).forEach(x=>new Notification('Radar Mouçós: nova publicação',{body:x.title||'Nova informação encontrada',icon:'./assets/icon.svg'}));
 localStorage.setItem(seenKey,JSON.stringify(ids));
}
document.querySelector('#notifyBtn').addEventListener('click',async()=>{
 if(!('Notification'in window)){document.querySelector('#notifyStatus').textContent='Este navegador não suporta notificações.';return;}
 const permission=await Notification.requestPermission();
 document.querySelector('#notifyStatus').textContent=permission==='granted'?'Notificações autorizadas neste dispositivo.':'As notificações não foram autorizadas.';
});
document.querySelector('#refreshBtn').addEventListener('click',load);
searchEl.addEventListener('input',render);categoryEl.addEventListener('change',render);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;document.querySelector('#installBtn').hidden=false;});
document.querySelector('#installBtn').addEventListener('click',async()=>{if(deferredInstall){deferredInstall.prompt();deferredInstall=null;}});
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js'));
load();setInterval(load,5*60*1000);
