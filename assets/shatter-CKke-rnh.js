import{a as e,i as t,n,r,t as i}from"./reel-frame-D2FFCgoJ.js";import{t as a}from"./vendor-C1gv8Ex8.js";var o=a(),s=90,c=`
attribute vec2 mid;
attribute vec4 luck;
attribute float face;
uniform float gone, sense;
uniform vec2 hit, size;
varying vec3 vShot;
mat3 around(vec3 a, float t) {
  float c = cos(t), s = sin(t), k = 1.0 - c;
  return mat3(k*a.x*a.x+c, k*a.x*a.y+s*a.z, k*a.x*a.z-s*a.y, k*a.x*a.y-s*a.z, k*a.y*a.y+c, k*a.y*a.z+s*a.x, k*a.x*a.z+s*a.y, k*a.y*a.z-s*a.x, k*a.z*a.z+c);
}
float own() {
  // It starts where you touched it and runs outwards.
  float late = length(mid - hit) / length(size) * 0.42;
  float t = clamp((gone - late) / 0.58, 0.0, 1.0);
  return sense > 0.0 ? t * t * (1.6 - 0.6 * t) : t * t * (3.0 - 2.0 * t);
}
mat3 tumble(float t) { return around(normalize(luck.xyz - 0.5 + 0.001), t * (2.0 + luck.w * 6.0)); }
vec3 blown(vec3 p, float t) {
  vec2 away = mid - hit;
  vec3 to;
  if (sense > 0.0) to = vec3(normalize(away + 0.001) * (1.0 + luck.x * 3.2) + away * 0.9, 2.0 + luck.y * 6.5) * t + vec3(0.0, -2.6 * t * t, 0.0);
  else to = vec3(away * 1.5 + (luck.xy - 0.5) * 5.0, -3.0 - luck.z * 9.0) * t;
  return tumble(t) * (p - vec3(mid, 0.0)) * (1.0 - t * 0.35) + vec3(mid, 0.0) + to;
}`;function l({background:a=`#0c0d12`,...l}){let u=r(l,async(r,i)=>{let{THREE:a,scene:o,camera:u,sun:d}=r,f=r.width<620,[p,m]=f?[3.2,4]:[5.4,3.6],h=await n(a,l.items,f?896:1296,f?1120:864),g=function(e,n,r,i){let a=7,o=()=>((a=a*16807%0x7fffffff)-1)/0x7ffffffe,c=Array.from({length:s},()=>{let e=o()*Math.PI*2,i=o()**.72;return[t(Math.cos(e)*i*.74,-.5,.5)*n,t(Math.sin(e)*i*.74,-.5,.5)*r]}),l=[],u=[],d=[],f=[],p=[];c.forEach((e,t)=>{let a=[[-n/2,-r/2],[n/2,-r/2],[n/2,r/2],[-n/2,r/2]];if(c.forEach((n,r)=>{if(t===r)return;let[i,o]=[n[0]-e[0],n[1]-e[1]],s=(n[0]**2+n[1]**2-e[0]**2-e[1]**2)/2,c=[];a.forEach((e,t)=>{let n=a[(t+1)%a.length],[r,l]=[e[0]*i+e[1]*o-s,n[0]*i+n[1]*o-s];r<=0&&c.push(e),r*l<0&&c.push([e[0]+(n[0]-e[0])*r/(r-l),e[1]+(n[1]-e[1])*r/(r-l)])}),a=c}),a.length<3)return;let s=[a.reduce((e,t)=>e+t[0],0)/a.length,a.reduce((e,t)=>e+t[1],0)/a.length],m=[o(),o(),o(),o()],h=(e,t,n,r)=>{l.push(e[0],e[1],t),u.push(...n),d.push(...s),f.push(...m),p.push(r)},g=i/2;a.forEach((e,t)=>{let n=a[(t+1)%a.length];for(let t of[s,e,n])h(t,g,[0,0,1],1);for(let t of[s,n,e])h(t,-.065,[0,0,-1],0);let r=Math.hypot(n[0]-e[0],n[1]-e[1])||1,i=[(n[1]-e[1])/r,-(n[0]-e[0])/r,0];for(let[t,r]of[[e,g],[e,-.065],[n,-.065],[e,g],[n,-.065],[n,g]])h(t,r,i,.5)})});let m=new e.BufferGeometry,h=(t,n,r)=>m.setAttribute(t,new e.Float32BufferAttribute(n,r));return h(`position`,l,3),h(`normal`,u,3),h(`mid`,d,2),h(`luck`,f,4),h(`face`,p,1),m}(a,p,m,.13),_=new a.Group;o.add(_);let v={value:new a.Vector2},y=[1,-1].map(e=>{let t={gone:{value:0},sense:{value:e},layer:{value:0}},n=new a.MeshPhysicalMaterial({roughness:.1,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:.85,side:a.DoubleSide});n.onBeforeCompile=e=>{Object.assign(e.uniforms,t,{hit:v,size:{value:new a.Vector2(p,m)},photos:{value:h}}),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
${c}`).replace(`#include <beginnormal_vertex>`,`float t_ = own(); vec3 objectNormal = tumble(t_) * normal;`).replace(`#include <begin_vertex>`,`vec3 transformed = blown(position, t_); vShot = vec3(position.xy / size + 0.5, face);`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform highp sampler2DArray photos; uniform float layer; varying vec3 vShot;`).replace(`#include <map_fragment>`,`
            vec3 shot = texture(photos, vec3(vShot.x, 1.0 - vShot.y, layer)).rgb;
            // Cut edges are pale and bright, the way thick glass is.
            diffuseColor.rgb = vShot.z > 0.9 ? shot : vShot.z > 0.3 ? mix(shot, vec3(0.75, 0.95, 0.92), 0.55) : shot * 0.35;`).replace(`#include <emissivemap_fragment>`,`totalEmissiveRadiance += diffuseColor.rgb * (vShot.z > 0.3 ? 0.34 : 0.1);`)};let r=new a.Mesh(g,n);return r.frustumCulled=!1,_.add(r),{mesh:r,...t}}),b=new a.PlaneGeometry(p,m);b.setAttribute(`mid`,new a.Float32BufferAttribute(new Float32Array(8),2)),b.setAttribute(`luck`,new a.Float32BufferAttribute(new Float32Array(16),4)),b.setAttribute(`face`,new a.Float32BufferAttribute([1,1,1,1],1));let x=new a.Mesh(b,y[0].mesh.material);x.position.z=.0651,x.frustumCulled=!1,_.add(x),d.castShadow=!1,d.position.set(-3,5,8);let S=300,C=new a.Vector2;return i.listen(r,()=>S),{resize:()=>{let e=f?[p+.7,m+2]:[p+2.4,m+1.5];u.position.set(0,0,r.fit(e[0],e[1])),u.lookAt(0,-.22,0),S=Math.min(r.width*.8,620)},frame:n=>{let a=i.step(n,r.reduced,26,9.4),o=Math.floor(i.at+1e-4),s=Math.max(0,i.at-o),[c,u]=y;return c.layer.value=e(o,l.items.length),u.layer.value=e(o+1,l.items.length),c.gone.value=s,u.gone.value=1-s,x.visible=s<.001,c.mesh.visible=s>.001&&s<.999,u.mesh.visible=s>.001,(s<.02||s>.98)&&v.value.set(i.touch.x*p*.5,i.touch.y*m*.5),C.x+=(i.speed*.1-C.x)*(1-Math.exp(-n*5)),_.rotation.y=r.reduced?0:t(-C.x,-.35,.35),a||!r.reduced&&Math.abs(C.x)>.001},dispose:()=>h.dispose()}},30);return o.jsx(i,{slot:`shatter`,...l,reel:u,background:a})}export{l as Shatter};