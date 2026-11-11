const fs=require('node:fs');
const path=require('node:path');
const selected=require('./photo-manifest.json').map(({id,region,title})=>({id,region,title}));
const headers={'User-Agent':'ReadKoreaPrototype/0.1 (Wikimedia Commons photo research)'};
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function get(url){for(let attempt=0;attempt<6;attempt++){const r=await fetch(url,{headers});if(r.ok)return r;if(r.status!==429)throw Error(`${r.status} ${url}`);await pause(3000*(attempt+1));}throw Error(`Rate limited: ${url}`);}
async function main(){
 const items=selected;
 const u=new URL('https://commons.wikimedia.org/w/api.php');Object.entries({action:'query',titles:items.map(i=>i.title).join('|'),prop:'coordinates|imageinfo',iiprop:'url|extmetadata',iiurlwidth:1200,format:'json'}).forEach(([k,v])=>u.searchParams.set(k,v));
 const j=await (await get(u)).json();const byTitle=new Map(Object.values(j.query.pages).map(p=>[p.title,p]));
 fs.mkdirSync(path.join(__dirname,'photos'),{recursive:true});
 for(const item of items){
  const p=byTitle.get(item.title);if(!p)throw Error(`Missing ${item.title}`);
  const info=p.imageinfo[0],meta=info.extmetadata||{},photoUrl=info.thumburl||info.url;
  const response=await get(photoUrl);const bytes=Buffer.from(await response.arrayBuffer());
  if(!String(response.headers.get('content-type')).startsWith('image/')||bytes.length<10000)throw Error(`Not image ${item.id}`);
  fs.writeFileSync(path.join(__dirname,'photos',item.id+'.jpg'),bytes);
  Object.assign(item,{photo:`photos/${item.id}.jpg`,source:info.descriptionurl,license:meta.LicenseShortName?.value||'',licenseUrl:meta.LicenseUrl?.value||'',creator:meta.Artist?.value?.replace(/<[^>]*>/g,'').trim()||'',lat:p.coordinates?.[0]?.lat||null,lon:p.coordinates?.[0]?.lon||null,width:info.width,height:info.height});
  console.log(item.id,item.title,item.license,item.lat||'no coordinates');
  await pause(500);
 }
 fs.writeFileSync(path.join(__dirname,'photo-manifest.json'),JSON.stringify(items,null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
