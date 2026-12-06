import { eye,pupilRadius } from './eye.mjs';
import { clamp, hash, lerp, smooth, TAU } from './field.mjs';

import {RUPTURE,CRACK_START,BURST_TIME} from './timeline.mjs';

const point = (angle, radius) => [Math.cos(angle) * radius, Math.sin(angle) * radius];
const count=13;
const joints=Array.from({length:count},(_,i)=>({
 angle:(i+(hash(i,3,546)-.5)*.52)/count*TAU,
 rim:.73+.48*hash(i,6,26),
 outer:.45+.20*hash(i,7,451),
}));
export function holeProfile(a){
 const origin=joints[0].angle;
 a=origin+((a-origin+TAU)%TAU);
 for(let i=0;i<count;i++){
  const j=joints[i], n=joints[(i+1)%count];
  const aa=j.angle, bb=n.angle+(i===count-1?TAU:0), x=a;
  if(x<aa||x>bb)continue;
  // Distance of an actual straight polygon edge along the ray.
  const d=bb-aa;
  return j.rim*n.rim*Math.sin(d)/(n.rim*Math.sin(bb-x)+j.rim*Math.sin(x-aa));
 }
 return joints[0].rim;
}
const rays=joints.map(({angle,rim,outer},id)=>{
 const origin=point(angle+.06,.004), elbow=point(angle,.24*rim);
 const wrist=point(angle+(hash(id,7,414)-.5)*.40,outer*.72);
 return {id,angle,length:outer,origin,elbow,wrist};
});
export function prepareFracture(state) {
  const center = [state.gazeX,state.gazeY];
  const speed=smooth(CRACK_START,RUPTURE-.014,state.t), size=.91;
  const segments = [];
  for (const ray of rays) {
    const { id, angle, length, origin, elbow, wrist } = ray;
    const head = point(angle + (hash(id, 9, 414) - .5) * .31, length);
    const branch = point(angle + (id % 2 === 0 ? .34 : -.29), length * .78);
    for (const [a, b, delay, end, weight] of [
      [origin, elbow, .03, .44, 1],
      [elbow, wrist, .22, .71, .86],
      [wrist, head, .38, 1, .64],
      [elbow, branch, .46, .96, .50],
    ]) {
      if (speed <= delay) continue;
      const grow = smooth(delay, end, speed);
      const ax=a[0]*size+center[0],ay=a[1]*size/1.04+center[1];
      const dx=(b[0]-a[0])*grow*size,dy=(b[1]-a[1])*grow*size/1.04;
      segments.push({ ax, ay, dx, dy, lengthSquared: dx * dx + dy * dy, weight });
    }
  }
  return segments;
}

export function crack(scene, x, y, cell, mask, segments, state) {
  let seam = 0;
  let glow = 0;
  for (const { ax, ay, dx, dy, lengthSquared, weight } of segments) {
    const px = x - ax;
    const py = y - ay;
    const along = clamp((px * dx + py * dy) / lengthSquared);
    const ex = px - dx * along;
    const ey = py - dy * along;
    const distance = ex * ex + ey * ey;
    if (distance > .0029) continue;
    seam = Math.max(seam, (1 - smooth(0, (cell * 1.26 + .004) ** 2, distance)) * weight);
    glow = Math.max(glow, (1 - smooth(0, .0017, distance)) * weight);
  }
  if (seam < .025 && glow < .025) return scene;
  const flash = state.flash * (.31 * glow + .64 * seam);
  const light = clamp(scene.lum * (1 - .56 * seam * (1 - mask)) + flash + .49 * seam);
  return {...scene,lum:light,hue:flash>.17?'ivory':'violet',mat:seam>.24||flash>.08?'glass':scene.mat,wash:(scene.wash??0)+flash*.17};
}

const fragments = Array.from({length:count*2},(_,i)=>{
 const shard=i%count,j=joints[shard],n=joints[(shard+1)%count];
 const a=j.angle,b=n.angle+(shard===count-1?TAU:0);
 const outer=i>=count, direction=(a+b)*.5;
 const A=point(a,j.rim*(outer?.265:.031));
 const B=point(a,outer?j.outer*1.18:j.rim*.309);
 const C=point(b,outer?n.outer*1.18:n.rim*.309);
 const D=point(b,n.rim*(outer?.265:.031));
 const start=[(A[0]+B[0]+C[0]+D[0])/4,(A[1]+B[1]+C[1]+D[1])/4];
 const points=[A,B,C,D].map(([x,y])=>[x-start[0],y-start[1]]);
 return {i,front:i===count+11,angle:direction,start,points,
   late:RUPTURE+(.006+.018*hash(i,2,111)),
   flight:lerp(.42,1.12,hash(i,4,111)),
   spin:(i%2?1:-1)*lerp(1.25,3.72,hash(i,5,111)),
   depth:lerp(.35,1.08,hash(i,6,111)),
 };
});

// Smaller offcuts peel away after the main pane has opened. Their own cold
// edge flash and varied depth give the shatter a second beat, not a noise fill.
const offcuts=Array.from({length:7},(_,j)=>{
 const i=2*count+j;
 const angle=(j+(hash(j,14,62)-.5)*.68)/7*TAU;
 const start=point(angle,lerp(.19,.53,hash(j,13,62)));
 const width=lerp(.027,.064,hash(j,11,62));
 const height=lerp(.025,.079,hash(j,12,62));
 const points=[[0,-height], [width,.018], [.018,height*.9],[-.70*width,.006]];
 return {i,front:false,chip:true,start,angle,points,
  late:RUPTURE+.038*hash(j,5,62),flight:lerp(.4,1.30,hash(j,6,62)),
  spin:lerp(2.1,5.2,hash(j,16,62))*(j%2?-1:1),depth:lerp(.42,1.0,hash(j,8,62))};
});

function projected(fragment, state, zoom, offsetX, offsetY, xScale=1, yScale=1) {
  const age = state.t - fragment.late;
  if (age <= 0) return null;
  const cx=state.gazeX,cy=state.gazeY,size=pupilRadius(state)*2.33;
  const travel=fragment.front?1.04:(fragment.flight*.91+.37);
  const [vx,vy]=point(fragment.angle,travel*(age*1.80+age*age*1.91));
  const x=cx+(fragment.start[0]+vx+(fragment.front?.16*age*age:0))*size;
  const y=cy+(fragment.start[1]+vy+.043*age*age)*size/1.04;
  const z=1-(fragment.front?3.05:1.58+fragment.depth*.75)*age;
  if (z <= .18) return null;
  const theta = age * fragment.spin;
  const tilt = age * (2.7 + fragment.depth * 3) * Math.sign(fragment.spin);
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const vertices = fragment.points.map(([px, py]) => {
    const tx=px*size*Math.cos(tilt)*(fragment.front?1+.55*smooth(.09,.37,age):1);
    const tz=px*size*Math.sin(tilt), py2=py*size;
    const scale = zoom / Math.max(.15,z + tz);
    return [(x + tx*cos-py2*sin - offsetX) * scale*xScale, (y + tx*sin+py2*cos - offsetY) * scale/yScale];
  });
  return { fragment, z, age, vertices };
}

const edge = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);

function triangle(cells, state, shard, a, b, c, u, v, w) {
  const area = edge(a, b, c[0], c[1]);
  if (Math.abs(area) < .00008) return;
  const dx = cells.step;
  const dy = cells.stepY;
  const left = Math.max(0, Math.floor((Math.min(a[0], b[0], c[0]) + cells.halfX) / dx));
  const right = Math.min(cells.columns - 1, Math.floor((Math.max(a[0], b[0], c[0]) + cells.halfX) / dx));
  const top = Math.max(0, Math.floor((Math.min(a[1], b[1], c[1]) + cells.halfY) / dy));
  const bottom = Math.min(cells.rows - 1, Math.floor((Math.max(a[1], b[1], c[1]) + cells.halfY) / dy));
  const [ox, oy] = shard.fragment.start;
  const visibility = smooth(0,.030,shard.age);
  for (let row = top; row <= bottom; row++) {
    const y = (row + .5) * dy - cells.halfY;
    for (let column = left; column <= right; column++) {
      const x = (column + .5) * dx - cells.halfX;
      const alpha = edge(b, c, x, y) / area;
      const beta = edge(c, a, x, y) / area;
      const gamma = 1 - alpha - beta;
      const border = Math.min(alpha, beta, gamma);
      if (border < 0) continue;
      const wx = ox + u[0] * alpha + v[0] * beta + w[0] * gamma;
      const wy = oy + u[1] * alpha + v[1] * beta + w[1] * gamma;
      const grain = hash(Math.floor(wx * 88), Math.floor(wy * 51), shard.fragment.i);
      if (grain > visibility) continue;
      const sample = eye(wx+state.gazeX, wy+state.gazeY, state, grain, .014);
      const reflect = .5 + .5 * Math.sin(shard.age * 7 + shard.fragment.spin);
      const rim = (1 - smooth(.009, .080, border)) * (.29 + .29 * reflect);
      const stripe=.07*Math.cos(210*wy+46*wx);
      const light=clamp(.21+sample.lum*.47+rim+stripe+state.flash*.10+(shard.fragment.chip?.08:0));
      cells.paint(row * cells.columns + column, light, rim>.17?'ivory':'lilac', rim>.29?'glass':'digits', grain,grain>.51?'0':'.',.14+rim*.18);
    }
  }
}

function stroke(c, a, b, light){
  const pixels=(p)=>[(p[0]+c.halfX)/c.step,(p[1]+c.halfY)/c.stepY];
  const [x,y]=pixels(a),[x2,y2]=pixels(b),dx=x2-x,dy=y2-y;
  const steps=Math.min(250,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))*1.25));
  const glyph=Math.abs(dx)>2.1*Math.abs(dy)?'-':Math.abs(dy)>1.5*Math.abs(dx)?'|':dx*dy>0?'\\':'/';
  for(let j=0;j<=steps;j++){
    const r=Math.floor(y+(steps?dy*j/steps:0)), col=Math.floor(x+(steps?dx*j/steps:0));
    if(r>=0&&r<c.rows&&col>=0&&col<c.columns) {
      c.stroke(r*c.columns+col,glyph,light);
      if(c.detail>.38&&j%3===0){
       const row2=r+(Math.abs(dx)>Math.abs(dy)?1:0),col2=col+(Math.abs(dx)>Math.abs(dy)?0:1);
       if(row2<c.rows&&col2<c.columns)c.stroke(row2*c.columns+col2,glyph,light*.69);
      }
    }
  }
}
export function foregroundShard(state,zoom,offsetX,offsetY){
 return projected(fragments.find(fragment=>fragment.front),state,zoom,offsetX,offsetY);
}
export function paintFragments(cells, state, zoom, offsetX, offsetY,xScale=1,yScale=1) {
  const shards = [];
  for (const fragment of [...fragments,...offcuts]) {
    if (cells.detail < .46 && !fragment.front && fragment.i >= count && fragment.i % 2) continue;
    if(fragment.i>=count&&fragment.i<2*count&&fragment.i%2===0)continue;
    const shard = projected(fragment, state, zoom, offsetX, offsetY,xScale,yScale);
    if (shard) shards.push(shard);
  }
  shards.sort((a, b) => b.z - a.z);
  for (const shard of shards) {
    const [a, b, c, d] = shard.vertices;
    const [u, v, w, q] = shard.fragment.points;
    triangle(cells, state, shard, a, b, c, u, v, w);
    triangle(cells, state, shard, a, c, d, u, w, q);
    const glint=(1.20+shard.fragment.depth*.13)*(shard.fragment.chip?.79:1)*smooth(.003,.044,shard.age)
       *(1-.43*smooth(RUPTURE+BURST_TIME*.54,RUPTURE+BURST_TIME,state.t));
    if(glint>.35){
      stroke(cells,a,b,glint);stroke(cells,b,c,glint*.97);
      stroke(cells,c,d,glint*.94);stroke(cells,d,a,glint*.95);
    }
  }
}
