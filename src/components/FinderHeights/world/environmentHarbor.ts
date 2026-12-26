import * as THREE from "three";
import { harbor as drawHorizon } from "../island";
import { batch } from "./environmentParts";
import { addSky } from "./environmentSky";
import { addFerry } from "./environmentFerry";

const unit = 16 / (120 * Math.SQRT2);
const harborView = `
  // The mixed lens in motorMap has both a constant and a depth-dependent clip w.
  vec2 atDepth(vec2 ndc, float depth) {
    vec4 offset = projectionMatrix[3] - depth * projectionMatrix[2];
    return (ndc * offset.w - offset.xy) / vec2(projectionMatrix[0].x, projectionMatrix[1].y);
  }
  vec2 mapPoint(vec2 ndc) {
    return (atDepth(ndc, 52. - viewMatrix[3].z) - viewMatrix[3].xy) * vec2(1., -1.) / ${unit};
  }
  vec3 directionAt(vec2 ndc) {
    return vec3(atDepth(ndc, 100.), -100.) * mat3(viewMatrix);
  }
`;

const waterline = `
  float harborRow(vec2 point, vec3 ray, float wrap) {
    float altitude = normalize(ray).y * 100. + cameraPosition.y + 1.96;
    return mix(point.y, -146. - altitude * 4., wrap);
  }
`;

function mapHorizon(night: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 1900;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  const skylineOffset = -384;
  drawHorizon(ctx, 0, night, skylineOffset);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  const flight = { value: new THREE.Vector3() };
  const material = new THREE.MeshBasicMaterial({ map: texture, fog: false, depthWrite: false, depthTest: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.harbor = flight;
    const shared = `
      uniform vec3 harbor;
      varying vec2 chart;
      varying vec3 bearing;
    `;
    shader.vertexShader = shared + harborView + shader.vertexShader.replace("#include <project_vertex>", `
      #include <project_vertex>
      if (harbor.y > 0.) {
        vec2 ndc = uv * 2. - 1.;
        gl_Position = vec4(ndc, 0., 1.);
        chart = mapPoint(ndc);
        bearing = directionAt(ndc);
      }
    `);
    shader.fragmentShader = shared + waterline + shader.fragmentShader.replace("#include <map_fragment>", `
      vec2 p = (vMapUv - 0.5) * vec2(7600., -4800.);
      bool panorama = false;
      bool water = p.y > -144.;
      if (harbor.y > 0.) {
        // Keep one continuous skyline. The source waterline at row -146 wraps around the island.
        float row = harborRow(chart, bearing, harbor.y);
        if (harbor.z == 1.) {
          panorama = true;
        } else if (harbor.z > 0.) {
          float rank = fract(52.982 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
          panorama = rank < harbor.z;
        }
        water = row > -144.;
        if (panorama && (water || row < -200.)) discard;
        if (water) {
          p = chart;
        } else {
          float angle = atan(bearing.x - bearing.z, -bearing.x - bearing.z);
          p = vec2(mix(chart.x, angle * (1880. / 6.2831853), harbor.y), row);
        }
      }
      if (water) {
        p.x += 3. * sin(harbor.x * 1.5 + floor(p.y / 3.) * 1.87);
        p.x = mod(p.x + 790., 1580.) - 790.;
        p.y = mod(p.y + 144., 609.) - 144.;
      } else {
        p.x = mod(p.x + 940., 1880.) - 940.;
        if (panorama) p.y += ${skylineOffset}.;
        else if (p.y < -500.) p.y = mod(p.y + 500., 152.) - 500.;
      }
      diffuseColor *= texture2D(map, p / vec2(1900., -1200.) + 0.5);
      if (panorama && diffuseColor.a < .5) discard;
    `);
  };
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(canvas.width * unit * 4, canvas.height * unit * 4), material);
  backdrop.rotation.set(-Math.PI / 6, Math.PI / 4, 0, "YXZ");
  backdrop.translateZ(-52);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -1;
  return { backdrop, flight };
}

export function harbor(scene: THREE.Scene, night: boolean) {
  const ink = night ? 0xffffff : 0x000000;
  const paper = night ? 0x000000 : 0xffffff;
  const street = new THREE.Group();
  const { backdrop: map, flight } = mapHorizon(night);
  street.renderOrder = -2;
  scene.add(street, map);
  const sky = addSky(street, night);
  const ferry = addFerry(scene, night);
  let seed = 42;
  function noise() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(410, 410).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: paper, fog: false, depthWrite: false }));
  sea.position.y = -1.96;
  sea.renderOrder = 1;
  street.add(sea);

  const ripples = batch(new THREE.PlaneGeometry().rotateX(-Math.PI / 2));
  for (let i = 0; i < 4700; i++) {
    const u = noise() * 110 - 55, v = noise() * 110 - 55;
    const radius = Math.max(Math.abs(u), Math.abs(v));
    if (radius < 26) continue;
    const spread = 1 + .55 * THREE.MathUtils.smoothstep(radius, 45, 55) * noise();
    const x = u * spread, z = v * spread;
    const width = .18 + noise() * 1.9;
    ripples.add(ink, x, -1.94, z, width, 1, .075 + .004 * radius);
    if (Math.abs(z + 9) < 3.4 && x < -27) ripples.add(ink, x - .5, -1.94, z + .24, 2.2, 1, .1);
  }
  const waves = ripples.build(street);
  waves.renderOrder = 2;
  waves.material.fog = waves.material.depthWrite = false;
  waves.material.polygonOffset = false;
  waves.material.onBeforeCompile = (shader) => {
    shader.uniforms.harbor = flight;
    shader.vertexShader = "uniform vec3 harbor;\n" + harborView + waterline + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vec2 center = instanceMatrix[3].xz;
      vec2 span = vec2(instanceMatrix[0].x, instanceMatrix[2].z);
      // Horizontal on the chart, parallel to the nearest quay at eye level.
      float shore = smoothstep(-9., 9., abs(center.x) - abs(center.y));
      float angle = -1.5707963 * mix(.5, shore, harbor.z);
      float drift = .3 * sin(harbor.x * 1.5 + dot(center, vec2(.37, .82)));
      vec2 crest = transformed.xz * span + vec2(drift, 0.);
      mat2 turn = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
      transformed.xz = (turn * crest) / span;
    `).replace("#include <project_vertex>", `
      #include <project_vertex>
      vec2 ndc = gl_Position.xy / gl_Position.w;
      float row = harborRow(mapPoint(ndc), directionAt(ndc), harbor.y);
      if (row < -144.) gl_Position.z = 2. * gl_Position.w;
    `);
  };

  const balloon = new THREE.Group();
  const envelope = new THREE.SphereGeometry(3.42, 16, 10).toNonIndexed();
  const normals = envelope.getAttribute("normal");
  const stripes = [];
  for (let i = 0; i < normals.count; i += 3) {
    const center = new THREE.Vector3();
    for (let j = 0; j < 3; j++) center.add(new THREE.Vector3().fromBufferAttribute(normals, i + j));
    const sector = Math.floor(Math.atan2(center.x, center.z) * 8 / Math.PI);
    const value = (sector % 2 !== 0) !== night ? 1 : 0;
    for (let j = 0; j < 9; j++) stripes.push(value);
  }
  envelope.setAttribute("color", new THREE.Float32BufferAttribute(stripes, 3));
  envelope.scale(1, 20 / 18, 1);
  balloon.add(new THREE.Mesh(envelope, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
  const gondola = batch(new THREE.BoxGeometry());
  gondola.add(ink, 0, -5.3, 0, 1.99, 1.42, 1.99, true);
  for (const sign of [-1, 1]) gondola.add(ink, sign * 1.45, -3.72, 0, .13, 3.4, .13, false, -sign * .48);
  gondola.build(balloon).material.vertexColors = false;
  scene.add(balloon);

  const { smootherstep, lerp } = THREE.MathUtils;
  return (time: number, progress: number) => {
    const descent = 1 - progress;
    const wrap = smootherstep(descent, .025, .42);
    const seaMix = smootherstep(descent, .17, .42);
    street.visible = seaMix > 0;
    flight.value.set(time, wrap, seaMix);
    ferry(time);

    // Stay west of the roofs as the map's projected position becomes a street view.
    const drift = smootherstep(descent, .08, .68);
    const wind = 23 * Math.sin(time * .19);
    const offset = (-326 + wind) / 15;
    const bob = Math.cos(time * .56);
    balloon.scale.setScalar(.5 + .5 * drift);
    balloon.position.set(
      lerp(offset, (-326 + wind) / 10, drift) - 9 * Math.sin(Math.PI * drift),
      lerp((102 - 8 * bob) / 9.1856, 13 - .8 * bob, drift),
      lerp(-offset, -27, drift),
    );
    if (street.visible) sky(time);
  };
}
