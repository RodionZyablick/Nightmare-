import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DURATION,RUPTURE,RECOIL,SHUT,PROLOGUE,FIRST_PASS,playbackPosition,BODY_RUNTIME,sceneTime} from './timeline.mjs';
import {POND_FLASH} from './grove.mjs';
import {LIGHTNING} from './pond.mjs';
import {clamp,smooth,TAU} from './field.mjs';
export const RATE=24000;
const nFrames=Math.round(BODY_RUNTIME*RATE);
const sin=(f,t)=>Math.sin(TAU*f*t);
const midi=n=>440*2**((n-69)/12);
const strip=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
const NOTES=[
 [0.38,2.8,[38,45,53]],[2.55,3.2,[38,48,52]],[5.10,3.4,[34,41,53]],
 [8.94,3.30,[38,45,51]],[11.10,3.6,[34,41,48]],[13.25,3.45,[37,44,52]],
 [15.45,2.28,[38,41,52]],[17.90,1.34,[38,40,50]],[20.08,1.91,[38,45,53]],
].map(([start,len,pitches])=>({start,len,f:pitches.map(midi)}));
const MOTIF=[
 [.88,62,.072],[1.57,65,.055],[2.69,60,.050],[4.36,57,.065],
 [6.02,58,.064],[8.43,64,.035],[10.26,62,.068],[11.91,65,.052],
 [12.73,60,.043],[14.39,61,.076],[15.19,64,.053],[16.48,58,.055],
 [18.04,63,.045],[18.31,65,.036],[18.53,61,.034],[19.03,60,.037],[21.22,62,.039],
].map(([start,n,gain])=>({start,f:midi(n),gain}));
const voicesKind=new Set(['moan','whimper','wail','sigh']);
const CUES=[
 {at:8.43,len:.59,kind:'stress',gain:.067,pan:-.24},
 {at:RUPTURE,len:.16,kind:'burst',gain:.32,pan:.06},
 {at:RUPTURE+.034,len:.293,kind:'spray',gain:.16,pan:-.50},
 {at:RUPTURE+.049,len:.250,kind:'spray',gain:.11,pan:.59},
 {at:13.90,len:1.17,kind:'water',gain:.054,pan:.31},
 {at:POND_FLASH,len:.42,kind:'seal',gain:.146,pan:.08},
 {at:15.90,len:1.48,kind:'bubbles',gain:.15,pan:-.20},
 {at:16.18,len:.38,kind:'splash',gain:.15,pan:-.73},
 {at:16.48,len:.49,kind:'splash',gain:.12,pan:.53},
 {at:15.97,len:.81,kind:'sigh',gain:.052,pan:.57},
 {at:16.45,len:1.28,kind:'moan',gain:.096,pan:-.66},
 {at:16.81,len:.44,kind:'splash',gain:.11,pan:-.14},
 {at:LIGHTNING+.035,len:.64,kind:'storm',gain:.15,pan:-.43},
 {at:16.86,len:1.24,kind:'whimper',gain:.118,pan:.68},
 {at:17.03,len:.89,kind:'sigh',gain:.052,pan:-.40},
 {at:17.14,len:.39,kind:'splash',gain:.14,pan:.39},
 {at:17.25,len:1.04,kind:'wail',gain:.114,pan:-.19},
 {at:17.31,len:.27,kind:'splash',gain:.075,pan:.69},
 {at:17.51,len:.36,kind:'undertow',gain:.13,pan:.05},
 {at:RECOIL-.10,len:.47,kind:'recoil',gain:.21,pan:0},
 {at:17.88,len:.56,kind:'breath',gain:.094,pan:.10},
 {at:18.042,len:.24,kind:'pulse',gain:.107,pan:-.11},
 {at:18.396,len:.20,kind:'pulse',gain:.122,pan:.08},
 {at:18.765,len:.24,kind:'pulse',gain:.136,pan:-.04},
 {at:19.064,len:.16,kind:'pulse',gain:.085,pan:0},
 {at:SHUT,len:.21,kind:'close',gain:.088,pan:0},
];
function header(frames){
 const b=Buffer.alloc(44);b.write('RIFF');b.writeUInt32LE(36+frames*4,4);b.write('WAVEfmt ',8);
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(RATE,24);
 b.writeUInt32LE(RATE*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);
 b.writeUInt32LE(frames*4,40);
 return b;
}
function wave(){const w=Buffer.alloc(44+nFrames*4);header(nFrames).copy(w);return w;}
function write(w,i,l,r){
 w.writeInt16LE(Math.round(32767*Math.max(-.92,Math.min(.92,l))),44+4*i);
 w.writeInt16LE(Math.round(32767*Math.max(-.92,Math.min(.92,r))),46+4*i);
}
function effect(kind,t,len,n,mid,low){
 const hit=smooth(0,.004,t), tail=1-smooth(len*.68,len,t);
 const h=mid-low,b=n-mid;
 switch(kind){
  case 'stress': {
   let grains=0;
   for(const [a,span] of [[.047,.052],[.177,.064],[.261,.035],[.35,.057],[.44,.034],[.514,.051]]){
    const d=t-a;
    if(d>=0&&d<span)grains+=strip(d,0,.003,span*.37,span)*(.25*b+.49*h+.26*sin(1207-430*d,d));
   }
   return (grains+.10*tail*sin(480+57*t,t)*Math.sin(Math.PI*t/len)**2)*1.28;
  }
  case 'burst': {
   const snap=hit*(1-smooth(.034,len,t));
   const ticks=hit*.96*Math.exp(-t*127)*b+.46*Math.exp(-Math.max(0,t-.016)*165)*smooth(.015,.017,t)*h;
   const body=hit*Math.exp(-t*27)*(.43*sin(157-540*t,t)+.55*low);
   const silver=hit*Math.exp(-t*37)*(.32*sin(1627-525*t,t)+.29*sin(2137-900*t,t));
   return snap*(ticks+body+silver);
  }
  case 'spray': {
   const groups=.39+.61*Math.sin(Math.PI*(t*42+Math.sin(t*13)))**6;
   return hit*tail*groups*(.35*b+.38*h+.22*sin(2286-1450*t,t))*Math.exp(-t*7);
  }
  case 'bubbles':{
   let s=0;
   for(const [at,f,d] of [[.005,99,.24],[.130,145,.29],[.300,91,.31],[.452,187,.19],[.515,101,.28],[.613,127,.20],[.811,79,.42],[1.06,110,.29],[1.21,87,.24]]){
    const u=t-at;
    if(u<0||u>d)continue;
    const env=strip(u,0,.026,d*.43,d);
    s+=env*(.52*sin(f-55*u,u)+.21*sin(1.42*f-60*u,u)+.63*low+.19*h);
   }
   return s;
 }
 case 'splash': return hit*tail*(Math.exp(-t*7.5)*(.55*h+.24*b+1.06*low)+.32*strip(t,.034,.069,.19,.28)*sin(159-183*t,t));
 case 'storm': return hit*tail*(1.34*low*(.65+.35*sin(19,t))+Math.exp(-t*14)*.60*h+.29*Math.exp(-5*t)*sin(49-35*t,t));
 case 'undertow': return Math.sin(Math.PI*t/len)**2*(1.2*low+.52*sin(64-72*t,t)+.42*h);
 case 'sigh': {
   const gate=strip(t,0,.13,len*.61,len), pulse=.42+.58*(.5+.5*sin(5.3,t));
   return gate*pulse*(1.12*h+.40*low+.12*sin(184-61*t,t));
 }
 case 'moan': case 'whimper': case 'wail': {
   // Formant synthesis: no recording of an actual person in distress.
   const fn=(a)=>{
    if(a<0||a>len*.95)return 0;
    const high=kind==='whimper', peak=kind==='wail';
    const bend=high?351+94*smooth(0,.15,a)-120*smooth(.14,.56,a):peak?176+165*smooth(0,.18,a)-143*smooth(.20,.49,a):103+33*smooth(0,.27,a)-30*smooth(.26,.81,a);
    const phase=TAU*(bend*a)+.64*sin(high?6.1:4.35,a);
    const formants=high?[.41,1,.32,.31,.15,.10]:peak?[.25,1,.58,.47,.22,.13]:[.63,.16,1,.32,.37,.12];
    const harmonic=formants.reduce((s,q,i)=>s+q*Math.sin(phase*(i+1)+i*.73),0);
    const env=strip(a,.008,.09,len*.55,len*.96)*(high?(.39+.61*(.5+.5*sin(4.4,a+.07))):1);
    return env*(.38*harmonic+.26*h+.29*low);
   };
   return .68*fn(t)+.36*fn(t-(kind==='whimper'?.075:.117))+.22*fn(t-.197)+.13*fn(t-.289);
 }
  case 'recoil': return Math.sin(Math.PI*t/len)**2*(.58*h+.40*low+.55*sin(123-116*t,t));
  case 'pulse': return hit*tail*(.79*Math.exp(-t*14)*sin(75-27*t,t)+.26*Math.exp(-t*34)*sin(112,t));
  case 'close': return hit*tail*Math.exp(-t*26)*(.64*sin(108-71*t,t)+.31*h);
  case 'seal': return hit*tail*(.86*Math.exp(-t*15)*sin(126-36*t,t)+.40*Math.exp(-t*22)*h);
  case 'breath': return Math.sin(Math.PI*t/len)**2*(.94*h+.20*b);
  case 'water': return hit*tail*(.68*sin(208-95*t,t)*Math.exp(-4.6*t)+.16*sin(402,t)*Math.exp(-6.1*t));
  default: return hit*tail*Math.exp(-t*8)*(.38*h+.18*b+.17*sin(1109-180*t,t));
 }
}
export function synthesizeTracks(stems=false){
 const mix=wave(),music=stems?wave():null,fx=stems?wave():null,voices=stems?wave():null,foley=stems?wave():null;
 let seed=0x44011ddd,mid=0,low=0;
 for(let i=0;i<nFrames;i++){
  const t=sceneTime(i/RATE);
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const n=seed/2147483648-1;mid+=.073*(n-mid);low+=.008*(n-low);
  let l=0,r=0,left=0,right=0,vl=0,vr=0;
  const hush=(1-.87*strip(t,17.38,17.63,17.93,18.08))*(1-.71*strip(t,16.10,16.32,17.53,17.70));
  for(const {start,len,f} of NOTES){
   const a=t-start;if(a<0||a>=len)continue;
   const env=hush*strip(a,0,Math.min(.72,len*.25),len-.72,len);
   const sway=.86+.14*sin(.28,a);
   const bass=.091*sin(f[0],a)+.034*sin(f[0]*2,a);
   const vo1=.040*Math.sin(TAU*f[1]*a+.31*sin(.4,a))+.025*sin(f[1]*2.001,a);
   const vo2=.033*Math.sin(TAU*f[2]*a+.36*sin(.34,a))+.020*sin(f[2]*2.004,a);
   l+=env*sway*(bass+vo1+vo2*.48+.020*sin(f[2]*.998,a));
   r+=env*sway*(bass+vo1*.49+vo2+.014*sin(f[1]*1.006,a));
  }
  for(const {start,f,gain} of MOTIF){
   const a=t-start;if(a<0||a>=2.17)continue;
   const note=d=>d<=0?0:smooth(0,.012,d)*Math.exp(-d*3.7)
    *(.77*sin(f,d)+.22*sin(f*2.004,d)+.17*Math.exp(-2*d)*sin(f*2.998,d));
   const end=1-smooth(1.93,2.17,a), k=gain*hush*end;
   const dry=note(a);
   l+=k*(dry+.36*note(a-.22)+.21*note(a-.46));
   r+=k*(.83*dry+.37*note(a-.29)+.21*note(a-.57));
  }
  for(const cue of CUES){
   const a=t-cue.at;if(a<0||a>=cue.len)continue;
   const e=cue.gain*effect(cue.kind,a,cue.len,n,mid,low);
   const el=e*(.87-.32*cue.pan),er=e*(.87+.32*cue.pan);
   if(voicesKind.has(cue.kind)){
    const echo=(d)=>a>d+.006?cue.gain*.32*effect(cue.kind,a-d,cue.len,n,mid,low):0;
    vl+=el+echo(.105)*(1+.31*cue.pan);
    vr+=er+echo(.156)*(1-.31*cue.pan);
   }else{left+=el;right+=er;}
  }
  const fence=smooth(0,.05,t)*(1-smooth(DURATION-.12,DURATION,t));
  if(stems){
   write(music,i,fence*l,fence*r);write(fx,i,fence*(left+vl),fence*(right+vr));
   write(voices,i,fence*vl,fence*vr);write(foley,i,fence*left,fence*right);
  }
  write(mix,i,fence*(l+left+vl),fence*(r+right+vr));
 }
 return {mix,music,fx,voices,foley};
}
export function synthesizePlayback(stems=false){
 const base=synthesizeTracks(stems), introFrames=Math.round(PROLOGUE*RATE);
 const frames=introFrames+nFrames;
 const tracks={mix:Buffer.alloc(44+frames*4),music:stems?Buffer.alloc(44+frames*4):null,fx:stems?Buffer.alloc(44+frames*4):null,voices:stems?Buffer.alloc(44+frames*4):null,foley:stems?Buffer.alloc(44+frames*4):null};
 for(const [key,w] of Object.entries(tracks))if(w){header(frames).copy(w);base[key].copy(w,44+introFrames*4,44);}
 for(let i=0;i<introFrames;i++){
  const t=i/RATE, tone=strip(t,.32,.92,1.74,2.19);
  const l=tone*(.047*sin(midi(38),t)+.025*sin(midi(50),t)+.012*sin(midi(57),t));
  const r=tone*(.047*sin(midi(38),t)+.023*sin(midi(50)+.38,t)+.013*sin(midi(57)+.61,t));
  const pulse=strip(t,1.20,1.33,1.63,1.96)*(.024*sin(52,t)+.013*sin(104,t));
  const scar=strip(t,.93,1.05,1.24,1.46)*(.012*sin(152,t)+.006*sin(308,t));
  write(tracks.mix,i,l+pulse+scar*.70,r+pulse+scar);
  if(stems){write(tracks.music,i,l,r);write(tracks.fx,i,pulse+scar*.70,pulse+scar);write(tracks.foley,i,pulse+scar*.70,pulse+scar);}
 }
 return tracks;
}
const POWERSHELL="$ErrorActionPreference='Stop';$m=[System.IO.MemoryStream]::new();[Console]::OpenStandardInput().CopyTo($m);$m.Position=0;$p=[System.Media.SoundPlayer]::new($m);try{$p.Load();$p.PlaySync()}finally{$p.Dispose();$m.Dispose()}";
function backends(){
 const ff={command:'ffplay',args:['-nodisp','-autoexit','-loglevel','error','-f','wav','-i','pipe:0']};
 if(process.platform==='win32')return [{command:join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),args:['-NoLogo','-NoProfile','-NonInteractive','-Command',POWERSHELL]},ff];
 if(process.platform==='darwin')return [{command:'/usr/bin/afplay',args:[],file:true},ff];
 return [{command:'aplay',args:['-q','-']},{command:'paplay',args:[]},ff];
}
export function createAudio(){
 const wave=synthesizePlayback().mix,choices=backends(),frames=Math.round(FIRST_PASS*RATE);
 let generation=0,cycle=-1,backend=0,elapsed=0,child=null,folder,closed=false,unavailable=false,timeout;
 function stop(){
  generation++;cycle=-1;clearTimeout(timeout);
  if(child){child.stdin?.destroy();try{child.kill('SIGKILL');}catch{}child=null;}
 }
 function launch(index,tag,startTime){
  if(closed||tag!==generation)return;
  if(index>=choices.length){unavailable=true;return;}
  const choice=choices[index];
  const position=playbackPosition(elapsed+(Date.now()-startTime)/1000);
  if(position.cycle!==cycle)return;
  const sample=Math.min(frames,Math.max(0,Math.floor(position.offset*RATE)));
  if(sample>=frames-10)return;
  const length=frames-sample,buf=Buffer.concat([header(length),wave.subarray(44+sample*4)]);
  let args=choice.args;
  try{
   if(choice.file){
    folder??=mkdtempSync(join(tmpdir(),'eye-track-'));
    const path=join(folder,'track.wav');writeFileSync(path,buf,{mode:0o600});args=[...args,path];
   }
   const instance=spawn(choice.command,args,{stdio:[choice.file?'ignore':'pipe','ignore','ignore'],windowsHide:true});
   let finished=false;child=instance;
   const finish=success=>{
    if(finished)return;finished=true;
    if(tag!==generation||closed)return;
    clearTimeout(timeout);if(child===instance)child=null;
    if(success){backend=index;return;}
    backend=index+1;launch(backend,tag,startTime);
   };
   instance.on('error',()=>finish(false));
   instance.on('close',code=>finish(code===0));
   instance.stdin?.on('error',()=>{});
   if(!choice.file)instance.stdin.end(buf);
   timeout=setTimeout(()=>{try{instance.kill('SIGKILL');}catch{}finish(false);},1000*(length/RATE+2.4));timeout.unref();
  }catch{launch(index+1,tag,startTime);}
 }
 return {
  advance(now){
   if(closed||unavailable||!Number.isFinite(now)||now<0)return;
   const n=playbackPosition(now).cycle;
   if(cycle===n)return;
   stop();cycle=n;elapsed=now;launch(backend,generation,Date.now());
  },
  pause:stop,
  restart(){stop();elapsed=0;},
  close(){if(!closed){closed=true;stop();if(folder)try{rmSync(folder,{recursive:true,force:true});}catch{}}return unavailable;},
 };
}
