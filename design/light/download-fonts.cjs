const fs=require('node:fs');const path=require('node:path');
async function load(name,url,index){
 const css=await (await fetch(url)).text();
 const urls=[...css.matchAll(/url\((https:\/\/[^)]+)\)/g)].map(x=>x[1]);
 const source=urls[index];if(!source)throw new Error(`No font URL for ${name}`);
 const output=path.join(__dirname,'assets',name+'.ttf');
 if(!fs.existsSync(output)){
  const response=await fetch(source);if(!response.ok)throw new Error(`Font ${name}: ${response.status}`);
  fs.writeFileSync(output,Buffer.from(await response.arrayBuffer()));
 }
 console.log(`${name}: ${fs.statSync(output).size} bytes`);
}
Promise.all([
 load('material-symbols-400','https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap',3),
 ...[400,500,600,700,800].map((weight,index)=>load(`inter-${weight}`,'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap',index))
]).catch(e=>{console.error(e);process.exitCode=1});
