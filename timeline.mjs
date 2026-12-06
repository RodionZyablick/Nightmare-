import { clamp,smooth } from './field.mjs';
export const DURATION=22;
export const PROLOGUE=2.2;
export const POND_EXTENSION=2.55;
export const BODY_RUNTIME=DURATION+POND_EXTENSION;
export const FIRST_PASS=PROLOGUE+BODY_RUNTIME;
export function sceneTime(bodySeconds){
 return bodySeconds-POND_EXTENSION*smooth(15.02,19.85,bodySeconds);
}
export function bodyTime(sceneSeconds){
 if(sceneSeconds<=15.02)return sceneSeconds;
 if(sceneSeconds>=19.85-POND_EXTENSION)return sceneSeconds+POND_EXTENSION;
 let lo=sceneSeconds,hi=sceneSeconds+POND_EXTENSION;
 for(let i=0;i<32;i++){const mid=(lo+hi)/2;if(sceneTime(mid)<sceneSeconds)lo=mid;else hi=mid;}
 return (lo+hi)/2;
}
// The prologue plays on launch/restart, not between the existing seamless scene loops.
export function playbackPosition(seconds){
 const t=Math.max(0,seconds);
 if(t<FIRST_PASS)return {cycle:0,offset:t};
 const after=t-FIRST_PASS, turn=Math.floor(after/BODY_RUNTIME);
 return {cycle:1+turn,offset:PROLOGUE+after-turn*BODY_RUNTIME};
}
export const RUPTURE=272/30, RECOIL=17.69, FULL_FOREST=317/30, RETURN_END=17.94, SHUT=19.25;
function beat(t,a,b,c,d){return smooth(a,b,t)*(1-smooth(c,d,t));}
const g=[
 [0,.015,.015,.330],[.27,.09,-.10,.357],[.56,.125,-.045,.354],[.82,-.10,-.06,.332],
 [1.03,.025,.018,.347],[1.33,.029,.008,.349],[1.54,-.125,-.025,.341],[1.78,.06,.03,.343],
 [2.11,.015,.025,.339],[2.37,-.163,-.055,.318],[2.64,-.19,-.095,.300],
 [2.94,.073,.073,.259],[3.26,.132,.104,.255],[3.50,-.061,-.058,.257],[3.73,-.132,-.051,.274],
 [3.98,.045,.007,.265],[4.22,.194,-.091,.240],[4.49,.08,-.023,.249],[4.74,-.029,-.030,.246],
 [5.12,.075,.02,.254],[5.57,.022,.012,.258],[6.14,.005,.018,.253],
 [6.40,.002,.015,.259],[8.32,.002,.012,.270],[8.55,.008,.013,.270],
 [9.04,.016,.014,.326],[10.57,.016,.014,.326],[19.65,.015,.016,.323],
 [21.50,.025,.025,.331],[22,.015,.015,.330],
];
function gaze(t){
 const i=g.findIndex(k=>k[0]>=t); if(i<1)return g[0].slice(1);
 const a=g[i-1], b=g[i],f=smooth(a[0],b[0],t);
 return a.slice(1).map((v,j)=>v+f*(b[j+1]-v));
}
const panicTrack=[
 [17.78,.018,.016,.342],[17.84,-.068,.042,.370],[17.93,-.19,-.031,.373],
 [18.03,.183,-.086,.356],[18.14,.142,-.057,.366],[18.24,-.202,.090,.376],
 [18.35,-.149,.066,.369],[18.45,.209,.066,.357],[18.55,.130,-.020,.367],
 [18.65,-.073,-.104,.367],[18.73,.031,.018,.381],[18.82,.026,.018,.374],
 [18.92,.066,.042,.355],[19.02,-.026,-.022,.348],[19.14,.030,.070,.335],
 [19.29,.015,.015,.331],
];
function startled(t){
 if(t<panicTrack[0][0]||t>panicTrack.at(-1)[0])return null;
 const i=panicTrack.findIndex(k=>k[0]>=t);
 if(i<1)return panicTrack[0].slice(1);
 const a=panicTrack[i-1],b=panicTrack[i];
 const k=1-(1-clamp((t-a[0])/(b[0]-a[0])))**2.3;
 return a.slice(1).map((v,j)=>v+k*(b[j+1]-v));
}
export function timeline(seconds){
 const t=((seconds%DURATION)+DURATION)%DURATION;
 const earlyClose=Math.max(beat(t,2.52,2.73,2.76,3.0),beat(t,6.34,6.72,7.88,8.34));
 const stress=beat(t,17.76,17.875,18.78,19.23);
 const blink1=.36*beat(t,18.706,18.752,18.765,18.833);
 const blink2=.57*beat(t,18.886,18.935,18.955,19.024);
 const strain=beat(t,SHUT-.35,SHUT-.065,SHUT+.02,SHUT+.65);
 const closeHold=smooth(SHUT-.174,SHUT,t);
 const closing=Math.max(earlyClose,blink1,blink2,closeHold);
 const shut=closeHold>=.99999;
 const tremor=beat(t,SHUT-.047,SHUT+.082,SHUT+.18,SHUT+1.89)*
  (.66+.18*Math.sin(t*11.3)+.10*Math.sin(t*23.1));
 const darkness=1-smooth(21.40,21.98,t);
 const gaze0=gaze(t), startledGaze=startled(t), [gx,gy,pupil]=startledGaze??gaze0;
 const shake=stress*(1-smooth(18.92,19.23,t));
 const gazeX=gx+.008*shake*Math.sin(67*t),gazeY=gy+.011*shake*Math.sin(91*t+.6);
 const pre=.31*smooth(8.54,9.06,t)+.28*smooth(9.06,9.25,t)+.60*smooth(9.25,10.0,t);
 const push=smooth(10.01,FULL_FOREST,t);
 const zoom=(1+pre)*Math.exp(1.63*push);
 const pullback=smooth(RECOIL,RECOIL+.217,t);
 const flash=.35*beat(t,5.88,6.00,6.06,6.16)+.30*beat(t,8.56,8.64,8.69,8.79)
   +.94*beat(t,8.985,9.029,9.055,9.121);
 const mark=beat(t,17.88,18.005,19.08,19.235);
 return {t,closing,stress,mark,strain,shut,tremor,darkness,aperture:.033+(1-closing)*(.975+.11*smooth(8.24,8.54,t)*(1-smooth(10.1,10.55,t))+.30*stress),
  gazeX,gazeY,pupil,zoom,pullback,flash,shake,cracked:t>=8.53&&t<FULL_FOREST};
}
