import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DURATION,RUPTURE,RECOIL,SHUT} from './timeline.mjs';
import {clamp,smooth,TAU} from './field.mjs';
export const RATE=24000;
const nFrames=DURATION*RATE;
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
const CUES=[
 {at:8.64,len:.16,kind:'micro',gain:.042,pan:-.22},
 {at:RUPTURE,len:.72,kind:'crack',gain:.23,pan:.11},
 {at:9.14,len:.64,kind:'trail',gain:.093,pan:-.35},
 {at:13.90,len:1.17,kind:'water',gain:.054,pan:.31},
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
  case 'crack': return hit*tail*(Math.exp(-t*58)*.74*b+.40*Math.exp(-t*16)*h
     +.64*Math.exp(-t*10)*sin(92-35*t,t)+Math.exp(-t*17)*.21*sin(1040-190*t,t));
  case 'micro': return hit*tail*Math.exp(-t*34)*(.6*h+.22*sin(1635-475*t,t));
  case 'recoil': return Math.sin(Math.PI*t/len)**2*(.58*h+.40*low+.55*sin(123-116*t,t));
  case 'pulse': return hit*tail*(.79*Math.exp(-t*14)*sin(75-27*t,t)+.26*Math.exp(-t*34)*sin(112,t));
  case 'close': return hit*tail*Math.exp(-t*26)*(.64*sin(108-71*t,t)+.31*h);
  case 'breath': return Math.sin(Math.PI*t/len)**2*(.94*h+.20*b);
  case 'water': return hit*tail*(.68*sin(208-95*t,t)*Math.exp(-4.6*t)+.16*sin(402,t)*Math.exp(-6.1*t));
  default: return hit*tail*Math.exp(-t*8)*(.38*h+.18*b+.17*sin(1109-180*t,t));
 }
}
export function synthesizeTracks(stems=false){
 const mix=wave(),music=stems?wave():null,fx=stems?wave():null;
 let seed=0x44011ddd,mid=0,low=0;
 for(let i=0;i<nFrames;i++){
  const t=i/RATE;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const n=seed/2147483648-1;mid+=.073*(n-mid);low+=.008*(n-low);
  let l=0,r=0,left=0,right=0;
  const hush=1-.87*strip(t,17.38,17.63,17.93,18.08);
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
   left+=e*(.87-.32*cue.pan);right+=e*(.87+.32*cue.pan);
  }
  const fence=smooth(0,.05,t)*(1-smooth(DURATION-.12,DURATION,t));
  if(stems){write(music,i,fence*l,fence*r);write(fx,i,fence*left,fence*right);}
  write(mix,i,fence*(l+left),fence*(r+right));
 }
 return {mix,music,fx};
}
const POWERSHELL="$ErrorActionPreference='Stop';$m=[System.IO.MemoryStream]::new();[Console]::OpenStandardInput().CopyTo($m);$m.Position=0;$p=[System.Media.SoundPlayer]::new($m);try{$p.Load();$p.PlaySync()}finally{$p.Dispose();$m.Dispose()}";
function backends(){
 const ff={command:'ffplay',args:['-nodisp','-autoexit','-loglevel','error','-f','wav','-i','pipe:0']};
 if(process.platform==='win32')return [{command:join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),args:['-NoLogo','-NoProfile','-NonInteractive','-Command',POWERSHELL]},ff];
 if(process.platform==='darwin')return [{command:'/usr/bin/afplay',args:[],file:true},ff];
 return [{command:'aplay',args:['-q','-']},{command:'paplay',args:[]},ff];
}
export function createAudio(){
 const wave=synthesizeTracks().mix,choices=backends();
 let generation=0,cycle=-1,backend=0,elapsed=0,child=null,folder,closed=false,unavailable=false,timeout;
 function stop(){
  generation++;cycle=-1;clearTimeout(timeout);
  if(child){child.stdin?.destroy();try{child.kill('SIGKILL');}catch{}child=null;}
 }
 function launch(index,tag,startTime){
  if(closed||tag!==generation)return;
  if(index>=choices.length){unavailable=true;return;}
  const choice=choices[index];
  const sample=Math.min(nFrames,Math.max(0,Math.floor((elapsed%DURATION+(Date.now()-startTime)/1000)*RATE)));
  if(sample>=nFrames-10)return;
  const length=nFrames-sample,buf=Buffer.concat([header(length),wave.subarray(44+sample*4)]);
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
   const n=Math.floor(now/DURATION);
   if(cycle===n)return;
   stop();cycle=n;elapsed=now;launch(backend,generation,Date.now());
  },
  pause:stop,
  restart(){stop();elapsed=0;},
  close(){if(!closed){closed=true;stop();if(folder)try{rmSync(folder,{recursive:true,force:true});}catch{}}return unavailable;},
 };
}
