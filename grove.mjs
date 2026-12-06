import {clamp,hash,lerp,smooth} from './field.mjs';
const bell=(v,w)=>Math.exp(-((v/w)**2));
const band=(v,a,b,w)=>smooth(a-w,a+w,v)*(1-smooth(b-w,b+w,v));
const segment=(x,y,ax,ay,bx,by)=>{
 const dx=bx-ax,dy=by-ay;
 const p=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));
 return Math.hypot(x-ax-p*dx,y-ay-p*dy);
};
// Original cut-mark: a broken diamond with a split fork and one diagonal scar.
const mark=[[-.064,-.018,0,-.088],[0,-.088,.060,-.022],[.060,-.022,.018,.024],
 [-.061,-.017,-.023,.026],[-.023,.026,-.047,.085],[.018,.024,.035,.088],[-.022,.049,.049,-.002]];
export function brand(x,y,w){
 let d=1;
 for(const line of mark)d=Math.min(d,segment(x,y,...line));
 return 1-smooth(w*.45,w*1.45,d);
}
const distant=[[-1.09,.38,.19],[-.81,.63,.22],[-.53,.42,.16],[-.32,.34,.12],[-.09,.35,.12],[.13,.30,.13],
 [.47,.38,.15],[.62,.51,.20],[.85,.60,.22],[1.10,.61,.24]];
const near=[
 [-.89,.94,.100,-.185,.14],[-.65,.81,.043,-.130,.10], [.77,.89,.055,.105,.14],[.98,1.07,.14,.23,.22],
];
export function grovePhase(t){
 return {mix:smooth(9.05,10.15,t),
  approach:smooth(10.68,17.32,t),reach:smooth(15.42,17.58,t),
  stone:smooth(10.76,12.11,t),
  brand:smooth(13.07,14.12,t),moonlight:smooth(10.05,11.45,t),
  recoil:smooth(17.55,17.75,t)};
}
export function groveView(c,s){
 const phase=grovePhase(s.t),{approach:a,reach:k,recoil:r}=phase;
 const vFit=clamp(c.halfY/.677,.9,1.32);
 return {...phase,t:s.t,vFit,step:Math.min(.044,Math.max(c.step,c.stepY*.45/vFit)),
   x:.33-.20*a+.032*r,base:.119+.064*a-.025*k+.014*r,
   zoom:.58+.50*a+.052*k+.05*r,pond:.417+.058*k-.023*r,
   left:-.013-.140*a+.032*r,moon:-.483-.059*a,moonY:-.418+.034*a};
}
export function lunarLight(x,y,v){
 const u=x-v.moon,q=(y-v.moonY)*1.028,w=v.step;
 const r=Math.hypot(u,q),shadow=Math.hypot(u-.049,q+.031);
 const disk=(1-smooth(.097-w*.5,.097+w*.5,r))*smooth(.087-w*.45,.087+w*.45,shadow);
 const veil=.91+.09*Math.cos((q+.029*Math.sin(8*u))*32);
 return {disk:disk*v.moonlight*veil,halo:.115*bell(r,.202)*v.moonlight};
}
function arcade(u,v,w){
 const z=v-.263,a=Math.abs(u),d=Math.hypot(a+.121,z*1.48);
 const crest=z>=0&&d>.337&&d<.455;
 const pier=z<0&&v>-.017&&a>.217&&a<.329;
 const foot=v>-.032&&v<.061&&a>.194&&a<.364;
 const sideRuin=(u>-.455&&u<-.313&&v>-.014&&v<(.08+.05*Math.sin(u*79)))||(u>.313&&u<.49&&v>-.023&&v<(.102+.03*Math.sin(u*67)));
 const crown=Math.abs(u)<(.101-.052*smooth(.32,.49,v))&&v>.365&&v<.543;
 const join=v>.125&&v<.153&&a>.207&&a<.346;
 const crestLost=u>.245&&v>.405&&v<.472+u*.027;
 if((!(crest||pier||foot||join||sideRuin||crown)||crestLost)&&!(v>.023&&v<.098&&u>.333&&u<.385))return null;
 const depth=crest?Math.min(d-.337,.455-d):Math.min(Math.abs(a-.217),Math.abs(a-.329));
 const block=crest?Math.abs(Math.sin(Math.atan2(z,a+.105)*10.5)) : Math.abs(Math.sin((v+.008+(u<0?.029:0))*65));
 const mortar=smooth(.025,.31,block);
 const chipped=.93+.07*Math.cos(32*u-14*v);
 const rim=1-smooth(w*.45,.024+w*.21,depth);
 const outerLight=clamp(.49-.50*u+.14*bell(v-.48,.20));
 const plane=crest?.69+.21*clamp(z/.32):u<0?.68:.51;
 const masonry=clamp((.29+.43*outerLight)*(.44+.55*mortar)*plane*chipped+rim*(.16+.28*outerLight));
 return {lum:masonry,rim,mortar};
}
function woodland(x,y,t,v,sky){
 const horizon=v.base-.018;
 let far=0,farSil=0;
 if(y<horizon)for(let i=0;i<distant.length;i++){
  const [x0,h,w]=distant[i],p=(horizon-y)/h;
  if(p<0||p>1)continue;
  const c=x0+v.left*.31+.035*p*Math.sin(i*2.0);
  const spread=w*(1-p)**.84*(.76+.18*Math.sin(p*35+i)+.15*Math.sin(64*p-i));
  const q=Math.abs(x-c)/spread;
  if(q>=1)continue;
  const n=.51+.49*Math.sin(18*p+2.3*q+i*2.1);
  farSil=Math.max(farSil,(1-smooth(.83,1,q))*.58);
  far=Math.max(far,(.05+.21*(1-q)+.055*n)*(1-.57*smooth(.71,1,p)));
 }
 const fog=(.20+.155*bell(x+.27,.40))*bell(y-horizon+.071+.021*Math.sin(3.1*x-.9*t),.182);
 const shaft=bell(x-v.moon-y*.47,.27+.16*smooth(-.4,.1,y))*bell(y+.23,.44);
 const ambient=.025+.20*shaft+.86*fog;
 if(y>horizon)return .052+.112*bell(y-horizon,.095);
 return Math.max(.0,ambient*(1-.71*farSil)+far);
}
const towers=[[-.164,.052,.237,.046],[-.077,.067,.316,.062],[.019,.064,.214,.035],
 [.112,.071,.271,.055],[.202,.046,.181,.028]];
function cityLight(u,v,t,w){
 if(v<-.009||v>.37||Math.abs(u)>.238)return null;
 let level=0,shape=0,window=0;
 const tilt=.044+.040*smooth(12.57,17.21,t);
 for(let i=0;i<towers.length;i++){
  const [at,span,h,ridge]=towers[i],d=u-at+tilt*(v-.11),wall=Math.abs(d)<span*.5;
  const top=h+ridge*(1-2*Math.abs(d)/span);
  const c=band(d,-span*.5,span*.5,w*.34)*(1-smooth(top-w*.35,top+w*.42,v))*smooth(-.009,.014,v);
  if(c<=shape*.65||!wall)continue;
  const bevel=bell(d+span*.42,w*.96);
  const roof=bell(v-top+w*.49,w*.75);
  const stone=.142+.115*bevel+.177*roof+.069*(i%2===1?1:0);
  const windows=(bell(v-h*.54,.017)+.79*bell(v-h*.73,.014))*bell(d+.003,Math.max(.007,w*.40));
  level=Math.max(level,stone*c);shape=Math.max(shape,c);window=Math.max(window,windows*c);
 }
 const reveal=smooth(12.78,14.66,t);
 return shape>.10?{shape:shape*reveal,light:level+.177*window,window}:null;
}
function foreground(x,y,v){
 let result=null;
 for(let i=0;i<near.length;i++){
  const [x0,h,w,lean,branches]=near[i],dir=x0<0?-1:1;
  const foot=v.base+.08+(.07*i%2);
  if(y>foot+.06)continue;
  const p=(foot-y)/h;
  const xBase=x0+dir*(.077+.16*v.approach)-v.left*.20;
  const xmid=xBase+lean*p+.034*Math.sin(5*p+i);
  const tw=w*(.99+.32*bell(p,.17)-.53*smooth(.13,1.06,p));
  const q=(x-xmid)/tw;
  let form=p>=0&&p<1.22?1-smooth(.86,1.015,Math.abs(q)):0;
  if(p>.24&&p<1.13&&Math.abs(x-xmid)<.6){
   const fork=segment(x,y,xBase+lean*.38,foot-h*.51,xBase-dir*(.26+branches),foot-h*.82);
   const tip=segment(x,y,xBase+lean*.63,foot-h*.67,xBase-dir*.18,foot-h*.97);
   form=Math.max(form,1-smooth(.012,.026,fork),1-smooth(.006,.013,tip));
  }
  if(form<.13)continue;
  const edge=bell(q+dir*.80,.27)*.26*form;
  const grain=bell(q+Math.sin(p*7+i)*.17,.16)*.025;
  const lum=.045+edge+grain;
  if(!result||form>result.form)result={form,lum};
 }
 return result;
}
export function grovePixel(x,y0,source,v,g){
 const y=y0/v.vFit,t=v.t,w=v.step,z=v.zoom;
 const bg=woodland(x,y,t,v,source);
 const trail=bell(x-v.x+.018,v.zoom*.129)*bell(y-v.base+.014,.046);
 let lum=bg+.115*trail,hue=x<v.moon+.44?'lilac':'night',mat=y<v.base?'silhouette':'shoreline',wash=bg*.69+.08*trail;
 const {disk,halo}=lunarLight(x,y,v);
 if(disk+halo>.013&&y<v.base){
  lum=Math.max(lum,disk*.88+halo);wash+=.29*disk+.31*halo;
  if(disk>.19){hue='moon';mat='masonry';}
 }
 const u=(x-v.x)/z,vh=(v.base-y)/z;
 const stone=arcade(u,vh,w/z);
 if(!stone&&v.stone>.04){
  const city=cityLight(u,vh,t,w/z);
  if(city){
   lum=lerp(lum,city.light,city.shape*.96);wash=lerp(wash,.58*city.light,city.shape);
   hue=city.window>.45?'lilac':'blue';mat='masonry';
  }
 }
 if(stone&&v.stone>.005){
  lum=lerp(lum,stone.lum*(.94+.06*g),v.stone);
  if(v.stone>.44){hue=stone.rim>.42?'lilac':'silver';mat=stone.rim>.55||stone.mortar>.38?'masonry':'silhouette';}
  wash=lerp(wash,.61*lum,v.stone);
 }
 // Warm light belongs to stone. It fades outside the keystone and cannot
 // hang over an occluder or the empty opening between the piers.
 const mx=(u+.008)/.87,my=(vh-.455)/1.02;
 if(stone&&v.brand>.001&&Math.abs(mx)<.19&&Math.abs(my)<.17){
  const red=brand(mx,my,Math.max(.013,w/z*.57))*v.brand;
  const soft=.17*bell(mx,.103)*bell(my,.082)*v.brand;
  if(red+soft>.07){
   lum=Math.max(lum*.70,.91*red+soft);
   hue=red>.70?'sealhot':'seal';mat='masonry';wash=.36*red+.40*soft;
  }
 }
 const pondX=v.x-.036, pondY=v.pond, width=.92+.17*v.approach, height=.225+.052*v.reach;
 const bx=(x-pondX)/width, by=(y-pondY)/height;
 const shore=Math.hypot(bx,by+.021*Math.cos(18*x)+.024*Math.sin(27*x));
 const pool=(1-smooth(.94,1.02,shore))*smooth(11.67,13.12,t);
 if(y>v.base-.020&&(pool>.027||Math.abs(shore-1)<.075)){
  const reflectedDepth=Math.max(0,y-(pondY-height*.74));
  const rip=Math.sin(reflectedDepth*76+.48*Math.sin(x*6)-t*2.7);
  const silver=smooth(.68,.98,rip);
  const wx=x+(.017+.046*reflectedDepth)*Math.sin(reflectedDepth*42+t*1.7)+.009*Math.sin(x*14+t*1.4);
  const ry=v.base-(reflectedDepth*1.83+.022);
  const rock=arcade((wx-v.x)/z,(v.base-ry)/z,w/z);
  const path=bell(x-v.moon-.032,.28+reflectedDepth*.58)*v.moonlight;
  const rockLight=rock?rock.lum*(.24+.49*silver)*Math.exp(-reflectedDepth*.77):0;
  const gloss=(.038+.132*path+.225*path*silver+.081*rockLight)*pool;
  const rippleLight=.076*silver*(.30+.70*bell(x-v.x,.75));
  const shoreLight=bell(shore-1,.058)*(.072+.23*path)*smooth(11.9,13.32,t);
  let reflectedRed=0;
  if(v.brand>.01){
   const red=bell(ry-(v.base-.455*z),.14*z+.07)*bell(wx-(v.x-.015*z),.060+reflectedDepth*.22);
   reflectedRed=red*v.brand*(.091+.45*silver)*pool;
  }
  lum=lerp(lum,gloss+rockLight+rippleLight,pool)+shoreLight;
  hue=reflectedRed>.046?'seal':shoreLight>.085?'silver':'night';
  mat=shoreLight>.092?'shoreline':'lake';
  lum=clamp(lum+reflectedRed);wash=.67*lum+.23*reflectedRed;
 }
 const trunk=foreground(x,y,v);
 if(trunk&&trunk.form>.16){
  lum=lerp(lum,trunk.lum,trunk.form);wash*=1-trunk.form*.92;
  hue='silver';mat='branch';
 }
 return {lum:clamp(lum),hue,mat,wash:clamp(wash)};
}
