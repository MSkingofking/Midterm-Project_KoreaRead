/** Bundle the 25 user-supplied Local sign photos and Typecast voices for Android. */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');

const root=path.resolve(__dirname,'..');
const source=path.join(root,'design','local-quiz','source','korean_signs_codex');
const voice=path.join(root,'design','light','audio','typecast','local');
const target=path.join(root,'app','src','main','assets');
const en=require(path.join(root,'design','light','local-content.json'));
const ja=require('./local-ja.json');
const regions={'명동':'myeongdong','홍대':'hongdae','인사동':'insadong','성수':'seongsu'};
const signs=require(path.join(source,'signs.json'));
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const manifest={};

function bundle(relative,original){
 assert.ok(fs.statSync(original).size>1000,original);
 const destination=path.join(target,relative);
 fs.mkdirSync(path.dirname(destination),{recursive:true});
 if(!fs.existsSync(destination)||sha(destination)!==sha(original))fs.copyFileSync(original,destination);
 manifest[relative.replaceAll('\\','/')]=sha(destination);
}

assert.equal(signs.length,25);
assert.equal(new Set(signs.map(s=>s.id)).size,25);
assert.deepEqual(Object.keys(en).sort(),signs.map(s=>s.id).sort());
assert.deepEqual(Object.keys(ja).sort(),signs.map(s=>s.id).sort());
const output=signs.map(sign=>{
 const id=sign.id,english=en[id],japanese=ja[id];
 assert.ok(regions[sign.region]);
 assert.equal(english.wrong.length,2);
 assert.equal(japanese[1].length,2);
 assert.equal(sign.address,null);
 assert.ok(sign.map_search_url.startsWith('https://www.google.com/maps/search/?api=1&query='));
 const photo=path.resolve(source,sign.image_path);
 assert.ok(photo.startsWith(source+path.sep));
 bundle(`local/${id}.png`,photo);
 for(const gender of ['male','female'])bundle(`audio/local/${gender}/${id}.mp3`,path.join(voice,gender,`${id}.mp3`));
 return {id,regionId:regions[sign.region],korean:sign.store_name,roman:english.roman,
  enAnswer:english.answer,enWrong:english.wrong,enSummary:english.summary,
  jaAnswer:japanese[0],jaWrong:japanese[1],jaSummary:japanese[2],
  mapSearchUrl:sign.map_search_url,addressVerified:false};
});
bundle('local/seoul.jpg',path.join(root,'design','light','assets','seoul-local.jpg'));
const catalogFile=path.join(target,'local','catalog.json');
fs.writeFileSync(catalogFile,JSON.stringify({version:1,signs:output},null,2)+'\n');
manifest['local/catalog.json']=sha(catalogFile);
assert.equal(Object.keys(manifest).length,77);
fs.writeFileSync(path.join(root,'docs','CP-010-local-asset-hashes.json'),JSON.stringify(manifest,null,2)+'\n');
process.stdout.write('Validated and bundled 25 real photos, 50 Typecast MP3 files, and English/Japanese Local copy.\n');
