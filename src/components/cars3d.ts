// 3D MASHINALAR: 3D rejimda tekis rasm o'rniga hajmli Damas va yengil avto chiziladi (tashqi kutubxonasiz, WebGL).
import maplibregl from 'maplibre-gl';
import type { LatLng, VehicleType } from '../live/types';
import { paintOf } from './cars';

export interface Car3 { at: LatLng; deg: number; v: VehicleType; color?: string }
type RGB = [number, number, number];
type Mesh = { pos: number[]; nor: number[]; col: number[] };
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
const GLASS: RGB = [0.13, 0.18, 0.18], DARK: RGB = [0.09, 0.11, 0.11], STEEL: RGB = [0.72, 0.76, 0.76], LAMP: RGB = [1, 0.96, 0.8], RED: RGB = [0.86, 0.16, 0.18], TEAL: RGB = [0.07, 0.8, 0.73];

function tri(m: Mesh, p: number[][], n: number[][], c: RGB) { p.forEach((q, i) => { m.pos.push(...q); m.nor.push(...n[i]); m.col.push(...c); }); }
/** Qatlam: balandligi, yarim eni, orqa va old cheti, burchak yumaloqligi */
interface Layer { z: number; w: number; y0: number; y1: number; r: number; c?: RGB }
const SEG = 5;
function ring(l: Layer): { p: number[]; n: number[] }[] {
  const out: { p: number[]; n: number[] }[] = [], r = Math.min(l.r, l.w, (l.y1 - l.y0) / 2);
  for (const [cx, cy, a0] of [[l.w - r, l.y1 - r, 0], [-l.w + r, l.y1 - r, 1], [-l.w + r, l.y0 + r, 2], [l.w - r, l.y0 + r, 3]]) for (let i = 0; i <= SEG; i++) {
    const a = ((a0 + i / SEG) * Math.PI) / 2;
    out.push({ p: [cx + Math.cos(a) * r, cy + Math.sin(a) * r, l.z], n: [Math.cos(a), Math.sin(a), 0] });
  }
  return out;
}
/** Qatlamlardan yumaloq burchakli jism; usti yopiladi */
function loft(m: Mesh, layers: Layer[], c: RGB) {
  for (let k = 1; k < layers.length; k++) {
    const A = ring(layers[k - 1]), B = ring(layers[k]), col = layers[k].c ?? c;
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length, up = (a: { p: number[]; n: number[] }, b: { p: number[] }) => { const dz = b.p[2] - a.p[2] || 1e-3, out = (b.p[0] - a.p[0]) * a.n[0] + (b.p[1] - a.p[1]) * a.n[1], s = -out / dz, q = Math.hypot(1, s); return [a.n[0] / q, a.n[1] / q, s / q]; };
      const n1 = up(A[i], B[i]), n2 = up(A[j], B[j]);
      tri(m, [A[i].p, A[j].p, B[j].p], [n1, n2, n2], col); tri(m, [A[i].p, B[j].p, B[i].p], [n1, n2, n1], col);
    }
  }
  const T = ring(layers[layers.length - 1]), l = layers[layers.length - 1], o = [0, (l.y0 + l.y1) / 2, l.z], n = [0, 0, 1];
  for (let i = 0; i < T.length; i++) tri(m, [o, T[i].p, T[(i + 1) % T.length].p], [n, n, n], l.c ?? c);
}
/** x,y,z — markaz va osti; w,d,h — eni, uzunligi, balandligi */
function put(m: Mesh, x: number, y: number, z: number, w: number, d: number, h: number, c: RGB) {
  const from = m.pos.length, l = { w: w / 2, y0: y - d / 2, y1: y + d / 2, r: 0.01 };
  loft(m, [{ z, ...l }, { z: z + h, ...l }], c);
  for (let k = from; k < m.pos.length; k += 3) m.pos[k] += x;
}
function wheel(m: Mesh, x: number, y: number, r: number) {
  const N = 14, w = 0.12, s = Math.sign(x);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 2 * Math.PI, b = ((i + 1) / N) * 2 * Math.PI, P = (t: number, dx: number, k = 1) => [x + dx, y + Math.cos(t) * r * k, r + Math.sin(t) * r * k], n = (t: number) => [0, Math.cos(t), Math.sin(t)], o = [s, 0, 0];
    tri(m, [P(a, -w), P(b, -w), P(b, w)], [n(a), n(b), n(b)], DARK); tri(m, [P(a, -w), P(b, w), P(a, w)], [n(a), n(b), n(a)], DARK);
    tri(m, [[x + s * w, y, r], P(a, s * w), P(b, s * w)], [o, o, o], DARK);
    tri(m, [[x + s * (w + 0.01), y, r], P(a, s * (w + 0.01), 0.55), P(b, s * (w + 0.01), 0.55)], [o, o, o], STEEL);
  }
}
function build(v: VehicleType, color?: string): Mesh {
  const m: Mesh = { pos: [], nor: [], col: [] }, p = paintOf(v, color), C = rgb(p[1]), H = rgb(p[0]), L = rgb(p[2]);
  if (v === 'damas') {
    loft(m, [{ z: 0.24, w: 0.78, y0: -1.82, y1: 1.8, r: 0.22, c: L }, { z: 0.5, w: 0.84, y0: -1.9, y1: 1.9, r: 0.26, c: L }, { z: 1.02, w: 0.84, y0: -1.9, y1: 1.86, r: 0.26 }, { z: 1.08, w: 0.81, y0: -1.87, y1: 1.76, r: 0.26 }], C);
    loft(m, [{ z: 1.07, w: 0.79, y0: -1.85, y1: 1.72, r: 0.24 }, { z: 1.6, w: 0.7, y0: -1.78, y1: 1.3, r: 0.24 }], GLASS);
    loft(m, [{ z: 1.58, w: 0.72, y0: -1.8, y1: 1.34, r: 0.26 }, { z: 1.72, w: 0.7, y0: -1.76, y1: 1.26, r: 0.26 }, { z: 1.79, w: 0.58, y0: -1.6, y1: 1.08, r: 0.24 }], H);
    for (const s of [-1, 1]) { for (const y of [-1.0, -0.1, 0.85]) put(m, s * 0.755, y, 1.05, 0.07, 0.1, 0.55, C); put(m, s * 0.56, 1.87, 0.62, 0.3, 0.06, 0.18, LAMP); put(m, s * 0.62, -1.9, 0.62, 0.2, 0.05, 0.3, RED); wheel(m, s * 0.74, 1.12, 0.29); wheel(m, s * 0.74, -1.14, 0.29); }
  } else {
    loft(m, [{ z: 0.22, w: 0.84, y0: -2.15, y1: 2.12, r: 0.4, c: L }, { z: 0.42, w: 0.92, y0: -2.26, y1: 2.26, r: 0.46, c: L }, { z: 0.72, w: 0.92, y0: -2.24, y1: 2.2, r: 0.46 }, { z: 0.84, w: 0.84, y0: -2.12, y1: 2.0, r: 0.44 }], C);
    loft(m, [{ z: 0.82, w: 0.8, y0: -1.6, y1: 1.06, r: 0.3 }, { z: 1.3, w: 0.62, y0: -1.0, y1: 0.36, r: 0.24 }], GLASS);
    loft(m, [{ z: 1.27, w: 0.65, y0: -1.04, y1: 0.4, r: 0.26 }, { z: 1.36, w: 0.6, y0: -0.94, y1: 0.3, r: 0.26 }], H);
    for (const s of [-1, 1]) { put(m, s * 0.7, -0.3, 0.82, 0.09, 0.1, 0.48, C); put(m, s * 0.6, 2.17, 0.54, 0.34, 0.1, 0.13, LAMP); put(m, s * 0.62, -2.2, 0.56, 0.32, 0.08, 0.13, RED); wheel(m, s * 0.83, 1.36, 0.32); wheel(m, s * 0.83, -1.36, 0.32); }
    put(m, 0, -0.32, 1.36, 0.52, 0.2, 0.16, TEAL);
  }
  return m;
}
/** Soya: mashina ostidagi yumaloq dog' */
function shade(): Mesh { const m: Mesh = { pos: [], nor: [], col: [] }, n = [0, 0, 1]; for (let i = 0; i < 24; i++) { const P = (k: number) => [Math.cos((k / 24) * 2 * Math.PI) * 1.05, Math.sin((k / 24) * 2 * Math.PI) * 2.4, 0.02]; tri(m, [[0, 0, 0.02], P(i), P(i + 1)], [n, n, n], [0, 0, 0]); } return m; }

const VS = 'attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform mat4 m;uniform mat3 r;varying vec3 vc;void main(){vec3 k=normalize(r*n);float d=max(dot(k,normalize(vec3(-.45,.35,.85))),0.);vc=c*(.52+.56*d)+vec3(.05)*pow(d,6.);gl_Position=m*vec4(p,1.);}';
const FS = 'precision mediump float;varying vec3 vc;uniform float a;void main(){gl_FragColor=vec4(vc*a,a);}';

export function carLayer(list: () => Car3[], scale: (z: number) => number): maplibregl.CustomLayerInterface {
  let map: maplibregl.Map, prog: WebGLProgram;
  const made = new Map<string, { b: WebGLBuffer; n: number }>();
  const at: Record<string, number> = {}; const un: Record<string, WebGLUniformLocation | null> = {};
  const mesh = (gl: WebGLRenderingContext | WebGL2RenderingContext, key: string, f: () => Mesh) => {
    let x = made.get(key);
    if (!x) {
      const m = f(), n = m.pos.length / 3, d = new Float32Array(n * 9);
      for (let i = 0; i < n; i++) { d.set(m.pos.slice(i * 3, i * 3 + 3), i * 9); d.set(m.nor.slice(i * 3, i * 3 + 3), i * 9 + 3); d.set(m.col.slice(i * 3, i * 3 + 3), i * 9 + 6); }
      const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      made.set(key, (x = { b, n }));
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, x.b);
    for (const [k, o] of [['p', 0], ['n', 12], ['c', 24]] as const) { gl.enableVertexAttribArray(at[k]); gl.vertexAttribPointer(at[k], 3, gl.FLOAT, false, 36, o); }
    return x.n;
  };
  return {
    id: 'mashina3d', type: 'custom', renderingMode: '3d',
    onAdd(m, gl) {
      map = m; made.clear();
      prog = gl.createProgram()!;
      for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(prog, sh); }
      gl.linkProgram(prog);
      for (const k of ['p', 'n', 'c']) at[k] = gl.getAttribLocation(prog, k);
      for (const k of ['m', 'r', 'a']) un[k] = gl.getUniformLocation(prog, k);
    },
    render(gl, args) {
      const cars = list();
      if (!cars.length) return;
      const M = args.defaultProjectionData.mainMatrix as unknown as ArrayLike<number>;
      if ('bindVertexArray' in gl) gl.bindVertexArray(null);
      gl.useProgram(prog);
      gl.depthRange(0, 1); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); // mashina bino ortida ko'rinmay qolmasin
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const c of cars) {
        const q = maplibregl.MercatorCoordinate.fromLngLat([c.at.lng, c.at.lat], 0), mpp = (40075016.7 * Math.cos((c.at.lat * Math.PI) / 180)) / (512 * 2 ** map.getZoom());
        const s = q.meterInMercatorCoordinateUnits() * ((c.v === 'damas' ? 80 : 88) * scale(map.getZoom()) * mpp) / 4.5, a = (c.deg * Math.PI) / 180, cs = Math.cos(a) * s, sn = Math.sin(a) * s;
        // Model: x — o'ng, y — oldinga, z — tepaga. Merkatorda y janubga qaragan
        const T = [cs, sn, 0, 0, sn, -cs, 0, 0, 0, 0, s, 0, q.x - 2.2 * sn, q.y + 2.2 * cs, 0, 1], R = new Float32Array(16);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let v = 0; for (let k = 0; k < 4; k++) v += M[k * 4 + j] * T[i * 4 + k]; R[i * 4 + j] = v; }
        gl.uniformMatrix4fv(un.m, false, R);
        gl.uniformMatrix3fv(un.r, false, [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1]);
        gl.uniform1f(un.a, 0.16); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, mesh(gl, 'soya', shade));
        gl.uniform1f(un.a, 1); gl.depthMask(true); gl.drawArrays(gl.TRIANGLES, 0, mesh(gl, c.v + (c.color ?? ''), () => build(c.v, c.color)));
      }
    },
  };
}
