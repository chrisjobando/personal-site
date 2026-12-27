// The hero character's greeting and idle motion, ported from the approved WebGL preview.
// One continuous mesh moves the painted outline, tattoos and skin together.
// Positions are in pixels of the 3000 × 3000 source art in art/character-3000.png.

/** Source pixels reserved above the art. The fingertips peak 65.5px above it mid-wave. */
export const HEADROOM = 96;

const vertex = `#version 300 es
  uniform vec3 turn;
  uniform vec2 shift;
  uniform vec4 crop;
  out vec2 point;
  vec2 rotateAt(vec2 p, vec2 pivot, float a) {
    float c = cos(a), s = sin(a);
    return pivot + mat2(c, s, -s, c) * (p - pivot);
  }
  void main() {
    vec2 p = 12.0 * vec2(gl_VertexID / 2, gl_InstanceID + gl_VertexID % 2);
    point = p;
    // The split runs through transparent space between the hair and thumb.
    float h = smoothstep(190.0, 410.0, p.y);
    float right = smoothstep(mix(1650.0, 1805.0, h), mix(1765.0, 1845.0, h), p.x);
    vec2 wrist = vec2(2250, 535);
    float palm = 1.0 - smoothstep(-93.0, 93.0, dot(p - wrist, vec2(0.50, 0.866)));
    float arm = 1.0 - smoothstep(1005.0, 1255.0, p.y - 0.30 * (p.x - 2460.0));
    float neck = 1.0 - smoothstep(990.0, 1140.0, p.y);
    vec2 q = rotateAt(p, wrist, turn.y * palm * right);
    q = rotateAt(q, vec2(2585, 1195), turn.x * arm * right);
    q = rotateAt(q, vec2(1420, 1290), turn.z * neck * (1.0 - right));
    q += shift * (1.0 - smoothstep(1330.0, 2790.0, p.y));
    vec2 uv = (q - crop.xy) / crop.zw;
    gl_Position = vec4(uv * vec2(2, -2) + vec2(-1, 1), 0, 1);
  }`;

const fragment = `#version 300 es
  precision highp float;
  uniform sampler2D art;
  uniform float blink;
  in vec2 point;
  out vec4 color;

  // Follow the two painted eye openings, from the outer corner toward the nose.
  vec3 eyelid(vec3 base) {
    bool left = point.x < 1400.0;
    float s = left ? point.x - 1218.0 : 1605.0 - point.x;
    if (s <= -5.0 || s >= 134.0) return base;
    float t = clamp(s / 129.0, 0.0, 1.0);
    float arc = 4.0 * t * (1.0 - t);
    float outer = max(1.0 - (left ? 2.0 : 2.3) * t, 0.0);
    float inner = max(2.0 * t - 1.0, 0.0);
    float top = left ? 623.0 + 30.5 * pow(outer, 2.4) + 11.0 * inner * inner
                     : 629.8 + 31.0 * outer * outer * outer + 7.0 * inner * inner;
    float low = left ? 655.5 + 17.5 * t + 11.5 * arc : 672.0 + 3.5 * t + 11.7 * arc;
    float shut = left ? 655.0 + 12.0 * t + 7.8 * arc : 662.0 + 9.0 * t + 8.6 * arc;
    float high = mix(top, shut - 7.0, smoothstep(left ? 0.93 : 0.87, 1.02, t));
    float y = point.y;
    float mask = smoothstep(-5.0, 1.0, s) * (1.0 - smoothstep(128.0, 134.0, s))
               * smoothstep(high - 7.0, high - 2.0, y) * (1.0 - smoothstep(low + 2.0, low + 9.0, y));
    // Sample the skin immediately above and below each column of the eye.
    vec3 above = textureLod(art, vec2(point.x, top - 9.0) / 3000.0, 1.6).rgb;
    vec3 below = textureLod(art, vec2(point.x, low + 13.0) / 3000.0, 1.6).rgb;
    vec3 skin = mix(above, below, smoothstep(top - 9.0, low + 13.0, y));
    float lid = mix(high + 3.5, shut, blink);
    float rim = mix(low + 6.0, shut - 1.0, blink);
    float opening = smoothstep(lid - 0.5, lid + 0.5, y) * (1.0 - smoothstep(rim - 0.5, rim + 0.5, y));
    vec3 paint = mix(base, skin, mask * (1.0 - opening));
    float taper = smoothstep(1.0, 16.0, s) * (1.0 - smoothstep(110.0, 127.0, s));
    float width = (2.5 + arc) * taper;
    float lash = (1.0 - smoothstep(width - 1.1, width + 1.1, abs(y - lid))) * smoothstep(0.0, 0.5, taper);
    paint = mix(paint, vec3(0.13, 0.078, 0.055), lash);
    return mix(base, paint, smoothstep(0.0, 0.10, blink));
  }

  void main() {
    color = texture(art, point / 3000.0);
    if (blink > 0.0 && point.y > 610.0 && point.y < 700.0) color.rgb = eyelid(color.rgb);
  }`;

type Key = [time: number, value: number];

// Milliseconds against degrees, source pixels or eye closure. Each segment eases with a cosine curve.
const tracks = {
  elbow: [[0, 0], [180, -0.7], [440, 2.7], [710, -1.9], [960, 2.3], [1210, -1.15], [1460, 0.45], [1740, 0]],
  wrist: [[0, 0], [220, -2], [495, 8.5], [765, -6.8], [1010, 7.3], [1260, -4], [1500, 1.5], [1800, 0]],
  tilt: [[0, 0], [210, -0.4], [600, -1.9], [1110, -1.5], [1640, 0.55], [2100, 0], [3180, -0.22], [4240, 0]],
  x: [[0, 0], [190, -4], [555, 11], [1080, 8], [1640, -3], [2100, 0]],
  y: [[0, 0], [170, 4], [500, -15], [1080, -10], [1480, 3], [1860, -1.5], [2100, 0], [3000, -8], [4240, 0]],
  blink: [[0, 0], [1375, 0], [1440, 1], [1480, 1], [1580, 0]]
} satisfies Record<string, Key[]>;

type Pose = Record<keyof typeof tracks, number>;

const greeting = Math.max(...Object.values(tracks).map(keys => keys.at(-1)![0]));
const blinkStart = tracks.blink[1][0];
const blinkLength = tracks.blink.at(-1)![0] - blinkStart;

function sample(keys: Key[], time: number) {
  for (let i = 1; i < keys.length; i++) {
    const [end, to] = keys[i];
    if (time > end) continue;
    const [start, from] = keys[i - 1];
    const u = (time - start) / (end - start);
    return from + (to - from) * (1 - Math.cos(Math.PI * u)) / 2;
  }
  return keys.at(-1)![1];
}

function pose(time: number) {
  return Object.fromEntries(Object.entries(tracks).map(([key, keys]) => [key, sample(keys, time)])) as Pose;
}

function makeRenderer(canvas: HTMLCanvasElement, art: HTMLImageElement) {
  const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true });
  if (!gl) throw new Error('WebGL 2 is required to animate the character.');
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed');
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'Link failed');
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  const turn = gl.getUniformLocation(program, 'turn');
  const shift = gl.getUniformLocation(program, 'shift');
  const crop = gl.getUniformLocation(program, 'crop');
  const closure = gl.getUniformLocation(program, 'blink');
  gl.uniform4f(crop, 0, -HEADROOM, 3000, 3000 + HEADROOM);
  const rad = Math.PI / 180;
  const draw = ({ elbow, wrist, tilt, x, y, blink }: Pose) => {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform3f(turn, elbow * rad, wrist * rad, tilt * rad);
    gl.uniform2f(shift, x, y);
    gl.uniform1f(closure, blink);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 502, 250);
  };
  const release = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
  return { draw, release };
}

/**
 * Plays the two-beat greeting once, then idles with slow breathing, slight head tilts and blinks
 * 4–8 s apart. Pauses while the tab is hidden or the art is off screen. With reduced motion, or
 * without WebGL 2, the still image stays and `onLive` is never called with true.
 */
export function animateCharacter(canvas: HTMLCanvasElement, art: HTMLImageElement, onLive: (live: boolean) => void) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer: ReturnType<typeof makeRenderer> | undefined;
  let frame = 0;
  let elapsed = 0;
  let began: number | undefined;
  let onScreen = true;
  let current = pose(0);

  const render = (next: Pose) => {
    current = next;
    renderer?.draw(next);
  };

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    began = undefined;
  }

  function greet(now: number) {
    began ??= now - elapsed;
    elapsed = Math.min(greeting, now - began);
    render(pose(elapsed));
    if (elapsed < greeting) frame = requestAnimationFrame(greet);
    else idle();
  }

  function idle() {
    const rest = pose(greeting);
    render(rest);
    const between = (min: number, max: number) => min + Math.random() * (max - min);
    let nextBlink = blinkStart + between(4000, 8000);
    let breath: Key[] = [[0, 0]];
    let tilt: Key[] = [[0, 0]];
    let origin: number | undefined;
    let lastDraw = 0;
    const drift = (now: number) => {
      origin ??= now - greeting;
      const time = now - origin;
      frame = requestAnimationFrame(drift);
      // Tiny shifts need few redraws, but the blink plays at full speed.
      if (time < nextBlink && time - lastDraw < 50) return;
      lastDraw = time;
      if (time >= breath.at(-1)![0]) {
        const period = between(5000, 7000);
        breath = [[time, 0], [time + period * 0.42, -between(8, 11)], [time + period, 0]];
      }
      if (time >= tilt.at(-1)![0]) {
        const start = time + between(3000, 7000);
        const angle = between(0.25, 0.45) * (Math.random() < 0.5 ? -1 : 1);
        tilt = [[time, 0], [start, 0], [start + 2100, angle], [start + 4700, 0]];
      }
      if (time >= nextBlink + blinkLength) nextBlink += between(4000, 8000);
      render({
        ...rest,
        y: sample(breath, time),
        tilt: sample(tilt, time),
        blink: time < nextBlink ? 0 : sample(tracks.blink, blinkStart + time - nextBlink)
      });
    };
    frame = requestAnimationFrame(drift);
  }

  function resume() {
    stop();
    if (!renderer || reduced.matches || document.hidden || !onScreen) return;
    if (elapsed < greeting) frame = requestAnimationFrame(greet);
    else idle();
  }

  function fit() {
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(box.width * scale));
    const height = Math.max(1, Math.round(box.height * scale));
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    render(current);
  }

  function start(greetFirst: boolean) {
    if (reduced.matches) return;
    try {
      renderer ??= makeRenderer(canvas, art);
    } catch (error) {
      console.error(error);
      return;
    }
    if (!greetFirst) elapsed = greeting;
    fit();
    render(pose(elapsed));
    onLive(true);
    resume();
  }

  function showStill() {
    stop();
    onLive(false);
  }

  const onMotion = () => (reduced.matches ? showStill() : start(false));
  const onVisibility = () => (document.hidden ? stop() : resume());
  const onLost = (event: Event) => {
    event.preventDefault();
    renderer = undefined;
    showStill();
  };
  const sizer = new ResizeObserver(fit);
  const viewport = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    resume();
  });

  reduced.addEventListener('change', onMotion);
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', onLost);
  sizer.observe(canvas);
  viewport.observe(canvas);
  start(true);

  return {
    /** Plays the greeting again from the start, then returns to idling. */
    wave() {
      if (!renderer || reduced.matches) return;
      elapsed = 0;
      resume();
    },
    destroy() {
      stop();
      reduced.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      sizer.disconnect();
      viewport.disconnect();
      renderer?.release();
    }
  };
}
