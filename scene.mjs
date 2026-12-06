import {Cells} from './cells.mjs';
import {clamp,hash,lerp,smooth} from './field.mjs';
import {timeline,RUPTURE,CRACK_START,RECOIL,FULL_FOREST,RETURN_END,PROLOGUE,playbackPosition,sceneTime,introTiming} from './timeline.mjs';
import {eye,eyelids,pupilRadius} from './eye.mjs';
import {engraving,groveView,grovePixel} from './grove.mjs';
import {crack,prepareFracture,paintFragments} from './fracture.mjs';
import {gothicCross} from './cross.mjs';

const vertices=[[-1.02,-.26],[-.66,-.56],[-.71,-.99],[.03,-.61],[.62,-.82],[.92,.12],[1.00,.45],[.42,.92],[.04,.58],[-.38,.87],[-.68,.70]];
function shape(x,y){
 let inside=false, distances=Infinity;
 for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
  const [ax,ay]=vertices[j], [bx,by]=vertices[i], dx=bx-ax,dy=by-ay;
  if((ay>y)!==(by>y)&&x<ax+(y-ay)*dx/dy)inside=!inside;
  const r=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));
  distances=Math.min(distances,(x-ax-r*dx)**2+(y-ay-r*dy)**2);
 }
 return (inside?1:-1)*Math.sqrt(distances);
}
function apertureDistance(x,y,s,scale){
 if(scale<.00001)return -1;
 return shape((x-s.gazeX)/scale,(y-s.gazeY)*1.024/(scale*(s.yFit??1)))*scale;
}
export function portal(x,y,s){
 const open=smooth(RUPTURE,RUPTURE+.060,s.t);
 return apertureDistance(x,y,s,open*(pupilRadius(s)+.172*smooth(RUPTURE+.030,FULL_FOREST-.045,s.t)));
}
export function render(seconds,w,h){return renderShot(timeline(seconds),w,h);}
export function renderPlayback(seconds,w,h){
 const {offset,cycle}=playbackPosition(seconds);
 if(offset>=PROLOGUE){
  const running=offset-PROLOGUE;
  const shot=timeline(sceneTime(running));
  if(cycle>0&&running<.29)shot.fadeIn=smooth(0,.29,running);
  return renderShot(shot,w,h);
 }
 const t=offset, s=timeline(0);
 const spread=smooth(.22,1.26,t),{open,cross}=introTiming(t);
 s.aperture=lerp(.033,s.aperture,open);
 s.closing=1-open;
 return renderShot(s,w,h,{spread,open,cross,t,light:smooth(.64,2.05,t),handoff:smooth(1.82,2.12,t)});
}
function renderShot(s,w,h,intro){
 const c=new Cells(w,h);
 if(intro&&intro.spread===0||s.darkness===0||s.fadeIn===0)return c;
 const entering=s.t>=RUPTURE&&s.t<FULL_FOREST,inside=s.t>=FULL_FOREST&&s.t<RECOIL,returning=s.t>=RECOIL&&s.t<RETURN_END;
 const worldOffset=(10.57-FULL_FOREST)*smooth(RUPTURE,FULL_FOREST,s.t)*(1-smooth(FULL_FOREST,11.30,s.t));
 const grove=entering||inside||returning?groveView(c,worldOffset>0?{...s,t:s.t+worldOffset}:s):null;
 const z=returning?1+Math.max(13,c.halfY*7.5)*(1-s.pullback)**2.12:(s.t<FULL_FOREST?s.zoom:1);
 const aspect=w/(2*h),xScale=1.095+.017*smooth(1.28,1.88,aspect),yScale=1+.30*smooth(1.20,1.83,aspect);
 s.yFit=yScale;
 const ox=s.gazeX*(1-1/z)+.009*s.shake*Math.sin(s.t*75);
 const oy=s.gazeY*(1-1/z)+.008*s.shake*Math.sin(s.t*83+.4);
 const footprint=Math.min(.082,Math.max(c.step,c.stepY*.58))/z;
 const fracture=s.cracked?prepareFracture(s):null;
 const protective=intro?0:smooth(8.00,8.30,s.t)*(1-smooth(RUPTURE-.014,RUPTURE+.005,s.t));
 const shiver=.86+.055*Math.sin(s.t*41)+.045*Math.sin(s.t*69+1.1);
 for(let row=0;row<h;row++){
  const y=(row+.5)*c.stepY-c.halfY;
  for(let col=0;col<w;col++){
   const x=(col+.5)*c.step-c.halfX,i=row*w+col;
   const u=x/(xScale*z)+ox,v=y*yScale/z+oy,grain=hash(col,row,67);
   let mix=inside?1:0,rim=0;
   let e=inside?null:eye(u,v,s,grain,footprint,false,c.detail);
   if(entering){
    const q=portal(u,v,s);
    mix=Math.max(smooth(-footprint*.34,footprint*.56,q),smooth(FULL_FOREST-.059,FULL_FOREST,s.t));
    rim=(1-smooth(footprint*.29,.009+footprint*.48,Math.abs(q)))*smooth(RUPTURE,RUPTURE+.063,s.t)*(1-smooth(FULL_FOREST-.12,FULL_FOREST,s.t));
   }
   if(returning){
    const hole=apertureDistance(u,v,s,.481-.145*s.pullback);
    mix=smooth(-footprint*.38,footprint*.55,hole)*(1-smooth(17.85,RETURN_END,s.t));
   }
   if(protective>.008&&e?.pupilHole>.16){
    const gx=(u-s.gazeX-.023)/.172,gy=((v-s.gazeY)/yScale+.025)/.222;
    const cros=gothicCross(gx,gy,footprint/.175,c.detail>.50);
    const power=cros.form*protective*e.pupilHole*shiver;
    if(power>.021){
     const pale=cros.shine*power;
     e={...e,lum:Math.max(e.lum*(1-.57*cros.ink*power),pale),hue:'ivory',mat:'masonry',wash:Math.max(e.wash,.23*pale)};
    }
   }
   if(fracture&&mix<.98&&e?.inner>.42) e=crack(e,u,v,footprint,mix,fracture,s);
   let result=e;
   if(mix>0){
    const trees=grovePixel(x,y,null,grove,grain);
    result=mix>=1?trees:{lum:lerp(e.lum,trees.lum,mix),hue:mix>.61?trees.hue:e.hue,mat:mix>.61?trees.mat:e.mat,wash:lerp(e.wash??0,trees.wash??0,mix)};
   }
   if(rim>.03)result={lum:clamp(result.lum+.30*rim),hue:'ivory',mat:'digits'};
   if(s.mark>.002&&e?.pupilHole>.14&&mix<.59){
    const bu=u-s.gazeX,bv=(v-s.gazeY)/yScale;
    if(Math.abs(bu)<.29&&Math.abs(bv)<.27){
     const focus=smooth(18.02,18.45,s.t);
     const px=bu/(1.40+.16*focus), py=(bv-.022*focus)/(1.30+.16*focus);
     const cut=engraving(px,py,Math.max(.010,footprint*.45),.78);
     const radial=Math.atan2(py,px), radius=Math.hypot(px,py), pitch=Math.max(footprint*.46,.006);
     const brokenHalo=Math.exp(-(((radius-.110)/pitch)**2))*(.11+.38*smooth(.25,.80,Math.cos(3*radial-.3)))*focus;
     const seal=(.79*cut.core+.43*cut.edge+.19*cut.inner+.16*cut.etch+brokenHalo)*s.mark*e.pupilHole;
     const glow=.129*Math.exp(-((bu/.14)**2+(bv/.132)**2))*s.mark*e.pupilHole;
     if(seal+glow>.052){
      result={lum:Math.max(result.lum*.85,.87*seal+glow),hue:seal>.63?'sealhot':'seal',mat:'masonry',wash:.29*seal+.37*glow};
     }
    }
   }
   if(!intro&&s.t>17.94&&s.t<18.88&&e?.inner>.40&&mix<.12){
    const approach=smooth(18.06,18.53,s.t);
    const dx=u-(s.gazeX+lerp(.184,.014,approach)),dy=v/yScale-(s.gazeY/yScale-lerp(.118,.091,approach));
    const vertical=lerp(.066,.094,approach),horizontal=lerp(.042,.063,approach);
    const stroke=Math.max(.012,footprint*.49);
    const stem=(1-smooth(stroke,stroke+.013,Math.abs(dx)))*(1-smooth(vertical,vertical+.017,Math.abs(dy)));
    const branch=(1-smooth(stroke,stroke+.013,Math.abs(dy+.024)))*(1-smooth(horizontal,horizontal+.014,Math.abs(dx)));
    const reflect=Math.max(stem,branch)*smooth(17.94,18.10,s.t)*(1-smooth(18.58,18.88,s.t))*e.inner;
    if(reflect>.037){
     const inSeal=approach>.59&&e.pupilHole>.46;
     result={lum:Math.max(result.lum*.82,.80*reflect),hue:inSeal&&reflect<.67?'sealhot':'ivory',mat:'masonry',wash:.29*reflect};
    }
   }
   if(intro&&intro.handoff<1){
    const [upper,lower]=eyelids(u,s.aperture);
    // A reflected light crawls over the shut lid, not a logo or a new scene.
    const head=lerp(-.60,.64,intro.spread);
    const taper=smooth(-.95,-.56,u)*(1-smooth(.63,1.01,u));
    const reveal=smooth(head-.42,head-.02,u)*(1-smooth(head,head+.16,u));
    const ridge=Math.exp(-(((v-(upper-.035))/Math.max(.016,footprint*.7))**2));
    const glint=.74*ridge*taper*reveal*intro.spread*(1-intro.open);
    const spill=Math.exp(-(((v-lower)/.22)**2))*taper*(.14+.86*reveal);
    const lamp=lerp(intro.light*(.10+.24*spill+.64*intro.open),1,intro.handoff);
    result={...result,lum:result.lum*lamp+glint,wash:(result.wash??0)*lamp+glint*.30,
      hue:glint>.11?'lavender':result.hue,glyph:glint>.19?(grain>.52?'1':'.'):result.glyph};
    const white=intro.cross;
    if(white>.006){
     const crossing=gothicCross((u-.032)/.255,(v/yScale+.049)/.365,footprint/.255);
     const revealCross=smooth(head-.24,head+.12,u)*.32+.68;
     const power=white*crossing.form*revealCross;
     if(power>.025){
      const bright=crossing.shine*power;
      result={lum:Math.max(result.lum*(1-.81*crossing.ink*power),bright),
       wash:Math.max(result.wash,bright*.38),hue:'ivory',mat:'masonry'};
     }
    }
   }
   const hot=s.flash>.74&&result.lum>.50&&mix<.4;
   const tone=mix>.6?.82:.88;
   const fade=(s.fadeIn??1)*(s.darkness??1),br=result.lum*fade;
   c.paint(i,br<.026?0:Math.pow(br,tone)*1.18,result.hue,result.mat,grain,hot?(grain>.60?'0':grain>.34?'@':'#'):result.glyph,(result.wash??0)*fade);
  }
 }
 if(fracture)paintFragments(c,s,z,ox,oy,xScale,yScale);
 return c;
}
