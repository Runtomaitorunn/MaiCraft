const vertexSource = `
  attribute vec2 position;
  varying highp vec2 uv;

  void main() {
    uv = position * vec2(0.5, -0.5) + 0.5;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragmentSource = `
  precision highp float;
  uniform sampler2D frame;
  uniform vec2 pictureAspect;
  uniform vec2 crop;
  varying highp vec2 uv;

  vec2 grain(vec2 pixel) {
    vec3 seed = fract(pixel.xyx * vec3(0.1031, 0.1030, 0.0973));
    seed += dot(seed, seed.yzx + 33.33);
    return fract((seed.xx + seed.yz) * seed.zy) * 2.0 - 1.0;
  }

  void main() {
    // Distances are measured in units of the picture's shorter side.
    const vec2 clearRadii = vec2(0.35, 0.28);
    vec2 delta = (uv - 0.5) * pictureAspect;
    float radius = length(delta);
    // Radius of the clear ellipse along this pixel's direction from center.
    float clearRadius = radius / max(length(delta / clearRadii), 0.00001);
    float spread = 0.1 * clamp((radius - clearRadius) / (1.0 - clearRadius), 0.0, 1.0);
    vec2 offset = grain(floor(gl_FragCoord.xy)) * spread / pictureAspect;
    vec2 sampleUV = clamp(uv + offset, 0.0, 1.0);
    gl_FragColor = texture2D(frame, (sampleUV - 0.5) * crop + 0.5);
  }
`;

export function createHeroFrostRenderer(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false });
  if (!gl) return null;

  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  // One oversized triangle covers the viewport without a seam.
  const vertices = gl.createBuffer();
  const texture = gl.createTexture();
  if (!vertices || !texture) {
    gl.deleteBuffer(vertices);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const pictureAspect = gl.getUniformLocation(program, "pictureAspect");
  const crop = gl.getUniformLocation(program, "crop");

  return (source, fitMode) => {
    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const sourceWidth = source.videoWidth || source.naturalWidth;
    const sourceHeight = source.videoHeight || source.naturalHeight;
    if (!width || !height || !sourceWidth || !sourceHeight || source.readyState < 2 ||
        sourceWidth > maxTextureSize || sourceHeight > maxTextureSize || gl.isContextLost()) return false;

    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    } catch {
      return false;
    }

    // Match the centered CSS object-fit crop; leave the contain margins transparent.
    const scale = (fitMode === "contain" ? Math.min : Math.max)(width / sourceWidth, height / sourceHeight);
    const fittedWidth = sourceWidth * scale;
    const fittedHeight = sourceHeight * scale;
    const pictureWidth = Math.min(width, Math.max(1, Math.round(fittedWidth)));
    const pictureHeight = Math.min(height, Math.max(1, Math.round(fittedHeight)));
    const shortSide = Math.min(pictureWidth, pictureHeight);
    gl.viewport(Math.floor((width - pictureWidth) / 2), Math.floor((height - pictureHeight) / 2), pictureWidth, pictureHeight);
    if (fitMode === "contain") gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(pictureAspect, pictureWidth / shortSide, pictureHeight / shortSide);
    gl.uniform2f(crop, Math.min(1, width / fittedWidth), Math.min(1, height / fittedHeight));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };
}
