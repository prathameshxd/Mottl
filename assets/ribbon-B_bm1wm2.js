import{a,i,n,r,t}from"./reel-frame-D2FFCgoJ.js";import{t as e}from"./vendor-C1gv8Ex8.js";var o=e(),s=3.9,c=2.6,l=4.18,u=`
uniform float roll, rush, clock, narrow;
varying vec2 vStrip;
vec3 strip(vec2 p) {
  float s = p.x;
  float side = sign(s);
  float out_ = max(0.0, abs(s) - mix(1.75, 1.35, narrow));
  float bend = out_ * out_ * out_ / (out_ * out_ + 1.3);
  float turn = side * bend * mix(0.92, 1.05, narrow) + rush * 0.05 * s;
  float ring = 1.0 - exp(-out_ * out_ * 0.3);
  vec3 mid = vec3(s - side * bend * 0.16, side * ring * 1.15 + sin(s * 0.9 + clock * 0.8) * 0.05, -bend * 0.62);
  mid.y += sin(turn * 1.0) * 0.45 * ring;
  mid.z += 0.16 * sin(s * 1.5 - clock * 1.3) * (0.35 + 0.65 * ring) + sin(s * 2.4 + roll * 7.0) * rush * 0.1;
  vec3 up = vec3(0.0, cos(turn), sin(turn));
  up = normalize(up + vec3(-side * 0.22 * ring, 0.0, 0.0));
  // Paper curls a little across its width.
  float curl = p.y * p.y * 0.05;
  return mid + up * p.y + vec3(0.0, -sin(turn), cos(turn)) * curl;
}`;function d({background:e=`#e9572b`,...d}){let f=r(d,async(r,t)=>{let{THREE:e,scene:o,camera:f,sun:p}=r,m=await n(e,d.items,1152,768),h={roll:{value:0},rush:{value:0},clock:{value:0},narrow:{value:0},photos:{value:m},count:{value:d.items.length}},g=(a,i)=>(a.onBeforeCompile=a=>{Object.assign(a.uniforms,h),a.vertexShader=a.vertexShader.replace(`#include <common>`,`#include <common>
${u}`).replace(`#include <begin_vertex>`,`vec3 transformed = strip(position.xy); vStrip = position.xy;`),i&&(a.vertexShader=a.vertexShader.replace(`#include <beginnormal_vertex>`,`
          vec3 sx = strip(position.xy + vec2(0.02, 0.0)) - strip(position.xy - vec2(0.02, 0.0));
          vec3 sy = strip(position.xy + vec2(0.0, 0.02)) - strip(position.xy - vec2(0.0, 0.02));
          vec3 objectNormal = normalize(cross(sx, sy));`),a.fragmentShader=a.fragmentShader.replace(`#include <common>`,`#include <common>
uniform highp sampler2DArray photos; uniform float roll, count; varying vec2 vStrip;`).replace(`#include <map_fragment>`,`
            float s = vStrip.x / ${l.toFixed(2)} + roll;
            float n = floor(s + 0.5);
            vec2 in_ = vec2((s - n) * ${l.toFixed(2)} / ${s.toFixed(2)}, vStrip.y / ${c.toFixed(2)});
            vec2 uv_ = vec2(in_.x + 0.5, 0.5 - in_.y);
            vec2 dx = dFdx(vStrip) / vec2(${s.toFixed(2)}, -${c.toFixed(2)}), dy = dFdy(vStrip) / vec2(${s.toFixed(2)}, -${c.toFixed(2)});
            vec3 shot = textureGrad(photos, vec3(uv_, mod(n, count)), dx, dy).rgb;
            float edge = max(abs(in_.x), abs(in_.y));
            float soft = max(fwidth(in_.y), 0.0005);
            vec3 paper = vec3(0.93, 0.91, 0.87);
            vec3 front = mix(shot, paper, max(smoothstep(0.5 - soft, 0.5 + soft, abs(in_.x)), smoothstep(0.5 - soft, 0.5 + soft, abs(in_.y))));
            diffuseColor.rgb = gl_FrontFacing ? front : paper;`).replace(`#include <emissivemap_fragment>`,`totalEmissiveRadiance += diffuseColor.rgb * (gl_FrontFacing ? 0.3 : 0.08);`))},a),_=new e.Mesh(new e.PlaneGeometry(26,2.9,900,14),g(new e.MeshPhysicalMaterial({side:e.DoubleSide,roughness:.42,clearcoat:.35,clearcoatRoughness:.3,envMapIntensity:.8}),!0));_.customDepthMaterial=g(new e.MeshDepthMaterial({depthPacking:e.RGBADepthPacking,side:e.DoubleSide}),!1),_.castShadow=_.receiveShadow=!0,_.frustumCulled=!1,o.add(_),p.position.set(-3,7,9),p.intensity=1.2,Object.assign(p.shadow.camera,{left:-9,right:9,top:7,bottom:-7,far:34});let v=new e.Mesh(new e.PlaneGeometry(60,40),new e.ShadowMaterial({opacity:.2}));v.position.z=-6.4,v.receiveShadow=!0,o.add(v);let y=300;return t.listen(r,()=>y),{resize:()=>{let a=f.aspect<.95;h.narrow.value=+!!a,f.position.set(0,0,r.fit(a?4.4:9.4,a?6.2:5.3)),f.lookAt(0,a?-.1:-.22,0),y=r.width/(a?4.4:Math.max(9.4,5.3*f.aspect))*l},frame:n=>(t.step(n,r.reduced),h.roll.value=a(t.at,d.items.length),h.rush.value+=(i(t.speed*.5,-1.6,1.6)-h.rush.value)*(r.reduced?1:1-Math.exp(-n*8)),r.reduced||(h.clock.value+=n),!r.reduced||t.held),dispose:()=>m.dispose()}},24);return o.jsx(t,{slot:`ribbon`,...d,reel:f,background:e})}export{d as Ribbon};