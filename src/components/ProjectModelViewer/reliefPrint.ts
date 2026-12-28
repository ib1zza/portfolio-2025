import {
  BufferAttribute, BufferGeometry, DepthTexture, DoubleSide, Matrix4, Mesh,
  NearestFilter, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from "three";

import type { StlMesh } from "../../features/modelViewer/stl";

const printSize = 512;
const initialYaw = 210;
const initialPitch = -44;
const radians = Math.PI / 180;

function depthTarget(size: number) {
  return new WebGLRenderTarget(size, size, {
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    depthTexture: new DepthTexture(size, size),
  });
}

function projection() {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 2, 4);
  camera.position.z = 3;
  return camera;
}

function frameModel(model: StlMesh) {
  // At a 45° tilt, z ± radial distance bounds the projected height over an entire turn.
  const center = new Vector3(...model.min).lerp(new Vector3(...model.max), 0.5);
  let low = Infinity;
  let high = -Infinity;
  const point = new Vector3();
  for (let i = 0; i < model.positions.length; i += 3) {
    point.fromArray(model.positions, i).sub(center);
    const reach = Math.sqrt(point.x * point.x + point.y * point.y);
    low = Math.min(low, point.z - reach);
    high = Math.max(high, point.z + reach);
  }
  center.z += (low + high) / 2;
  let radiusSq = 0;
  for (let i = 0; i < model.positions.length; i += 3) {
    radiusSq = Math.max(radiusSq, point.fromArray(model.positions, i).distanceToSquared(center));
  }
  const radius = Math.sqrt(radiusSq);
  return { center, radius };
}

export function createReliefPrint(canvas: HTMLCanvasElement, model: StlMesh) {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!context) throw new Error("WebGL 2 is unavailable.");
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.setClearColor(0xffffff);

  const camera = projection();
  const lamp = projection();
  const shadow = depthTarget(1024);
  const surface = depthTarget(1);
  const scene = new Scene();
  const { center, radius } = frameModel(model);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(model.positions, 3));
  geometry.setAttribute("normal", new BufferAttribute(model.normals, 3));
  const normals = new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      center: { value: center },
      scale: { value: 0.97 / radius },
    },
    vertexShader: `
      uniform vec3 center;
      uniform float scale;
      varying vec3 facing;

      void main() {
        facing = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4((position - center) * scale, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 facing;

      void main() {
        vec3 n = facing.z < 0. ? -facing : facing;
        gl_FragColor = vec4(.5 * n + .5, 1.);
      }
    `,
  });
  const relief = new Mesh(geometry, normals);
  relief.frustumCulled = false;
  scene.add(relief);

  const page = new Scene();
  const plane = new PlaneGeometry(2, 2);
  const light = new Vector3();
  const toLamp = new Matrix4();
  const pixel = new Vector2();
  const ink = new ShaderMaterial({
    uniforms: {
      normalMap: { value: surface.texture },
      depthMap: { value: surface.depthTexture },
      shadowMap: { value: shadow.depthTexture },
      light: { value: light },
      toLamp: { value: toLamp },
      pixel: { value: pixel },
    },
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec2 st;
      void main() {
        st = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D normalMap;
      uniform sampler2D depthMap;
      uniform sampler2D shadowMap;
      uniform vec3 light;
      uniform mat4 toLamp;
      uniform vec2 pixel;
      varying vec2 st;

      float engrave(float shade, float depth) {
        vec2 p = floor(gl_FragCoord.xy);
        float stroke = mod(floor(.16 * p.x + p.y + depth / pixel.x * .65), 5.);
        float crossStroke = mod(p.x - p.y, 4.);
        return step((stroke * 4. + crossStroke + .5) / 20., shade);
      }

      float curvature(vec2 offset, float z) {
        return texture2D(depthMap, st - offset).r + texture2D(depthMap, st + offset).r - 2. * z;
      }

      void main() {
        float depth = texture2D(depthMap, st).r;
        if (depth >= 1.) {
          gl_FragColor = vec4(1.);
          return;
        }

        vec2 x = vec2(pixel.x, 0.);
        vec2 y = vec2(0., pixel.y);
        float outline = step(3. * pixel.x, max(curvature(x, depth), curvature(y, depth)));

        vec3 n = normalize(texture2D(normalMap, st).rgb * 2. - 1.);
        vec3 q = (toLamp * vec4(vec3(st, depth) * 2. - 1., 1.)).xyz * .5 + .5;
        float shadeMask = smoothstep(.002, .005, q.z - texture2D(shadowMap, q.xy).r);
        float ridge = curvature(4. * x, depth) + curvature(4. * y, depth);
        float relief = clamp(ridge / (pixel.x * 5.), -1., 1.);
        float brightness = dot(n, light);
        float shade = 1. - smoothstep(-.34, .68, brightness);
        shade = mix(shade, .48 + .49 * shade, shadeMask);
        shade -= .34 * relief;
        float paper = 1. - max(outline, engrave(shade, depth));
        gl_FragColor = vec4(vec3(paper), 1.);
      }
    `,
  });
  page.add(new Mesh(plane, ink));

  let yaw = initialYaw;
  let pitch = initialPitch;
  let disposed = false;
  let changed = true;
  let lastLight: number | undefined;
  function refresh() {
    changed = true;
  }
  canvas.addEventListener("webglcontextrestored", refresh);

  function draw(angle: number, size: number, target: WebGLRenderTarget | null) {
    if (disposed || renderer.getContext().isContextLost()) {
      throw new Error("The preview is unavailable.");
    }
    relief.rotation.set(pitch * radians, 0, yaw * radians);
    if (changed || surface.width !== size) {
      surface.setSize(size, size);
      renderer.setRenderTarget(surface);
      renderer.render(scene, camera);
    }
    if (changed || lastLight !== angle) {
      const azimuth = angle * radians;
      const y = Math.cos(azimuth);
      // Keep the dial in screen space while grazing a Z-up model even at low viewing angles.
      const z = (0.58 + y * Math.sin(relief.rotation.x)) / Math.max(0.4, Math.abs(Math.cos(relief.rotation.x)));
      light.set(Math.sin(azimuth), y, z).normalize();
      lamp.position.copy(light).multiplyScalar(3);
      lamp.lookAt(0, 0, 0);
      renderer.setRenderTarget(shadow);
      renderer.render(scene, lamp);
      toLamp.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)
        .multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
    }
    changed = false;
    lastLight = angle;
    pixel.setScalar(1 / size);
    renderer.setRenderTarget(target);
    renderer.render(page, camera);
  }

  return {
    rotate(horizontal: number, vertical: number) {
      yaw = (yaw + horizontal) % 360;
      pitch = Math.max(-180, Math.min(0, pitch + vertical));
      changed = true;
    },
    reset() {
      yaw = initialYaw;
      pitch = initialPitch;
      changed = true;
    },
    render(angle: number, size: number) {
      if (canvas.width !== size || canvas.height !== size) renderer.setSize(size, size, false);
      draw(angle, size, null);
    },
    capture(angle: number, signal: AbortSignal) {
      signal.throwIfAborted();
      const output = document.createElement("canvas");
      output.width = output.height = printSize;
      const ctx = output.getContext("2d");
      if (!ctx) throw new Error("Cannot create the print.");
      const target = new WebGLRenderTarget(printSize, printSize, { depthBuffer: false });
      const rgba = new Uint8Array(printSize * printSize * 4);
      try {
        draw(angle, printSize, target);
        renderer.readRenderTargetPixels(target, 0, 0, printSize, printSize, rgba);
      } finally {
        renderer.setRenderTarget(null);
        target.dispose();
      }
      signal.throwIfAborted();
      const image = ctx.createImageData(printSize, printSize);
      const stride = 4 * printSize;
      let black = 0;
      // WebGL reads the bottom row first.
      for (let i = 0; i < rgba.length; i += stride) {
        image.data.set(rgba.subarray(i, i + stride), rgba.length - stride - i);
      }
      for (let i = 0; i < rgba.length; i += 4) {
        if (rgba[i] === 0) black++;
      }
      if (!black || black === printSize * printSize || context.isContextLost()) {
        throw new Error("No visible surface. Rotate the model and try again.");
      }
      ctx.putImageData(image, 0, 0);
      return output;
    },
    dispose() {
      disposed = true;
      canvas.removeEventListener("webglcontextrestored", refresh);
      geometry.dispose();
      normals.dispose();
      plane.dispose();
      ink.dispose();
      shadow.dispose();
      surface.dispose();
      renderer.dispose();
    },
  };
}
