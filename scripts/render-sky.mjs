// 하늘 사진을 계산해 만든다. 외부 사진을 쓰지 않으므로 저작권 걱정이 없다.
// 사진: node scripts/render-sky.mjs [dawn|morning|day|dusk|night] 가로 세로 출력.png
// 영상: node scripts/render-sky.mjs day 가로 세로 출력폴더 프레임수   (끝과 처음이 이어지는 JPG를 만든다. ffmpeg로 묶는다)
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const [scene = 'day', W = '1200', H = '750', out = 'sky.png', count = '0'] = process.argv.slice(2)
// 구름 위에서 바라본다. pitch는 고개를 숙인 정도, cover는 구름의 양
const SCENES = {
  dawn: { sun: [-0.35, 0.10, 0.9], top: [0.16, 0.24, 0.50], low: [0.99, 0.80, 0.70], light: [1.0, 0.80, 0.68], shade: [0.48, 0.52, 0.74], cover: 0.55, pitch: 0.10, gain: 0.95, seed: 11.0, z: 5.0 },
  morning: { sun: [-0.75, 0.30, 0.50], top: [0.16, 0.42, 0.74], low: [0.86, 0.93, 0.96], light: [1.0, 0.97, 0.90], shade: [0.55, 0.72, 0.90], cover: 0.58, pitch: 0.18, gain: 0.68, seed: 63.0, z: 2.0 },
  night: { sun: [0.55, 0.42, 0.72], top: [0.015, 0.03, 0.10], low: [0.10, 0.17, 0.34], light: [0.50, 0.62, 0.92], shade: [0.07, 0.11, 0.24], cover: 0.57, pitch: 0.06, gain: 0.60, seed: 88.0, z: 7.0, stars: 1 },
  day: { sun: [0.70, 0.26, 0.55], top: [0.05, 0.22, 0.52], low: [0.66, 0.83, 0.95], light: [1.0, 0.95, 0.88], shade: [0.47, 0.64, 0.86], cover: 0.57, pitch: 0.17, gain: 0.80, seed: 27.0, z: 3.0 },
  dusk: { sun: [0.40, 0.15, 0.9], top: [0.09, 0.17, 0.40], low: [0.97, 0.74, 0.64], light: [1.0, 0.76, 0.60], shade: [0.42, 0.47, 0.68], cover: 0.59, pitch: 0.12, gain: 0.95, seed: 42.0, z: 9.0 },
}
const s = { stars: 0, ...SCENES[scene] }
const STEPS = Number(count) ? 96 : 140
const v3 = (a) => `vec3(${a.map((n) => n.toFixed(4)).join(',')})`
const frag = `#version 300 es
precision highp float; out vec4 o; uniform vec2 R; uniform float Z;
const vec3 SUN=${v3(s.sun)};
float h(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 M=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm(vec3 p,int k){float a=.5,r=0.,t=0.;for(int i=0;i<k;i++){r+=a*n(p);t+=a;a*=.5;p=M*p*2.03;}return r/t;}
const float B=1.5,T=3.6;
float dens(vec3 p,int k){float y=(p.y-B)/(T-B);if(y<0.||y>1.)return 0.;
 vec3 q=p*vec3(.56,.80,.56)+${s.seed.toFixed(1)};float big=fbm(q*.55,3);
 float d=fbm(q*1.35+big*1.2,k);d=d*.62+big*.38;
 float shape=smoothstep(0.,.10,y)*smoothstep(1.,.28,y);
 return clamp((d-(1.-${s.cover.toFixed(3)})+ .02)*shape*9.-(1.-shape)*.35,0.,1.);}
float hg(float c,float g){return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)/12.566;}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;vec3 sun=normalize(SUN);
 vec3 d=normalize(vec3(u.x,u.y+${s.pitch.toFixed(2)},1.05));vec3 ro=vec3(0.,4.35,${s.z.toFixed(1)}+Z);
 float e=clamp(d.y,0.,1.);vec3 sky=mix(${v3(s.low)},${v3(s.top)},pow(smoothstep(-.01,.62,e),.70));
 if(${s.stars}>0){vec3 g=floor(d*210.),w=fract(d*210.)-.5;float r=h(g);sky+=vec3(.85,.92,1.)*step(.9935,r)*smoothstep(.42,.0,length(w))*(.25+.75*h(g+3.))*smoothstep(.02,.35,d.y);}
 float c=dot(d,sun);sky+=${v3(s.light)}*(.10*pow(max(c,0.),6.)+.10*pow(max(c,0.),40.));
 vec3 LI=${v3(s.light)},SH=${v3(s.shade)};vec3 hz=mix(${v3(s.low)},LI,.35*pow(max(c,0.),3.));vec3 col=vec3(0.);float tr=1.;
 if(d.y<-.004){float a=(T-ro.y)/d.y,b=min((B-ro.y)/d.y,a+22.);
  float st=(b-a)/${STEPS}.,t=a+st*h(vec3(gl_FragCoord.xy,1.));float ph=.60+1.5*mix(hg(c,.5),hg(c,-.2),.45);
  if(a<90.)for(int i=0;i<${STEPS};i++){vec3 p=ro+d*t;float x=dens(p,7);if(x>.004){float l=0.,ls=.12;vec3 q=p;for(int j=0;j<7;j++){q+=sun*ls;l+=dens(q,5)*ls;ls*=1.4;}
    float be=max(exp(-l*2.6),.34*exp(-l*.6));float y=(p.y-B)/(T-B);
    vec3 am=SH*(.55+.60*y);vec3 L=LI*be*ph*1.35*${s.gain.toFixed(2)}+am*.60;
    float fog=1.-exp(-max(t-3.,0.)*.040);L=mix(L,hz,fog*.92);
    float al=1.-exp(-x*st*6.);col+=tr*al*L;tr*=1.-al;if(tr<.01)break;}
   t+=st;}
  sky=mix(SH*.95,hz,1.-exp(-a*.06));}
 sky=mix(sky,hz,exp(-abs(d.y)*70.));
 if(tr>.0)col+=tr*sky;
 col=col*(1.+col*.12)/(1.+col*.18);col=mix(col,smoothstep(0.,1.,col),.22);
 col+=(h(vec3(gl_FragCoord.xy,7.))-.5)*.012;o=vec4(col,1.);}`
const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.on('console', (m) => console.log(m.text()))
await page.exposeFunction('save', (name, data) => writeFileSync(name, Buffer.from(data.split(',')[1], 'base64')))
if (Number(count)) mkdirSync(out, { recursive: true })
await page.evaluate(async ({ frag, W, H, out, count }) => {
  const cv = new OffscreenCanvas(W, H), g = cv.getContext('webgl2', { preserveDrawingBuffer: true })
  const sh = (t, src) => { const x = g.createShader(t); g.shaderSource(x, src); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x }
  const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, frag)); g.linkProgram(p); g.useProgram(p)
  g.uniform2f(g.getUniformLocation(p, 'R'), W, H); g.viewport(0, 0, W, H); g.enable(g.SCISSOR_TEST)
  const px = new Uint8Array(4)
  const draw = (z) => {
    g.uniform1f(g.getUniformLocation(p, 'Z'), z)
    for (let y = 0; y < H; y += 100) for (let x = 0; x < W; x += 200) { g.scissor(x, y, 200, 100); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(x, y, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px) }
  }
  const read = (blob) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob) })
  if (!count) { draw(0); await window.save(out, await read(await cv.convertToBlob({ type: 'image/png' }))); return }
  // 끝의 몇 장을 처음 몇 장과 겹쳐 이음매를 없앤다
  const fade = Math.round(count / 5), step = 0.0052, mix = new OffscreenCanvas(W, H), c = mix.getContext('2d')
  for (let i = 0; i < count; i++) {
    draw(i * step); c.globalAlpha = 1; c.drawImage(cv, 0, 0)
    if (i < fade) { draw((i + count) * step); c.globalAlpha = 1 - i / fade; c.drawImage(cv, 0, 0) }
    await window.save(`${out}/${String(i).padStart(4, '0')}.jpg`, await read(await mix.convertToBlob({ type: 'image/jpeg', quality: 0.96 })))
  }
}, { frag, W: Number(W), H: Number(H), out, count: Number(count) })
await browser.close()
