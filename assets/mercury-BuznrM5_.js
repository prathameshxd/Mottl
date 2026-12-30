import{n}from"./rolldown-runtime-Dl_DZoUm.js";import{Mt as e,t}from"./vendor-C1gv8Ex8.js";import{a,c,i,n as s,o,r,t as l}from"./index-_Y5rxyIL.js";import{i as u,n as d,r as f}from"./shader-B05XY4_X.js";var p=n(e(),1),m=t(),h=3.3,g=5,_=`
precision highp float;
uniform vec4 drops[${g}];
uniform float core, tick, time;
uniform vec3 floor_;
varying vec2 vUv;

float melt(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * h * k / 6.0;
}
float stroke(vec3 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(vec3(p.xy - a - ab * clamp(dot(p.xy - a, ab) / dot(ab, ab), 0.0, 1.0), p.z));
}
// How far a point is from the metal.
float metal(vec3 p) {
  float d = length(p) - core;
  for (int i = 0; i < ${g}; i++) d = melt(d, length(p - drops[i].xyz) - drops[i].w, 0.62);
  if (tick > 0.0) d = mix(d, melt(stroke(p, vec2(-0.72, 0.02), vec2(-0.2, -0.5)), stroke(p, vec2(-0.2, -0.5), vec2(0.78, 0.6)), 0.16) - 0.2, tick);
  return d;
}
vec3 slope(vec3 p) {
  vec2 e = vec2(0.002, -0.002);
  return normalize(e.xyy * metal(p + e.xyy) + e.yyx * metal(p + e.yyx) + e.yxy * metal(p + e.yxy) + e.xxx * metal(p + e.xxx));
}
// A bright studio with a dark horizon, which is what makes metal look like metal.
vec3 room(vec3 d) {
  float y = d.y + 0.08 * sin(d.x * 3.0 + time * 0.4) + 0.04 * sin(d.x * 8.0);
  vec3 sky = mix(vec3(0.97, 0.98, 1.0), vec3(0.5, 0.55, 0.65), smoothstep(0.05, 0.9, y));
  vec3 ground = mix(vec3(0.02, 0.02, 0.03), floor_ * 0.8, smoothstep(-0.05, -0.75, y));
  return mix(ground, sky, smoothstep(-0.05, 0.06, y)) + smoothstep(0.1, 0.02, abs(d.x + 0.45)) * smoothstep(0.1, 0.5, y) * 0.8;
}
void main() {
  vec3 p = vec3((vUv - 0.5) * ${h.toFixed(1)}, 2.2);
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = metal(p);
    if (d < 0.002) { hit = true; break; }
    p.z -= d * 0.92;
    if (p.z < -2.2) break;
  }
  gl_FragColor = vec4(0.0);
  if (!hit) return;
  vec3 n = slope(p);
  float face = max(0.0, n.z);
  vec3 c = mix(room(reflect(vec3(0.0, 0.0, -1.0), n)), vec3(0.95, 0.97, 1.0), pow(1.0 - face, 5.0) * 0.6);
  // The outermost pixel fades, or the outline looks like stairs.
  gl_FragColor = vec4(min(c, 1.0), 1.0) * clamp(face * face * 26.0, 0.0, 1.0);
}`,v=n=>({c:e,w:t,h:c,t:o,p:d,known:p,end:m,out:v})=>{let y=Math.min(t,c),b=o*1.25+1.4,x=Array.from({length:g},(n,e)=>p||m?r(e/g,(e+1)/g,d):0),S=m?.09*Math.exp(-m*5)*Math.sin(m*26):0,C=i(l((m-.45)/.9)),w=1-r(0,1,v),T=(s(.44,.7,x.reduce((n,e)=>n+e,0)/g)+.05*Math.sin(b*2.2)*(1-C)+S)*w,E=x.flatMap((n,e)=>{let t=e*a/g,c=(.62+.36*Math.sin(b*1.5+t*2))*1.12*(1-n);return[Math.cos(b*1.15+t)*c,Math.sin(b*1.15+t)*.86*c,Math.sin(b*.9+t*1.7)*.5*c,(.2+.05*Math.sin(t*3))*w]}),D=Math.min(720,Math.max(8,Math.round(y*e.getTransform().a))),O=u(_,D,D,{drops:E,core:T,tick:C,time:b,floor_:f(n)});if(e.translate(t/2,c/2),O)return e.drawImage(...O,-y/2,-y/2,y,y);let k=y/h,A=e.createLinearGradient(0,-k,0,k);A.addColorStop(0,`#8b93a5`),A.addColorStop(.46,`#f4f6fa`),A.addColorStop(.52,`#1c1d24`),A.addColorStop(1,n),e.fillStyle=A;for(let[n,t,c]of[[0,0,T],...x.map((n,e)=>[E[e*4],E[e*4+1],E[e*4+3]])])e.beginPath(),e.arc(n*k,-t*k,Math.max(0,c)*k,0,a),e.fill()};function y({progress:n,done:e,label:t,onFinished:a,color:i=`#8f7bff`,className:s,...r}){let l=p.useCallback(()=>v(i),[i]),{box:u,canvas:f}=o(l,{progress:n,done:e,label:t,onFinished:a},{ending:1.7,still:{t:2,p:.5}});return p.useEffect(()=>d(f.ref.current),[f.ref]),m.jsx(`div`,{"data-slot":`mercury`,...u,className:c(`relative size-64`,s),...r,children:m.jsx(`canvas`,{...f})})}export{y as Mercury};