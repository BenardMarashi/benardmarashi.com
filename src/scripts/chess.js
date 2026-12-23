// /chess: the mate-in-one position in 3D. White plays 1. Ra8#.
// The board and pieces come from public/models/chess.glb (built in Blender,
// see the chess-scene folder); the only animation is the mating rook move.
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, Box3, Vector3,
  DirectionalLight, ACESFilmicToneMapping, PCFShadowMap, AnimationMixer,
  LoopOnce, Timer, Color, SRGBColorSpace,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const canvas = document.getElementById('board');
const root = document.documentElement;
const replay = document.querySelector('[data-replay]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function fail() {
  root.classList.add('no-webgl');
}

let renderer;
try {
  renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch {
  fail();
}

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new PerspectiveCamera(32, 1, 0.01, 20);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 0.45;
  controls.maxDistance = 2.4;
  controls.maxPolarAngle = Math.PI * 0.46; // never under the table

  // Warm key from White's left, as in the gallery; it casts the piece shadows.
  const key = new DirectionalLight(new Color('#ffe9d2'), 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.01;
  scene.add(key, key.target);

  const timer = new Timer();
  let mixer = null;
  let action = null;

  function frame(size) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    camera.aspect = w / h;
    // Fit the board's width on narrow screens.
    const fitV = size / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const fitH = fitV / Math.min(1, camera.aspect);
    const dist = Math.max(fitV, fitH) * 1.05;
    camera.updateProjectionMatrix();
    return dist;
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Wide screens: the caption owns the left, so the board moves right of centre.
    if (w > 900 && w / h > 1.2) camera.setViewOffset(w, h, -w * 0.13, 0, w, h);
    // Tall screens: the caption sits at the bottom, so lift the board above it.
    else if (h > w) camera.setViewOffset(w, h, 0, h * 0.17, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .load(
      '/models/chess.glb',
      (gltf) => {
        const model = gltf.scene;
        model.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = !o.name.startsWith('Board');
            o.receiveShadow = true;
          }
        });
        scene.add(model);

        const box = new Box3().setFromObject(model);
        const center = box.getCenter(new Vector3());
        const size = box.getSize(new Vector3());
        const span = Math.max(size.x, size.z);

        resize();
        const dist = frame(span);
        // From White's side (+Z), raised so the whole a-file reads.
        camera.position.set(center.x, center.y + dist * 0.78, center.z + dist * 0.72);
        controls.target.copy(center).add(new Vector3(0, 0, -span * 0.03));
        controls.update();

        key.position.set(center.x - span * 0.9, center.y + span * 1.4, center.z + span * 0.6);
        key.target.position.copy(center);
        const sc = key.shadow.camera;
        sc.left = sc.bottom = -span * 0.7;
        sc.right = sc.top = span * 0.7;
        sc.near = 0.1;
        sc.far = span * 4;
        sc.updateProjectionMatrix();

        const clip = gltf.animations[0];
        if (clip) {
          mixer = new AnimationMixer(model);
          action = mixer.clipAction(clip);
          action.setLoop(LoopOnce, 1);
          action.clampWhenFinished = true;
          if (reduced) {
            // No motion: show the final position, mate already on the board.
            action.play();
            mixer.setTime(clip.duration);
          } else {
            setTimeout(() => action.reset().play(), 900);
          }
          mixer.addEventListener('finished', () => root.classList.add('mated'));
          if (reduced) root.classList.add('mated');
        }

        root.classList.add('ready');
      },
      undefined,
      fail,
    );

  replay?.addEventListener('click', () => {
    if (!action) return;
    root.classList.remove('mated');
    action.reset().play();
  });

  addEventListener('resize', resize);

  renderer.setAnimationLoop(() => {
    timer.update();
    const dt = timer.getDelta();
    if (mixer) mixer.update(dt);
    controls.update();
    renderer.render(scene, camera);
  });
}
