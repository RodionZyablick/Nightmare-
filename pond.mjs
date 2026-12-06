import {clamp,smooth} from './field.mjs';
const bell=(d,w)=>Math.exp(-((d/w)**2));
const H=[
 // x, surface depth, time, maximum height, lean, width, color, depth
 [-.337,.024,16.15,.278,-.45,.040,'bone',.40],
 [ .266,.020,16.43,.226, .54,.044,'mud',.48],
 [-.038,.004,16.79,.455,-.29,.060,'bone',.83],
 [ .498,.063,16.72,.278, .28,.054,'flesh',.68],
 [-.607,.065,16.91,.246,-.05,.038,'mud',.74],
 [ .106,.094,17.09,.306, .49,.055,'flesh',.98],
 [ .629,.090,17.28,.334,-.58,.055,'bone',1.05],
];
export const SURGE_START=16.15, LIGHTNING=16.83, SINK=17.51, WATER_CUT=17.71;
export function pondState(t){
 const dark=smooth(15.92,16.30,t)*(1-smooth(17.64,WATER_CUT,t));
 return {dark,hands:H.map(([x,floor,start,high,lean,width,tone,z],i)=>{
  const age=t-start,pop=smooth(0,.29-.017*(i%3),age);
  const sink=smooth(SINK+.018*(i%3),WATER_CUT,t);
  const lift=pop*(1-sink)*(.96+.042*Math.sin(12*age+i)*(1-smooth(.51,1.15,age)));
  return {i,x,floor,start,age,high,lean,width,tone,z,pop,sink,lift};
 })};
}
export function pondGeometry(t){
 const state=pondState(t), strokes=[],drops=[];
 for(const h of state.hands){
  if(h.lift<.04)continue;
  const {i,x,floor,high,lean,width,tone,z,lift,age}=h, vigor=smooth(0,.19,age);
  const height=high*lift,w=width*(1.50+.12*lift);
  const tilt=lean*.49+.10*Math.sin(13*age+i)*(1-smooth(.58,1.12,age));
  const middle=x+height*tilt*.74;
  const px=x+height*tilt,py=floor-height;
  const c=Math.cos(tilt),s=Math.sin(tilt);
  const loc=(dx,dy)=>[px+c*dx+s*dy,py-s*dx+c*dy];
  function seg(a,b,r0,r1,material=tone,dz=0){
   const vx=b[0]-a[0],vy=b[1]-a[1],den=vx*vx+vy*vy, r=Math.max(r0,r1)+.012;
   if(den<.0000001)return;
   strokes.push({a,vx,vy,den,r0,r1,material,z:z+dz,
      l:Math.min(a[0],b[0])-r,r:Math.max(a[0],b[0])+r,
      u:Math.min(a[1],b[1])-r,d:Math.max(a[1],b[1])+r,i});
  }
  const shoulder=[x,floor+.022],wrist=loc(0,w*.48);
  const kink=[middle+w*(.19*Math.sin(i*2)),floor-height*.53];
  if(tone==='bone'){
   for(const sign of [-1,1]){
    const off=w*sign*.245;
    const end=[wrist[0]+off,wrist[1]+.010];
    const joint=[kink[0]+off,kink[1]];
    seg([shoulder[0]+off,shoulder[1]],joint,w*.118,w*.108);
    seg(joint,end,w*.108,w*.074);
   }
  } else{
   seg(shoulder,kink,w*.34,w*.29);seg(kink,wrist,w*.29,w*.17);
   if(tone==='flesh')seg([wrist[0]+.011,wrist[1]+.003],[kink[0]+.016,kink[1]-.010],w*.10,w*.058,'tendon',.015);
  }
  if(tone!=='bone')seg(loc(.007,w*.60),loc(0,-w*.23),w*.40,w*.49,tone,.022);
  else seg(loc(.002,w*.32),loc(.003,-w*.12),w*.19,w*.33,tone,.016);
  for(let f=0;f<4;f++){
   const spread=f-1.5,len=[1.02,1.28,1.18,.85][f]*(1+.15*Math.sin(i+f));
   const opening=.50+.52*vigor,side=(i%2===0?1:-1);
   const start=loc(w*.267*spread,-w*.29);
   const middleFinger=loc(w*.51*spread*opening,-w*(.67+len*.46)*lift);
   const bend=loc(w*(.67*spread*opening+.18*side),-w*(.61+len*.97)*lift);
   const tip=loc(w*(.74*spread*opening+.32*side),-w*(.42+len*1.15)*lift);
   if(tone==='bone')seg(loc(w*.09*spread,w*.54),start,w*.075,w*.095,tone,.018);
   const broken=(i===2&&f===3)||(i===4&&f===0);
   seg(start,middleFinger,w*.116,w*.101,tone,.030);
   if(!(i===4&&f===0))seg(middleFinger,bend,w*.103,w*.081,tone,.048);
   if(!broken)seg(bend,tip,w*.083,w*.054,tone,.058);
   else seg(middleFinger,[middleFinger[0]-.009,middleFinger[1]-.012],w*.088,w*.043,'fragment',.059);
  }
  const side=i%2===0?-1:1;
  seg(loc(w*.26*side,w*.26),loc(w*.74*side,-w*.28),w*.16,w*.115,tone,.041);
  seg(loc(w*.74*side,-w*.28),loc(w*.90*side,-w*.57),w*.118,w*.076,tone,.049);
  if((i+1)%3!==0){
   for(let k=0;k<2;k++){
    const a=loc(w*(-.29+k*.40),-w*(.28+.29*k)), q=age*10+k*1.9+i;
    seg(a,[a[0]+w*.35*Math.sin(q),Math.min(floor,a[1]+w*(1.3+.65*k))],w*.065,w*.033,'tendon',.013);
   }
  }
  if((i===0||i===4)&&age>.14&&age<1.10){
   const a=age*(i===0?4.7:-5.9)+i,x0=x+(i===0?.052:-.095)+.23*Math.min(age,.9),y0=floor+.065-.034*Math.sin(a);
   seg([x0-.05*Math.cos(a),y0-.039*Math.sin(a)],[x0+.05*Math.cos(a),y0+.039*Math.sin(a)],w*.22,w*.27,'fragment',.025);
  }
  for(let j=0;j<5;j++){
   const d=age-j*.019;
   if(d<0||d>.57)continue;
   drops.push({x:x+(j-2)*(.019+.095*d),y:floor-(.48+.04*j)*d+1.0*d*d,
    r:.011-.006*d+.002*(j%2),a:(1-smooth(.29,.57,d))*.41,red:(i+j)%3!==0});
  }
 }
 return {...state,strokes,drops};
}
export function pondPixel(x,y,mesh,step){
 if(mesh.dark<.001)return null;
 let hit=null,depth=-1,droplet=0,redDrop=0;
 for(const q of mesh.strokes){
  if(x<q.l||x>q.r||y<q.u||y>q.d)continue;
  const u=clamp(((x-q.a[0])*q.vx+(y-q.a[1])*q.vy)/q.den);
  const dx=x-q.a[0]-u*q.vx,dy=y-q.a[1]-u*q.vy;
  const radius=q.r0+(q.r1-q.r0)*u;
  const antialias=Math.min(step*.49,.009);
  const d=Math.hypot(dx,dy),alpha=1-smooth(Math.max(radius-antialias,.003),radius+antialias,d);
  if(alpha<.03)continue;
  const h=mesh.hands[q.i], surface=h.floor+Math.sin((x-h.x)*52+h.age*7)*.007;
  const wet=q.material==='fragment'?1-smooth(surface+.061,surface+.105,y):1-smooth(surface-.018,surface+.004,y);
  if(wet<.02)continue;
  const nz=Math.sqrt(1-clamp((d/radius)**2));
  const front=q.z+(radius*.5)*nz;
  if(front<depth)continue;
  depth=front;
  const lit=clamp(.66*nz-.47*dx/radius-.37*dy/radius);
  const rough=.88+.12*Math.sin(x*189+y*229+Math.sin(y*170-x*215)*1.6);
  const shine=lit**6;
  const colors={bone:[.23,.63,.14],mud:[.13,.50,.17],flesh:[.15,.53,.15],tendon:[.13,.43,.14],fragment:[.21,.61,.12]};
  const [base,diff,spec]=colors[q.material];
  hit={material:q.material,depth,alpha:alpha*wet,lum:(base+diff*lit)*(rough*.86+.14)+shine*spec,spec:shine,hand:q.i};
 }
 for(const q of mesh.drops){
  const d=Math.hypot(x-q.x,(y-q.y)*1.28);
  if(d>q.r+.012)continue;
  const a=q.a*(1-smooth(q.r*.28,q.r+step*.35,d));
  if(q.red)redDrop=Math.max(redDrop,a);
  else droplet=Math.max(droplet,a);
 }
 return {hit,droplet,redDrop};
}
export function pondRipple(x,y,mesh,step){
 let water=0,maroon=0;
 for(const {x:ox,floor,age,i} of mesh.hands){
  if(age<-.12||age>1.15||Math.abs(x-ox)>.48||y<floor-.035)continue;
  const d=Math.hypot(x-ox,(y-floor)*3.85),r=.043+.31*Math.max(0,age),fade=1-smooth(.29,1.15,age);
  water+=.18*bell(d-r,Math.max(.016,step*.81))*fade;
  maroon+=.19*bell(d-r*.76,.063)*fade*(.57+.43*Math.sin((x-ox)*22+y*63+i));
 }
 return {water:clamp(water),maroon:clamp(maroon)};
}
