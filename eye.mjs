import {clamp,lerp,smooth} from './field.mjs';
const bell=(v,w)=>Math.exp(-((v/w)**2));
export function eyelids(x,opening,flex=0){
 const p=Math.max(0,1-Math.abs(x)**1.49)**.79;
 const seam=.145*x+.059*x*x-.042+flex*(1-smooth(.47,1,Math.abs(x)));
 return [seam-(.505-.026*x)*p*opening,seam+(.392+.029*x)*p*opening];
}
export const IRIS_RADIUS=.552;
export const pupilRadius=s=>.94*(s.pupil??.333);
function stroke(x,y,rx,ry,bx,by,base){
 const dx=x-rx,dy=y-ry,k=clamp((dx*bx+dy*by)/(bx*bx+by*by));
 const d=Math.hypot(dx-k*bx,dy-k*by);
 return 1-smooth(base*(1.04-.79*k),base*(1.30-.84*k),d);
}
function reflection(x,y,cx,cy,sx,sy,turn){
 const u=x-cx,v=y-cy;
 return bell(u+turn*v,sx)*bell(v-turn*u,sy);
}
export function lidMotion(x,y,seam,s){
 const e=s.lidAge??0,q=s.tremor??0;
 if(q<.0001&&!(s.strain>.0001))return 0;
 const from=y-seam,zone=bell(from,.087)*bell(x+.085,.59);
 const phase=2*Math.PI*(6.25*e-.79*e*e)-2.7*x;
 const edge=zone*q*(.031*Math.sin(phase)+.012*Math.sin(2*phase+.50));
 const pull=(s.strain??0)*bell(from+.057,.118)*(.012*Math.sin(3.1*x)-.012)*(1-Math.min(.83,Math.abs(x)*.62));
 return edge+pull;
}
export function eye(x,y,s,g,step,onlyLid=false,detail=1){
 const squeeze=s.strain??0,quiver=s.tremor??0;
 const flex=.033*s.gazeY*smooth(.23,.85,s.aperture);
 const a=Math.abs(x),[top,bottom]=eyelids(x,s.aperture,flex),seam=(top+bottom)*.5;
 y+=lidMotion(x,y,seam,s);
 const up=y-top,low=bottom-y;
 const surface=smooth(-step*.21,step*.49,Math.min(up,low,(1-a)*.69))*smooth(.016,.08,s.aperture);
 const inner=onlyLid||s.shut?0:surface;
 const arch=Math.max(0,1-a**1.65)**.74, edge=1-smooth(.80,1.102,a);
 const open=smooth(.11,.84,s.aperture);
 const key=bell(x+.31,.66), silverSide=bell(x+.46,.25), bounce=bell(x-.48,.34);
 const upperBand=bell(up+.104*arch+.034,.057+.011*arch)*edge*(.29+.44*key+.14*bounce)*(.64+.36*open);
 const upperRidge=bell(up+.059*arch+.029,Math.max(.014,.56*step))*edge;
 const lidGlint=upperRidge*(.97*silverSide+.49*bell(x+.115,.127)+.49*bell(x-.48,.13))*(.49+.51*open);
 const upperPlane=bell(up+.273*arch+.028,.078)*edge*(.33+.37*key);
 const upperHollow=bell(up+.207*arch+.026,.034)*edge*.89;
 const cheek=bell(low+.231*arch+.047,.207)*bell(x+.08,.799)*(.34+.43*key+.18*bounce);
 const lowerFold=.63*bell(low+.124*arch+.051,.029+.015*arch)*edge;
 const lowerRidge=bell(low+.062*arch+.022,Math.max(.014,step*.49))*edge;
 const waterline=lowerRidge*(.27+.56*bell(x-.32,.25)+.47*bell(x+.63,.13))*(.66+.34*open);
 const closeFlash=(1-open)*.79*bell(up+.074,.037)*edge*(.70+.30*key);
 const lidShadow=clamp(.99*bell(up,Math.max(.027,step*.52))+.97*bell(low,Math.max(.023,step*.5)));
 let lashes=0;
 if(open>.16&&a<1.09&&(up<=.018&&up>-.31||low<.012&&low>-.166)){
  const pivot=Math.round((x-(top-y)*.29)/.145);
  for(let n=Math.max(-7,pivot-2);n<=Math.min(7,pivot+2);n++){
   const rx=n*.145,[rt,rb]=eyelids(rx,s.aperture,flex);
   const slant=.059+.127*rx,b=-(.201+.026*Math.sin(n*1.62))*(.86+.14*open);
   if(up<=.018&&up>-.31)lashes=Math.max(lashes,stroke(x,y,rx,rt+.005,slant,b,.040+.011*bell(rx-.23,.41)));
   if(n%2===0&&low<.012&&low>-.166)lashes=Math.max(lashes,.93*stroke(x,y,rx,rb-.005,.019+.066*rx,.102+.026*Math.cos(n*1.29),.031));
  }
 }
 const u=x-s.gazeX,v=(y-s.gazeY)*1.014/(s.yFit??1),r=Math.hypot(u,v),theta=Math.atan2(v,u);
 const ir=IRIS_RADIUS,pr=pupilRadius(s);
 const mask=1-smooth(ir-.013,ir+.014,r);
 const line=bell(r-ir,Math.max(.020,step*.61));
 const pupil=smooth(pr-.010,pr+.012,r);
 const q=clamp((r-pr)/(ir-pr)), grain=(.9+.10*g);
 const fibrils=(.064*Math.sin(33*theta+14*q+.8*Math.sin(9*theta))
    +.042*Math.cos(71*theta-16*q)+.026*detail*Math.cos(113*theta+27*q))*smooth(.11,.39,q)*(1-.57*smooth(.67,.98,q));
 const ray=.60+.40*Math.cos(theta-2.17);
 const under=smooth(-.21,.24,v)*(1-smooth(.78,1,q));
 const iris=(.27+.34*ray+.18*under+.22*bell(q-.42,.26)+.10*bell(q-.16,.079)+fibrils)*pupil;
 const sclera=(.52+.28*bell(x+.40,.55)+.17*reflection(x,y,-.36,-.18,.32,.13,.23)
      -.18*a*a-.21*bell(up,.079)+.106*bell(low-.099,.14))*grain;
 // Corneal reflections are separate from the iris: crisp warm-white core,
 // cool halo and a small reflected strip. All are cut by the actual lids.
 const driftX=s.gazeX*.21, driftY=s.gazeY*.22;
 const px=u+driftX,py=v+driftY;
 const core=reflection(px,py,-.112,-.142,.045,.034,.27);
 const near=reflection(px,py,-.111,-.140,.084,.066,.22);
 const point=reflection(px,py,.101,.113,.027,.025,-.10);
 const small=reflection(px,py,-.016,.050,.018,.024,.14);
 const sheen=reflection(px,py,.287,-.055,.131,.020,-.54)*(.56+.44*open);
 const optics=(Math.max(1.24*core,.95*point,.74*small)+.31*near+.54*sheen)*smooth(.035,.39,s.aperture);
 const surround=(1-.955*line)*lerp(sclera,(.006+iris)*grain,mask);
 const skin=clamp((upperBand+upperPlane+cheek+closeFlash)*(1-upperHollow)*(1-lowerFold)*edge
     +.61*lidGlint+.55*waterline);
 // An understated eyeliner wing follows the right lid near its outer corner.
 const pointX=.99, [tipY]=eyelids(pointX,s.aperture,flex);
 const tail=1-smooth(.010,.029,Math.abs(y-(tipY-(x-pointX)*.49-.032)));
 const liner=.67*tail*smooth(.83,.915,x)*(1-smooth(1.048,1.135,x))*(.65+.35*open)*(1-inner);
 let lowerInk=0, silverTrace=0;
 const styleLift=.72+.28*open;
 if(s.t>17.93&&a>.21&&a<1.115&&y>bottom-.013){
  const mix=smooth(17.93,18.04,s.t);
  // Split tapered lines live on the skin, where the purple wash is, not inside the eye.
  const along=x>=0?(x-.438):(a-.495);
  const path=.026+.052*smooth(.0,.26,along)-.035*smooth(.28,.60,along);
  const outer=1-smooth(.85,1.08,a),ramp=smooth(-.016,.11,along)*outer;
  const main=bell((y-bottom)-path,Math.max(.010,step*.47))*ramp;
  const curve=ramp*smooth(.085,.23,along)*(1-smooth(.31,.55,along));
  const split=bell((y-bottom)-path-.050-.095*Math.max(0,.30-along),Math.max(.009,step*.33))*curve;
  const drip=x>=0?stroke(x,y,.69,bottom+.091,.13,.117,.022):stroke(x,y,-.73,bottom+.097,-.073,.082,.019);
  lowerInk=mix*styleLift*clamp(.82*main+.77*split+.73*drip);
  silverTrace=mix*styleLift*.11*bell((y-bottom)-path-.022,Math.max(.009,step*.32))*ramp;
 }
 const shade=(1-lidShadow)*(1-.983*lashes)*(1-liner)*(1-.88*lowerInk);
 const blush=s.flash*bell(x-.12,.74)*bell(y+.035,1.03);
 const crease=squeeze*.14*bell(up+.113+.030*Math.cos(4*x),.022)*edge;
 const flutter=s.shut?quiver*.21*bell(y-seam+.017,Math.max(.012,step*.64))*bell(x+.095,.59):0;
 const lum=clamp(lerp(skin,surround+optics,inner)*shade+(crease+flutter)*(1-inner)+silverTrace+blush*.56+s.flash*.22*inner*bell(r,.45));
 const warm=bell(x+.51,.34)*(.48+.52*bell(y+.30,.44));
 const spec=Math.max(optics*inner,.86*(lidGlint+waterline)*(1-inner))*shade;
 const bounceHue=bell(x-.49,.32);
 const hue=spec>.59?'hot':s.flash>.20&&blush>.10?'bloom':inner>.54?
      (mask>.66&&pupil>.45&&optics<.23?'iris':warm>.50?'ivory':'lilac'):
      (warm>.57?'ivory':bounceHue>.66?'lavender':'pearl');
 const wash=clamp((.48*skin*(1-inner)+(.23*surround+.18*surround*smooth(.19,.36,surround))*inner+.38*spec)*shade+blush*.57);
 const glyph=spec>.80?(g>.5?'0':'@'):undefined;
 return {inner,lowerInk,pupilHole:(1-smooth(pr-.017,pr+.012,r))*inner,irisMask:mask,lum,wash,spec,hue,glyph,
  mat:lashes>.71&&s.flash<.5?'lashMask':lum>.24?'digits':'skin'};
}
