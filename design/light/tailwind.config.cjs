const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../reference-stitch-light/stitch_korean_signboard_tinder_app/pure_pulse_light/DESIGN.md'),'utf8');
const colorBlock=source.match(/colors:\n([\s\S]*?)typography:/)?.[1]||'';
const colors={};
for(const line of colorBlock.split(/\r?\n/)){
 const match=line.match(/^  ([a-z][a-z-]*): '([^']+)'/);
 if(match)colors[match[1]]=match[2];
}
module.exports={
 content:[path.join(__dirname,'../reference-stitch-light/stitch_korean_signboard_tinder_app/**/code.html'),path.join(__dirname,'app.js')],
 theme:{extend:{
  colors,
  borderRadius:{DEFAULT:'1rem',lg:'2rem',xl:'3rem'},
  fontFamily:{body:['Inter','Arial','sans-serif'],'body-md':['Inter','Arial','sans-serif'],'body-sm':['Inter','Arial','sans-serif'],'body-lg':['Inter','Arial','sans-serif'],'label-sm':['Inter','Arial','sans-serif'],'label-md':['Inter','Arial','sans-serif'],'label-lg':['Inter','Arial','sans-serif'],'headline-sm':['Inter','Arial','sans-serif'],'headline-md':['Inter','Arial','sans-serif'],'headline-xl':['Inter','Arial','sans-serif'],'hangul-display':['Inter','Malgun Gothic','sans-serif'],'display-xl':['Inter','Arial','sans-serif']},
  fontSize:{'display-xl':['36px',{lineHeight:'44px'}],'headline-xl':['36px',{lineHeight:'44px'}],'headline-lg':['28px',{lineHeight:'36px'}],'headline-md':['20px',{lineHeight:'28px'}],'headline-sm':['20px',{lineHeight:'28px'}],'hangul-display':['32px',{lineHeight:'40px'}],'body-lg':['17px',{lineHeight:'26px'}],'body-md':['15px',{lineHeight:'22px'}],'body-sm':['13px',{lineHeight:'18px'}],'label-lg':['16px',{lineHeight:'22px'}],'label-md':['13px',{lineHeight:'16px'}],'label-sm':['11px',{lineHeight:'14px'}]},
 }},
 plugins:[require('../tools/node_modules/@tailwindcss/forms'),require('../tools/node_modules/@tailwindcss/container-queries')]
};
