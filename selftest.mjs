import assert from 'node:assert/strict';
import {LIGHT_STEPS} from "./cells.mjs";
import {render,portal} from './scene.mjs';
import {eye,pupilRadius,eyelids,IRIS_RADIUS} from './eye.mjs';
import {timeline,RUPTURE,FULL_FOREST,RECOIL,RETURN_END,SHUT} from './timeline.mjs';
import {prepareFracture,foregroundShard} from './fracture.mjs';
const strip=/\x1b\[[0-?]*[ -/]*[@-~]/g;
const rowMark=/\x1b\[\d+;1H/g;
const t0=timeline(0);
assert.equal(eye(t0.gazeX,t0.gazeY,t0,.65,.01).lum<.11,true);
const rx=.18,[top]=eyelids(rx,t0.aperture);
const scan=Array.from({length:130},(_,n)=>{
 const x=rx-.18+n*.003;
 return Array.from({length:18},(_,j)=>eye(x,top-.046-j*.009,t0,.74,.015));
}).flat();
assert(scan.filter(v=>v.mat==='lashMask'&&v.lum<.08).length>30);
assert(scan.filter(v=>v.lum>.40).length>30);
assert(timeline(7.10).aperture<.05 && timeline(8.43).aperture>.97);
assert(timeline(20.7).aperture<.05 && timeline(21.95).aperture>.97);
assert(pupilRadius(timeline(4.5))<pupilRadius(t0)*.80);
assert(prepareFracture(timeline(8.58)).length>0);
assert(timeline(9.03).flash>.85);
assert(portal(0,0,timeline(RUPTURE-.0001))<0);
assert(portal(0,0,timeline(9.18))>0);
assert(portal(.60,0,timeline(9.93))<0);
assert(portal(.08,-.42,timeline(10.1))<0,'irregular notch remains in the opening');
assert(foregroundShard(timeline(9.23),2,0,0)?.vertices.length===4);
const phases=[0,2.72,6.95,8.57,9.03,9.23,9.80,10.47,14.1,19.92,20.68,21.92];
function delta(a,b){
 let sum=0;for(let i=0;i<a.glyphs.length;i++)sum+=Math.abs((a.glyphs[i]?a.colors[i]%18:0)-(b.glyphs[i]?b.colors[i]%18:0));
 return sum/(a.glyphs.length*17);
}
for(const [w,h] of [[48,15],[80,24],[160,45],[192,54],[144,128],[240,30],[246,67]]){
 const [first,...rest]=phases.map(t=>render(t,w,h));
 for(const f of [first,...rest]){
  assert(f.glyphs.every(g=>g===0||g>=32&&g<=126));
  const rows=f.ansi().split(rowMark).map(l=>l.replace(strip,''));
  assert.equal(rows.length,h);
  assert(rows.every(l=>l.length===w));
 }
 assert.deepEqual(first.glyphs,render(22,w,h).glyphs);
 assert.deepEqual(first.colors,render(22,w,h).colors);
 for(const t of [FULL_FOREST,RECOIL,RETURN_END,SHUT,22]){
  const a=render(t-.0001,w,h),b=render(t+.0001,w,h);
  assert(delta(a,b)<.09,'unexpected hard cut at '+t);
 }
 const edge=new Set();
 first.glyphs.forEach((g,i)=>{if(g&&first.colors[i]%18>5)edge.add(i%w)});
 assert(edge.size>w*.85);
 assert(rest[7].glyphs.filter(g=>g!==0).length>w*h*.21);
}
console.log('PASS: 7 grids, dark lashes, glints and real blinking, angular opening, shard flight, continuous scene boundaries and seamless loop');
assert.equal(IRIS_RADIUS,.552);
assert((.695-IRIS_RADIUS)/.695>.20);
assert(Math.abs(pupilRadius(t0)-.330)<.025);
const p=(x,y)=>eye(x,y,t0,.8,.015);
assert(p(t0.gazeX+.49,t0.gazeY).irisMask>.90);
assert(p(t0.gazeX+.58,t0.gazeY).irisMask<.10);
assert(p(t0.gazeX-.11,t0.gazeY-.14).spec>.85,'bright corneal reflection with dark neighboring pupil');
assert(p(t0.gazeX,t0.gazeY).lum<.09);
const glare=[];for(let x=-.85;x<.75;x+=.012){
 const [a,b]=eyelids(x,t0.aperture);
 for(const y of [a-.05,a-.074,a-.10,b+.044,b+.064,b+.085]){
  const q=p(x,y);if(q.spec>.3&&q.inner<.25)glare.push(q.spec);
 }
}
assert(glare.length>24&&Math.max(...glare)>.52,'separate glints across eyelid ridges');
for(const [w,h] of [[160,45],[192,54],[256,72]]){
 assert.equal(w*6/h/12,16/9);
 const f=render(0,w,h),b=f.background;
 assert(b.some(n=>n>0)&&b[0]===0&&b[w-1]===0&&b[b.length-1]===0);
 assert(new Set(b).size>7&&new Set(f.colors).size>39);
 assert(f.ansi().includes('\x1b[48;2;'));
 assert.deepEqual(f.background,render(22,w,h).background);
}
console.log('PASS: smaller iris, black pupil, independent glints on lens and lids, truecolor fill, three exact 16:9 grids');
const {groveView,grovePhase,lunarLight}=await import('./grove.mjs');
const {Cells}=await import('./cells.mjs');
assert(timeline(17.67).pullback===0 && timeline(17.92).pullback===1);
assert(timeline(18.08).aperture>1.23 && timeline(18.24).gazeX<-.19 && timeline(18.45).gazeX>.19);
assert(timeline(18.04).mark>.95 && timeline(SHUT+.01).mark===0 && timeline(SHUT+.01).aperture<.05);
assert(timeline(18.77).aperture<timeline(18.69).aperture-.18,'single frustrated half-blink');
assert(timeline(18.94).aperture<timeline(18.86).aperture-.32,'second half-blink tightens');
assert(grovePhase(10.1).brand===0&&grovePhase(15.6).brand===1);
for(const [w,h] of [[80,24],[160,45],[192,54]]){
 const v=groveView(new Cells(w,h),timeline(15.8));
 assert(lunarLight(v.moon-.065,v.moonY-.006,v).disk>.55);
 const count=(f,y1,y2)=>f.glyphs.filter((g,i)=>{
  const row=Math.floor(i/w), hue=Math.floor(f.colors[i]/LIGHT_STEPS);
  return g&&row>=h*y1&&row<h*y2&&[17,18].includes(hue)&&f.colors[i]%LIGHT_STEPS>=5;
 }).length;
 assert(count(render(16.2,w,h),.03,.45)>=3,'stone mark is visible');
 assert(count(render(16.2,w,h),.63,1)>=2,'pond reflection is visible');
 assert(count(render(18.36,w,h),.33,.73)>=3,'visible seal in the pupil');
 assert.equal(count(render(19.31,w,h),0,1),0);
}
const {RATE,synthesizeTracks}=await import('./audio.mjs'),{mix,music,fx}=synthesizeTracks(true);
for(const track of [mix,music,fx]){
 assert.equal(track.readUInt32LE(24),RATE);
 assert.equal(track.readUInt16LE(22),2);
 assert.equal(track.length,RATE*22*4+44);
 assert.equal(track.readInt16LE(44),0);
 assert.equal(track.readInt16LE(track.length-2),0);
}
function peak(wav,t0,t1){
 let peak=0;for(let i=44+Math.round(t0*RATE)*4;i<44+Math.round(t1*RATE)*4;i+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(i)));
 return peak/32767;
}
assert(peak(fx,9.06,9.19)>.15 && peak(fx,17.7,18.1)>.10 && peak(fx,3,6)===0);
assert(peak(music,1,7)>.14 && peak(mix,0,22)<.85);
assert(mix.equals(synthesizeTracks().mix));
console.log('PASS: crescent, arch and water reflections, sharp recoil, saccades and split blinks, pupil mark, deterministic 22-second stereo music and effects');
