const kev='https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json';
const msrc='https://api.msrc.microsoft.com/cvrf/v3.0/updates';
const colombia='https://cc-csirt.policia.gov.co/alertas-tips';

function compact(value){
 return String(value??'').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&').replace(/\s+/g,' ').trim().slice(0,250);
}
function date(value){
 return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}/.test(value)?value.slice(0,10):null;
}
function parseColombia(html){
 const cards=[];
 for(const fragment of html.split(/<div class="entry clearfix">/i).slice(1)){
  const match=/<div class="entry-title">\s*<h2>\s*<a href="(\/alertas-tips\/[^"]+)">([\s\S]*?)<\/a>/i.exec(fragment);
  if(!match)continue;
  const url=new URL(match[1],colombia);
  if(url.origin!==new URL(colombia).origin)continue;
  const title=compact(match[2]);
  const published=compact(fragment.slice(0,1600)).match(/(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\s+\d{1,2}\s+de\s+20\d\d/i)?.[0]??null;
  cards.push({id:url.href,title,date:published,url:url.href,action:'Lee la alerta oficial y verifica los canales legítimos.'});
 }
 if(!cards.length)throw Error('Sin avisos verificables');
 return [...new Map(cards.map(card=>[card.id,card])).values()].slice(0,6);
}

function createDefenderRadar({fetcher=fetch,now=Date.now}={}){
 const cache=new Map();
 let pending;
 const sources=[
  ['CISA KEV',kev,async r=>(await r.json()).vulnerabilities.filter(item=>/^CVE-\d{4}-\d+$/.test(item.cveID)&&date(item.dateAdded)).sort((a,b)=>b.dateAdded.localeCompare(a.dateAdded)).slice(0,6).map(item=>({
   id:item.cveID,title:item.cveID+' · '+compact(item.vendorProject)+' '+compact(item.product),date:date(item.dateAdded),
   url:'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',action:'Comprueba producto y versión con el aviso oficial antes de aplicar cambios.'
  }))],
  ['Microsoft MSRC',msrc,async r=>(await r.json()).value.filter(item=>/^\d{4}-[A-Za-z]{3}$/.test(item.ID)&&date(item.InitialReleaseDate))
   .sort((a,b)=>b.InitialReleaseDate.localeCompare(a.InitialReleaseDate)).slice(0,4).map(item=>({
    id:item.ID,title:compact(item.Title||'Actualización de seguridad · '+item.ID),date:date(item.InitialReleaseDate),
    url:'https://msrc.microsoft.com/update-guide/releaseNote/'+item.ID,action:'Revisa las actualizaciones aplicables en Windows Update.'
   }))],
  ['CSIRT-PONAL',colombia,async r=>parseColombia(await r.text())]
 ];
 async function source([name,url,parse]){
  const last=cache.get(name);
  if(last&&now()-last.checked<15*60000)return last;
  try{
   const response=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error();
   const items=await parse(response);
   if(!items.length)throw Error();
   const result={name,checked:now(),items,state:'consultado'};
   cache.set(name,result);
   return result;
  }catch{return {name,checked:last?.checked??null,items:last?.items??[],state:last?'desactualizado':'no disponible'};}
 }
 return ()=>{
  if(!pending)pending=Promise.all(sources.map(source)).finally(()=>{pending=null;});
  return pending;
 };
}
module.exports={createDefenderRadar,parseColombia};
