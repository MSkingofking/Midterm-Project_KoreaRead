const fs=require('node:fs');
const path=require('node:path');
const sharp=require('sharp');

async function main(){
 const dir=path.join(process.env.USERPROFILE,'.codex','generated_images','01a11498-dd5e-71c3-a9ec-644c3b6e17e7');
 const files=fs.readdirSync(dir).map(name=>({name,file:path.join(dir,name),time:fs.statSync(path.join(dir,name)).mtimeMs})).filter(x=>x.name.endsWith('.png')&&x.time>=new Date('2026-10-21T06:20:00+09:00').getTime()).sort((a,b)=>a.time-b.time);
 const out=path.join(__dirname,'contact');fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'index.json'),JSON.stringify(files.map(x=>x.name),null,2));
 for(let start=0;start<files.length;start+=20){
  const group=files.slice(start,start+20),width=1200,height=4*350;
  const layers=[];
  for(let i=0;i<group.length;i++){
   const x=(i%5)*240,y=Math.floor(i/5)*350;
   const img=await sharp(group[i].file).resize(228,310,{fit:'cover'}).toBuffer();
   layers.push({input:img,left:x+6,top:y+30});
   const label=`${start+i+1} · ${group[i].name.slice(5,13)}`;
   layers.push({input:Buffer.from(`<svg width="240" height="30"><rect width="240" height="30" fill="white"/><text x="8" y="21" font-family="Arial" font-size="18" fill="black">${label}</text></svg>`),left:x,top:y});
  }
  await sharp({create:{width,height,channels:3,background:'#e9edf3'}}).composite(layers).jpeg({quality:82}).toFile(path.join(out,`sheet-${Math.floor(start/20)+1}.jpg`));
 }
 console.log(files.length+' images, '+Math.ceil(files.length/20)+' sheets');
}
main().catch(e=>{console.error(e);process.exitCode=1});
