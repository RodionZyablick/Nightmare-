import {Cells} from './cells.mjs';
import {clamp,hash,lerp,smooth} from './field.mjs';
import {timeline,RUPTURE,RECOIL,FULL_FOREST,RETURN_END} from './timeline.mjs';
import {eye,pupilRadius} from './eye.mjs';
import {brand,groveView,grovePixel} from './grove.mjs';
import {crack,prepareFracture,paintFragments} from './fracture.mjs';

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
 const open=smooth(RUPTURE,RUPTURE+.095,s.t);
 return apertureDistance(x,y,s,open*(pupilRadius(s)+.168*smooth(RUPTURE+.025,9.53,s.t)));
}
export function render(seconds,w,h){
 const s=timeline(seconds),c=new Cells(w,h);
 const entering=s.t>=RUPTURE&&s.t<FULL_FOREST,inside=s.t>=FULL_FOREST&&s.t<RECOIL,returning=s.t>=RECOIL&&s.t<RETURN_END;
 const grove=entering||inside||returning?groveView(c,s):null;
 const z=returning?1+Math.max(13,c.halfY*7.5)*(1-s.pullback)**2.12:(s.t<FULL_FOREST?s.zoom:1);
 const aspect=w/(2*h),xScale=1.095+.017*smooth(1.28,1.88,aspect),yScale=1+.30*smooth(1.20,1.83,aspect);
 s.yFit=yScale;
 const ox=s.gazeX*(1-1/z)+.009*s.shake*Math.sin(s.t*75);
 const oy=s.gazeY*(1-1/z)+.008*s.shake*Math.sin(s.t*83+.4);
 const footprint=Math.min(.082,Math.max(c.step,c.stepY*.58))/z;
 const fracture=s.cracked?prepareFracture(s):null;
 for(let row=0;row<h;row++){
  const y=(row+.5)*c.stepY-c.halfY;
  for(let col=0;col<w;col++){
   const x=(col+.5)*c.step-c.halfX,i=row*w+col;
   const u=x/(xScale*z)+ox,v=y*yScale/z+oy,grain=hash(col,row,67);
   let mix=inside?1:0,rim=0;
   let e=inside?null:eye(u,v,s,grain,footprint,false,c.detail);
   if(entering){
    const q=portal(u,v,s);
    mix=Math.max(smooth(-footprint*.34,footprint*.56,q),smooth(10.46,FULL_FOREST,s.t));
    rim=(1-smooth(footprint*.29,.009+footprint*.48,Math.abs(q)))*smooth(RUPTURE,9.15,s.t)*(1-smooth(10.27,FULL_FOREST,s.t));
   }
   if(returning){
    const hole=apertureDistance(u,v,s,.481-.145*s.pullback);
    mix=smooth(-footprint*.38,footprint*.55,hole)*(1-smooth(17.85,RETURN_END,s.t));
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
    if(Math.abs(bu)<.28&&Math.abs(bv)<.23){
     const seal=brand(bu/1.36,bv/1.29,Math.max(.012,footprint*.54))*s.mark*e.pupilHole;
     const glow=.137*Math.exp(-((bu/.11)**2+(bv/.117)**2))*s.mark*e.pupilHole;
     if(seal+glow>.052){
      result={lum:Math.max(result.lum*.84,.86*seal+glow),hue:seal>.61?'sealhot':'seal',mat:'masonry',wash:.32*seal+.51*glow};
     }
    }
   }
   const hot=s.flash>.74&&result.lum>.50&&mix<.4;
   const tone=mix>.6?.82:.88;
   c.paint(i,result.lum<.026?0:Math.pow(result.lum,tone)*1.18,result.hue,result.mat,grain,hot?(grain>.60?'0':grain>.34?'@':'#'):result.glyph,result.wash??0);
  }
 }
 if(fracture)paintFragments(c,s,z,ox,oy,xScale,yScale);
 return c;
}
