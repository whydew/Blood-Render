// Draws a character on the graphics card while it is being turned. Blood sends the whole model once (live.blood has
// the layout). The light is the studio's (studio.blood) without its cast shadows: those come as `open`, baked per point.
type Head = {
  focus: [number, number, number]
  tall: number
  /** From the middle to the farthest point. */
  deep: number
  /** One mesh in plain colours, lit as raster.blood does. Otherwise a studio figure. */
  plain: boolean
  fill: number
  paper: [number, number, number]
  verts: number
  corners: number
  draws: {
    kind: number
    first: number
    count: number
    w: number
    h: number
    /** Of a plain mesh: its colour, and how rough, shiny and see-through it is. */
    color?: number[]
    finish?: number[]
  }[]
  eyes: [number, number, number][]
  hair: { n: number; k: number; taper: number }[]
}

/** The same size as Blood's picture at rest, so marks fit both. */
const size = 1280

const common = `#version 300 es
precision highp float;
uniform mat3 turn; uniform vec3 focus; uniform float scale; uniform float deep;
vec3 place(vec3 p) { return turn * (p - focus); }
vec4 film(vec3 q) { return vec4(q.xy * scale, -q.z / deep, 1.0); }
`
const tone = `
uniform sampler2D light; uniform float fill;
vec3 lit(vec3 n) { return texture(light, n.xy * 0.5 + 0.5).rgb * 4.0; }
float curve(float x) { float v = x * 0.77; return clamp(v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14), 0.0, 1.0); }
vec3 curved(vec3 c) {
  float l = max(1e-5, dot(c, vec3(0.30, 0.59, 0.11)));
  float k = curve(l) / l * 0.55;
  vec3 o = clamp(vec3(curve(c.r), curve(c.g), curve(c.b)) * 0.45 + c * k, 0.0, 1.0);
  return mix(o * 12.92, 1.055 * pow(o, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, o));
}`
const surface = [
  `${common}
layout(location=0) in vec3 at; layout(location=1) in vec3 way; layout(location=2) in float open; layout(location=3) in vec2 uv;
out vec3 n; out vec2 t; out float o;
void main() { vec3 q = place(at); gl_Position = film(q); n = turn * way; t = uv; o = open; }`,
  `${common}${tone}
in vec3 n; in vec2 t; in float o; out vec4 color;
uniform sampler2D map; uniform int kind; uniform vec3 gaze;
float box(float x, float a, float b) { return 1.0 - smoothstep(a, b, abs(x)); }
void main() {
  vec3 m = normalize(n); if (m.z < -0.2) m = -m;
  vec3 a = texture(map, t).rgb;
  vec3 e = lit(m) * o;
  e += fill * max(0.0, 1.0 - e.g) * (kind == 0 ? vec3(1.12, 1.0, 0.92) : vec3(0.92, 1.0, 1.10));
  vec3 s = vec3(0.0);
  float edge = pow(1.0 - max(0.05, m.z), 3.0);
  if (kind == 1) {
    // the lamps, mirrored in the wet eye
    vec3 g = turn * gaze, flatway = m - g * dot(m, g);
    vec3 b = normalize(g + flatway * 1.75), r = 2.0 * b.z * b - vec3(0.0, 0.0, 1.0);
    if (r.z > 0.0) s += 0.95 * box(r.x + 0.30, 0.09, 0.14) * box(r.y - 0.46, 0.11, 0.17);
    s += 0.018 * clamp(r.y + 0.4, 0.0, 1.0);
  } else if (kind == 5) {
    // metal shows the room, which stands upright whichever way the figure is seen
    vec3 r = transpose(turn) * (2.0 * m.z * m - vec3(0.0, 0.0, 1.0));
    s = a * (0.12 + 0.95 * smoothstep(0.10, 0.75, r.z) + 0.40 * smoothstep(-0.15, -0.75, r.z) + 0.55 * smoothstep(0.35, 0.10, abs(r.x + 0.35)) * smoothstep(-0.35, 0.10, r.z));
    a *= 0.16;
  } else if (kind == 2) s = e * (a + 0.02) * edge * 0.35;
  else s = lit(normalize(m + vec3(0.0, 0.0, 0.3))) * o * (0.012 + 0.10 * edge);
  color = vec4(curved(e * a + s), 1.0);
}`,
]
// `shade` of raster.blood. Its lamps stand still while the character turns, so it works in the character's own space.
const plain = [
  surface[0],
  `${common}
in vec3 n; in vec2 t; in float o; out vec4 color;
uniform vec3 base; uniform vec3 finish;
vec3 tone(vec3 c) { vec3 x = c * 0.72; return pow(clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0), vec3(1.0 / 2.2)); }
float unit(float x) { return clamp(x, 0.0, 1.0); }
void main() {
  vec3 m = normalize(transpose(turn) * n), eye = transpose(turn) * vec3(0.0, 0.0, 1.0);
  vec3 sun = normalize(vec3(-0.48, 0.72, 0.50));
  float ndl = dot(m, sun), sss = finish.z;
  float diffuse = unit((ndl + sss) / (1.0 + sss));
  float fill = unit(dot(m, normalize(vec3(0.65, 0.55, 0.15))) * 0.5 + 0.5) * 0.24;
  float scatter = sss > 0.0 ? unit(1.0 - abs(ndl * 2.3)) * sss * 0.42 : 0.0;
  vec3 sky = mix(vec3(0.11, 0.11, 0.12), vec3(0.24, 0.27, 0.34), unit(m.z * 0.5 + 0.5));
  vec3 h = normalize(sun + eye);
  float ndh = unit(dot(m, h)), a = max(0.04, finish.x * finish.x), a2 = a * a, d = ndh * ndh * (a2 - 1.0) + 1.0;
  float f0 = 0.04 + finish.y * 0.06, f = f0 + (1.0 - f0) * pow(1.0 - unit(dot(eye, h)), 5.0);
  float spec = min(2.5, a2 / (3.14159265 * d * d + 1e-6) * f * unit(ndl) * 1.15);
  float rim = pow(1.0 - unit(dot(m, eye)), 3.2) * unit(dot(m, normalize(vec3(0.55, -0.70, 0.45))) * 0.6 + 0.4) * 0.40;
  vec3 c = base * (sky + fill * vec3(0.90, 0.96, 1.08) + diffuse * vec3(1.55, 1.46, 1.34) + scatter * vec3(0.95, 0.24, 0.12))
    + spec * vec3(1.0, 0.96, 0.90) + rim * vec3(0.85, 0.92, 1.0);
  color = vec4(tone(c), 1.0);
}`,
]
/** The backdrop of `render_panel`, one row of the picture at a time. */
export const wall = Array.from({ length: size }, (_, y) => {
  const light = (0.2 - (0.08 * y) / size) * 0.72
  return [0.96, 0.99, 1.06].map((tint) => {
    const x = light * tint
    return (
      ((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)) ** (1 / 2.2)
    )
  })
})
// Each stretch of a hair is a flat ribbon that faces the viewer, never thinner than a point of the picture. Beard and lashes,
// which lie singly on skin, are then partly see-through; a head of hair would never add up to a solid one.
const strand = [
  `${common}
layout(location=0) in vec3 a; layout(location=1) in vec4 ca; layout(location=2) in vec3 b; layout(location=3) in vec4 cb;
uniform highp sampler2D wide; uniform int k; uniform float taper; uniform float dot1; uniform bool sparse;
out vec3 along; out vec4 c; out float cover;
void main() {
  int i = gl_InstanceID / k, j = gl_InstanceID % k;
  if (j == k - 1) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } // from the tip of one hair to the next
  float end = float(gl_VertexID / 2), side = float(gl_VertexID % 2) * 2.0 - 1.0;
  float w = texelFetch(wide, ivec2(i % 2048, i / 2048), 0).r * (0.2 + 0.8 * min(1.0, (1.0 - (float(j) + end) / float(k - 1)) / taper));
  vec3 p = place(a), q = place(b), d = q - p;
  vec2 across = length(d.xy) > 1e-6 ? normalize(vec2(-d.y, d.x)) : vec2(1.0, 0.0);
  vec3 r = mix(p, q, end);
  r.xy += across * side * 0.5 * max(w, dot1); cover = sparse ? clamp(1.6 * w / dot1, 0.35, 1.0) : 1.0;
  gl_Position = film(r); along = normalize(d + 1e-9); c = mix(ca, cb, end);
}`,
  `${common}${tone}
in vec3 along; in vec4 c; in float cover; out vec4 color;
float shine(vec3 l, vec3 t, float off, float hard) {
  vec3 h = normalize(l + vec3(0.0, 0.0, 1.0)); float s = dot(h, t) + off; return pow(max(0.0, 1.0 - s * s), hard);
}
void main() {
  vec3 t = normalize(along), n = normalize(vec3(0.0, 0.0, 1.0) - t * t.z + vec3(0.0, 0.25, 0.0));
  // light that wanders from hair to hair lifts and pales the colour of a single one
  vec3 a = 1.75 * pow(c.rgb, vec3(2.2 * 0.72)); vec3 key = vec3(-0.50, 0.52, 0.69);
  vec3 e = lit(n) * c.a;
  color = vec4(curved(e * (a * 1.05 + 0.10 * shine(key, t, 0.08, 60.0) + a * 0.5 * shine(key, t, -0.12, 16.0))), cover);
}`,
]

/** What a surface receives from every side by where it faces: `studio_light`, summed up. A quarter of it fits a byte. */
function studioLight() {
  const lamps: number[][] = []
  const soft = (p: number[], at: number[], sharp: number) => {
    const l = Math.hypot(...at)
    return Math.exp(
      ((p[0] * at[0] + p[1] * at[1] + p[2] * at[2]) / l - 1) * sharp
    )
  }
  let sum = 0
  for (let i = 0; i < 400; i++) {
    const y = 1 - ((i + 0.5) * 2) / 400
    const q = Math.sqrt(1 - y * y)
    const p = [q * Math.cos(i * 2.3999632), y, q * Math.sin(i * 2.3999632)]
    const key = soft(p, [-0.5, 0.52, 0.69], 7) * 2.7
    const fill = soft(p, [0.62, 0.22, 0.75], 4) * 0.8
    const top = soft(p, [0.05, 0.95, -0.1], 4) * 0.75
    const rim = soft(p, [0.25, 0.45, -0.85], 6) * 0.9
    const sky = 0.47 + 0.12 * y
    const c = [
      key + fill + top + rim + sky * 1.02,
      key * 0.955 + fill * 0.965 + top * 0.985 + rim * 0.96 + sky * 0.96,
      key * 0.9 + fill * 0.93 + top * 0.97 + rim * 0.92 + sky * 0.88,
    ]
    sum += c[1] * Math.max(0, p[2])
    lamps.push([...p, ...c])
  }
  const n = 64
  const out = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let x = ((i + 0.5) / n) * 2 - 1
      let y = ((j + 0.5) / n) * 2 - 1
      const l = Math.hypot(x, y)
      if (l > 1) [x, y] = [x / l, y / l]
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y))
      const e = [0, 0, 0]
      for (const p of lamps) {
        const d = Math.max(0, x * p[0] + y * p[1] + z * p[2])
        for (let c = 0; c < 3; c++) e[c] += (d * p[3 + c]) / sum
      }
      for (let c = 0; c < 3; c++)
        out[(j * n + i) * 4 + c] = Math.min(255, (e[c] / 4) * 255)
    }
  return { n, out }
}

/** One canvas and its programs serve every model. */
class Studio {
  canvas = new OffscreenCanvas(size, size)
  gl = this.canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  })!
  surface: WebGLProgram
  strand: WebGLProgram
  plain: WebGLProgram
  light: WebGLTexture

  constructor() {
    if (!this.gl) throw new Error("No WebGL 2")
    this.surface = this.program(surface)
    this.strand = this.program(strand)
    this.plain = this.program(plain)
    const { n, out } = studioLight()
    this.light = this.texture(n, n, out, false)
  }
  private program(source: string[]) {
    const { gl } = this
    const p = gl.createProgram()
    for (const [i, text] of source.entries()) {
      const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!
      gl.shaderSource(s, text)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(s) ?? "shader")
      gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(p) ?? "program")
    return p
  }
  texture(w: number, h: number, data: Uint8Array, color: boolean) {
    const { gl } = this
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      color ? gl.SRGB8_ALPHA8 : gl.RGBA8,
      w,
      h,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      data
    )
    if (color) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      color ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR
    )
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    return t
  }
}
let studio: Studio | null = null

export class Live {
  private head: Head
  private body: WebGLVertexArrayObject
  private maps: WebGLTexture[] = []
  private hair: {
    points: WebGLVertexArrayObject
    wide: WebGLTexture
    count: number
    k: number
    taper: number
  }[] = []
  private held: (() => void)[] = []

  constructor(data: ArrayBuffer) {
    studio ??= new Studio()
    const { gl } = studio
    const bytes = new Uint8Array(data)
    const start = bytes.indexOf(10) + 1
    const head = JSON.parse(
      new TextDecoder().decode(bytes.subarray(0, start))
    ) as Head
    this.head = head
    let at = start
    const take = (length: number) => bytes.subarray(at, (at += length))
    const buffer = (target: number, of: Uint8Array) => {
      const b = gl.createBuffer()
      gl.bindBuffer(target, b)
      gl.bufferData(target, of, gl.STATIC_DRAW)
      this.held.push(() => gl.deleteBuffer(b))
      return b
    }
    const vertices = () => {
      const a = gl.createVertexArray()
      gl.bindVertexArray(a)
      this.held.push(() => gl.deleteVertexArray(a))
      return a
    }

    this.body = vertices()
    buffer(gl.ARRAY_BUFFER, take(head.verts * 24))
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0)
    gl.vertexAttribPointer(1, 3, gl.BYTE, true, 24, 12)
    gl.vertexAttribPointer(2, 1, gl.UNSIGNED_BYTE, true, 24, 15)
    gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 24, 16)
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i)
    buffer(gl.ELEMENT_ARRAY_BUFFER, take(head.corners * 4))
    for (const { w, h } of head.plain ? [] : head.draws) {
      const map = studio.texture(w, h, take(w * h * 4), true)
      this.maps.push(map)
      this.held.push(() => gl.deleteTexture(map))
    }
    for (const { n, k, taper } of head.hair) {
      const points = vertices()
      const all = take(n * k * 16)
      const wides = take(n * 4)
      if (!n) continue
      // Every stretch reads two points in a row, so the points serve as they came.
      buffer(gl.ARRAY_BUFFER, all)
      for (let i = 0; i < 2; i++) {
        gl.vertexAttribPointer(i * 2, 3, gl.FLOAT, false, 16, i * 16)
        gl.vertexAttribPointer(
          i * 2 + 1,
          4,
          gl.UNSIGNED_BYTE,
          true,
          16,
          i * 16 + 12
        )
      }
      for (let i = 0; i < 4; i++) {
        gl.enableVertexAttribArray(i)
        gl.vertexAttribDivisor(i, 1)
      }
      const rows = Math.ceil(n / 2048)
      const widths = new Float32Array(rows * 2048)
      widths.set(new Float32Array(wides.slice().buffer))
      const wide = gl.createTexture()
      this.held.push(() => gl.deleteTexture(wide))
      gl.bindTexture(gl.TEXTURE_2D, wide)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.R32F,
        2048,
        rows,
        0,
        gl.RED,
        gl.FLOAT,
        widths
      )
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
      this.hair.push({ points, wide, count: n * k - 1, k, taper })
    }
    gl.bindVertexArray(null)
  }

  /** The view Blood would photograph for `yaw:pitch`, or null if the graphics card has gone away. */
  draw(yaw: number, pitch: number): ImageBitmap | null {
    const { gl, canvas, surface, strand, plain, light } = studio!
    if (gl.isContextLost()) {
      studio = null
      return null
    }
    const { head } = this
    const a = yaw / 57.29578
    const p = pitch / 57.29578
    const d = [
      Math.sin(a) * Math.cos(p),
      Math.cos(a) * Math.cos(p),
      Math.sin(p),
    ]
    // Straight from above or below, right still follows the yaw.
    const r = [-Math.cos(a), Math.sin(a), 0]
    const u = [
      d[1] * r[2] - d[2] * r[1],
      d[2] * r[0] - d[0] * r[2],
      d[0] * r[1] - d[1] * r[0],
    ]
    const turn = [r[0], u[0], d[0], r[1], u[1], d[1], r[2], u[2], d[2]]
    const paper = head.paper.map((x) => {
      const c = Math.min(1, x)
      return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055
    })
    gl.viewport(0, 0, size, size)
    gl.clearColor(paper[0], paper[1], paper[2], 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST)
    const start = (program: WebGLProgram) => {
      const at = (name: string) => gl.getUniformLocation(program, name)
      gl.useProgram(program)
      gl.uniformMatrix3fv(at("turn"), false, turn)
      gl.uniform3fv(at("focus"), head.focus)
      gl.uniform1f(at("scale"), 2 / head.tall)
      gl.uniform1f(at("deep"), head.deep)
      gl.uniform1f(at("fill"), head.fill)
      gl.uniform1i(at("light"), 0)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, light)
      gl.activeTexture(gl.TEXTURE1)
      return at
    }
    if (head.plain) {
      gl.enable(gl.SCISSOR_TEST)
      for (const [y, c] of wall.entries()) {
        gl.scissor(0, size - 1 - y, size, 1)
        gl.clearColor(c[0], c[1], c[2], 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }
      gl.disable(gl.SCISSOR_TEST)
      const at = start(plain)
      gl.bindVertexArray(this.body)
      for (const { first, count, color, finish } of head.draws) {
        gl.uniform3fv(at("base"), color!)
        gl.uniform3fv(at("finish"), finish!)
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4)
      }
      gl.bindVertexArray(null)
      return canvas.transferToImageBitmap()
    }
    let at = start(surface)
    gl.uniform1i(at("map"), 1)
    gl.bindVertexArray(this.body)
    let eye = 0
    for (const [i, { kind, first, count }] of head.draws.entries()) {
      gl.bindTexture(gl.TEXTURE_2D, this.maps[i])
      gl.uniform1i(at("kind"), kind)
      if (kind === 1) gl.uniform3fv(at("gaze"), head.eyes[eye++])
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4)
    }
    at = start(strand)
    gl.uniform1i(at("wide"), 1)
    gl.uniform1f(at("dot1"), head.tall / size)
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    for (const [i, h] of this.hair.entries()) {
      gl.uniform1i(at("sparse"), i)
      gl.bindVertexArray(h.points)
      gl.bindTexture(gl.TEXTURE_2D, h.wide)
      gl.uniform1i(at("k"), h.k)
      gl.uniform1f(at("taper"), h.taper)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, h.count)
    }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
    gl.bindVertexArray(null)
    return canvas.transferToImageBitmap()
  }

  free() {
    for (const drop of this.held) drop()
  }
}
