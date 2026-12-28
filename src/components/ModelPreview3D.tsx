import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import { STLExporter } from 'three/addons/exporters/STLExporter.js';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Film,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { downloadBlob, downloadTextFile } from '../utils/storage';

type MaterialFinish = 'original' | 'clay' | 'steel' | 'obsidian' | 'indigo' | 'wireframe';
type AnimPreset = 'none' | 'turntable' | 'float' | 'bounce' | 'pulse' | 'wobble';

const ANIM_PRESETS: Array<{ id: AnimPreset; label: string }> = [
  { id: 'none', label: 'Still' },
  { id: 'turntable', label: 'Spin' },
  { id: 'float', label: 'Float' },
  { id: 'bounce', label: 'Bounce' },
  { id: 'pulse', label: 'Pulse' },
  { id: 'wobble', label: 'Wobble' },
];

const SPEED_OPTIONS = [0.5, 1, 2] as const;

interface ModelPreview3DProps {
  filename: string;
  format: '3d-obj' | '3d-stl' | '3d-ply' | '3d-gltf' | '3d-glb';
  data: string;
  isBase64?: boolean;
  darkMode?: boolean;
}

interface MeshStats {
  vertices: number;
  triangles: number;
  width: number;
  height: number;
  depth: number;
}

const FINISH_OPTIONS: Array<{ id: MaterialFinish; label: string; swatch: string }> = [
  { id: 'clay', label: 'Clay', swatch: '#d6cfc4' },
  { id: 'steel', label: 'Steel', swatch: '#aeb6c2' },
  { id: 'indigo', label: 'Indigo', swatch: '#4a6bc4' },
  { id: 'obsidian', label: 'Obsidian', swatch: '#2b2e36' },
  { id: 'wireframe', label: 'Wire', swatch: 'transparent' },
];

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.replace(/^data:[^;]+;base64,/, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeFinishMaterial(finish: MaterialFinish): THREE.Material {
  if (finish === 'wireframe') {
    return new THREE.MeshBasicMaterial({
      color: 0x5b82e0,
      wireframe: true,
    });
  }
  if (finish === 'steel') {
    return new THREE.MeshStandardMaterial({
      color: 0xc2c9d4,
      metalness: 0.88,
      roughness: 0.24,
    });
  }
  if (finish === 'obsidian') {
    return new THREE.MeshStandardMaterial({
      color: 0x262933,
      metalness: 0.45,
      roughness: 0.34,
    });
  }
  if (finish === 'indigo') {
    return new THREE.MeshStandardMaterial({
      color: 0x3b5eb8,
      metalness: 0.35,
      roughness: 0.4,
    });
  }
  return new THREE.MeshStandardMaterial({
    color: 0xd9d3c9,
    metalness: 0.08,
    roughness: 0.68,
  });
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.5
    );
    grad.addColorStop(0, 'rgba(12, 16, 26, 0.42)');
    grad.addColorStop(0.55, 'rgba(12, 16, 26, 0.16)');
    grad.addColorStop(1, 'rgba(12, 16, 26, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function computeStats(root: THREE.Object3D): MeshStats {
  let vertices = 0;
  let triangles = 0;
  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      const geo = mesh.geometry;
      const pos = geo.getAttribute('position');
      if (pos) vertices += pos.count;
      if (geo.index) triangles += geo.index.count / 3;
      else if (pos) triangles += pos.count / 3;
    }
  });
  _box.setFromObject(root);
  _box.getSize(_size);
  return {
    vertices: Math.round(vertices),
    triangles: Math.round(triangles),
    width: Number(_size.x.toFixed(2)),
    height: Number(_size.y.toFixed(2)),
    depth: Number(_size.z.toFixed(2)),
  };
}

function baseName(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function ModelPreview3D({
  filename,
  format,
  data,
  isBase64 = false,
  darkMode = false,
}: ModelPreview3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const clipsRef = useRef<THREE.AnimationClip[]>([]);
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);
  const autoRotateRef = useRef(false);
  const finishRef = useRef<MaterialFinish>(
    format === '3d-gltf' || format === '3d-glb' ? 'original' : 'clay'
  );
  const originalMaterialsRef = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(
    new Map()
  );

  const [finish, setFinish] = useState<MaterialFinish>(finishRef.current);
  const [autoRotate, setAutoRotate] = useState(false);
  const [animPreset, setAnimPreset] = useState<AnimPreset>('none');
  const [isPlaying, setIsPlaying] = useState(true);
  const [animSpeed, setAnimSpeed] = useState<number>(1);
  const [clipNames, setClipNames] = useState<string[]>([]);
  const [activeClipIndex, setActiveClipIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [stats, setStats] = useState<MeshStats | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const animPresetRef = useRef<AnimPreset>(animPreset);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const animSpeedRef = useRef<number>(animSpeed);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
    requestRenderRef.current?.();
  }, [autoRotate]);

  useEffect(() => {
    animPresetRef.current = animPreset;
    if (animPreset === 'none' && modelRootRef.current) {
      modelRootRef.current.position.set(0, 0, 0);
      modelRootRef.current.rotation.set(0, 0, 0);
      modelRootRef.current.scale.set(1, 1, 1);
    }
    requestRenderRef.current?.();
  }, [animPreset]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    requestRenderRef.current?.();
  }, [isPlaying]);

  useEffect(() => {
    animSpeedRef.current = animSpeed;
    if (mixerRef.current) {
      mixerRef.current.timeScale = animSpeed;
    }
    requestRenderRef.current?.();
  }, [animSpeed]);

  useEffect(() => {
    const mixer = mixerRef.current;
    const clips = clipsRef.current;
    if (!mixer || clips.length === 0) return;
    const targetClip = clips[activeClipIndex];
    if (!targetClip) return;
    activeActionRef.current?.stop();
    const action = mixer.clipAction(targetClip);
    action.reset().play();
    activeActionRef.current = action;
    requestRenderRef.current?.();
  }, [activeClipIndex]);

  useEffect(() => {
    finishRef.current = finish;
    const root = modelRootRef.current;
    if (!root) return;
    const sharedMat = finish === 'original' ? null : makeFinishMaterial(finish);
    root.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (finish === 'original') {
          const orig = originalMaterialsRef.current.get(mesh);
          if (orig) mesh.material = orig;
        } else if (sharedMat) {
          mesh.material = sharedMat;
        }
      }
    });
    requestRenderRef.current?.();
  }, [finish]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(mount.clientWidth, 240);
    const height = Math.max(mount.clientHeight, 260);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    const bgHex = darkMode ? 0x0e1729 : 0xe4ecf8;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 9, 24);

    // Studio RoomEnvironment reflection map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 100);
    camera.position.set(3.2, 2.3, 3.6);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.8;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(0, 0.8, 0);
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 1.6;
    controlsRef.current = controls;

    // 3-point warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0xe4eeff, darkMode ? 0x1d3057 : 0xbfd1eb, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.0);
    keyLight.position.set(4.5, 6.5, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9ab8f5, 0.8);
    rimLight.position.set(-4, 3.5, -4);
    scene.add(rimLight);

    // Subtle studio floor grid & soft radial contact shadow
    const grid = new THREE.GridHelper(
      12,
      24,
      darkMode ? 0x2d4f8f : 0xa3bce0,
      darkMode ? 0x1c325e : 0xc4d5ec
    );
    grid.position.y = 0;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.65;
    scene.add(grid);

    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.004;
    scene.add(shadowPlane);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    modelRootRef.current = modelGroup;

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTimestamp = performance.now();
    let elapsedAnim = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const applyProceduralAnimation = (dt: number) => {
      const preset = animPresetRef.current;
      const playing = isPlayingRef.current;
      const speed = animSpeedRef.current;

      if (mixerRef.current && playing) {
        mixerRef.current.update(dt * speed);
      }

      if (!playing || preset === 'none') return;
      elapsedAnim += dt * speed;
      const t = elapsedAnim;

      if (preset === 'turntable') {
        modelGroup.position.set(0, 0, 0);
        modelGroup.rotation.set(0, t * 1.15, 0);
        modelGroup.scale.set(1, 1, 1);
      } else if (preset === 'float') {
        modelGroup.position.set(0, Math.sin(t * 2.2) * 0.18 + 0.18, 0);
        modelGroup.rotation.set(Math.sin(t * 1.1) * 0.05, t * 0.35, Math.cos(t * 0.9) * 0.04);
        modelGroup.scale.set(1, 1, 1);
      } else if (preset === 'bounce') {
        const s = Math.abs(Math.sin(t * 3.1));
        const squash = s < 0.12 ? 1 - (0.12 - s) * 1.4 : 1;
        const stretch = s < 0.12 ? 1 + (0.12 - s) * 0.7 : 1;
        modelGroup.position.set(0, s * 0.58, 0);
        modelGroup.rotation.set(0, 0, 0);
        modelGroup.scale.set(stretch, squash, stretch);
      } else if (preset === 'pulse') {
        const p = 1 + Math.sin(t * 3.2) * 0.09;
        modelGroup.position.set(0, 0, 0);
        modelGroup.rotation.set(0, 0, 0);
        modelGroup.scale.set(p, p, p);
      } else if (preset === 'wobble') {
        modelGroup.position.set(0, 0, 0);
        modelGroup.rotation.set(Math.sin(t * 2.8) * 0.12, Math.sin(t * 1.4) * 0.2, Math.cos(t * 2.6) * 0.14);
        modelGroup.scale.set(1, 1, 1);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
        lastTimestamp = now;
        renderDirty = false;
        applyProceduralAnimation(dt);
        controls.update();
        renderer.render(scene, camera);
        const hasActiveAnim =
          isPlayingRef.current && (animPresetRef.current !== 'none' || clipsRef.current.length > 0);
        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || hasActiveAnim || (controls.autoRotate && !isSoftwareGl))) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('change', requestRender);

    const fitAndSeatModel = (obj: THREE.Object3D) => {
      _box.setFromObject(obj);
      if (_box.isEmpty()) {
        throw new Error('This 3D file contains no renderable geometry.');
      }
      _box.getSize(_size);
      _box.getCenter(_center);

      const maxDim = Math.max(_size.x, _size.y, _size.z, 0.001);
      const scale = 2.15 / maxDim;
      obj.scale.setScalar(scale);

      _box.setFromObject(obj);
      _box.getCenter(_center);
      obj.position.x -= _center.x;
      obj.position.z -= _center.z;
      obj.position.y -= _box.min.y;

      originalMaterialsRef.current.clear();
      const applyMat = finishRef.current !== 'original' ? makeFinishMaterial(finishRef.current) : null;

      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (!mesh.geometry.getAttribute('normal')) {
            mesh.geometry.computeVertexNormals();
          }
          originalMaterialsRef.current.set(mesh, mesh.material);
          if (applyMat) {
            mesh.material = applyMat;
          }
          mesh.castShadow = !isSoftwareGl;
          mesh.receiveShadow = !isSoftwareGl;
        }
      });

      modelGroup.add(obj);
      const nextStats = computeStats(modelGroup);
      setStats(nextStats);
      controls.target.set(0, Math.max(nextStats.height * 0.45, 0.25), 0);
      camera.position.set(3.1, Math.max(nextStats.height * 0.95, 1.5), 3.4);
      controls.update();
      setIsLoading(false);
      requestRender();
    };

    // Parse 3D model from text or base64 data
    setIsLoading(true);
    setLoadError(null);

    try {
      if (format === '3d-obj') {
        const loader = new OBJLoader();
        const obj = loader.parse(data);
        fitAndSeatModel(obj);
      } else if (format === '3d-stl') {
        const loader = new STLLoader();
        const payload = isBase64 ? base64ToArrayBuffer(data) : data;
        const geo = loader.parse(payload);
        const mesh = new THREE.Mesh(geo, makeFinishMaterial(finishRef.current));
        fitAndSeatModel(mesh);
      } else if (format === '3d-ply') {
        const loader = new PLYLoader();
        const payload = isBase64 ? base64ToArrayBuffer(data) : data;
        const geo = loader.parse(payload);
        geo.computeVertexNormals();
        const mat = geo.hasAttribute('color')
          ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })
          : makeFinishMaterial(finishRef.current);
        const mesh = new THREE.Mesh(geo, mat);
        fitAndSeatModel(mesh);
      } else if (format === '3d-gltf' || format === '3d-glb') {
        const loader = new GLTFLoader();
        const payload: string | ArrayBuffer = isBase64
          ? base64ToArrayBuffer(data)
          : data;
        loader.parse(
          payload,
          '',
          (gltf) => {
            if (disposed) return;
            try {
              fitAndSeatModel(gltf.scene);
              if (gltf.animations && gltf.animations.length > 0) {
                const mixer = new THREE.AnimationMixer(gltf.scene);
                mixer.timeScale = animSpeedRef.current;
                mixerRef.current = mixer;
                clipsRef.current = gltf.animations;
                setClipNames(gltf.animations.map((c, i) => c.name || `Animation ${i + 1}`));
                setActiveClipIndex(0);
                const action = mixer.clipAction(gltf.animations[0]);
                action.play();
                activeActionRef.current = action;
                setIsPlaying(true);
                requestRender();
              } else {
                clipsRef.current = [];
                setClipNames([]);
              }
            } catch (err) {
              setLoadError(err instanceof Error ? err.message : 'Unable to display 3D model.');
              setIsLoading(false);
            }
          },
          () => {
            if (disposed) return;
            setLoadError('Could not parse this glTF/GLB 3D model.');
            setIsLoading(false);
          }
        );
      }
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to parse this 3D file format.'
      );
      setIsLoading(false);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !mount) return;
      const w = Math.max(mount.clientWidth, 100);
      const h = Math.max(mount.clientHeight, 100);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(mount);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      envTarget.dispose();
      shadowTex.dispose();
      modelGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      mixerRef.current?.stopAllAction();
      mixerRef.current = null;
      activeActionRef.current = null;
      clipsRef.current = [];
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
      requestRenderRef.current = null;
    };
  }, [data, format, isBase64, darkMode]);

  const handleResetView = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const h = stats?.height ?? 1.5;
    ctrl.target.set(0, Math.max(h * 0.45, 0.25), 0);
    cam.position.set(3.1, Math.max(h * 0.95, 1.5), 3.4);
    ctrl.update();
    requestRenderRef.current?.();
  };

  const handleExportObj = () => {
    const root = modelRootRef.current;
    if (!root) return;
    const exporter = new OBJExporter();
    const result = exporter.parse(root);
    downloadTextFile(`${baseName(filename)}.obj`, result, 'text/plain;charset=utf-8');
  };

  const handleExportStl = () => {
    const root = modelRootRef.current;
    if (!root) return;
    const exporter = new STLExporter();
    const result = exporter.parse(root, { binary: false });
    downloadTextFile(`${baseName(filename)}.stl`, String(result), 'model/stl;charset=utf-8');
  };

  const handleRecordWebm = () => {
    const renderer = rendererRef.current;
    if (!renderer || isRecording || typeof MediaRecorder === 'undefined') return;
    const canvas = renderer.domElement;
    if (!('captureStream' in canvas)) return;

    // Ensure motion is active when recording a clip
    if (animPreset === 'none' && clipNames.length === 0) {
      setAnimPreset('turntable');
      setIsPlaying(true);
    } else if (!isPlaying) {
      setIsPlaying(true);
    }

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        downloadBlob(`${baseName(filename)}-animation.webm`, blob);
        setIsRecording(false);
      };
      setIsRecording(true);
      recorder.start();
      window.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      }, 4000);
    } catch {
      setIsRecording(false);
    }
  };

  return (
    <div className="relative w-full h-full min-h-[340px] bg-[#E4ECF8] dark:bg-[#0E1729] overflow-hidden select-none">
      {/* Dedicated WebGL mount container */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-left quiet mesh specs */}
      {stats && !loadError && (
        <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1.5 rounded-lg bg-[#FFFFFF]/90 dark:bg-[#13203A]/90 border border-[#BCCFE9] dark:border-[#2B477D] text-[11px] font-mono tabular-nums text-[#2F4670] dark:text-[#9EB9E6]">
          {stats.vertices.toLocaleString()} verts · {stats.triangles.toLocaleString()} tris
        </div>
      )}

      {/* Loading / error states */}
      {isLoading && !loadError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#E4ECF8]/80 dark:bg-[#0E1729]/80 text-[13px] text-[#3B527D] dark:text-[#89A9DC]">
          Loading 3D preview…
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#E4ECF8] dark:bg-[#0E1729]">
          <p className="text-[14px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] mb-1">
            Unable to preview this 3D model
          </p>
          <p className="text-[12.5px] text-[#4D658F] dark:text-[#7F9FD4] max-w-xs">
            {loadError}
          </p>
        </div>
      )}

      {/* Collapsible bottom control dock (zero backdrop-filter over WebGL) */}
      {!loadError && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[calc(100%-24px)] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1 mb-1 rounded-md bg-[#FFFFFF] dark:bg-[#162645] border border-[#B7CBE7] dark:border-[#2D4980] text-[11px] font-medium text-[#3B527D] dark:text-[#8FAEE0] hover:text-[#0F1B33] dark:hover:text-[#E9F1FF] transition-colors"
          >
            {dockOpen ? (
              <>
                <ChevronDown className="w-3 h-3" />
                <span>Hide controls</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3 h-3" />
                <span>Controls</span>
              </>
            )}
          </button>

          {dockOpen && (
            <div className="flex flex-col items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#162645] border border-[#B7CBE7] dark:border-[#2D4980] shadow-lg">
              {/* Row 1: Material finishes + Camera + Export */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <div className="flex items-center gap-1 pr-2 border-r border-[#CEDCF0] dark:border-[#2B477D]">
                  {FINISH_OPTIONS.map((opt) => {
                    const selected = finish === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFinish(opt.id)}
                        title={opt.label}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                          selected
                            ? 'bg-[#DCE9FF] dark:bg-[#1A3670] text-[#1D4ED8] dark:text-[#93C5FD]'
                            : 'text-[#3B527D] dark:text-[#8FAEE0] hover:bg-[#E5EDF8] dark:hover:bg-[#233966]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-2.5 h-2.5 rounded-full border ${
                            opt.id === 'wireframe'
                              ? 'border-[#3B82F6] bg-transparent'
                              : 'border-black/15 dark:border-white/20'
                          }`}
                          style={
                            opt.id === 'wireframe' ? undefined : { backgroundColor: opt.swatch }
                          }
                        />
                        <span className="hidden sm:inline">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setAutoRotate((prev) => !prev)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                    autoRotate
                      ? 'bg-[#DCE9FF] dark:bg-[#1A3670] text-[#1D4ED8] dark:text-[#93C5FD]'
                      : 'text-[#3B527D] dark:text-[#8FAEE0] hover:bg-[#E5EDF8] dark:hover:bg-[#233966]'
                  }`}
                  title="Orbit camera"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Orbit</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetView}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium text-[#3B527D] dark:text-[#8FAEE0] hover:bg-[#E5EDF8] dark:hover:bg-[#233966] transition-colors whitespace-nowrap"
                  title="Reset camera view"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <div className="flex items-center gap-1 pl-2 border-l border-[#CEDCF0] dark:border-[#2B477D]">
                  <button
                    type="button"
                    onClick={handleExportObj}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-mono font-medium text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E5EDF8] dark:hover:bg-[#233966] transition-colors whitespace-nowrap"
                    title="Export as Wavefront OBJ"
                  >
                    <Download className="w-3 h-3" />
                    <span>.obj</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportStl}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-mono font-medium text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E5EDF8] dark:hover:bg-[#233966] transition-colors whitespace-nowrap"
                    title="Export as STL 3D print format"
                  >
                    <Download className="w-3 h-3" />
                    <span>.stl</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Animation studio controls */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1.5 border-t border-[#CEDCF0] dark:border-[#2B477D] w-full">
                <button
                  type="button"
                  onClick={() => {
                    if (animPreset === 'none' && clipNames.length === 0) {
                      setAnimPreset('float');
                      setIsPlaying(true);
                    } else {
                      setIsPlaying((prev) => !prev);
                    }
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                    isPlaying && (animPreset !== 'none' || clipNames.length > 0)
                      ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                      : 'text-[#3B527D] dark:text-[#8FAEE0] hover:bg-[#E5EDF8] dark:hover:bg-[#233966]'
                  }`}
                  title={isPlaying ? 'Pause animation' : 'Play animation'}
                >
                  {isPlaying && (animPreset !== 'none' || clipNames.length > 0) ? (
                    <Pause className="w-3 h-3" />
                  ) : (
                    <Play className="w-3 h-3" />
                  )}
                  <span>{isPlaying && (animPreset !== 'none' || clipNames.length > 0) ? 'Pause' : 'Play'}</span>
                </button>

                {clipNames.length > 0 && (
                  <select
                    value={activeClipIndex}
                    onChange={(e) => setActiveClipIndex(Number(e.target.value))}
                    aria-label="Animation clip"
                    className="bg-[#E5EDF8] dark:bg-[#233966] text-[#0F1B33] dark:text-[#E1EBFF] text-[11.5px] rounded-md px-1.5 py-1 outline-none"
                  >
                    {clipNames.map((name, idx) => (
                      <option key={`${name}_${idx}`} value={idx}>
                        {name}
                      </option>
                    ))}
                  </select>
                )}

                <div className="flex items-center gap-0.5">
                  {ANIM_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAnimPreset(preset.id)}
                      className={`px-1.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                        animPreset === preset.id
                          ? 'bg-[#DCE9FF] dark:bg-[#1A3670] text-[#1D4ED8] dark:text-[#93C5FD]'
                          : 'text-[#4D658F] dark:text-[#8FAEE0] hover:bg-[#E5EDF8] dark:hover:bg-[#233966]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-0.5 pl-1.5 border-l border-[#CEDCF0] dark:border-[#2B477D]">
                  {SPEED_OPTIONS.map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setAnimSpeed(spd)}
                      className={`px-1.5 py-1 rounded text-[10.5px] font-mono tabular-nums transition-colors ${
                        animSpeed === spd
                          ? 'bg-[#DCE9FF] dark:bg-[#1A3670] text-[#1D4ED8] dark:text-[#93C5FD]'
                          : 'text-[#4D658F] dark:text-[#8FAEE0] hover:bg-[#E5EDF8] dark:hover:bg-[#233966]'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleRecordWebm}
                  disabled={isRecording}
                  title="Record 4-second looping WebM animation clip"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[#0F1B33] dark:text-[#E1EBFF] hover:bg-[#E5EDF8] dark:hover:bg-[#233966] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <Film className="w-3 h-3" />
                  <span>{isRecording ? 'Recording…' : '.webm'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
