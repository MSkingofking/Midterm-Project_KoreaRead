const fs=require('node:fs');
const path=require('node:path');
const sharp=require('sharp');

// Contact-sheet image numbers, checked against the pictured scene.
const sceneIds=[
 'subway','exit','busstop','transfer','platform',
 'taxi','parking','train_station','elevator','cafe',
 'emergency_exit','restaurant','coffee','noodles','snack_bar',
 'kimbap','shop','laundry','bakery','mart',
 'chicken','market','drinks','restroom','bookstore',
 'takeout','men','women','salon','hotel',
 'information','bank','lobby','atm','pharmacy',
 'post_office','hospital','repair','baggage_storage','clinic',
 'reception','shower','emergency_room','locker','entrance',
 'dentist','closed','eye_clinic','open','skin_clinic',
 'hours','health_center','no_entry','registration','no_smoking',
 'consultation','free_wifi','cashier','sold_out','caution'
];

async function main(){
 const out=path.join(__dirname,'signs');fs.mkdirSync(out,{recursive:true});
 const sourceDir=path.join(process.env.USERPROFILE,'.codex','generated_images','01a11498-dd5e-71c3-a9ec-644c3b6e17e7');
 const files=fs.readdirSync(sourceDir).map(name=>({name,file:path.join(sourceDir,name),time:fs.statSync(path.join(sourceDir,name)).mtimeMs})).filter(x=>x.name.endsWith('.png')&&x.time>=new Date('2026-10-21T06:20:00+09:00').getTime()).sort((a,b)=>a.time-b.time);
 const signs=JSON.parse(fs.readFileSync(path.join(__dirname,'../signs.json'),'utf8'));
 if(files.length!==60||sceneIds.length!==60)throw Error(`Expected 60 generated photos, got ${files.length}`);
 if(new Set(sceneIds).size!==60||sceneIds.some(id=>!signs.some(s=>s.id===id)))throw Error('Scene ids do not match signs.json');
 const manifest={};
 for(let i=0;i<60;i++){
  const id=sceneIds[i];
  await sharp(files[i].file).resize({width:768,withoutEnlargement:true}).jpeg({quality:79,mozjpeg:true}).toFile(path.join(out,id+'.jpg'));
  manifest[id]={source:files[i].name,sceneIndex:i+1};
 }
 fs.writeFileSync(path.join(out,'sources.json'),JSON.stringify(manifest,null,2));
 const decks=JSON.parse(fs.readFileSync(path.join(__dirname,'../decks.json'),'utf8'));
 for(const deck of decks){
  const source=path.join(__dirname,deck.photo);
  await sharp(source).resize({width:900,withoutEnlargement:true}).jpeg({quality:80,mozjpeg:true}).toFile(source.replace(/\.png$/i,'.jpg'));
 }
 console.log('Prepared '+sceneIds.length+' distinct sign photos.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
