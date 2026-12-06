import fs from 'node:fs/promises';
const cat=JSON.parse(await fs.readFile(new URL('./catalogo.json',import.meta.url),'utf8'));
const manifest='dados/fotos-revisao.json'; const delay=ms=>new Promise(r=>setTimeout(r,ms));
const userAgent='SalvadorConnect academic photo selection/1.0 (local operator)';
async function api(host,params){for(let attempt=0;attempt<3;attempt++){await delay(800);const r=await fetch(`https://${host}/w/api.php?`+new URLSearchParams({format:'json',formatversion:'2',maxlag:'5',...params}),{headers:{'User-Agent':userAgent},signal:AbortSignal.timeout(20000)});if([429,503].includes(r.status)){const wait=Number(r.headers.get('retry-after'));if(attempt===2||wait>120)throw Error('HTTP '+r.status+' — limite temporário; tente novamente mais tarde');await delay(Math.max(5,Number.isFinite(wait)?wait:10)*1000);continue;}if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();if(j.error){if(j.error.code==='maxlag'&&attempt<2){await delay(10000);continue;}throw Error(j.error.code+': '+j.error.info);}return j;}throw Error('Limite de tentativas');}
const plain=s=>String(s??'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
// Wikimedia moved thumbnail delivery to thumb.wikimedia.org in 2026.
const imageHosts=new Set(['upload.wikimedia.org','thumb.wikimedia.org']);
function permittedImageUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&imageHosts.has(u.hostname)&&!u.username&&!u.password&&!u.port;}catch{return false;}}
// Validate every candidate individually; never publish incomplete attribution.
function photoIssues(p){
 const errors=[];
 if(!cat.some(x=>x.id===p.id))errors.push('ID fora do catálogo');
 if(!String(p.credit??'').trim())errors.push('autoria ausente');
 if(!/^(CC BY(?:-SA)? [1-4]\.[05]|CC0|Public domain)/i.test(String(p.license??'').trim()))errors.push('licença ausente ou não reconhecida');
 for(const [field,host] of [['url','upload.wikimedia.org'],['source','commons.wikimedia.org']]){
  try{const u=new URL(p[field]);if(field==='url'?!permittedImageUrl(u):u.protocol!=='https:'||u.hostname!==host||u.username||u.password||u.port)errors.push(field+' fora da origem permitida: '+u.hostname);}catch{errors.push(field+' ausente ou inválida');}
 }
 return errors;
}
async function readManifest(){const a=JSON.parse((await fs.readFile(manifest,'utf8')).replace(/^\uFEFF/,''));if(!Array.isArray(a))throw Error('O manifesto deve ser uma lista de fotos.');return a;}
if(process.argv.includes('--conferir')){const list=await readManifest();const approved=list.filter(x=>x.approved===true);const valid=approved.filter(x=>!photoIssues(x).length);console.log('Locais no manifesto:',list.length,'| Fotos aprovadas:',approved.length,'| Aprovadas válidas:',valid.length);for(const p of approved){const issues=photoIssues(p);if(issues.length)console.log(p.name+': '+issues.join('; '));}process.exit(0);}
await fs.mkdir('dados',{recursive:true});
if(!process.argv.includes('--aplicar')){let old=[];try{old=await readManifest();}catch{};let result=[];for(const p of cat){let prev=old.find(x=>x.id===p.id&&x.url&&!photoIssues(x).length);if(prev){result.push(prev);continue;}let row={id:p.id,name:p.name,approved:false};const prior=old.find(x=>x.id===p.id);if(prior?.coordinateApproved===true&&Number.isFinite(prior.latitude)&&Number.isFinite(prior.longitude)){Object.assign(row,{latitude:prior.latitude,longitude:prior.longitude,coordinateSource:prior.coordinateSource,coordinateApproved:true});}try{let names=[];let wikiError='';try{const wiki=await api('pt.wikipedia.org',{action:'query',titles:p.wiki,redirects:'1',prop:'pageimages|coordinates',piprop:'name',pilicense:'free',coprimary:'primary'});const article=wiki.query?.pages?.[0];if(article?.pageimage)names.push('File:'+article.pageimage);const coord=article?.coordinates?.[0];if(!row.coordinateApproved&&coord&&coord.lat>=-13.1&&coord.lat<=-12.6&&coord.lon>=-38.8&&coord.lon<=-38.25){row.latitude=coord.lat;row.longitude=coord.lon;row.coordinateSource='https://pt.wikipedia.org/wiki/'+encodeURIComponent(article.title.replace(/ /g,'_'));row.coordinateApproved=false;}}catch(e){wikiError=e.message;}
const pick=pages=>{for(const page of pages??[]){const im=page.imageinfo?.[0],m=im?.extmetadata??{},license=plain(m.LicenseShortName?.value),credit=plain(m.Artist?.value);if(!im?.thumburl||!credit||!/^image\/(jpeg|png|webp)$/.test(im.mime??'')||!(/^(CC BY(?:-SA)? [1-4]\.[05]|CC0|Public domain)/i.test(license)))continue;const candidate={...row,url:im.thumburl,source:im.descriptionurl,credit,license,licenseUrl:m.LicenseUrl?.value??'',file:page.title};if(photoIssues(candidate).length)continue;row=candidate;return true;}return false;};
const info={prop:'imageinfo',iiprop:'url|extmetadata|mime',iiurlwidth:'900',iiextmetadatafilter:'LicenseShortName|LicenseUrl|Artist'};
if(names.length){const d=await api('commons.wikimedia.org',{action:'query',titles:names.join('|'),...info});pick(d.query?.pages);}
if(!row.url){const queries=[`"${p.name}" Salvador`,`${p.wiki.replace(/_/g,' ')} Bahia`];for(const q of [...new Set(queries)]){const d=await api('commons.wikimedia.org',{action:'query',generator:'search',gsrnamespace:'6',gsrlimit:'12',gsrsearch:q,...info});if(pick(d.query?.pages))break;}}
if(!row.url)row.error=wikiError||'Nenhuma candidata com licença e autoria reconhecidas';}catch(e){row.error=e.message;}result.push(row);console.log(p.name,row.url?'candidata localizada — revisar':'sem candidata: '+(row.error??'motivo desconhecido'));await delay(350);}
await fs.writeFile(manifest,JSON.stringify(result,null,2));
const embedded=JSON.stringify(result).replace(/</g,'\\u003c');
await fs.writeFile('dados/fotos-revisao.html',`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Revisão de fotos</title><style>body{font:16px system-ui;margin:24px;background:#f8f9ff;color:#004163}article{padding:14px;border:1px solid #bccad0;border-radius:12px;background:white}img{width:100%;height:180px;object-fit:cover}label{display:block;margin:8px 0}button{padding:12px;border:0;border-radius:8px;background:#006a61;color:white;cursor:pointer}#grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}</style><h1>Revisar fotos e coordenadas</h1><p>Marque somente imagens que retratam o local correto e possuem licença válida. Confira as coordenadas no mapa. Não aprove automaticamente.</p><button id="save">Baixar manifesto revisado</button><p>Substitua dados/fotos-revisao.json pelo arquivo baixado.</p><div id="grid"></div><script>const data=${embedded};const grid=document.getElementById('grid');for(const item of data){const a=document.createElement('article');const title=document.createElement('h3');title.textContent=item.name;a.append(title);if(item.url){const im=document.createElement('img');im.src=item.url;im.alt=item.name;a.append(im);const credit=document.createElement('p');credit.textContent=item.credit+' · '+item.license;a.append(credit);const link=document.createElement('a');link.href=item.source;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Arquivo e licença';a.append(link);const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=item.approved===true;c.onchange=()=>item.approved=c.checked;l.append(c,' Foto correta e licenciada');a.append(l);}else{a.append('Sem foto localizada. ');}if(Number.isFinite(item.latitude)&&Number.isFinite(item.longitude)){const l=document.createElement('label'),c=document.createElement('input');const m=document.createElement('a');m.href='https://www.openstreetmap.org/?mlat='+item.latitude+'&mlon='+item.longitude+'#map=17/'+item.latitude+'/'+item.longitude;m.target='_blank';m.rel='noopener noreferrer';m.textContent='Conferir localização';a.append(m);c.type='checkbox';c.checked=item.coordinateApproved===true;c.onchange=()=>item.coordinateApproved=c.checked;l.append(c,' Coordenadas corretas');a.append(l);}grid.append(a);}document.getElementById('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='fotos-revisao.json';a.click();};</script></html>`);console.log('Abra dados/fotos-revisao.html e baixe o manifesto revisado. Substitua o JSON em dados e execute --aplicar.');process.exit(0);}
const list=await readManifest();
const key=process.env.SUPABASE_SERVICE_ROLE_KEY,url=process.env.SUPABASE_URL;
if(!key||!url)throw Error('Credenciais locais ausentes');
const headers={apikey:key,'Content-Type':'application/json',...(key.startsWith('eyJ')?{Authorization:`Bearer ${key}`}:{})};
await fs.mkdir('public/photos',{recursive:true});
let applied=0,coords=0,invalid=0,failed=0;
const selected=list.filter(x=>x.approved===true||x.coordinateApproved===true);
console.log('Fotos marcadas como aprovadas:',list.filter(x=>x.approved===true).length);
async function update(id,body){
 const r=await fetch(`${url}/rest/v1/tourist_places?id=eq.${encodeURIComponent(id)}`,{method:'PATCH',headers:{...headers,Prefer:'return=representation'},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw Error('Supabase HTTP '+r.status);
 const updated=await r.json();if(!Array.isArray(updated)||updated.length!==1)throw Error('registro do catálogo não encontrado no Supabase');
}
async function download(photoUrl){
 if(!permittedImageUrl(photoUrl))throw Error('URL fora da origem permitida');
 for(let attempt=0;attempt<3;attempt++){
  let next=photoUrl,r;
  for(let hop=0;hop<=5;hop++){
   if(!permittedImageUrl(next))throw Error('redirecionamento fora da origem permitida');
   r=await fetch(next,{headers:{'User-Agent':userAgent},signal:AbortSignal.timeout(25000),redirect:'manual'});
   if(![301,302,303,307,308].includes(r.status))break;
   const location=r.headers.get('location');if(!location||hop===5)throw Error('redirecionamento inválido ou excessivo');next=new URL(location,next).href;
  }
  if([429,503].includes(r.status)&&attempt<2){const n=Number(r.headers.get('retry-after'));if(n>120)throw Error('limite temporário HTTP '+r.status+' — tente novamente mais tarde');await delay(Math.max(5,n||10)*1000);continue;}
  if(!r.ok)throw Error('download HTTP '+r.status);
  if(!permittedImageUrl(r.url))throw Error('redirecionamento fora da origem permitida');
  const mime=r.headers.get('content-type')?.split(';')[0];const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[mime];if(!ext)throw Error('formato de imagem não aceito: '+mime);
  const b=Buffer.from(await r.arrayBuffer());if(!b.length||b.length>8_000_000)throw Error('tamanho da imagem inválido');
  return {b,ext};
 }
 throw Error('limite de tentativas');
}
for(const p of selected){
 if(!cat.some(x=>x.id===p.id)){invalid++;console.log('IGNORADO:',p.name,'— ID fora do catálogo');continue;}
 const coordinate=p.coordinateApproved===true&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude)&&p.latitude>=-13.1&&p.latitude<=-12.6&&p.longitude>=-38.8&&p.longitude<=-38.25&&String(p.coordinateSource??'').startsWith('https://');
 const location=coordinate?{latitude:p.latitude,longitude:p.longitude,coordinate_source:p.coordinateSource}:{};
 if(p.approved===true){
  const issues=photoIssues(p);
  if(issues.length){invalid++;console.log('IGNORADO:',p.name,'—',issues.join('; '));}
  else{
   try{const {b,ext}=await download(p.url);const file=`${p.id}.${ext}`;await fs.writeFile(`public/photos/${file}`,b);
    await update(p.id,{...location,photo_url:`/photos/${file}`,photo_credit:p.credit,photo_source:p.source,photo_license:p.license+(p.licenseUrl?' · '+p.licenseUrl:'')});
    applied++;if(coordinate)coords++;console.log('INSTALADA:',p.name);await delay(800);continue;
   }catch(e){failed++;console.log('FALHA:',p.name,'—',e.message);}
  }
 }
 if(coordinate){try{await update(p.id,location);coords++;}catch(e){failed++;console.log('FALHA coordenadas:',p.name,'—',e.message);}}
}
console.log('Fotos instaladas:',applied,'| Coordenadas atualizadas:',coords,'| Manifestos inválidos:',invalid,'| Falhas:',failed);
if(invalid)console.log('Para procurar novas candidatas nos registros inválidos, execute fotos.mjs sem --aplicar e revise o novo manifesto.');
