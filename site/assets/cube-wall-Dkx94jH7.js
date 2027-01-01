const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./RoundedBoxGeometry-DALJ8mPW.js","./three.core-DS1wKJnw.js"])))=>i.map(i=>d[i]);
import{i,n,r,t}from"./reel-frame-DujgCag5.js";import{t as e}from"./vendor-C3XU7fkM.js";import{s}from"./index-CS_Ztoiu.js";var o=e(),a=`
attribute vec2 cell;
uniform float roll, spread;
uniform vec2 hit, grid;
varying vec3 vFace;
varying float vShow;
float quarter() {
  // The wave starts at your finger. Each cube waits for its turn.
  float base = floor(roll + 1e-4);
  float t = roll - base;
  vec2 p = cell - hit;
  float late = min(1.0, length(p) / length(grid) * 1.25) * 0.62;
  float k = clamp((t - late) / 0.38, 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  return base + k;
}
mat3 spin(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }`;function c({background:e=`#1f3df2`,...c}){let l=r(c,async(r,t)=>{let{THREE:e,scene:o,camera:l,sun:u}=r,{RoundedBoxGeometry:d}=await s(async()=>{let{RoundedBoxGeometry:i}=await import(`./RoundedBoxGeometry-DALJ8mPW.js`);return{RoundedBoxGeometry:i}},__vite__mapDeps([0,1]),import.meta.url),f=r.width<620,[p,m]=f?[8,10]:[15,10],h=await n(e,c.items,f?896:1200,f?1120:800),g={roll:{value:0},spread:{value:0},hit:{value:new e.Vector2},grid:{value:new e.Vector2(p,m)},photos:{value:h},count:{value:c.items.length}},_=new d(.992,.992,.992,4,.05),v=new e.InstancedBufferGeometry;for(let[i,n]of Object.entries(_.attributes))v.setAttribute(i,n);v.index=_.index,v.setAttribute(`cell`,new e.InstancedBufferAttribute(Float32Array.from({length:p*m*2},(i,n)=>n%2?Math.floor(n/2/p)-(m-1)/2:Math.floor(n/2)%p-(p-1)/2),2)),v.instanceCount=p*m;let y=(i,n)=>(i.onBeforeCompile=i=>{Object.assign(i.uniforms,g),i.vertexShader=i.vertexShader.replace(`#include <common>`,`#include <common>
${a}`).replace(`#include <begin_vertex>`,`
          float q_ = quarter();
          float part = fract(q_);
          float jump = sin(part * 3.14159);
          vec3 transformed = spin(-q_ * 1.5707963) * position * (1.0 - jump * 0.06) + vec3(cell * (1.0 + jump * 0.02), jump * 1.5);
          // Which side of the cube this is, and which picture belongs on it right now.
          vec3 an = abs(normal);
          float side = an.y > 0.72 ? -1.0 : an.z > an.x ? (normal.z > 0.0 ? 0.0 : 2.0) : (normal.x > 0.0 ? 1.0 : 3.0);
          vec2 on = an.z > an.x ? vec2(position.x * sign(normal.z), position.y) : vec2(-position.z * sign(normal.x), position.y);
          vFace = vec3((cell + on) / grid + 0.5, side + 4.0 * floor((q_ - side) / 4.0 + 0.5));
          vShow = side < 0.0 ? 0.0 : 1.0;`),n&&(i.vertexShader=i.vertexShader.replace(`#include <beginnormal_vertex>`,`vec3 objectNormal = spin(-quarter() * 1.5707963) * normal;`),i.fragmentShader=i.fragmentShader.replace(`#include <common>`,`#include <common>
uniform highp sampler2DArray photos; uniform float count; varying vec3 vFace; varying float vShow;`).replace(`#include <map_fragment>`,`
            float layer = mod(floor(vFace.z + 0.5), count);
            vec3 shot = texture(photos, vec3(vFace.x, 1.0 - vFace.y, layer)).rgb;
            diffuseColor.rgb = mix(vec3(0.94, 0.93, 0.9), shot, step(0.5, vShow));`).replace(`#include <emissivemap_fragment>`,`totalEmissiveRadiance += diffuseColor.rgb * 0.3;`))},i),b=new e.Mesh(v,y(new e.MeshPhysicalMaterial({roughness:.4,clearcoat:.5,clearcoatRoughness:.25,envMapIntensity:.8}),!0));b.customDepthMaterial=y(new e.MeshDepthMaterial({depthPacking:e.RGBADepthPacking}),!1),b.castShadow=b.receiveShadow=!0,b.frustumCulled=!1;let x=new e.Group;x.add(b),o.add(x),u.position.set(-7,10,14),Object.assign(u.shadow.camera,{left:-11,right:11,top:9,bottom:-9,near:1,far:40}),u.shadow.radius=5;let S=300,C=0;return t.listen(r,()=>S),{resize:()=>{l.position.set(0,0,r.fit(p+(f?1.6:3.4),m+(f?4.6:4.4))),l.lookAt(0,f?-.7:-.6,0),S=Math.min(r.width*.8,640)},frame:n=>{let e=t.step(n,r.reduced,24,9.2);g.roll.value=t.at;let s=t.at-Math.floor(t.at+1e-4);return(s<.02||s>.98)&&g.hit.value.set(t.touch.x*p/2,t.touch.y*m/2),C+=(i(t.speed*.16,-.3,.3)-C)*(r.reduced?1:1-Math.exp(-n*4)),x.rotation.set(.03,r.reduced?0:-.07-C,0),e||!r.reduced&&Math.abs(C)>.001},dispose:()=>h.dispose()}},26);return o.jsx(t,{slot:`cube-wall`,...c,reel:l,background:e})}export{c as CubeWall};