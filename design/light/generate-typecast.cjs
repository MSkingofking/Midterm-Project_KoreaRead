const fs=require('node:fs');
const path=require('node:path');
const {TypecastClient}=require('../tools/node_modules/@neosapience/typecast-js');

const collection=process.argv.find(arg=>arg.startsWith('--collection='))?.slice(13)||'theme';
if(!['theme','local'].includes(collection))throw Error('Use --collection=theme or --collection=local.');
const signs=collection==='local'
 ?JSON.parse(fs.readFileSync(path.join(__dirname,'../local-quiz/source/korean_signs_codex/signs.json'),'utf8')).map(sign=>({id:sign.id,text:sign.store_name}))
 :JSON.parse(fs.readFileSync(path.join(__dirname,'signs.json'),'utf8'));
const gender=process.argv.find(arg=>arg.startsWith('--gender='))?.slice(9)||'male';
if(!['male','female'].includes(gender))throw Error('Use --gender=male or --gender=female.');
const baseAudioDir=path.join(__dirname,'audio','typecast');
const outputDir=collection==='local'?path.join(baseAudioDir,'local',gender):path.join(baseAudioDir,gender==='male'?'':'female');
const manifestPath=path.join(outputDir,'manifest.json');
const existingVoiceManifestPath=path.join(baseAudioDir,gender==='male'?'':'female','manifest.json');
const model='ssfm-v30';
const attribution={source:'api-page',generatedBy:'codex'};
const dryRun=process.argv.includes('--dry-run');
const force=process.argv.includes('--force');
const only=process.argv.find(arg=>arg.startsWith('--id='))?.slice(5);

function chooseSigns(){
 if(!only)return signs;
 const found=signs.find(sign=>sign.id===only);
 if(!found)throw Error(`Unknown sign ID: ${only}`);
 return [found];
}

async function voiceId(client,manifest){
 const existingVoiceManifest=fs.existsSync(existingVoiceManifestPath)?JSON.parse(fs.readFileSync(existingVoiceManifestPath,'utf8')):{};
 const requested=process.env[`TYPECAST_${gender.toUpperCase()}_VOICE_ID`]?.trim()||process.env.TYPECAST_VOICE_ID?.trim()||Object.values(manifest).find(entry=>entry.voice_id)?.voice_id||Object.values(existingVoiceManifest).find(entry=>entry.voice_id)?.voice_id;
 if(requested){
  const voice=await client.getVoiceV3(requested);
  if(!voice.models?.some(modelInfo=>modelInfo.version===model))throw Error(`Voice ${requested} does not support ${model}`);
  if(voice.gender&&voice.gender!==gender)throw Error(`Voice ${requested} is ${voice.gender}, but ${gender} was requested.`);
  return requested;
 }
 const recommendations=await client.recommendVoices(`A clear, neutral adult native Korean ${gender} voice for beginner Korean language learning, warm and easy to understand`,10);
 for(const candidate of recommendations){
  const voice=await client.getVoiceV3(candidate.voice_id);
  if(voice.gender===gender&&voice.models?.some(modelInfo=>modelInfo.version===model)){
   console.log(`Recommended ${gender} voice: ${voice.voice_name?.kor||voice.voice_name?.eng||candidate.voice_name} (${voice.voice_id}). Preview its Korean accent in the app.`);
   return voice.voice_id;
  }
 }
 const candidates=await client.getVoicesV3({model,gender});
 const fallback=candidates.find(voice=>voice.gender===gender&&voice.models?.some(modelInfo=>modelInfo.version===model));
 if(fallback){console.log(`Selected ${gender} voice: ${fallback.voice_name?.kor||fallback.voice_name?.eng} (${fallback.voice_id}). Preview its Korean accent in the app.`);return fallback.voice_id;}
 throw Error(`No ${gender} ssfm-v30 voice was found. Set TYPECAST_VOICE_ID from the Typecast API voice library.`);
}

async function main(){
 const selected=chooseSigns();
 const missing=selected.filter(sign=>force||!fs.existsSync(path.join(outputDir,sign.id+'.mp3')));
 console.log(`${signs.length} ${collection} cards; ${missing.length} ${gender} Typecast MP3 file(s) to generate${dryRun?' (dry run)':''}.`);
 if(dryRun||missing.length===0)return;
 const key=process.env.TYPECAST_API_KEY?.trim();
 if(!key)throw Error('TYPECAST_API_KEY is missing. Set it as an environment variable; do not put it in HTML or source code.');
 fs.mkdirSync(outputDir,{recursive:true});
 const client=new TypecastClient({apiKey:key,...attribution});
 const manifest=fs.existsSync(manifestPath)?JSON.parse(fs.readFileSync(manifestPath,'utf8')):{};
 const selectedVoice=await voiceId(client,manifest);
 for(const [index,sign] of missing.entries()){
  const destination=path.join(outputDir,sign.id+'.mp3');
  const temporary=path.join(outputDir,sign.id+'.tmp.mp3');
  try{
   const result=await client.generateToFile(temporary,{
    text:sign.text,
    voice_id:selectedVoice,
    model,
    language:'kor',
    output:{audio_format:'mp3',target_lufs:-16,remove_silence_ms:180}
   });
   const bytes=fs.readFileSync(temporary);
   const isMp3=bytes.subarray(0,3).toString('ascii')==='ID3'||(bytes[0]===0xff&&(bytes[1]&0xe0)===0xe0);
   if(bytes.length<500||!isMp3)throw Error(`Unexpected audio for ${sign.id}: SDK format=${result.format}, size=${bytes.length}, header=${bytes.subarray(0,4).toString('hex')}`);
   fs.renameSync(temporary,destination);
   manifest[sign.id]={text:sign.text,voice_id:selectedVoice,model,format:'mp3',duration:result.duration>0?result.duration:null,source:'api-page',generated_by:'codex'};
   fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
   console.log(`${index+1}/${missing.length} ${sign.id}: ${result.duration>0?result.duration.toFixed(2)+'s':bytes.length+' bytes'}`);
  }catch(error){
   if(fs.existsSync(temporary))console.error(`Diagnostic audio retained at ${temporary}`);
   const status=error?.statusCode?` (HTTP ${error.statusCode})`:'';
   throw Error(`Typecast failed for ${sign.id}${status}: ${error?.message||error}`);
  }
 }
 console.log('Typecast MP3 generation complete. Run: node design/light/build.cjs');
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
