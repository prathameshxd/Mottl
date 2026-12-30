import{n as e}from"./rolldown-runtime-Dl_DZoUm.js";import{Nt as t}from"./vendor-DG4x84Ey.js";import{i,n,r,t as a}from"./shader-B05XY4_X.js";var o=e(t(),1),s=`
precision highp float;
uniform sampler2D own, seen, ink;
uniform vec2 size, turn;
uniform vec4 at, dim;
uniform vec3 glow;
uniform float zoom, shade, clean;
varying vec2 vUv;

vec3 lean(vec3 p) { return vec3(turn.x * p.x - turn.y * p.z, p.y, turn.y * p.x + turn.x * p.z); }

// How far a point is from the glass.
float solid(vec3 p) {
  vec3 q = lean(p) - at.xyz;
  vec2 b = abs(q.xy) - dim.xy + dim.w;
  float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - dim.w;
  vec2 k = q.xy / dim.xy;
  float high = dim.z * (1.0 + at.w * (0.35 - 0.6 * min(1.0, dot(k, k))));
  float e = min(high * 0.96, min(dim.x, dim.y) * 0.9);
  vec2 w = vec2(d + e, abs(q.z) - high + e);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - e;
}

vec3 slope(vec3 p) {
  vec2 e = vec2(0.004, -0.004);
  return normalize(e.xyy * solid(p + e.xyy) + e.yyx * solid(p + e.yyx) + e.yxy * solid(p + e.yxy) + e.xxx * solid(p + e.xxx));
}

float lamp(vec2 p, vec2 half_, float soft) {
  vec2 d = smoothstep(half_ + soft, half_ - soft, abs(p));
  return d.x * d.y;
}

// The room it lies in: a big lamp overhead with a window cross, a strip at the side, a dark wall between.
vec3 room(vec3 d) {
  float up = d.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.16, 0.16, 0.18), vec3(0.62, 0.65, 0.7), smoothstep(0.1, 0.95, up));
  vec2 p = d.xy / max(0.18, d.z + 0.45);
  float win = lamp(p - vec2(-0.42, 0.72), vec2(0.42, 0.3), 0.035);
  win *= 1.0 - lamp(p - vec2(-0.42, 0.72), vec2(0.022, 1.0), 0.012);
  c += win * vec3(2.6, 2.65, 2.75);
  c += lamp(p - vec2(1.05, 0.1), vec2(0.12, 0.8), 0.06) * vec3(1.7, 1.6, 1.5);
  c += lamp(p - vec2(0.1, -1.05), vec2(0.9, 0.16), 0.1) * vec3(0.75, 0.8, 0.95);
  c *= 1.0 - 0.72 * lamp(p - vec2(0.45, 0.35), vec2(0.2, 1.4), 0.2);
  return c;
}

vec4 look(sampler2D t, vec2 p) { return texture2D(t, p * 100.0 / size + 0.5); }

// How much light the glass takes away from the page, and how much it gathers.
vec2 fall(vec2 p) {
  float d = solid(vec3(p + vec2(-0.05, 0.1), at.z));
  float soft = 0.1 + max(0.0, at.z - dim.z) * 0.7;
  float dark = smoothstep(soft, -soft, d) * shade;
  float ring = exp(-pow((solid(vec3(p + vec2(0.02, 0.05), at.z)) + 0.09) / 0.06, 2.0));
  float side = smoothstep(0.0, 0.5, dot(normalize(p - at.xy + 1e-4), normalize(vec2(0.35, -1.0))));
  return vec2(dark, ring * side);
}

vec4 page(vec2 p) {
  vec4 c = look(own, p);
  vec2 l = fall(p);
  c.rgb *= 1.0 - l.x * 0.7;
  c.a = c.a + (1.0 - c.a) * l.x * 0.7;
  c.rgb += l.y * 0.55 * (0.25 + c.rgb);
  c.a = min(1.0, c.a + l.y * 0.18);
  float off = max(0.0, solid(vec3(p, at.z)));
  vec3 lit = glow * (0.62 * exp(-off * 5.0) + 0.24 * exp(-off * 1.7));
  // Fades to nothing before the canvas ends.
  vec2 room_ = size * 0.005 - vec2(abs(at.x), 0.0) - dim.xy;
  lit *= 1.0 - smoothstep(0.0, max(0.01, min(room_.x, room_.y)), off);
  c.rgb += lit * (1.0 - c.rgb);
  c.a = max(c.a, min(1.0, c.a + max(lit.r, max(lit.g, lit.b)) * 0.8));
  return c;
}

vec4 below(vec2 p) {
  p = at.xy + (p - at.xy) * (1.0 - zoom);
  // Light comes down through the glass, so under it the page is lit, not in shadow.
  vec4 c = look(seen, p);
  c.rgb *= 1.0 + 0.5 * fall(p).y;
  return c;
}

void main() {
  vec2 xy = (vUv - 0.5) * size / 100.0;
  vec3 p = vec3(xy, 1.6);
  vec3 v = vec3(0.0, 0.0, -1.0);
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = solid(p);
    if (d < 0.0012) { hit = true; break; }
    p.z -= d * 0.82;
    if (p.z < -0.6) break;
  }
  if (!hit) {
    gl_FragColor = page(xy);
    return;
  }
  vec3 n = slope(p);
  float face = clamp(-dot(v, n), 0.0, 1.0);
  vec3 shine = room(normalize(reflect(v, n)));

  // In through the front, along the inside, and out through the back.
  vec3 r = refract(v, n, 1.0 / 1.48);
  vec3 q = p - n * 0.02;
  for (int i = 0; i < 40; i++) {
    float d = -solid(q);
    if (d < 0.0015 && i > 0) break;
    q += r * max(d, 0.003) * 0.9;
  }
  vec3 back = -slope(q);
  vec3 through;
  float cover = 0.0;
  vec3 bend = vec3(1.44, 1.48, 1.53);
  for (int k = 0; k < 3; k++) {
    vec3 o = refract(r, back, bend[k]);
    vec4 c;
    if (dot(o, o) < 0.01) {
      // Light that can't get out bounces round inside: this makes the bright and dark rim.
      vec3 b = reflect(r, back);
      c = mix(vec4(room(b), 1.0), below(q.xy + b.xy * 0.5), 0.55);
      c.a = max(c.a, 0.5);
    } else c = below(q.xy + o.xy * clamp(q.z / max(-o.z, 0.12), 0.0, 1.6));
    c *= mix(1.0, smoothstep(0.92, 0.998, face), clean);
    through[k] = c[k];
    if (k == 1) cover = c.a;
  }

  // The lamp sits in the middle and is brightest where the glass is thick.
  vec3 lp = lean(p);
  float core = exp(-dot(lp.xy - at.xy, lp.xy - at.xy) / max(0.02, dim.y * dim.y * 0.55));
  vec3 light = glow * (0.45 + 1.1 * core) + vec3(dot(glow, vec3(0.3333))) * core * 0.75;
  through += light * (1.0 - through * 0.6);
  cover = max(cover, min(1.0, dot(light, vec3(0.6))));

  vec3 lr = lean(r);
  vec4 mark = look(ink, lp.xy + lr.xy * clamp((at.z - lp.z) / min(lr.z, -0.05), 0.0, 3.0) - at.xy);
  through = through * (1.0 - mark.a) + mark.rgb;
  cover = cover + (1.0 - cover) * mark.a;

  float f = 0.045 + 0.955 * pow(1.0 - face, 4.0);
  vec3 c = through * (1.0 - f) + shine * f;
  // The clear glint of the lamp itself.
  float glint = max(0.0, max(shine.r, max(shine.g, shine.b)) - 1.4);
  c += glint * 0.32;
  float a = clamp(cover * (1.0 - f) + f + glint * 0.32, 0.0, 1.0);
  // The rim catches the light on two sides and splits it into colours.
  float edge = smoothstep(0.8, 0.35, face) * smoothstep(0.02, 0.22, face);
  float side = pow(abs(dot(normalize(n.xy + 1e-4), vec2(-0.55, 0.835))), 2.5);
  vec3 rim = (0.72 + 0.28 * cos(6.283 * (face * 1.5 + vec3(0.0, 0.33, 0.67)))) * edge * (0.12 + 0.75 * side);
  c += rim * (1.0 - c);
  a = max(a, min(1.0, a + max(rim.r, max(rim.g, rim.b)) * 0.9));
  // The outermost pixel fades into the page, or the outline looks like stairs.
  gl_FragColor = mix(page(xy), vec4(min(c, vec3(a)), a), clamp(dim.z * 90.0 * face * face, 0.0, 1.0));
}`;function c(e){let t=o.useRef(null),c=o.useRef(e),l=o.useRef(()=>{}),u=o.useRef(()=>{}),[d,f]=o.useState(`loading`);return o.useEffect(()=>{c.current=e,u.current()}),o.useEffect(()=>{let e=t.current,o=e.getContext(`2d`),d=matchMedia(`(prefers-reduced-motion: reduce)`),[p,m,h]=Array.from({length:3},()=>({canvas:document.createElement(`canvas`),version:0})),[g,_,v]=[0,0,0],[y,b]=[!1,!0],x=Math.min(2.5,Math.max(2,devicePixelRatio)),S=(t,i,n)=>{let[r,a]=[e.clientWidth,e.clientHeight],o=t.canvas.getContext(`2d`);t.canvas.width=Math.round(r*x),t.canvas.height=Math.round(a*x),t.version++,o.scale(x,x);let[s,c]=n instanceof HTMLImageElement?[n.naturalWidth,n.naturalHeight]:[n?.width,n?.height];if(n&&s&&c){let[t,i]=[e.getBoundingClientRect(),n.getBoundingClientRect()],a=Math.max(i.width/s,i.height/c),l=r/t.width;o.drawImage(n,(i.left-t.left+(i.width-s*a)/2)*l,(i.top-t.top+(i.height-c*a)/2)*l,s*a*l,c*a*l)}o.translate(r/2,a/2),i?.(o)},C=t=>{g=0;let[n,a]=[e.clientWidth,e.clientHeight];if(!n||!a)return;let u=_?t-_:16;_=t,(v=Math.max(0,v+(u>30?1:-.5)))>24&&x>1.25&&(x=Math.max(1.25,x-.5),v=0,b=!0);let y=c.current.frame(Math.min(.034,u/1e3),d.matches);if(b){let{under:e,through:t=e,ink:i,behind:n}=c.current;S(p,e),S(m,t,n?.current),S(h,i),b=!1}let[C,w]=[Math.round(n*x),Math.round(a*x)],T=i(s,C,w,{own:p,seen:m,ink:h,size:[n,a],turn:[Math.cos(y.lean),Math.sin(y.lean)],zoom:y.zoom,shade:y.shadow,clean:+!!y.clean,at:[y.x/100,0,y.z/100,y.dome],dim:[y.width/200,y.height/200,y.depth/200,Math.min(y.round,y.width/2,y.height/2)/100],glow:y.glow?r(y.glow.color).map(e=>e*y.glow.power):[0,0,0]});if(!T)return f(`failed`);(e.width!==C||e.height!==w)&&(e.width=C,e.height=w),o.globalCompositeOperation=`copy`,o.drawImage(...T,0,0,C,w),f(`ready`),y.moving?l.current():_=0};l.current=()=>{!g&&y&&(g=requestAnimationFrame(C))},u.current=()=>{b=!0,l.current()};let w=()=>u.current(),T=new IntersectionObserver(([e])=>{y=e.isIntersecting,_=0,l.current()},{rootMargin:`80px`});T.observe(e);let E=new ResizeObserver(w);E.observe(e);let D=c.current.behind?.current;D?.addEventListener(`load`,w),D&&E.observe(D);let O=new MutationObserver(w);O.observe(document.documentElement,{attributeFilter:[`class`,`style`,`data-theme`]}),document.fonts.ready.then(w);let k=n(e);return()=>{cancelAnimationFrame(g),l.current=u.current=()=>{},T.disconnect(),E.disconnect(),O.disconnect(),D?.removeEventListener(`load`,w);for(let e of[p,m,h])a(e);k()}},[]),{canvas:t,state:d,wake:o.useCallback(()=>l.current(),[]),repaint:o.useCallback(()=>u.current(),[])}}var l=class{value;speed=0;to;pull;drag;constructor(e,t=260,i=17){this.value=this.to=e,this.pull=t,this.drag=i}step(e,t){for(let t=0;t<2;t++)this.speed+=((this.to-this.value)*this.pull-this.speed*this.drag)*(e/2),this.value+=this.speed*(e/2);let i=Math.max(.001,Math.abs(this.to)*.001);return!t&&(Math.abs(this.to-this.value)>i||Math.abs(this.speed)>i*8)||(this.value=this.to,this.speed=0,!1)}};function u(e,t,i,n,r,a){if(!t)return;let o=getComputedStyle(t);e.font=`${o.fontWeight} ${o.fontSize} ${o.fontFamily}`,e.letterSpacing=o.letterSpacing===`normal`?`0px`:o.letterSpacing,e.textAlign=`center`,e.fillStyle=a??o.color,e.fillText(i,n,r+e.measureText(`x`).actualBoundingBoxAscent*.66)}export{c as n,u as r,l as t};