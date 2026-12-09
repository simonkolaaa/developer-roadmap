import React, { useEffect, useRef } from 'react';
import {
  ART_CHANGE_EVENT,
  type ArtDirectionConfig,
  getActiveArtDirection,
} from '../config/art-direction';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform vec2 u_mouseVel;
  uniform vec3 u_colorPrimary;
  uniform vec3 u_colorSecondary;
  uniform vec3 u_colorAccent;
  uniform float u_distortion;
  uniform float u_dispersion;
  uniform float u_gridIntensity;
  uniform float u_cursorForce;

  // 2D Simplex-like hash & noise
  vec2 hash2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float noise(in vec2 p) {
    const float K1 = 0.366025404; // (sqrt(3)-1)/2
    const float K2 = 0.211324865; // (3-sqrt(3))/6
    vec2 i = floor(p + (p.x + p.y) * K1);
    vec2 a = p - i + (i.x + i.y) * K2;
    float m = step(a.y, a.x);
    vec2 o = vec2(m, 1.0 - m);
    vec2 b = a - o + K2;
    vec2 c = a - 1.0 + 2.0 * K2;
    vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
    vec3 n = h * h * h * h * vec3(dot(a, hash2(i + 0.0)), dot(b, hash2(i + o)), dot(c, hash2(i + 1.0)));
    return dot(n, vec3(70.0));
  }

  float fbm(vec2 p) {
    float f = 0.0;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    f += 0.5000 * noise(p); p = m * p;
    f += 0.2500 * noise(p); p = m * p;
    f += 0.1250 * noise(p); p = m * p;
    f += 0.0625 * noise(p);
    return f;
  }

  float domainPattern(vec2 p, float t, out vec2 q, out vec2 r) {
    q.x = fbm(p + vec2(0.0, 0.0) + 0.18 * t);
    q.y = fbm(p + vec2(5.2, 1.3) - 0.14 * t);

    r.x = fbm(p + 3.2 * q * u_distortion + vec2(1.7, 9.2) + 0.15 * t);
    r.y = fbm(p + 3.2 * q * u_distortion + vec2(8.3, 2.8) + 0.126 * t);

    return fbm(p + 2.8 * r);
  }

  void main() {
    vec2 uv = v_uv;
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    vec2 st = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 mouseSt = (u_mouse - 0.5) * vec2(aspect, 1.0);

    // Cursor gravitational / optical lens warp
    vec2 toMouse = st - mouseSt;
    float dist = length(toMouse);
    float velMag = clamp(length(u_mouseVel) * 14.0, 0.0, 1.5);
    float ripple = sin(dist * 24.0 - u_time * 5.0) * exp(-dist * 4.5) * (0.04 + velMag * 0.05) * u_cursorForce;
    float pinch = exp(-dist * 3.2) * 0.14 * u_cursorForce;

    vec2 dir = dist > 0.0001 ? normalize(toMouse) : vec2(0.0);
    vec2 warpedSt = st + dir * (ripple - pinch) + u_mouseVel * exp(-dist * 2.8) * 0.35 * u_cursorForce;

    // Chromatic dispersion offset based on cursor proximity & shader setting
    float caOffset = (0.012 + exp(-dist * 3.0) * 0.025) * u_dispersion;

    vec2 q, r;
    float fR = domainPattern(warpedSt * 1.45 + vec2(caOffset, 0.0), u_time, q, r);
    vec2 qG, rG;
    float fG = domainPattern(warpedSt * 1.45, u_time, qG, rG);
    vec2 qB, rB;
    float fB = domainPattern(warpedSt * 1.45 - vec2(caOffset, caOffset * 0.5), u_time, qB, rB);

    // Sculpt dark obsidian base with bioluminescent energy veins
    vec3 baseBg = vec3(0.012, 0.012, 0.028);
    vec3 col = baseBg;

    float veinR = smoothstep(0.1, 0.85, fR * fR * 2.2 + length(q) * 0.45);
    float veinG = smoothstep(0.1, 0.85, fG * fG * 2.2 + length(qG) * 0.45);
    float veinB = smoothstep(0.1, 0.85, fB * fB * 2.2 + length(qB) * 0.45);

    vec3 primaryField = vec3(veinR, veinG, veinB) * u_colorPrimary * 0.65;
    float secondaryMask = clamp(length(rG.x), 0.0, 1.0);
    vec3 secondaryField = u_colorSecondary * smoothstep(0.25, 0.95, secondaryMask) * 0.52;

    // Acid / highlight caustic filaments
    float caustic = pow(clamp(1.0 - abs(fG * 1.8 - 0.35), 0.0, 1.0), 7.0);
    vec3 accentFilaments = u_colorAccent * caustic * (0.28 + exp(-dist * 2.5) * 0.55);

    col += primaryField + secondaryField + accentFilaments;

    // Cursor bioluminescent aura
    float mouseGlow = exp(-dist * 2.6) * 0.32 * u_cursorForce;
    col += mix(u_colorPrimary, u_colorAccent, 0.35) * mouseGlow;

    // Architectural FUI coordinate grid & scanline interference
    vec2 gridUv = warpedSt * 14.0;
    vec2 gridLine = abs(fract(gridUv - 0.5) - 0.5) / fwidth(gridUv);
    float line = min(gridLine.x, gridLine.y);
    float gridMask = (1.0 - min(line, 1.0)) * u_gridIntensity * (0.12 + exp(-dist * 2.2) * 0.38);
    col += mix(u_colorSecondary, vec3(1.0), 0.4) * gridMask;

    // Subtle horizontal CRT/FUI scanline
    float scanline = sin(uv.y * u_resolution.y * 0.75 + u_time * 2.0) * 0.02 * u_gridIntensity;
    col += scanline;

    // Radial editorial vignette so typography pops with high contrast
    float vig = smoothstep(1.35, 0.25, length(st * vec2(0.85, 1.1)));
    col *= mix(0.25, 1.0, vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function AwwwardsShaderCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const gl =
      canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
      }) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      canvas.style.background =
        'radial-gradient(circle at 35% 30%, rgba(139, 92, 246, 0.25), rgba(6, 182, 212, 0.14) 45%, #030307 80%)';
      return;
    }

    // Enable standard derivatives if available for crisp FUI grid lines
    gl.getExtension('OES_standard_derivatives');

    // Strip fwidth if OES_standard_derivatives isn't supported in Fragment Shader
    const fragSource = FRAGMENT_SHADER.replace(
      'vec2 gridLine = abs(fract(gridUv - 0.5) - 0.5) / fwidth(gridUv);',
      'vec2 gridLine = abs(fract(gridUv - 0.5) - 0.5) / vec2(0.025);'
    );

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSource);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    // Fullscreen quad
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    // Uniform locations
    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uMouseVel = gl.getUniformLocation(program, 'u_mouseVel');
    const uPrimary = gl.getUniformLocation(program, 'u_colorPrimary');
    const uSecondary = gl.getUniformLocation(program, 'u_colorSecondary');
    const uAccent = gl.getUniformLocation(program, 'u_colorAccent');
    const uDistortion = gl.getUniformLocation(program, 'u_distortion');
    const uDispersion = gl.getUniformLocation(program, 'u_dispersion');
    const uGrid = gl.getUniformLocation(program, 'u_gridIntensity');
    const uForce = gl.getUniformLocation(program, 'u_cursorForce');

    let config: ArtDirectionConfig = getActiveArtDirection();
    let isVisible = true;
    let isTabActive = document.visibilityState !== 'hidden';
    let rafId = 0;

    // Render at controlled DPR (max 1.5) for silky 60fps
    const resize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.floor(canvas.clientWidth * dpr);
      const height = Math.floor(canvas.clientHeight * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Smooth mouse & velocity physics
    const mouse = { x: 0.65, y: 0.52, targetX: 0.65, targetY: 0.52 };
    const vel = { x: 0, y: 0 };

    const onPointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      mouse.targetX = (e.clientX - rect.left) / rect.width;
      mouse.targetY = 1.0 - (e.clientY - rect.top) / rect.height;
    };
    window.addEventListener('mousemove', onPointerMove, { passive: true });

    const onArtChange = (e: Event) => {
      const custom = e as CustomEvent<ArtDirectionConfig>;
      if (custom.detail) {
        config = custom.detail;
      } else {
        config = getActiveArtDirection();
      }
    };
    window.addEventListener(ART_CHANGE_EVENT, onArtChange);

    // Pause WebGL loop when scrolled out of viewport
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    const onVisibility = () => {
      isTabActive = document.visibilityState !== 'hidden';
    };
    document.addEventListener('visibilitychange', onVisibility);

    let simTime = 0;
    let lastTs = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTs) * 0.001, 0.05);
      lastTs = now;
      simTime += dt * (prefersReducedMotion ? 0 : config.shader.speed);

      const prevX = mouse.x;
      const prevY = mouse.y;
      mouse.x += (mouse.targetX - mouse.x) * 0.085;
      mouse.y += (mouse.targetY - mouse.y) * 0.085;
      vel.x = (mouse.x - prevX) * 0.85 + vel.x * 0.15;
      vel.y = (mouse.y - prevY) * 0.85 + vel.y * 0.15;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, simTime);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform2f(uMouseVel, vel.x, vel.y);
      gl.uniform3fv(uPrimary, config.colors.primaryRgb);
      gl.uniform3fv(uSecondary, config.colors.secondaryRgb);
      gl.uniform3fv(uAccent, config.colors.accentRgb);
      gl.uniform1f(uDistortion, config.shader.distortion);
      gl.uniform1f(uDispersion, config.shader.chromaticDispersion);
      gl.uniform1f(uGrid, config.shader.gridIntensity);
      gl.uniform1f(uForce, prefersReducedMotion ? 0 : config.shader.cursorForce);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (!isVisible || !isTabActive || !config.shader.enabled) return;
      drawFrame(now);
    };

    if (prefersReducedMotion) {
      drawFrame(performance.now());
    } else {
      rafId = requestAnimationFrame(render);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener(ART_CHANGE_EVENT, onArtChange);
      document.removeEventListener('visibilitychange', onVisibility);
      observer.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
    />
  );
}

