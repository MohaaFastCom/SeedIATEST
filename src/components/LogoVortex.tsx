"use client";

import { useEffect, useRef, useState } from "react";

const SEG = 3, MOVE = 0.56, COUNT = 4, TOTAL = SEG * COUNT;
const SIZE = 2.1; // taille du canvas en em (laisse de la place au tourbillon)

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,-p.y)*.5;gl_Position=vec4(p,0.,1.);}`;

const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D tex;
uniform float u,du,spin,scale,fx,dir;

float pull(float r0){
  float q=clamp((u-.42*min(r0/.72,1.))/.58,0.,1.);
  return q*q*(.35+.65*q);
}
vec4 warp(vec2 p,float t){
  float r=length(p), lo=0., hi=1.8;
  for(int i=0;i<14;i++){
    float m=(lo+hi)*.5;
    float q=clamp((t-.42*min(m/.72,1.))/.58,0.,1.);
    if(m*(1.-q*q*(.35+.65*q))<r) lo=m; else hi=m;
  }
  float q=clamp((t-.42*min(lo/.72,1.))/.58,0.,1.);
  float a=atan(p.y,p.x)-spin*2.7*pow(q*q*(.35+.65*q),1.15);
  vec2 s=lo*vec2(cos(a),sin(a))*.84375+.5;
  if(s.x<0.||s.x>1.||s.y<0.||s.y>1.) return vec4(0.);
  return texture2D(tex,s,-.5)*(1.-smoothstep(.86,1.,t));
}
vec2 orbit(float q,float rad,float ang){
  return rad*(1.-pow(q,2.4))*vec2(cos(ang+2.*q*q),sin(ang+2.*q*q));
}
void main(){
  vec2 p=v*${(SIZE / 0.95).toFixed(4)};
  if(fx<0.){
    vec2 s=p/scale;
    if(u<=0.) gl_FragColor=warp(s,0.);
    else gl_FragColor=(warp(s,u)+warp(s,u+du)+warp(s,u+2.*du)+warp(s,u+3.*du))*.25;
    return;
  }
  // petits éclats aspirés (dir=1) puis recrachés (dir=-1)
  float a=0.;
  for(int i=0;i<18;i++){
    float h=fract(sin(float(i)*12.9898+1.)*43758.5453);
    float q=clamp((fx-h*.3)/.7,0.,1.);
    float qa=dir>0.?q:1.-q*(2.-q);
    vec2 A=orbit(qa,.6+.45*h,float(i)*2.39996), B=orbit(max(qa-.1,0.),.6+.45*h,float(i)*2.39996);
    vec2 d=p-A, e=B-A;
    float k=clamp(dot(d,e)/max(dot(e,e),1e-5),0.,1.);
    a=max(a,(1.-smoothstep(.006,.016,length(d-e*k)))*min(q*4.,1.)*min((1.-q)*3.,1.));
  }
  if(dir<0.){
    float er=1.-pow(1.-fx,3.);
    a=max(a,(1.-smoothstep(0.,.016,abs(length(p)-(.05+.9*er))))*pow(1.-fx,1.5));
  }
  gl_FragColor=vec4(a*.7);
}`;

const mod = (x: number) => ((x % TOTAL) + TOTAL) % TOTAL;
const bump = (x: number) => Math.sin(Math.PI * Math.min(Math.max(x, 0), 1)) ** 2;

export default function LogoVortex({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl", { premultipliedAlpha: true });
    if (!canvas || !gl) return setFallback(true);

    const program = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return setFallback(true);
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    const names = ["u", "du", "spin", "scale", "fx", "dir"] as const;
    const uni = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)]));
    const set = (values: Partial<Record<(typeof names)[number], number>>) =>
      Object.entries(values).forEach(([n, x]) => gl.uniform1f(uni[n], x!));

    const textures: WebGLTexture[] = [];
    let loaded = 0, raf = 0, start = 0, visible = true, alive = true;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = (now: number) => {
      start ||= now;
      const t = still ? 0 : mod((now - start) / 1000);
      const px = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio, 2));
      if (canvas.width !== px) canvas.width = canvas.height = px;
      gl.viewport(0, 0, px, px);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // éclats + onde de choc
      for (let k = 1; k <= COUNT; k++) {
        const lt = mod(t - k * SEG + TOTAL / 2) - TOTAL / 2;
        if (lt >= -1.08 && lt < -0.42) set({ fx: (lt + 1.08) / 0.66, dir: 1 }), gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (lt >= -0.5 && lt < 0) set({ fx: (lt + 0.5) / 0.5, dir: -1 }), gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      for (let i = 0; i < COUNT; i++) {
        const tin = mod(t - (i * SEG - MOVE));
        const tout = mod(t - ((i + 1) * SEG - 1));
        const landed = mod(t - i * SEG);
        let u = 0, du = 0, spin = 1, scale = 1;
        if (tin < MOVE) {
          const x = tin / MOVE;
          u = Math.max(1 - x, 1e-4);
          du = -0.006;
          spin = -1;
          scale = 1 + 0.055 * bump((x - 0.55) / 0.45);
        } else if (tout < MOVE) {
          u = Math.max(tout / MOVE, 1e-4);
          du = 0.006;
          scale = 1.045 - 0.045 * Math.min((tout / MOVE) * 3, 1);
        } else if (landed < SEG - 1) {
          scale = 1 + 0.045 * bump(((tout - TOTAL + 0.28) / 0.28) * 0.5);
        } else continue;
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        set({ u, du, spin, scale, fx: -1 });
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (visible && !still) raf = requestAnimationFrame(draw);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && loaded === COUNT) raf = requestAnimationFrame(draw);
    });

    for (let i = 0; i < COUNT; i++) {
      const image = new Image();
      image.onload = () => {
        if (!alive) return;
        textures[i] = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
        if (++loaded === COUNT) observer.observe(canvas);
      };
      image.onerror = () => setFallback(true);
      image.src = `/logos/${i}.webp`;
    }

    return () => {
      alive = false;
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <span aria-hidden className={`relative inline-block h-[0.95em] w-[0.9em] ${className}`}>
      {fallback ? (
        <img src="/logos/0.webp" alt="" className="absolute left-1/2 top-1/2 size-[1.13em] max-w-none -translate-x-1/2 -translate-y-1/2" />
      ) : (
        <canvas
          ref={ref}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 [filter:drop-shadow(0_3px_2px_rgb(0_0_0/0.6))]"
          style={{ width: `${SIZE}em`, height: `${SIZE}em`, maxWidth: "none" }}
        />
      )}
    </span>
  );
}
