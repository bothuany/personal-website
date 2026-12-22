import common from './scenes/common.glsl?raw'
import noise from './scenes/noise.glsl?raw'
import post from './scenes/post.glsl?raw'

const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`

export function createStage(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return null
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')

  const shader = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
  }
  // Compiles without blocking where the browser allows it; ready() turns true once the program can draw.
  const lazy = gl.getExtension('KHR_parallel_shader_compile')
  const program = (frag) => {
    const p = gl.createProgram()
    const parts = [shader(gl.VERTEX_SHADER, VERT), shader(gl.FRAGMENT_SHADER, frag)]
    parts.forEach((s) => gl.attachShader(p, s))
    gl.linkProgram(p)
    const loc = {}
    let ok = false
    return {
      p,
      at: (n) => (loc[n] ??= gl.getUniformLocation(p, n)),
      ready() {
        if (ok) return true
        if (lazy && !gl.getProgramParameter(p, lazy.COMPLETION_STATUS_KHR)) return false
        if (!gl.getProgramParameter(p, gl.LINK_STATUS))
          throw new Error(parts.map((s) => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(p))
        return (ok = true)
      },
    }
  }
  const target = (w, h, wrap) => {
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA16F, w, h)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    if (aniso && wrap === gl.REPEAT) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    const fb = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    return { tex, fb, w, h }
  }
  const pass = (prog, to, uniforms, tex) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fb ?? null)
    const w = to?.w ?? canvas.width, h = to?.h ?? canvas.height
    gl.viewport(0, 0, w, h)
    gl.useProgram(prog.p)
    gl.uniform2f(prog.at('uRes'), w, h)
    for (const k in uniforms) {
      const v = uniforms[k]
      Array.isArray(v) ? gl[`uniform${v.length}f`](prog.at(k), ...v) : gl.uniform1f(prog.at(k), v)
    }
    if (tex) gl.bindTexture(gl.TEXTURE_2D, tex.tex)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const grain = target(1024, 1024, gl.REPEAT)
  pass(program(noise), grain, {})
  gl.bindTexture(gl.TEXTURE_2D, grain.tex)
  gl.generateMipmap(gl.TEXTURE_2D)
  const finish = program(post)
  let hdr

  return {
    gl,
    scene: (src) => program(common + src),
    resize(w, h, scale) {
      canvas.width = w
      canvas.height = h
      if (hdr) { gl.deleteTexture(hdr.tex); gl.deleteFramebuffer(hdr.fb) }
      hdr = target(Math.round(w * scale), Math.round(h * scale), gl.CLAMP_TO_EDGE)
    },
    // prog is null while only the shape is on screen
    draw(prog, u, flat) {
      if (!finish.ready()) return
      // the shape spans about 83% of a phone's width; on wide screens it follows the height
      const unit = (w, h) => Math.min(h, w * 1.15)
      if (prog) {
        pass(prog, hdr, { ...u, uUnit: unit(hdr.w, hdr.h) }, grain)
        gl.bindTexture(gl.TEXTURE_2D, hdr.tex)
        gl.generateMipmap(gl.TEXTURE_2D)
      }
      pass(finish, null, { uT: u.uT, uLift: u.uLift, uF: 0, uTurnX: 1, ...flat, uUnit: unit(canvas.width, canvas.height) }, hdr)
    },
  }
}
