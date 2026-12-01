const feedEl=document.querySelector('#feed');
const searchEl=document.querySelector('#searchInput');
const categoryEl=document.querySelector('#categoryFilter');
const tabButtons=[...document.querySelectorAll('.section-tab')];
const tabMessage=document.querySelector('#tabMessage');
const villageGrid=document.querySelector('#villageGrid');
let allItems=[];
let selectedTab='noticias';
let selectedVillage='';
let deferredInstall=null;
const seenKey='radar-moucos-seen';
const villages=['Mouçós','Abobeleira','Sanguinhedo','Lamares','Senhora da Pena','Lage','Bouça','Varge'];
const associationWords=['associação','associacao','coletividade','colectividade','banda','bombos','coro','grupo desportivo','grupo cultural','bartolomeus'];
function fmtDate(value){if(!value)return 'Data não indicada';const d=new Date(value);return isNaN(d)?'Data não indicada':d.toLocaleDateString('pt-PT',{day:'2-digit',month:'short',year:'numeric'});}
function safeText(v){return String(v??'').replace(/[<>]/g,'');}
function searchable(item){return [item.title,item.summary,item.source,item.location].join(' ').toLocaleLowerCase('pt-PT');}
function isFacebookItem(item){return /facebook\\.com|fb\\.watch/i.test(String(item.url||''))||String(item.source||'').toLocaleLowerCase('pt-PT').includes('facebook');}
function isAssociation(item){const text=searchable(item);return item.category==='Associação'||associationWords.some(word=>text.includes(word));}
function inTab(item){
 if(selectedTab==='noticias') return item.category==='Notícia'||item.category==='Património';
 if(selectedTab==='eventos') return item.category==='Evento';
 if(selectedTab==='facebook') return isFacebookItem(item);
 if(selectedTab==='associacoes') return isAssociation(item);
 if(selectedTab==='aldeias') return !selectedVillage||searchable(item).includes(selectedVillage.toLocaleLowerCase('pt-PT'))||String(item.location||'').toLocaleLowerCase('pt-PT').includes(selectedVillage.toLocaleLowerCase('pt-PT'));
 return true;
}
function makeCard(item){
 const card=document.createElement('article');card.className='news-card';
 const meta=document.createElement('div');meta.className='card-meta';
 const tag=document.createElement('span');tag.className='tag';tag.textContent=item.category||'Notícia';
 const date=document.createElement('span');date.textContent=fmtDate(item.date);meta.append(tag,date);
 const title=document.createElement('h3');title.textContent=safeText(item.title);
 const summary=document.createElement('p');summary.textContent=safeText(item.summary||'Consulte a publicação original para mais informação.');
 const source=document.createElement('small');source.className='source-line';source.textContent=[item.location,item.source].filter(Boolean).join(' · ');
 const link=document.createElement('a');link.href=item.url||'#';link.target='_blank';link.rel='noopener noreferrer';link.textContent='CONSULTAR FONTE ↗';
 card.append(meta,title,summary,source,link);return card;
}
function renderVillages(){
 villageGrid.innerHTML='';
 villages.forEach(village=>{
  const count=allItems.filter(item=>searchable(item).includes(village.toLocaleLowerCase('pt-PT'))||String(item.location||'').toLocaleLowerCase('pt-PT').includes(village.toLocaleLowerCase('pt-PT'))).length;
  const button=document.createElement('button');button.className='village-card'+(selectedVillage===village?' selected':'');button.type='button';
  const name=document.createElement('strong');name.textContent=village;
  const qty=document.createElement('span');qty.textContent=count+' registos';
  button.append(name,qty);button.addEventListener('click',()=>{selectedVillage=selectedVillage===village?'':village;render();});
  villageGrid.append(button);
 });
}
function render(){
 const q=searchEl.value.trim().toLocaleLowerCase('pt-PT'),cat=categoryEl.value;
 const isVillage=selectedTab==='aldeias';
 const items=allItems.filter(item=>inTab(item)&&(!cat||item.category===cat)&&(!q||searchable(item).includes(q)));
 feedEl.innerHTML='';
 villageGrid.hidden=!isVillage;
 if(isVillage) renderVillages();
 tabMessage.hidden=true;tabMessage.textContent='';
 if(selectedTab==='facebook'&&items.length===0){
  tabMessage.hidden=false;
  tabMessage.textContent='Ainda não foram recolhidas publicações diretas do Facebook. A pesquisa atual usa Google News RSS e não consegue descobrir automaticamente todas as publicações de páginas ou grupos. Esta secção ficará disponível quando existirem URLs públicos de publicações ou uma integração autorizada.';
 }else if(selectedTab==='associacoes'&&items.length===0){
  tabMessage.hidden=false;
  tabMessage.textContent='Ainda não existem resultados classificados nesta secção. O radar continuará a procurar referências a associações, bandas, grupos de bombos e coletividades.';
 }
 document.querySelector('#emptyState').hidden=items.length!==0||selectedTab==='facebook'||(selectedTab==='associacoes'&&items.length===0)||isVillage;
 items.forEach(item=>feedEl.append(makeCard(item)));
 document.querySelector('#totalCount').textContent=allItems.length;
 const recent=allItems.filter(x=>x.date&&Date.now()-new Date(x.date).getTime()<7*86400000).length;
 document.querySelector('#todayCount').textContent=recent;
 const counts={
  noticias:allItems.filter(x=>x.category==='Notícia'||x.category==='Património').length,
  eventos:allItems.filter(x=>x.category==='Evento').length,
  facebook:allItems.filter(isFacebookItem).length,
  associacoes:allItems.filter(isAssociation).length
 };
 document.querySelector('#countNoticias').textContent=counts.noticias;
 document.querySelector('#countEventos').textContent=counts.eventos;
 document.querySelector('#countFacebook').textContent=counts.facebook;
 document.querySelector('#countAssociacoes').textContent=counts.associacoes;
 const titles={noticias:'Notícias',eventos:'Eventos',facebook:'Facebook',associacoes:'Associações',aldeias:'Acompanhar por aldeia'};
 document.querySelector('#sectionTitle').textContent=titles[selectedTab];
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
tabButtons.forEach(button=>button.addEventListener('click',()=>{
 selectedTab=button.dataset.tab;selectedVillage='';
 tabButtons.forEach(tab=>{const active=tab===button;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));});
 render();
}));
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
