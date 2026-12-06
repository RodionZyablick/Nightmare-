import {clamp,hash,lerp,smooth} from './field.mjs';
import {pondGeometry,pondPixel,pondRipple,LIGHTNING,SINK} from './pond.mjs';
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
// Isolate the same diagonal for the prologue; the rest of the mark stays hidden.
export function brandScar(x,y,w){
 return 1-smooth(w*.45,w*1.45,segment(x,y,...mark.at(-1)));
}
export function engraving(x,y,w,light){
 const a=brand(x,y,w), lip=brand(x+.006,y-.006,w*.66);
 const r=Math.hypot(x,y);
 const chipped=(.52+.48*Math.sin(Math.atan2(y,x)*9+.68));
 const etched=bell(r-.093,Math.max(.004,w*.41))*chipped
   *(1-smooth(.79,1,Math.abs(Math.sin(Math.atan2(y,x)*4))));
 const inner=brand(x*.98-.003,y+.003,w*.43);
 return {core:a,edge:light*lip,etch:etched,inner};
}
const distant=[[-1.09,.38,.19],[-.81,.63,.22],[-.53,.42,.16],[-.32,.34,.12],[-.09,.35,.12],[.13,.30,.13],
 [.47,.38,.15],[.62,.51,.20],[.85,.60,.22],[1.10,.61,.24]];
const near=[
 [-.89,.94,.100,-.185,.14],[-.65,.81,.043,-.130,.10], [.77,.89,.055,.105,.14],[.98,1.07,.14,.23,.22],
];
export const POND_FLASH=16.25, POND_BREATH=17.38;
export function grovePhase(t){
 return {mix:smooth(9.05,10.15,t),
  approach:smooth(10.68,17.32,t),reach:smooth(15.42,17.45,t),
  stone:smooth(10.76,12.11,t),brand:smooth(13.07,14.12,t),moonlight:smooth(10.05,11.45,t),
  recoil:smooth(SINK+.03,17.677,t)};
}
export function groveView(c,s){
 const phase=grovePhase(s.t),{approach:a,reach:k,recoil:r}=phase;
 const vFit=clamp(c.halfY/.677,.9,1.32);
 const flare=smooth(POND_FLASH-.085,POND_FLASH,s.t)*(1-smooth(POND_FLASH+.050,POND_FLASH+.35,s.t));
 return {...phase,mesh:pondGeometry(s.t),flare,lightning:smooth(LIGHTNING-.009,LIGHTNING,s.t)*(1-smooth(LIGHTNING+.032,LIGHTNING+.133,s.t)),redWater:smooth(LIGHTNING-.012,LIGHTNING+.17,s.t)*(1-smooth(17.58,17.72,s.t)),reveal:smooth(LIGHTNING-.006,LIGHTNING+.068,s.t)*(1-smooth(17.42,17.69,s.t)),t:s.t,vFit,step:Math.min(.044,Math.max(c.step,c.stepY*.45/vFit)),
   x:.33-.20*a+.095*r,base:.119+.064*a-.025*k+.042*r,
   zoom:.58+.50*a+.052*k-.39*r,pond:.417+.058*k-.054*r,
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
function pondFigure(x,y,v,pool){
 const mesh=v.mesh,flare=v.flare;
 if(mesh.dark<.002&&flare<.002)return null;
 const dx=x-(v.x-.241),dy=y-(v.pond-.053),w=v.step;
 if(Math.abs(dx)>.91||dy<-.75||dy>.24)return null;
 const sym=engraving((dx-.145)/.81,dy/.67,Math.max(.013,w*.61),.5);
 const flash=(sym.core+.30*sym.edge+.17*sym.etch)*flare*pool;
 const glow=.43*flare*bell(dx-.145,.15)*bell(dy,.12)*pool;
 const active=pondPixel(dx,dy,mesh,w);
 const {water,maroon}=pondRipple(dx,dy,mesh,w);
 const haze=mesh.dark*bell(dy-.001,.085)*bell(dx-.030,.64)*(.62+.18*Math.sin(dx*10+v.t*2));
 const bleed=maroon*pool;
 const drown=smooth(17.44,17.65,v.t)*(1-smooth(17.67,17.72,v.t));
 return {flash,glow,active,water:pool*water,bleed,haze,drown};
}
const boltPath=[[-.78,-.7],[-.66,-.56],[-.72,-.54],[-.54,-.41],[-.58,-.40],[-.47,-.28],[-.49,-.24],[-.40,-.16]];
const jagged=[
 [[-.94,-.41],[-.72,-.354],[-.60,-.371],[-.46,-.316]],
 [[.06,-.46],[.29,-.394],[.43,-.413],[.55,-.35],[.76,-.373],[.85,-.338]],
 [[.93,-.27],[.77,-.299],[.62,-.255],[.54,-.271]],
];
const hanging=[
 {x:-.730,y:-.360,len:.214,side:-1},{x:-.528,y:-.364,len:.157,side:1},
 {x:.422,y:-.412,len:.235,side:1},{x:.529,y:-.366,len:.160,side:-1}
];
const fragments=[
 [[-.604,-.371],[-.610,-.294],[-.584,-.212],[-.603,-.144]],
 [[.760,-.370],[.768,-.298],[.753,-.226],[.812,-.168]],
 [[.149,-.352],[.153,-.286],[.122,-.211],[.161,-.155]],
];
const graves=[[-.385,.257,.157],[-.123,.236,.139],[.306,.288,.132],[.853,.242,.123]];
const ward=[[-.564,.268,.312],[.615,.291,.394]];
const bodies=[
 [[-.821,.225],[-.752,.218],[-.698,.258],[-.630,.273],[-.602,.296]],
 [[.729,.284],[.786,.266],[.836,.301],[.895,.289],[.937,.319]],
];
function pathDistance(x,y,points){
 let best=Infinity;
 for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i],u=c-a,w=d-b,p=clamp(((x-a)*u+(y-b)*w)/(u*u+w*w));
  best=Math.min(best,Math.hypot(x-a-p*u,y-b-p*w));
 }return best;
}
function nightmare(x,y,v){
 const flash=v.lightning, after=v.redWater;
 if(flash<.001&&after<.003)return null;
 let cross=0,edgeCross=0,wardLight=0,wardReflection=0,branch=0,strands=0,edgeStrands=0,parts=0,edgePart=0,bolt=0;
 const w=Math.max(v.step,.009);
 if(y<.33&&y>-.59){
  for(const [k,[cx,base,h]] of [...graves,...ward].entries()){
   const q=y-base+h,dx=x-cx+(q-h)*.071;
   const width=.018+h*.055,halfBar=h*.31,mid=h*.29;
   const stem=1-smooth(width-w*.50,width+w*.32,Math.abs(dx));
   const lintel=(1-smooth(width-w*.50,width+w*.27,Math.abs(q-mid)))*(1-smooth(halfBar-w*.44,halfBar+w*.48,Math.abs(dx)));
   const shaft=stem*smooth(-w*.45,w*.47,q)*(1-smooth(h-w*.45,h+w*.38,q));
   const foot=bell(q-h-.019,.027)*(1-smooth(width*2.1,width*2.8,Math.abs(dx)));
   const rim=Math.max(shaft*bell(dx+width*.63,w*.55),lintel*bell(q-mid+width*.59,w*.56));
   const edge=k===graves.length+1?1-.94*smooth(17.23,17.61,v.t):1;
   cross=Math.max(cross,edge*shaft,edge*lintel,edge*foot*.83);
   edgeCross=Math.max(edgeCross,rim*edge);
   if(k>=graves.length)wardLight=Math.max(wardLight,edge*rim*(k===graves.length?1:.76));
  }
  for(const points of jagged)branch=Math.max(branch,1-smooth(.008,.026,pathDistance(x,y,points)));
  if(v.reveal>.01){
   for(const {x:ax,y:top,len,side} of hanging){
    const q=(y-top)/len;
    if(q<-.13||q>1.18||Math.abs(x-ax)>.13)continue;
    // Both upper knots are fixed; wind displaces only the lower spans.
    const wind=.012*Math.sin(v.t*3.1+ax*7)+.006*Math.sin(v.t*5.2+ax*9);
    const drape=[[ax,top],[ax+.010*side,top+len*.14],[ax+.031*side+wind*.24,top+len*.48],
     [ax+.046*side+wind*.66,top+len*.80],[ax+.016*side+wind,top+len],
     [ax-.015*side+wind*.66,top+len*.88],[ax-.031*side+wind*.28,top+len*.56],
     [ax-.038*side,top+len*.23],[ax-.043*side,top+len*.06]];
    const d=pathDistance(x,y,drape);
    const width=.015+.004*Math.sin(q*15+ax*9);
    const shape=1-smooth(width*.66,width+w*.28,d);
    const rim=(1-smooth(width*.12,width*.50,Math.abs(d-width*.51)))*shape;
    strands=Math.max(strands,shape);
    edgeStrands=Math.max(edgeStrands,rim*(.55+.45*Math.sin(q*17+1.2)**2));
   }
   for(const [anchor,joint,knee,end] of fragments){
    if(Math.abs(x-anchor[0])>.20||y<anchor[1]||y>end[1]+.09)continue;
    const sway=Math.sin(v.t*3.8+anchor[0]*7)*.016;
    const kneeLive=[knee[0]+sway*.74,knee[1]],endLive=[end[0]+sway,end[1]];
    const section1=pathDistance(x,y,[joint,kneeLive]),section2=pathDistance(x,y,[kneeLive,endLive]);
    const stump=Math.hypot((x-joint[0])*.75,(y-joint[1])*1.46);
    const toe=pathDistance(x,y,[endLive,[endLive[0]+.054,endLive[1]+.022]]);
    const cord=1-smooth(.004,.013,pathDistance(x,y,[anchor,joint]));
    parts=Math.max(parts,cord*.84,1-smooth(.019,.028,section1),1-smooth(.014,.025,section2),1-smooth(.012,.022,toe));
    edgePart=Math.max(edgePart,(1-smooth(.011,.021,stump))*.85,(1-smooth(.006,.014,toe))*.48);
    const side=.013*Math.sign(end[0]-knee[0]);
    edgePart=Math.max(edgePart,.46*(1-smooth(.007,.013,pathDistance(x+side,y,[joint,kneeLive,endLive]))));
   }
   for(const points of bodies){
    if(y<.18||y>.345)continue;
    const d=pathDistance(x,y,points);
    parts=Math.max(parts,.80*(1-smooth(.014,.031,d)));
    edgePart=Math.max(edgePart,.43*(1-smooth(.005,.018,pathDistance(x,y+.013,points))));
   }
  }
 }
 if(after>.03&&y>.31&&y<.58&&Math.abs(x-.595)<.17){
  const fy=y-.350, q=x-.609-.024*Math.sin(fy*86-v.t*5), resp=smooth(17.20,17.43,v.t)*(1-smooth(17.57,17.68,v.t));
  const vertical=(1-smooth(.012,.030,Math.abs(q)))*smooth(0,.028,fy)*(1-smooth(.15,.19,fy));
  const horizontal=(1-smooth(.012,.025,Math.abs(fy-.127)))*(1-smooth(.054,.078,Math.abs(q)));
  wardReflection=resp*Math.max(vertical,horizontal);
 }
 if(flash>.009&&y<-.11&&x<-.30){
  const d=pathDistance(x,y,boltPath);
  bolt=flash*(.83*bell(d,.013)+.19*bell(d,.051));
 }
 return {flash,after,cross,edgeCross,wardLight,wardReflection,branch,strands,edgeStrands,parts,edgePart,bolt};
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
  const cut=engraving(mx,my,Math.max(.011,w/z*.51),.62);
  const gain=.89+.18*v.flare;
  const red=(.72*cut.core+.25*cut.edge+.20*cut.inner+.16*cut.etch)*v.brand*gain;
  const soft=(.24*bell(mx,.133)*bell(my,.104)+.12*bell(mx+.028,.081)*bell(my-.013,.076))*v.brand*gain;
  if(red+soft>.07){
   lum=Math.max(lum*.70,.91*red+soft);
   hue=red>.53?'sealhot':'seal';mat='masonry';wash=.40*red+.48*soft;
  }
 }
 const pondX=v.x-.036, pondY=v.pond, width=.92+.17*v.approach, height=.225+.052*v.reach-.073*v.recoil;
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
 const shadow=nightmare(x,y,v);
 if(shadow){
  const {flash,after,cross,edgeCross,wardLight,wardReflection,branch,strands,edgeStrands,parts,edgePart,bolt}=shadow;
  if(flash>.006){
   const aura=flash*(.21*bell(y+.24,.45)+.23*bell(x+.59,.45));
   lum+=aura;wash+=aura*.44;
   if(lum>.24)hue='moon';
  }
  if(pool>.025&&after>.01){
   const stain=pool*after,currents=.71+.29*Math.sin(8*x+39*y+5*t);
   lum=lerp(lum,.17+.22*currents+.14*flash,stain*.89);
   wash=lerp(wash,(.18+.24*currents+.12*flash),stain*.84);
   if(stain>.16){hue=flash>.38?'sealhot':'seal';mat='water';}
  }
  const darkness=Math.max(.29*v.reveal,flash);
  const objects=Math.max(branch*.74,cross*.82,parts*.95);
  if(objects>.043){
   const a=objects*darkness;
   lum=lerp(lum,.024,a*.92);wash*=1-a*.93;
   if(a>.17){hue='night';mat='silhouette';}
  }
  const crossLight=cross*(.17*v.reveal+.073*flash)+edgeCross*(.48*v.reveal+.25*flash)+wardLight*.19*v.reveal;
  if(crossLight>.06){
   lum=Math.max(lum*.87,crossLight);wash=Math.max(wash*.82,crossLight*.41);
   hue='ivory';mat='masonry';
  }
  if(strands>.10){
   const wet=strands*Math.max(.90*v.reveal,flash);
   const ridge=edgeStrands*Math.max(.72*v.reveal,flash);
   lum=lerp(lum,.21+.18*flash,wet)+.48*ridge;wash*=1-.39*wet;
   if(wet>.16){hue=ridge>.35?'sealhot':'seal';mat='bone';}
  }
  const exposed=edgePart*Math.max(.84*v.reveal,flash);
  if(exposed>.04){
   lum=Math.max(lum,.59*exposed);wash+=.17*exposed;
   hue='ivory';mat='bone';
  }
  if(wardReflection>.04&&pool>.10){lum=Math.max(lum,.60*wardReflection);wash+=.25*wardReflection;hue='ivory';mat='water';}
  if(bolt>.045){lum=Math.max(lum,bolt);wash+=.31*bolt;hue='moon';mat='masonry';}
 }
 const figure=pondFigure(x,y,v,pool);
 if(figure){
  const {flash,glow,active,water,bleed,haze,drown}=figure;
  if(haze>.015){
   lum=lerp(lum,.07+.21*lum,.67*haze);wash*=1-.53*haze;
  }
  if(water>.024){lum+=water*.70;wash+=water*.25;hue='silver';mat='water';}
  if(bleed>.024){
   lum=lerp(lum,.14+bleed*.7,clamp(bleed*4));wash+=bleed*.45;hue='seal';mat='water';
  }
  if(flash+glow>.024){
   lum=Math.max(lum,.93*flash+glow);hue=flash>.45?'sealhot':'seal';
   mat='masonry';wash=Math.max(wash*.85,flash*.44+glow*.61);
  }
  if(active){
   const {hit,droplet,redDrop}=active;
   if(hit){
    const strength=hit.alpha*(1-.65*drown)*(1-.23*haze), value=hit.lum+glow*.14;
    lum=lerp(lum,value,strength);wash=lerp(wash,value*.45,strength*.92);
    hue=hit.material==='bone'||hit.material==='fragment'?'ivory':hit.material==='mud'?'silver':hit.spec>.4?'sealhot':'seal';
    mat=hit.material==='bone'||hit.material==='fragment'?'bone':'branch';
   }
   if(droplet>.048){lum+=droplet*.69;wash+=droplet*.22;hue='silver';mat='water';}
   if(redDrop>.065){lum=Math.max(lum,redDrop*.96);wash+=redDrop*.24;hue='seal';mat='water';}
  }
 }
 const trunk=foreground(x,y,v);
 if(trunk&&trunk.form>.16){
  lum=lerp(lum,trunk.lum,trunk.form);wash*=1-trunk.form*.92;
  hue='silver';mat='branch';
 }
 return {lum:clamp(lum),hue,mat,wash:clamp(wash)};
}
