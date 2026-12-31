// Moves a still picture of the garden as if in a light wind: clouds drift, crowns stir, flowers sway. One texture, one small shader, at most 30 frames a second.
// Where things stand in each picture, from the top (0) to the bottom (1): the end of the clouds, the top of the trees, the first flowers.
const PARTS = { phone: [0.36, 0.42, 0.64], web: [0.42, 0.46, 0.76] };
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}';
const FRAG = `precision mediump float;varying vec2 v;uniform sampler2D pic;uniform float t;uniform vec3 at;uniform float ratio;
void main(){float x=v.x*ratio,y=v.y;
float sky=1.-smoothstep(at.x-.03,at.x+.03,y),tree=smoothstep(at.y-.02,at.y+.08,y)*(1.-smoothstep(at.z-.1,at.z,y)),bed=smoothstep(at.z,1.,y);
float gust=.65+.35*sin(t*.5-x*1.7);
vec2 d=vec2(sin(t*.11)*.035*sky,0.);
d+=vec2(sin(t*1.3+x*9.+y*7.),cos(t*1.7+x*13.)*.5)*.0032*tree*gust;
d+=vec2(sin(t*1.5-x*6.+y*5.)+.4*sin(t*2.9+x*21.),cos(t*1.9+x*15.)*.35)*.0085*bed*gust;
d.x/=ratio;gl_FragColor=texture2D(pic,clamp(v+d,.001,.999));}`;

// Returns a function that stops it, or null when the browser cannot do it. lost: called if the drawing is taken away later.
export function breeze(canvas, img, kind, lost) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl || gl.isContextLost()) return null;
  const part = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
  const pro = gl.createProgram(); for (const s of [part(gl.VERTEX_SHADER, VERT), part(gl.FRAGMENT_SHADER, FRAG)]) gl.attachShader(pro, s);
  gl.bindAttribLocation(pro, 0, 'p'); gl.linkProgram(pro); if (!gl.getProgramParameter(pro, gl.LINK_STATUS)) return null;
  canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(pro);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const u = (n) => gl.getUniformLocation(pro, n), time = u('t'); gl.uniform3fv(u('at'), PARTS[kind]); gl.uniform1f(u('ratio'), canvas.width / canvas.height);
  let id = 0, last = -99, start = 0;
  const draw = (now) => { id = requestAnimationFrame(draw); if (now - last < 32) return; last = now; start ||= now; gl.uniform1f(time, (now - start) / 1000); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const gone = (e) => { e.preventDefault(); stop(); lost(); };
  const stop = () => { cancelAnimationFrame(id); canvas.removeEventListener('webglcontextlost', gone); };
  canvas.addEventListener('webglcontextlost', gone); draw(performance.now());
  return stop;
}
