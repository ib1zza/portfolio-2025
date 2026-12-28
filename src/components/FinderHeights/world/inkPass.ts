import {
  DepthTexture, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, Scene,
  ShaderMaterial, Vector2, Vector4, WebGLRenderTarget,
  type PerspectiveCamera, type WebGLRenderer,
} from "three";

export function createInkPass(renderer: WebGLRenderer, camera: PerspectiveCamera) {
  const target = new WebGLRenderTarget(1, 1, {
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    depthTexture: new DepthTexture(1, 1),
  });
  const scene = new Scene();
  const screen = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const texel = new Vector2();
  const clip = new Vector4();
  const ink = new ShaderMaterial({
    uniforms: {
      art: { value: target.texture },
      depthMap: { value: target.depthTexture },
      texel: { value: texel },
      clip: { value: clip },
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
      uniform sampler2D art;
      uniform sampler2D depthMap;
      uniform vec2 texel;
      uniform vec4 clip;
      varying vec2 st;

      float distanceAt(vec2 uv) {
        float z = texture2D(depthMap, uv).x * 2. - 1.;
        return (z * clip.w - clip.y) / (z * clip.z - clip.x);
      }

      float bayer(vec2 p) {
        vec2 q = mod(floor(p), 2.);
        return 2. * abs(q.x - q.y) + q.y;
      }

      void main() {
        vec3 color = texture2D(art, st).rgb;
        float value = sqrt(dot(color, vec3(.27, .61, .12)));
        float paper = smoothstep(.29, .75, value);
        float threshold = (4. * bayer(gl_FragCoord.xy) + bayer(gl_FragCoord.xy * .5) + .5) / 16.;
        float result = step(threshold, paper);
        if (abs(clip.z) < .00001) {
          gl_FragColor = vec4(vec3(result), 1.);
          return;
        }
        float z = distanceAt(st);
        vec2 h = vec2(texel.x, 0.);
        vec2 v = vec2(0., texel.y);
        float dx = distanceAt(st + h) + distanceAt(st - h) - 2. * z;
        float dy = distanceAt(st + v) + distanceAt(st - v) - 2. * z;
        // A depth discontinuity marks a silhouette, not the slope of a flat wall.
        if (max(dx, dy) > .035 * min(abs(z), 12.) + .018) result = 1. - step(.32, value);
        gl_FragColor = vec4(vec3(result), 1.);
      }
    `,
  });
  const quad = new PlaneGeometry(2, 2);
  scene.add(new Mesh(quad, ink));
  return {
    render(city: Scene, output: WebGLRenderTarget | null = null) {
      const width = output?.viewport.z ?? renderer.domElement.width;
      const height = output?.viewport.w ?? renderer.domElement.height;
      target.setSize(width, height);
      texel.set(1 / width, 1 / height);
      const m = camera.projectionMatrix.elements;
      clip.set(m[10], m[14], m[11], m[15]);
      renderer.setRenderTarget(target);
      renderer.render(city, camera);
      renderer.setRenderTarget(output);
      renderer.render(scene, screen);
    },
    dispose() {
      target.dispose();
      ink.dispose();
      quad.dispose();
    },
  };
}
