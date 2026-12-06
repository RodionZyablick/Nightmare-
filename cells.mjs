import { clamp, lerp } from './field.mjs';
const hues={pearl:0,violet:1,silver:2,amber:3,rose:4,blue:5,pine:6,shore:7,wood:8,ivory:9,ember:10,night:11,lilac:12,iris:13,hot:14,bloom:15,lavender:16,seal:17,sealhot:18,moon:19};
const stops=[
  [[10,7,14],[124,114,154],[248,244,255]],
  [[12,7,22],[97,63,147],[224,188,250]],
  [[10,9,17],[79,73,99],[204,200,223]],
  [[16,9,14],[135,76,67],[251,200,146]],
  [[14,6,16],[98,52,99],[217,152,186]],
  [[8,9,23],[52,60,116],[158,174,227]],
  [[12,8,25],[75,55,129],[184,164,232]],
  [[13,12,24],[106,99,145],[218,218,237]],
  [[12,8,17],[74,50,92],[177,146,190]],
  [[12,10,18],[137,129,148],[255,249,249]],
  [[11,1,6],[104,15,44],[250,93,119]],
  [[7,3,24],[91,55,191],[183,141,255]],
  [[9,7,18],[125,111,172],[238,229,255]],
  [[7,6,16],[108,83,159],[222,198,249]],
  [[20,12,24],[204,176,221],[255,252,246]],
  [[11,5,14],[151,83,137],[255,211,226]],
  [[8,6,15],[145,112,172],[244,221,252]],
  [[11,4,9],[119,22,48],[250,104,129]],
  [[18,4,9],[182,49,69],[255,198,165]],
  [[8,11,20],[141,159,193],[232,245,255]],
];
export const LIGHT_STEPS=18;
const steps=LIGHT_STEPS;
const WASH_TONES=[[88,80,117],[89,48,116],[148,108,192],[194,117,159],[176,162,181]];
const WASH_LEVELS=[.071,.15,.265,.39,.53,.67];
const washCodes=['\x1b[40m',...WASH_TONES.flatMap(tone=>WASH_LEVELS.map(level=>'\x1b[48;2;'+tone.map(v=>Math.round(v*level)).join(';')+'m'))];
function washCode(wash,hue){
  if(wash<.070)return 0;
  const band=Math.min(5,Math.floor((wash-.070)/.103));
  const temp=hue==='hot'||hue==='ivory'?4:hue==='bloom'||hue==='rose'||hue==='seal'||hue==='sealhot'?3:
    hue==='night'||hue==='violet'?1:hue==='iris'||hue==='lavender'?2:0;
  return 1+6*temp+band;
}
const codes=stops.flatMap(triple=>Array.from({length:steps},(_,i)=>{
  const t=i/(steps-1),lo=t<.47?0:1,k=t<.47?t/.47:(t-.47)/.53;
  return '\x1b[38;2;'+triple[lo].map((v,j)=>Math.round(lerp(v,triple[lo+1][j],k))).join(';')+'m';
}));
const tonal={bone:'..:;i|+=O#',silhouette:'..:;:+vvi|',shoreline:'..:_,;--=_',masonry:'.:i]|O0#0',lake:'..:,-=_==~',branch:'..:;i|||/',spires:'..:;i+|x0@*',floor:'..:;i+xx0#',mist:'..::...:::;;i',pine:'.:;i:;+vVY#',trunk:'..:;i||/|',water:'.:,::--==_',ring:'..:--==++',pane:'.::;i+*+#',bank:'.,:;::=+*#',brow:'..:;:;i==*',lash:'...;iv/|#',sky:'...::::;;i',spray:'..:;i||*#'};
const alphabet={ink:'.,:',digits:'00000011000100@%01001',skin:'.:;i012356',wood:'.:;i01256789',air:'..:012345',glass:'/\\<+X77#01',rim:'01235789'};
export class Cells{
  constructor(columns,rows){
    this.columns=columns;this.rows=rows;
    // Fit the camera to the real cell grid. On very wide panes, lift the vertical
    // framing instead of putting a small, portrait-shaped stage in the middle.
    this.halfX=1.135;
    this.halfY=clamp((rows*2.00/columns)*this.halfX,.65,2.60);
    this.step=2*this.halfX/columns;
    this.stepY=2*this.halfY/rows;
    this.detail=clamp((Math.min(columns,rows*2.8)-48)/77);
    this.glyphs=new Uint16Array(columns*rows);this.colors=new Uint16Array(columns*rows);this.background=new Uint8Array(columns*rows);
  }
  paint(i,lum,hue,material,grain,fixedGlyph,wash=0){
    this.background[i]=washCode(wash,hue);
    lum=clamp(lum);
    if(lum<.051){this.glyphs[i]=0;return;}
    const level=Math.min(steps-1,Math.floor(lum*steps));
    const s=material==='skin' && lum<.22?alphabet.ink:
      material==='digits' && lum<.27?'.:i012':alphabet[material]||alphabet.digits;
    const ramp=tonal[material];
    this.glyphs[i]=fixedGlyph?fixedGlyph.charCodeAt(0):ramp?ramp.charCodeAt(Math.min(ramp.length-1,Math.floor(lum*ramp.length))):s.charCodeAt(Math.floor(grain*s.length));
    this.colors[i]=(hues[hue]??0)*steps+level;
  }
  stroke(i,g,lum=.95){
    this.glyphs[i]=g.charCodeAt(0);
    this.colors[i]=Math.min(steps-1,Math.floor(clamp(lum)*steps));
  }
  ansi(){
    const chunks=['\x1b[H\x1b[40m'];let old=-1,oldBg=0;
    for(let y=0;y<this.rows;y++){
      if(y)chunks.push(`\x1b[${y+1};1H`);
      let part='';
      for(let x=0;x<this.columns;x++){
        const i=y*this.columns+x,g=this.glyphs[i],c=this.colors[i],bg=this.background[i];
        if(bg!==oldBg){chunks.push(part);part=washCodes[bg];oldBg=bg;}
        if(g&&c!==old){chunks.push(part);part=codes[c];old=c;}
        part+=g?String.fromCharCode(g):' ';
      }
      chunks.push(part);
    }
    return chunks.join('');
  }
}
