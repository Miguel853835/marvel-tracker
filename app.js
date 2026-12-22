const BASE_URL="catalog.json", STORAGE_KEY="marvelTracker.v3", EPISODE_CACHE_KEY="marvelTracker.episodes.v1";
let baseCatalog=[], items=[], episodeStatuses={}, episodeCache={};
const $=s=>document.querySelector(s);
const statusNames={pending:"Pendiente",progress:"En curso",watched:"Vista",unavailable:"No localizable"};
const episodeNames={pending:"Pendiente",progress:"En curso",watched:"Vista"};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const isSeries=x=>x.isSeries===true;
function loadSaved(){try{const raw=localStorage.getItem(STORAGE_KEY)||localStorage.getItem("marvelTracker.v2");if(!raw)return null;return JSON.parse(raw)}catch(e){return null}}
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify({version:3,items,episodeStatuses}));renderStats()}
function saveEpisodeCache(){try{localStorage.setItem(EPISODE_CACHE_KEY,JSON.stringify(episodeCache))}catch(e){}}
function normalizeTitle(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/&/g,"and").replace(/[^a-z0-9]/g,"")}
function getEpisodeStatus(id){return episodeStatuses[id]||"pending"}
function episodeKey(seriesId,season,number){return `${seriesId}:S${String(season).padStart(2,"0")}E${String(number).padStart(2,"0")}`}
function allEpisodes(){return Object.values(episodeCache).flatMap(x=>x.episodes||[])}
function progressUnits(){
 const films=items.filter(x=>!isSeries(x));
 const episodes=allEpisodes();
 const counts={watched:0,progress:0,pending:0,unavailable:0};
 films.forEach(x=>counts[x.status||"pending"]=(counts[x.status||"pending"]||0)+1);
 // Una serie sin episodios descargados cuenta como una unidad pendiente provisional.
 const series=items.filter(isSeries), unloaded=series.filter(x=>!episodeCache[x.id]);
 counts.pending+=unloaded.length;
 episodes.forEach(e=>counts[getEpisodeStatus(e.key)]++);
 return {total:films.length+unloaded.length+episodes.length,...counts,seriesLoaded:series.length-unloaded.length,seriesTotal:series.length};
}
async function init(){
 try{
  const res=await fetch(BASE_URL);if(!res.ok)throw Error("No se pudo cargar el catálogo");
  const d=await res.json();baseCatalog=d.items;window.CATALOG_SOURCES=d.sources||[];
  baseCatalog.forEach(x=>{x.status="pending";x.rating=null;x.userNote=""});
  const saved=loadSaved();
  if(saved){
   episodeStatuses=saved.episodeStatuses||{};
   const map=new Map((saved.items||[]).map(x=>[x.id,x]));
   items=baseCatalog.map(x=>({...x,...(map.get(x.id)||{})}));
   const extra=(saved.items||[]).filter(x=>!baseCatalog.some(b=>b.id===x.id));items.push(...extra);
  }else items=structuredClone(baseCatalog);
  try{episodeCache=JSON.parse(localStorage.getItem(EPISODE_CACHE_KEY)||"{}")}catch(e){episodeCache={}}
  buildFilters();renderAll();
 }catch(e){document.body.innerHTML='<div style="padding:30px;color:white">No se ha podido cargar el catálogo. Comprueba que catalog.json está junto a index.html.</div>'}
}
function renderAll(){renderStats();renderCatalog()}
function renderStats(){
 const p=progressUnits(),done=Math.round(p.watched/Math.max(p.total,1)*100);
 $("#total").textContent=p.total;$("#watched").textContent=p.watched;$("#progressCount").textContent=p.progress;$("#remaining").textContent=p.pending;
 $("#percent").textContent=done+"%";$("#bar").style.width=done+"%";
 $("#progressText").textContent=`${p.watched} de ${p.total} unidades completadas. ${p.seriesLoaded} de ${p.seriesTotal} series con episodios cargados.`;
 renderNext();
}
function renderNext(){
 const eps=allEpisodes().filter(e=>getEpisodeStatus(e.key)==="progress").concat(allEpisodes().filter(e=>getEpisodeStatus(e.key)==="pending")).slice(0,4);
 const works=items.filter(x=>!isSeries(x)&&x.status==="progress").concat(items.filter(x=>!isSeries(x)&&x.status==="pending")).slice(0,4);
 $("#nextItems").innerHTML=works.map(cardHTML).join("")+eps.map(e=>`<article class="item"><div><h3>${esc(e.showTitle)} · ${esc(e.code)} — ${esc(e.name)}</h3><div class="meta"><span class="chip orange">Episodio</span><span class="chip">${esc(e.seasonLabel)}</span></div></div><div class="item-actions"><select class="status ${getEpisodeStatus(e.key)}" data-episode-status="${esc(e.key)}" aria-label="Estado de ${esc(e.name)}">${episodeOptions(getEpisodeStatus(e.key))}</select></div></article>`).join("")||'<div class="empty">¡Has completado todo lo que hay cargado en tu recorrido!</div>';
 bindCards($("#nextItems"));
}
function buildFilters(){
 const formats=[...new Set(baseCatalog.map(x=>x.format))].sort();
 $("#formatFilter").innerHTML='<option value="">Todos los formatos</option>'+formats.map(x=>`<option>${esc(x)}</option>`).join("");
 $("#sourceList").innerHTML=(window.CATALOG_SOURCES||[]).map(s=>`<p><a style="color:#ff9b79" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a><br><span class="smalltext">${esc(s.note)}</span></p>`).join("");
}
function episodeOptions(st){return Object.entries(episodeNames).map(([v,n])=>`<option value="${v}" ${st===v?"selected":""}>${n}</option>`).join("")}
function cardHTML(x){
 let st=x.status||"pending";
 const series=isSeries(x), cached=episodeCache[x.id], p=cached?seriesProgress(x.id):null;
 return `<article class="item"><div><h3>${esc(x.title)} <span class="muted">(${x.year||"s/f"})</span></h3><div class="meta"><span class="chip orange">${esc(x.format)}</span><span class="chip">${esc(x.medium)}</span><span class="chip">${esc(x.universe)}</span>${x.scope!=="Principal"?`<span class="chip">${esc(x.scope)}</span>`:""}</div><p>${esc(x.notes||"")}</p>${series?`<p class="series-progress">${cached?`${p.watched}/${p.total} episodios vistos · ${p.percent}%`:"Episodios aún no cargados en este dispositivo"}</p>`:""}</div><div class="item-actions">${series?`<button class="btn primary" data-series="${x.id}">${cached?"Abrir episodios":"Cargar episodios"}</button>`:`<select class="status ${st}" data-status="${x.id}" aria-label="Estado de ${esc(x.title)}">${Object.entries(statusNames).map(([v,n])=>`<option value="${v}" ${st===v?"selected":""}>${n}</option>`).join("")}</select>`}<button class="btn small" data-edit="${x.id}" aria-label="Detalles de ${esc(x.title)}">⋯</button></div></article>`;
}
function seriesProgress(id){
 const data=episodeCache[id], eps=data?.episodes||[], watched=eps.filter(e=>getEpisodeStatus(e.key)==="watched").length;
 return {total:eps.length,watched,progress:eps.filter(e=>getEpisodeStatus(e.key)==="progress").length,pending:eps.filter(e=>getEpisodeStatus(e.key)==="pending").length,percent:Math.round(watched/Math.max(eps.length,1)*100)};
}
function bindCards(root){
 root.querySelectorAll("[data-status]").forEach(el=>el.addEventListener("change",()=>{const x=items.find(a=>a.id===el.dataset.status);if(x){x.status=el.value;save();renderCatalog()}}));
 root.querySelectorAll("[data-edit]").forEach(el=>el.addEventListener("click",()=>editItem(el.dataset.edit)));
 root.querySelectorAll("[data-series]").forEach(el=>el.addEventListener("click",()=>openSeries(el.dataset.series)));
 root.querySelectorAll("[data-episode-status]").forEach(el=>el.addEventListener("change",()=>{episodeStatuses[el.dataset.episodeStatus]=el.value;save();renderCatalog();if($("#seriesDialog").open)renderSeriesDialog($("#seriesDialog").dataset.seriesId)}));
}
function renderCatalog(){
 let q=$("#search").value.trim().toLowerCase(),f=$("#formatFilter").value,s=$("#statusFilter").value,c=$("#scopeFilter").value,sort=$("#sort").value;
 let arr=items.filter(x=>(!q||[x.title,x.universe,x.notes,x.year].join(" ").toLowerCase().includes(q))&&(!f||x.format===f)&&(!s||(isSeries(x)?(s==="pending"&&!episodeCache[x.id]||(episodeCache[x.id]&&seriesProgress(x.id)[s]>0)):x.status===s))&&(!c||x.scope===c));
 arr.sort((a,b)=>sort==="title"?a.title.localeCompare(b.title):sort==="year"?a.year-b.year:a.year-b.year||a.title.localeCompare(b.title));
 $("#catalogCount").textContent=`${items.length} obras · ${items.filter(x=>x.scope==="Principal").length} en recorrido principal · ${allEpisodes().length} episodios cargados`;
 $("#resultCount").textContent=`${arr.length} resultados`;
 $("#catalogList").innerHTML=arr.length?arr.map(cardHTML).join(""):'<div class="empty">No hay obras que coincidan con esos filtros.</div>';bindCards($("#catalogList"));
}
function editItem(id){
 let x=items.find(a=>a.id===id);if(!x)return;
 $("#dialogTitle").textContent=x.title;
 $("#dialogBody").innerHTML=`<p class="smalltext">${x.year} · ${esc(x.format)} · ${esc(x.universe)}</p><p>${esc(x.notes)}</p><label class="smalltext">Tus notas personales</label><textarea class="field" id="userNote" rows="5" style="margin-top:6px">${esc(x.userNote||"")}</textarea><label class="smalltext" style="display:block;margin-top:12px">Valoración personal (opcional)</label><select class="field" id="rating" style="margin-top:6px"><option value="">Sin valorar</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${x.rating==n?"selected":""}>${"★".repeat(n)} (${n}/5)</option>`).join("")}</select>`;
 $("#editDialog").dataset.id=id;$("#editDialog").showModal();
}
$("#editForm").addEventListener("submit",e=>{if(e.submitter?.value!=="save")return;let x=items.find(a=>a.id===$("#editDialog").dataset.id);if(x){x.userNote=$("#userNote").value;x.rating=$("#rating").value?Number($("#rating").value):null;save()}});
function showTab(tab){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));["home","catalog","sources"].forEach(t=>$("#"+t+"View").classList.toggle("hidden",t!==tab));if(tab==="catalog")renderCatalog()}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.tab)));
$("#goCatalog").onclick=()=>showTab("catalog");
["search","formatFilter","statusFilter","scopeFilter","sort"].forEach(id=>$("#"+id).addEventListener(id==="search"?"input":"change",renderCatalog));
$("#exportBtn").onclick=()=>{const blob=new Blob([JSON.stringify({version:3,exportedAt:new Date().toISOString(),items,episodeStatuses,episodeCache},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="marvel-tracker-copia.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$("#importBtn").onclick=()=>$("#importFile").click();
$("#importFile").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const d=JSON.parse(await file.text());if(!Array.isArray(d.items))throw Error("Formato incorrecto");const map=new Map(d.items.filter(x=>x.id).map(x=>[x.id,x]));const known=new Set(items.map(x=>x.id));items=items.map(x=>({...x,...(map.get(x.id)||{})}));d.items.filter(x=>x.id&&!known.has(x.id)).forEach(x=>items.push(x));episodeStatuses={...episodeStatuses,...(d.episodeStatuses||{})};episodeCache={...episodeCache,...(d.episodeCache||{})};saveEpisodeCache();save();renderCatalog();alert("Copia importada correctamente.")}catch(err){alert("No se pudo importar: "+err.message)}e.target.value=""};
$("#resetBtn").onclick=()=>{if(!confirm("¿Restaurar el catálogo base? Se conservarán tus estados y notas, incluidos los episodios."))return;const map=new Map(items.map(x=>[x.id,x]));items=baseCatalog.map(x=>({...x,...(map.get(x.id)||{})}));save();renderCatalog()};

// Carga masiva opcional: intenta resolver todas las series pendientes y muestra las que requieren revisión manual.
$("#loadAllSeriesBtn").addEventListener("click",async()=>{
 const pending=items.filter(isSeries).filter(x=>!episodeCache[x.id]);
 if(!pending.length){alert("Todas las series disponibles ya tienen episodios cargados en este dispositivo.");return}
 if(!confirm(`Se intentarán cargar ${pending.length} series desde TVmaze. Puede tardar varios minutos y algunas pueden no estar disponibles. ¿Continuar?`))return;
 const btn=$("#loadAllSeriesBtn"),failed=[];btn.disabled=true;
 for(let i=0;i<pending.length;i++){
  const x=pending[i];btn.textContent=`Cargando ${i+1}/${pending.length}: ${x.title}`;
  try{await fetchEpisodes(x)}catch(err){failed.push(`${x.title}: ${err.message}`)}
  renderStats();renderCatalog();
  await new Promise(resolve=>setTimeout(resolve,350));
 }
 btn.disabled=false;btn.textContent="Cargar episodios de todas las series";
 renderAll();
 const report=failed.length?`No se pudieron asociar ${failed.length} series:\n\n${failed.join("\n")}`:"Se han cargado los episodios de todas las series encontradas.";
 alert(report);
});
async function openSeries(id){
 const x=items.find(a=>a.id===id);if(!x)return;
 $("#seriesDialog").dataset.seriesId=id;$("#seriesDialogTitle").textContent=x.title;
 $("#seriesDialogBody").innerHTML='<p class="smalltext">Buscando temporadas y episodios…</p>';$("#seriesDialog").showModal();
 if(!episodeCache[id]){
  try{await fetchEpisodes(x)}catch(err){$("#seriesDialogBody").innerHTML=`<div class="empty">No se han podido obtener los episodios automáticamente.<br><span class="smalltext">${esc(err.message)}. Comprueba la conexión e inténtalo de nuevo.</span><p><button type="button" class="btn primary" id="retryEpisodes">Reintentar</button></p><p class="smalltext">Los episodios se obtienen del catálogo público TVmaze y quedan guardados en este dispositivo para consultarlos después sin conexión.</p></div>`;$("#retryEpisodes")?.addEventListener("click",()=>openSeries(id));return}
 }
 renderSeriesDialog(id);
}
async function fetchEpisodes(x){
 const url=`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(x.title)}`;
 const r=await fetch(url);if(!r.ok)throw Error("Servicio de episodios no disponible");
 const matches=await r.json(),wanted=normalizeTitle(x.title);
 let match=matches.find(m=>normalizeTitle(m.show?.name)===wanted);
 if(!match){
  const aliases={"agents of shield":"agents of s.h.i.e.l.d.","the incredible hulk":"the incredible hulk","x-men 97":"x-men '97","your friendly neighborhood spider-man":"your friendly neighborhood spider-man"};
  const alias=aliases[wanted];
  if(alias)match=matches.find(m=>normalizeTitle(m.show?.name)===normalizeTitle(alias));
 }
 if(!match)throw Error("No se encontró una coincidencia exacta. Para evitar cargar episodios de otra serie, esta obra necesita una asociación revisada.");
 const show=match.show;
 const er=await fetch(`https://api.tvmaze.com/shows/${show.id}/episodes`);if(!er.ok)throw Error("No se pudo descargar la lista de episodios");
 const raw=await er.json();if(!raw.length)throw Error("La fuente no devolvió episodios");
 const eps=raw.map(e=>({season:Number(e.season)||1,number:Number(e.number)||0,name:e.name||`Episodio ${e.number}`,airdate:e.airdate||"",code:`T${String(e.season).padStart(2,"0")}E${String(e.number).padStart(2,"0")}`,seasonLabel:`Temporada ${e.season}`,key:episodeKey(x.id,e.season,e.number),showTitle:x.title})).filter(e=>e.number>0);
 if(!eps.length)throw Error("La fuente no devolvió episodios numerados");
 episodeCache[x.id]={showId:show.id,showName:show.name,fetchedAt:new Date().toISOString(),episodes:eps};saveEpisodeCache();
}
function renderSeriesDialog(id){
 const x=items.find(a=>a.id===id),data=episodeCache[id];if(!x||!data)return;
 const eps=data.episodes||[],p=seriesProgress(id);
 const seasons=[...new Set(eps.map(e=>e.season))].sort((a,b)=>a-b);
 $("#seriesDialogTitle").textContent=x.title;
 $("#seriesDialogBody").innerHTML=`<div class="episode-summary"><strong>${p.watched} / ${p.total} episodios vistos</strong><span>${p.percent}%</span><div class="progress"><i style="width:${p.percent}%"></i></div></div><div class="episode-tools"><input class="field" id="episodeSearch" placeholder="Buscar episodio…"><select class="field" id="episodeFilter"><option value="">Todos los estados</option><option value="pending">Pendiente</option><option value="progress">En curso</option><option value="watched">Vista</option></select></div><p class="smalltext">Datos de episodios: TVmaze · descargados y guardados en este dispositivo.</p><div id="seasonList">${seasons.map(season=>seasonHTML(id,season,eps.filter(e=>e.season===season))).join("")}</div>`;
 const apply=()=>{const q=$("#episodeSearch").value.toLowerCase(),f=$("#episodeFilter").value;$("#seasonList").innerHTML=seasons.map(season=>{const arr=eps.filter(e=>e.season===season&&(!q||`${e.code} ${e.name}`.toLowerCase().includes(q))&&(!f||getEpisodeStatus(e.key)===f));return arr.length?seasonHTML(id,season,arr,eps.filter(e=>e.season===season)):""}).join("")||'<div class="empty">No hay episodios con ese filtro.</div>';bindEpisodeDialog(id)};
 $("#episodeSearch").addEventListener("input",apply);$("#episodeFilter").addEventListener("change",apply);bindEpisodeDialog(id);
}
function seasonHTML(id,season,eps,fullSeason=eps){
 const watched=fullSeason.filter(e=>getEpisodeStatus(e.key)==="watched").length;
 return `<section class="season"><div class="season-head"><div><strong>Temporada ${season}</strong><span class="smalltext">${watched}/${fullSeason.length} vistos</span></div><div class="season-actions"><button type="button" class="btn small" data-season-action="${season}" data-season-state="watched">Marcar vista</button><button type="button" class="btn small" data-season-action="${season}" data-season-state="pending">Reiniciar</button></div></div>${eps.map(e=>`<div class="episode-row"><div class="episode-label"><b>${esc(e.code)}</b><span>${esc(e.name)}</span>${e.airdate?`<small>${esc(e.airdate)}</small>`:""}</div><select class="status ${getEpisodeStatus(e.key)}" data-episode-status="${esc(e.key)}" aria-label="Estado de ${esc(e.code)}">${episodeOptions(getEpisodeStatus(e.key))}</select></div>`).join("")}</section>`;
}
function bindEpisodeDialog(id){
 $("#seriesDialogBody").querySelectorAll("[data-episode-status]").forEach(el=>el.addEventListener("change",()=>{episodeStatuses[el.dataset.episodeStatus]=el.value;save();renderSeriesDialog(id);renderCatalog()}));
 $("#seriesDialogBody").querySelectorAll("[data-season-action]").forEach(el=>el.addEventListener("click",()=>{const season=Number(el.dataset.seasonAction),state=el.dataset.seasonState;const label=state==="watched"?"marcar como vista":"reiniciar a pendiente";if(!confirm(`¿Quieres ${label} toda la temporada ${season}?`))return;(episodeCache[id].episodes||[]).filter(e=>e.season===season).forEach(e=>episodeStatuses[e.key]=state);save();renderSeriesDialog(id);renderCatalog()}));
}
fetch(BASE_URL).then(r=>r.json()).then(d=>window.CATALOG_SOURCES=d.sources).catch(()=>{});
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
init();