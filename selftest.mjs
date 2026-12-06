import assert from 'node:assert/strict';
import {LIGHT_STEPS} from "./cells.mjs";
import {render,portal} from './scene.mjs';
import {eye,pupilRadius,eyelids,IRIS_RADIUS} from './eye.mjs';
import {timeline,RUPTURE,CRACK_START,BURST_TIME,FULL_FOREST,RECOIL,RETURN_END,SHUT} from './timeline.mjs';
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
assert(timeline(20.7).shut && timeline(21.95).shut);
assert(pupilRadius(timeline(4.5))<pupilRadius(t0)*.80);
assert(prepareFracture(timeline(8.58)).length>0);
assert(timeline(RUPTURE+.015).flash>.85);
assert.equal(prepareFracture(timeline(CRACK_START+.01)).length,0);
const drawn=t=>prepareFracture(timeline(t)).reduce((p,q)=>p+Math.sqrt(q.lengthSquared),0);
const crackSteps=[8.56,8.72,8.91,9.03].map(drawn);
assert(crackSteps.every((v,i)=>i===0||v>crackSteps[i-1]));
assert(Math.abs((FULL_FOREST-RUPTURE)-BURST_TIME)<1e-10 && BURST_TIME>=.3 && BURST_TIME<=.5);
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
 for(const t of [FULL_FOREST,RECOIL,RETURN_END,SHUT]){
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
const {BODY_RUNTIME,bodyTime,sceneTime}=await import('./timeline.mjs');
const {RATE,synthesizeTracks}=await import('./audio.mjs'),{mix,music,fx}=synthesizeTracks(true);
for(const track of [mix,music,fx]){
 assert.equal(track.readUInt32LE(24),RATE);
 assert.equal(track.readUInt16LE(22),2);
 assert.equal(track.length,Math.round(RATE*BODY_RUNTIME)*4+44);
 assert.equal(track.readInt16LE(44),0);
 assert.equal(track.readInt16LE(track.length-2),0);
}
function peak(wav,t0,t1){
 let peak=0;for(let i=44+Math.round(bodyTime(t0)*RATE)*4;i<44+Math.round(bodyTime(t1)*RATE)*4;i+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(i)));
 return peak/32767;
}
assert(peak(fx,RUPTURE+.002,RUPTURE+.055)>.115 && peak(fx,17.7,18.1)>.10 && peak(fx,3,6)===0);
assert(peak(fx,9.40,9.61)<.003,'shatter audio has died before the forest');
assert(peak(music,1,7)>.14 && peak(mix,0,22)<.85);
assert(mix.equals(synthesizeTracks().mix));
console.log('PASS: crescent, arch and water reflections, sharp recoil, saccades and split blinks, pupil mark, deterministic stereo music and effects');

const {renderPlayback}=await import('./scene.mjs');
const {PROLOGUE,FIRST_PASS,playbackPosition}=await import('./timeline.mjs');
const {synthesizePlayback}=await import('./audio.mjs');
for(const [w,h] of [[48,15],[80,24],[160,45],[192,54]]){
 const first=renderPlayback(0,w,h), slit=renderPlayback(.85,w,h);
 const full=render(0,w,h);
 const mark=renderPlayback(1.02,w,h), whites=f=>f.glyphs.filter((g,i)=>g&&Math.floor(f.colors[i]/LIGHT_STEPS)===9&&f.colors[i]%LIGHT_STEPS>=10).length;
 assert(whites(mark)>Math.max(6,whites(renderPlayback(.65,w,h))*1.8),'the white protective cross appears clearly in the prologue');
 const amount=c=>c.glyphs.filter(g=>g).length;
 assert.equal(amount(first),0);
 assert(amount(slit)>0&&amount(slit)<amount(full)*.48);
 assert(delta(renderPlayback(2.17,w,h),full)<.006,'prologue flows into original opening');
 assert.equal(renderPlayback(PROLOGUE,w,h).ansi(),full.ansi());
 assert.equal(amount(renderPlayback(FIRST_PASS,w,h)),0);
 assert.equal(renderPlayback(FIRST_PASS+.40,w,h).ansi(),render(.40,w,h).ansi());
 assert.equal(renderPlayback(FIRST_PASS+2.72,w,h).ansi(),render(2.72,w,h).ansi());
 assert(delta(renderPlayback(FIRST_PASS-.0001,w,h),renderPlayback(FIRST_PASS+.0001,w,h))<.09);
}
assert.deepEqual(playbackPosition(0),{cycle:0,offset:0});
assert.equal(playbackPosition(FIRST_PASS).cycle,1);
const intro=synthesizePlayback(true), introSamples=Math.round(PROLOGUE*RATE)*4;
for(const [k,base] of Object.entries({mix,music,fx})){
 assert.equal(intro[k].length,44+Math.round(FIRST_PASS*RATE)*4);
 assert(intro[k].subarray(44+introSamples).equals(base.subarray(44)),'original waveform must be unchanged');
}
assert(peak(intro.mix,0,.25)===0&&peak(intro.mix,.5,2.1)>.045&&peak(intro.mix,2.19,2.20)<.001);
console.log('PASS: once-only prologue, black-to-lid-to-open progression, fade to black with closed lid, seamless restart and preserved audio');

const {pondState,pondGeometry,pondPixel,pondRipple,SURGE_START,LIGHTNING,SINK,WATER_CUT}=await import('./pond.mjs');
assert(pondGeometry(15.94).strokes.length===0,'no figure before the surge');
assert(pondGeometry(WATER_CUT+.02).strokes.length===0,'surface closes and leaves no hands suspended');
assert(pondState(SURGE_START+.2).hands.filter(h=>h.lift>.13).length===1,'staggered first hand');
assert(pondState(17.19).hands.filter(h=>h.lift>.13).length>=5,'at least five hands emerging independently');
assert(pondState(17.51).hands.filter(h=>h.lift>.13).length===7,'seven fully separate origins');
assert(pondState(SINK+.08).hands[0].lift<pondState(SINK-.02).hands[0].lift,'water drags down the hands');
const mesh=pondGeometry(17.44);
const materials=new Set(mesh.strokes.map(x=>x.material));
assert.deepEqual([...materials].sort(),['bone','flesh','fragment','mud','tendon']);
assert(mesh.drops.length>5);
const visible=new Set();
for(let j=0;j<55;j++)for(let i=0;i<145;i++){
 const p=pondPixel(-.73+i*.010,-.46+j*.011,mesh,.010)?.hit;
 if(p)visible.add(p.hand);
}
assert(visible.size>=6,'computable separation by depth and placement');
assert(pondRipple(-.337,.045,pondGeometry(16.31),.010).maroon>.005);
for(const [w,h] of [[80,24],[160,45],[192,54]]){
 assert(delta(render(LIGHTNING-.027,w,h),render(LIGHTNING+.022,w,h))>.018,'storm reveals the other shore');
 assert(delta(render(16.19,w,h),render(17.40,w,h))>.008,'activity reads in the terminal grid');
}
assert(peak(fx,16.27,16.52)>.049,'water splashes audible');
assert(peak(fx,16.66,17.09)>.050,'distant simulated voices audible');
assert(peak(fx,17.33,17.65)>.065,'layered wail and undertow audible');
assert(peak(mix,15.89,17.71)<.38,'no sharp volume spike');
console.log('PASS: seven disembodied hands, broken fingers, muddy flare, runoff, staggered emergence and submersion, distant original voices.');

for(const sec of [19.251,19.55,19.91,20.17,20.47,20.9,21.5,21.99]){
 const s=timeline(sec);
 assert(s.shut&&s.aperture<.05,'held shut eye must not reopen');
 assert.equal(eye(s.gazeX,s.gazeY,{...s},.7,.02,false,1).inner,0,'no iris leakage');
}
assert(timeline(19.55).tremor>.25 && timeline(21.50).tremor===0);
assert(delta(render(19.36,192,54),render(19.39,192,54))>.006,'closed skin still moves visibly');
const late=timeline(18.42),makeup=Array.from({length:30},(_,i)=>{
 const x=.51+i*.013,[,y]=eyelids(x,late.aperture);
 return eye(x,y+.07,late,.6,.015).lowerInk;
});
assert(makeup.some(v=>v>.26),'liner is painted below the lid');
const sigilFrame=render(18.26,160,45);
assert(sigilFrame.glyphs.some((g,i)=>g&&[17,18].includes(Math.floor(sigilFrame.colors[i]/LIGHT_STEPS))),'red seal survives the cross reflection');
console.log('PASS: closed lids tremble without reopening; under-eye makeup stays outside the iris.');

const {gothicCross}=await import('./cross.mjs');
assert(gothicCross(.065,-.225,.025).form>.9 && gothicCross(.16,.20,.025).form<.4);
assert(gothicCross(0,.64,.025).ink>.70 && gothicCross(.13,.65,.025).shine>.65);
assert(delta(render(RUPTURE-.04,192,54),render(RUPTURE+.14,192,54))>.025,'shard field kicks in within a few frames');
console.log('PASS: white carved cross, progressive hairline and a 0.42 second shatter-to-forest cut.');
const {introTiming}=await import('./timeline.mjs'), {lidMotion}=await import('./eye.mjs');
for(let i=0;i<2200;i++){
 const frame=introTiming(i/1000);
 assert(!(frame.cross>0&&frame.open>0),'white silhouette must never overlap the opening lid');
}
assert.deepEqual(introTiming(1.22),{cross:0,open:0});
assert(introTiming(1.015).cross>.98 && introTiming(1.40).open>0);
for(const d of [.12,.21,.6,1.12]){
 const t=timeline(SHUT+d);
 assert(Math.abs(lidMotion(-.17,.34,-.046,t))<.0004,'cheek stays still');
 assert(eye(0,.00,t,.5,.022).inner===0);
}
assert(timeline(SHUT+.17).tremor>timeline(SHUT+.58).tremor &&
 timeline(SHUT+.58).tremor>timeline(SHUT+1.12).tremor &&
 timeline(SHUT+1.57).tremor===0);
console.log('PASS: no intro-cross overlap and three damping pulses local to the fully shut lid.');
