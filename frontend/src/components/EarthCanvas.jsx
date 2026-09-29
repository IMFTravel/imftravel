import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Photographic Earth on WebGL. Textures in /public/textures are NASA imagery
// (Blue Marble day, Black Marble city lights, clouds, water mask) taken from
// the three-globe npm package; NASA imagery is public domain.
const TEX = '/textures/';
const TILT = 0.32;               // radians — north tipped towards the viewer
const START_LON = -40;           // Atlantic in view: Americas left, Europe/Africa right
const FOV = 35;
// Globe label font: Commissioner 200 (chosen by the owner, 22.09).
const LABEL_FONT = "Commissioner";
const LABEL_CSS = `200 100px "${LABEL_FONT}", "Segoe UI", system-ui, sans-serif`;

// Globe radius on screen in px — shared by the camera setup and the click hit-test.
const radiusFor = (w, h) => Math.min(w, h) * (w < 600 ? 0.44 : 0.36);

// Where the sun is directly overhead right now: [lon, lat] in degrees.
// NOAA's short formula — within ~1° of the real terminator.
export function subsolarPoint(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const day = (date.getTime() - start) / 864e5;
  const decl = -23.44 * Math.cos((2 * Math.PI / 365) * (day + 10));
  const b = (2 * Math.PI * (day - 81)) / 364;
  const eotMin = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const utcH = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  let lon = -15 * (utcH - 12 + eotMin / 60);
  lon = ((lon + 540) % 360) - 180;
  return [lon, decl];
}

// lon/lat → point on three's SphereGeometry with an equirectangular texture.
function lonLatToVec([lon, lat]) {
  const l = THREE.MathUtils.degToRad(lon), p = THREE.MathUtils.degToRad(lat);
  return new THREE.Vector3(Math.cos(p) * Math.cos(l), Math.sin(p), -Math.cos(p) * Math.sin(l));
}

const vertexShader = /* glsl */`
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const earthFragment = /* glsl */`
  uniform sampler2D dayMap, nightMap, waterMap, cloudMap;
  uniform vec3 sunDir;
  uniform float cloudShift;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec3 n = normalize(vNormal);
    float sun = dot(n, sunDir);
    float day = smoothstep(-0.12, 0.22, sun);            // soft, stripe-free twilight
    vec3 lit = texture2D(dayMap, vUv).rgb * (0.08 + 1.15 * max(sun, 0.0));
    float cloud = texture2D(cloudMap, vUv + vec2(cloudShift, 0.0)).r;
    lit *= 1.0 - 0.35 * cloud;                           // cloud shadows
    // Black Marble also shows moonlit deserts faintly — keep only the bright city lights.
    float glowLum = dot(texture2D(nightMap, vUv).rgb, vec3(0.3, 0.59, 0.11));
    vec3 lights = vec3(1.0, 0.78, 0.45) * pow(glowLum, 2.2) * 3.2;
    vec3 nightCol = texture2D(dayMap, vUv).rgb * vec3(0.02, 0.03, 0.06) + lights * (1.0 - cloud * 0.7);
    vec3 col = mix(nightCol, lit, day);
    float water = texture2D(waterMap, vUv).r;            // sun glint on the sea
    vec3 h = normalize(sunDir + vView);
    col += water * pow(max(dot(n, h), 0.0), 60.0) * 0.55 * day * vec3(1.0, 0.97, 0.9);
    float rim = pow(1.0 - max(dot(n, vView), 0.0), 3.0); // thin blue air at the rim
    col += vec3(0.30, 0.55, 1.0) * rim * (0.15 + 0.85 * day);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

const cloudFragment = /* glsl */`
  uniform sampler2D cloudMap;
  uniform vec3 sunDir;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec3 n = normalize(vNormal);
    float light = 0.04 + 0.96 * smoothstep(-0.15, 0.3, dot(n, sunDir));
    float edge = smoothstep(0.0, 0.25, dot(n, vView));   // clean limb
    gl_FragColor = vec4(vec3(light), texture2D(cloudMap, vUv).r * 0.92 * edge);
    #include <colorspace_fragment>
  }`;

const atmosphereFragment = /* glsl */`
  uniform vec3 sunDir;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec3 n = normalize(vNormal);
    // Back faces of a shell slightly larger than the Earth: dot(n, view) runs from
    // 0 at the shell's outer edge to about -0.33 at the Earth's limb (shell 1.06).
    float k = smoothstep(0.0, 0.33, -dot(n, vView));
    float glow = pow(k, 2.2);
    float day = 0.25 + 0.75 * smoothstep(-0.35, 0.35, dot(n, sunDir));
    gl_FragColor = vec4(vec3(0.38, 0.64, 1.0) * glow * day * 0.85, 1.0);
  }`;

const skyVertex = /* glsl */`
  varying vec2 vUv;
  varying vec3 vDir;
  void main() {
    vUv = uv;
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const skyFragment = /* glsl */`
  uniform sampler2D map;
  varying vec2 vUv;
  varying vec3 vDir;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
  void main() {
    vec3 d = normalize(vDir);
    vec3 stars = texture2D(map, vUv).rgb * 0.6;
    float band = exp(-pow(dot(d, normalize(vec3(0.35, 1.0, 0.2))) / 0.24, 2.0));  // tilted Milky Way
    float cloud = fbm(d * 3.2);
    float wisp = fbm(d * 8.0 + 4.0);
    float neb = band * smoothstep(0.5, 0.95, cloud * 0.6 + wisp * 0.55);
    vec3 col = stars + neb * mix(vec3(0.03, 0.09, 0.32), vec3(0.32, 0.5, 1.0), wisp) * 0.42
             + band * vec3(0.012, 0.025, 0.07);                                         // faint glow of the band
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

export default function EarthCanvas({ label, onStart, route = [] }) {
  const mountRef = useRef(null);
  const labelRef = useRef(null);
  const ringRef = useRef(null);
  const liveRef = useRef(!!onStart); // spinning only while the globe is the start screen
  liveRef.current = !!onStart;
  const textRef = useRef(label);
  textRef.current = label;
  const drawRoute = useRef(null);    // set once the scene exists; called when the route changes

  // The places picked in the search: a pin on each, an arc between them.
  useEffect(() => { drawRoute.current?.(route); }, [route]);

  useEffect(() => {
    const mount = mountRef.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    const loader = new THREE.TextureLoader();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let dirty = true;
    const tex = (name, srgb = false) => {
      const t = loader.load(TEX + name, () => { dirty = true; });
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      return t;
    };

    // Space backdrop — a big sphere seen from inside: the star photo plus a soft
    // blue Milky Way band drawn with noise, like a long-exposure sky.
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(50, 64, 32),
      new THREE.ShaderMaterial({
        uniforms: { map: { value: tex("night-sky.jpg", true) } },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    scene.add(sky);

    // Crisp stars on top of the (soft) Milky Way photo: small ones plus a few bright sparkles.
    const starGeo = new THREE.BufferGeometry();
    const N = 2600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(40);
      pos.set([v.x, v.y, v.z], i * 3);
      const b = Math.random() ** 3 * 0.8 + 0.2, tint = Math.random();
      col.set([b * (0.85 + 0.15 * tint), b * 0.92, b * (1.1 - 0.2 * tint)], i * 3);
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
      size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false,
    }));
    sky.add(stars);

    // A handful of bright four-point sparkles, drawn once into a small sprite.
    const spark = document.createElement("canvas");
    spark.width = spark.height = 64;
    const sc = spark.getContext("2d");
    const g = sc.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.15, "rgba(200,225,255,0.55)");
    g.addColorStop(1, "rgba(120,170,255,0)");
    sc.fillStyle = g;
    sc.fillRect(0, 0, 64, 64);
    sc.fillStyle = "rgba(220,235,255,0.8)";
    sc.fillRect(31, 2, 2, 60);
    sc.fillRect(2, 31, 60, 2);
    const sparkGeo = new THREE.BufferGeometry();
    const M = 70, sp = new Float32Array(M * 3);
    for (let i = 0; i < M; i++) sp.set(new THREE.Vector3().randomDirection().multiplyScalar(39).toArray(), i * 3);
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    sky.add(new THREE.Points(sparkGeo, new THREE.PointsMaterial({
      size: 13, sizeAttenuation: false, map: new THREE.CanvasTexture(spark),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    })));

    const sunDir = { value: new THREE.Vector3(1, 0, 0) };
    const cloudShift = { value: 0 };
    const cloudMap = tex('clouds.jpg');
    cloudMap.wrapS = THREE.RepeatWrapping;

    const tilt = new THREE.Group();
    tilt.rotation.x = TILT;
    scene.add(tilt);
    const spin = new THREE.Group();
    tilt.add(spin);

    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(1, 128, 96),
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader: earthFragment,
        uniforms: {
          dayMap: { value: tex('earth-day.jpg', true) },
          nightMap: { value: tex('earth-night.jpg', true) },
          waterMap: { value: tex('earth-water.png') },
          cloudMap: { value: cloudMap },
          sunDir, cloudShift,
        },
      }),
    );
    spin.add(earth);

    // Clouds drift on their own shell; the ground shadow uses the same offset.
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(1.012, 128, 96),
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader: cloudFragment,
        uniforms: { cloudMap: { value: cloudMap }, sunDir },
        transparent: true,
        depthWrite: false,
      }),
    );
    spin.add(clouds);

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.06, 96, 64),
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader: atmosphereFragment,
        uniforms: { sunDir },
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    tilt.add(atmosphere);

    let sun = subsolarPoint();
    const sunTimer = setInterval(() => { sun = subsolarPoint(); dirty = true; }, 60000);
    const measure = document.createElement('canvas').getContext('2d');
    let lon = START_LON;
    let turnTo = null;                 // longitude the globe is turning towards, once a place is picked
    let w = 0, h = 0;

    // Pins and flight arcs ride on the globe, so they stay on their cities as it turns.
    const marks = new THREE.Group();
    spin.add(marks);
    const PIN = 0xffd08a;
    const clear = (g) => { while (g.children.length) { const c = g.children.pop(); c.geometry?.dispose(); c.material?.dispose(); } };

    drawRoute.current = (places) => {
      clear(marks);
      const pts = (places || []).filter((p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lon));
      for (const p of pts) {
        const at = lonLatToVec([p.lon, p.lat]);
        const pin = new THREE.Mesh(
          new THREE.SphereGeometry(0.014, 16, 12),
          new THREE.MeshBasicMaterial({ color: PIN }),
        );
        pin.position.copy(at).multiplyScalar(1.004);
        marks.add(pin);
        const halo = new THREE.Mesh(
          new THREE.RingGeometry(0.022, 0.05, 32),
          new THREE.MeshBasicMaterial({ color: PIN, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }),
        );
        halo.position.copy(at).multiplyScalar(1.006);
        halo.lookAt(0, 0, 0);
        marks.add(halo);
      }
      // Great-circle arc, lifted off the surface so it reads as a flight path.
      for (let i = 1; i < pts.length; i++) {
        const a = lonLatToVec([pts[i - 1].lon, pts[i - 1].lat]);
        const b = lonLatToVec([pts[i].lon, pts[i].lat]);
        const arc = [];
        for (let s = 0; s <= 64; s++) {
          const t = s / 64;
          arc.push(new THREE.Vector3().copy(a).lerp(b, t).normalize()
            .multiplyScalar(1.01 + 0.16 * Math.sin(Math.PI * t) * a.angleTo(b) / Math.PI));
        }
        marks.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(arc),
          new THREE.LineBasicMaterial({ color: PIN, transparent: true, opacity: 0.85, depthWrite: false }),
        ));
      }
      // Turn the globe so the picked places face the visitor.
      if (pts.length) {
        const mid = pts.reduce((v, p) => v.add(lonLatToVec([p.lon, p.lat])), new THREE.Vector3()).normalize();
        turnTo = THREE.MathUtils.radToDeg(Math.atan2(-mid.z, mid.x));
      } else turnTo = null;
      dirty = true;
    };
    drawRoute.current(route);

    // The label spans 60% of the globe's diameter, whatever the word and language.
    function fitLabel() {
      const el = labelRef.current, text = textRef.current;
      if (!el || !text || !w) return;
      measure.font = LABEL_CSS;
      el.style.fontSize = `${(100 * radiusFor(w, h) * 2 * 0.6) / measure.measureText(text).width}px`;
    }

    function layout() {
      w = mount.clientWidth; h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      // Put the camera where the globe's on-screen radius equals radiusFor(w, h).
      const t = (radiusFor(w, h) / (h / 2)) * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      camera.position.set(0, 0, 1 / Math.sin(Math.atan(t)));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      fitLabel();
      dirty = true;
    }
    const ro = new ResizeObserver(layout);
    ro.observe(mount);
    layout();
    document.fonts.load(LABEL_CSS).then(fitLabel); // re-measure once the web font has arrived

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const q = new THREE.Quaternion();
    let raf, last = 0, lastLabel = textRef.current;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (textRef.current !== lastLabel) { lastLabel = textRef.current; fitLabel(); }
      const moving = liveRef.current && !reduceMotion;
      const turning = turnTo !== null && Math.abs(((turnTo - lon + 540) % 360) - 180) > 0.05;
      if (!moving && !turning && !dirty) return;
      if (now - last < 1000 / 40) return;            // 40 fps is plenty for a slow spin
      const dt = Math.min(now - last, 100) / 1000;
      last = now;
      dirty = false;
      if (turning) {
        // Shortest way round to the picked places, easing out as it arrives.
        lon += (((turnTo - lon + 540) % 360) - 180) * Math.min(1, 2.5 * dt);
      } else if (moving) {
        lon += 1.6 * dt;                               // degrees per second
        cloudShift.value = (cloudShift.value + 0.0008 * dt) % 1;
        sky.rotation.y += 0.004 * dt;
      }
      // Face `lon` towards the camera: rotation.y = -(lon + 90°), see lonLatToVec
      spin.rotation.y = THREE.MathUtils.degToRad(-(lon + 90));
      clouds.rotation.y = -cloudShift.value * Math.PI * 2;
      spin.updateMatrixWorld(true);
      earth.getWorldQuaternion(q);
      sunDir.value.copy(lonLatToVec(sun)).applyQuaternion(q).normalize();
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(sunTimer);
      ro.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        const m = o.material;
        if (!m) return;
        Object.values(m.uniforms || {}).forEach((u) => u.value?.isTexture && u.value.dispose());
        m.map?.dispose();
        m.dispose();
      });
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  // Any point on the globe starts the search; the space around it does not.
  function hitGlobe(e) {
    const r = mountRef.current.getBoundingClientRect();
    return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) <= radiusFor(r.width, r.height);
  }

  return (
    <>
      <div
        ref={mountRef}
        onClick={(e) => onStart && hitGlobe(e) && onStart()}
        onMouseMove={(e) => { e.currentTarget.style.cursor = onStart && hitGlobe(e) ? 'pointer' : 'default'; }}
        style={{ position: 'absolute', inset: 0, background: '#02040c' }}
      />
      {label && (
        <div
          ref={labelRef}
          aria-hidden="true"
          style={{
            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
            pointerEvents: "none", color: "rgba(255,255,255,0.96)", fontWeight: 200, lineHeight: 1,
            fontFamily: `"${LABEL_FONT}", "Segoe UI", system-ui, sans-serif`,
            textShadow: '0 4px 30px rgba(0,20,60,0.7), 0 1px 3px rgba(0,0,0,0.55)',
          }}
        >
          {label}
        </div>
      )}
      <div
        ref={ringRef}
        style={{
          position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, opacity: 0,
          pointerEvents: 'none', borderRadius: '50%', transform: 'translate(-50%,-50%)',
          boxShadow: '0 0 0 3px rgba(160,210,255,0.9)',
        }}
      />
      {onStart && (
        <button
          onClick={onStart}
          onFocus={() => {
            const r = mountRef.current.getBoundingClientRect();
            const d = radiusFor(r.width, r.height) * 2 + 12;
            Object.assign(ringRef.current.style, { width: `${d}px`, height: `${d}px`, opacity: 1 });
          }}
          onBlur={() => { ringRef.current.style.opacity = 0; }}
          aria-label={label}
          style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none' }}
        />
      )}
    </>
  );
}
