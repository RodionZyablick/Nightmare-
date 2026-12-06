import {clamp,smooth} from './field.mjs';
const bell=(d,w)=>Math.exp(-((d/w)**2));
function polygon(x,y,points){
 let inside=false,near=Infinity;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [ax,ay]=points[j],[bx,by]=points[i],dx=bx-ax,dy=by-ay;
  if((ay>y)!==(by>y)&&x<ax+(y-ay)*dx/dy)inside=!inside;
  const t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));
  near=Math.min(near,Math.hypot(x-ax-t*dx,y-ay-t*dy));
 }
 return inside?near:-near;
}
// Latin proportions: short head, two carved trefoils at the arms, long flared foot.
const edge=[
 [0,-.96],[.095,-.827],[.23,-.805],[.186,-.650],[.105,-.56],[.105,-.34],
 [.45,-.34],[.57,-.437],[.715,-.413],[.698,-.296],[.857,-.225],
 [.687,-.156],[.708,-.038],[.551,-.030],[.431,-.104],[.117,-.104],
 [.117,.481],[.166,.629],[.252,.738],[.160,.779],[.107,.877],[0,1],
 [-.107,.877],[-.160,.779],[-.252,.738],[-.166,.629],[-.117,.481],
 [-.117,-.104],[-.431,-.104],[-.551,-.030],[-.708,-.038],[-.687,-.156],
 [-.857,-.225],[-.698,-.296],[-.715,-.413],[-.57,-.437],[-.45,-.34],
 [-.105,-.34],[-.105,-.56],[-.186,-.650],[-.23,-.805],[-.095,-.827]
];
const voids=[
 [[0,-.70],[.045,-.605],[0,-.503],[-.045,-.605]],
 [[0,-.41],[.056,-.226],[0,-.064],[-.056,-.226]],
 [[0,.030],[.030,.181],[0,.480],[-.030,.181]],
 [[0,.550],[.068,.681],[0,.788],[-.068,.681]],
 [[-.401,-.221],[-.545,-.273],[-.668,-.225],[-.540,-.175]],
 [[.401,-.221],[.545,-.273],[.668,-.225],[.540,-.175]]
];
export function gothicCross(x,y,step=.04,fine=true){
 if(Math.abs(x)>1.12||Math.abs(y)>1.17)return {form:0,shine:0,ink:0};
 const pen=Math.max(.025,step*.46);
 const d=polygon(x,y,edge),form=smooth(-pen,pen,d);
 if(form<.004)return {form:0,shine:0,ink:0};
 let ink=0;
 if(fine)for(const hole of voids)ink=Math.max(ink,smooth(-pen*.51,pen*.34,polygon(x,y,hole)));
 const rim=bell(d-pen*.73,pen*.86);
 const sculpted=(.79+.17*bell(x+.24,.37)+.07*bell(y+.23,.19))*(1-.68*ink);
 return {form,shine:clamp(sculpted+.23*rim),ink};
}
