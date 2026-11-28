import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HOTSPOTS, HotspotItem, SpreadIndex } from '../data/scienceBookData';
import { BookTextureSet, createBookTextures } from './pageTextures';
import {
  buildScientificModel,
  BuiltScientificModel,
  preloadOrganCutoutTextures,
} from './scientificModels';

const PAGE_W = 2.55;
const PAGE_H = 3.40;
const COVER_PAD = 0.09;
const COVER_THICK = 0.055;
const _deltaVec = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);

export interface SceneCallbacks {
  onHotspotSelect: (hotspot: HotspotItem) => void;
  onHotspotHover: (hotspot: HotspotItem | null) => void;
  onPartSelect: (partId: string | null) => void;
  onReady: () => void;
}

export class BookSceneEngine {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private textures: BookTextureSet | null = null;
  private bookRoot = new THREE.Group();
  private pivotCover = new THREE.Group(); // Sheet 0: Cover (top when closed) / Page 2 (top when open)
  private pivotSheet1 = new THREE.Group(); // Sheet 1: Page 3 (top when spread 1) / Page 4 (top when spread 2)
  private sheet1FrontMesh: THREE.Mesh | null = null;
  private sheet1BackMesh: THREE.Mesh | null = null;
  private sheet1BasePositions: Float32Array | null = null;
  private leftStackMesh: THREE.Mesh | null = null;
  private rightStackMesh: THREE.Mesh | null = null;

  private hotspotMeshes: Array<{
    mesh: THREE.Mesh;
    hotspot: HotspotItem;
    borderMat: THREE.MeshBasicMaterial;
  }> = [];

  private currentSpread: SpreadIndex = 0;
  private coverAngle = Math.PI; // PI = closed on left, 0 = open on right
  private targetCoverAngle = Math.PI;
  private sheet1Angle = Math.PI; // PI = on left (page 3), 0 = on right (page 4)
  private targetSheet1Angle = Math.PI;

  private activeHotspot: HotspotItem | null = null;
  private hoveredHotspot: HotspotItem | null = null;
  private activeModel: BuiltScientificModel | null = null;
  private modelAnchor = new THREE.Group();
  private modelScale = 0;
  private dissectFactor = 0;
  private selectedPartId: string | null = null;

  // Holographic projection beam from page hotspot to 3D model
  private beamGroup = new THREE.Group();
  private beamCone: THREE.Mesh | null = null;
  private beamConeMat: THREE.MeshBasicMaterial | null = null;
  private beamOriginWorld = new THREE.Vector3();
  private beamTargetWorld = new THREE.Vector3(0, 2.32, -0.1);
  private beamProgress = 0;
  private beamParticles: THREE.Points | null = null;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();
  private lastHoverRaycast = 0;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = this.detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d131c);
    this.scene.fog = new THREE.FogExp2(0x0d131c, 0.036);

    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.1, 60);
    this.camera.position.set(0, 4.9, 5.2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 12.0;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.minPolarAngle = 0.08;
    this.controls.target.set(0, 0.55, 0);
    this.controls.update();

    this.setupEnvironmentAndLighting();
    this.setupProjectionBeam();
    this.scene.add(this.modelAnchor);
    this.modelAnchor.position.copy(this.beamTargetWorld);

    this.initBookAsync();
    this.bindEvents();
    this.startLoop();
  }

  private detectSoftwareWebGL(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  private setupEnvironmentAndLighting() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Cool sky / warm desk bounce fill
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x292524, 0.72);
    this.scene.add(hemi);

    // Warm studio key light
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.9);
    keyLight.position.set(4.5, 8.5, 4.2);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.left = -5.5;
    keyLight.shadow.camera.right = 5.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    // Cool rim light to sculpt 3D models & book edges
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.95);
    rimLight.position.set(-5.0, 5.2, -4.8);
    this.scene.add(rimLight);

    // Soft overhead specimen key + warm lower tissue fill light
    const modelLight = new THREE.PointLight(0xffffff, 1.35, 11, 1.4);
    modelLight.position.set(0.6, 4.6, 2.0);
    this.scene.add(modelLight);

    const specimenFill = new THREE.PointLight(0xffe4e6, 0.75, 8, 1.5);
    specimenFill.position.set(-1.4, 1.9, 2.1);
    this.scene.add(specimenFill);
  }

  private async initBookAsync() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const [textures] = await Promise.all([
      createBookTextures(maxAniso),
      preloadOrganCutoutTextures().catch(() => undefined),
    ]);
    this.textures = textures;
    if (this.disposed) return;

    // Desk Surface
    const deskGeo = new THREE.CircleGeometry(18, 64);
    const deskMat = new THREE.MeshStandardMaterial({
      map: this.textures.deskSurface,
      roughness: 0.78,
      metalness: 0.12,
    });
    const desk = new THREE.Mesh(deskGeo, deskMat);
    desk.rotation.x = -Math.PI / 2;
    desk.position.y = -0.01;
    desk.receiveShadow = true;
    this.scene.add(desk);

    // Subtle soft contact shadow pad directly beneath book
    const contactCanvas = document.createElement('canvas');
    contactCanvas.width = 256;
    contactCanvas.height = 256;
    const cctx = contactCanvas.getContext('2d')!;
    const rg = cctx.createRadialGradient(128, 128, 25, 128, 128, 126);
    rg.addColorStop(0, 'rgba(0,0,0,0.65)');
    rg.addColorStop(0.7, 'rgba(0,0,0,0.22)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    cctx.fillStyle = rg;
    cctx.fillRect(0, 0, 256, 256);
    const contactTex = new THREE.CanvasTexture(contactCanvas);
    const contactMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(PAGE_W * 2.45, PAGE_H * 1.32),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.85 }),
    );
    contactMesh.rotation.x = -Math.PI / 2;
    contactMesh.position.y = 0.002;
    this.bookRoot.add(contactMesh);

    this.buildBookStructure();
    this.scene.add(this.bookRoot);
    // Start centered for closed book (closed book spans [-PAGE_W, 0], so shift +PAGE_W/2)
    this.bookRoot.position.x = PAGE_W * 0.5;

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.callbacks.onReady();
  }

  private buildBookStructure() {
    if (!this.textures) return;

    const boardMat = new THREE.MeshStandardMaterial({
      color: 0x0b2a31,
      roughness: 0.65,
      metalness: 0.08,
    });
    const spineMat = new THREE.MeshStandardMaterial({
      map: this.textures.spine,
      roughness: 0.55,
      metalness: 0.12,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      map: this.textures.paperEdges,
      roughness: 0.86,
      metalness: 0.02,
    });

    // 1. Back Hardcover resting on the LEFT [-PAGE_W - COVER_PAD, 0]
    const backBoardW = PAGE_W + COVER_PAD;
    const backBoardH = PAGE_H + COVER_PAD * 2;
    const backBoard = new THREE.Mesh(
      new THREE.BoxGeometry(backBoardW, COVER_THICK, backBoardH),
      [
        boardMat,
        boardMat,
        new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.8 }),
        new THREE.MeshStandardMaterial({ map: this.textures.backCover, roughness: 0.6 }),
        boardMat,
        boardMat,
      ],
    );
    backBoard.position.set(-backBoardW / 2, COVER_THICK / 2, 0);
    backBoard.castShadow = true;
    backBoard.receiveShadow = true;
    this.bookRoot.add(backBoard);

    // 2. Curved Hardcover Spine at x = 0
    const spineGeo = new THREE.CylinderGeometry(0.11, 0.11, backBoardH, 20, 1, false, -Math.PI / 2, Math.PI);
    const spineMesh = new THREE.Mesh(spineGeo, spineMat);
    spineMesh.rotation.x = Math.PI / 2;
    spineMesh.rotation.z = Math.PI / 2;
    spineMesh.position.set(0, 0.08, 0);
    spineMesh.castShadow = true;
    this.bookRoot.add(spineMesh);

    // 3. Left Paper Stack Block + Page 5 on top
    const stackH = 0.095;
    this.leftStackMesh = new THREE.Mesh(
      new THREE.BoxGeometry(PAGE_W, stackH, PAGE_H),
      [edgeMat, edgeMat, new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.8 }), edgeMat, edgeMat, edgeMat],
    );
    this.leftStackMesh.position.set(-PAGE_W / 2, COVER_THICK + stackH / 2, 0);
    this.leftStackMesh.castShadow = true;
    this.leftStackMesh.receiveShadow = true;
    this.bookRoot.add(this.leftStackMesh);

    // Page 5 plane lying cleanly on top of Left Paper Stack
    const p5Mat = new THREE.MeshStandardMaterial({
      map: this.textures.pages[5],
      roughness: 0.72,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const p5Mesh = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_H), p5Mat);
    p5Mesh.rotation.x = -Math.PI / 2;
    p5Mesh.position.set(-PAGE_W / 2, COVER_THICK + stackH + 0.002, 0);
    p5Mesh.receiveShadow = true;
    this.bookRoot.add(p5Mesh);
    this.attachHotspotsToPage(p5Mesh, 5, 'top');

    // 4. Right Paper Cushion (visible underneath Page 2/4 when book opens)
    this.rightStackMesh = new THREE.Mesh(
      new THREE.BoxGeometry(PAGE_W, 0.04, PAGE_H),
      [edgeMat, edgeMat, new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.8 }), edgeMat, edgeMat, edgeMat],
    );
    this.rightStackMesh.position.set(PAGE_W / 2, COVER_THICK + 0.02, 0);
    this.rightStackMesh.visible = false;
    this.bookRoot.add(this.rightStackMesh);

    // 5. Pivot 0 — Front Hardcover + Page 2 (hinged at spine x = 0, y = COVER_THICK + stackH + 0.025)
    this.pivotCover.position.set(0, COVER_THICK + stackH + 0.025, 0);
    this.pivotCover.rotation.z = this.coverAngle;
    this.bookRoot.add(this.pivotCover);

    const frontBoard = new THREE.Mesh(
      new THREE.BoxGeometry(backBoardW, COVER_THICK, backBoardH),
      boardMat,
    );
    frontBoard.position.set(backBoardW / 2, 0, 0);
    frontBoard.castShadow = true;
    frontBoard.receiveShadow = true;
    this.pivotCover.add(frontBoard);

    // Page 1 (Front Cover) on -Y face of frontBoard (faces UP when pivotCover.rotation.z = PI!)
    const p1Mat = new THREE.MeshStandardMaterial({
      map: this.textures.pages[1],
      roughness: 0.42,
      metalness: 0.16,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const p1Mesh = new THREE.Mesh(new THREE.PlaneGeometry(backBoardW, backBoardH), p1Mat);
    p1Mesh.rotation.set(Math.PI / 2, 0, Math.PI, 'XYZ');
    p1Mesh.position.set(backBoardW / 2, -COVER_THICK / 2 - 0.002, 0);
    p1Mesh.receiveShadow = true;
    this.pivotCover.add(p1Mesh);
    this.attachHotspotsToPage(p1Mesh, 1, 'top', backBoardW, backBoardH);

    // Page 2 on +Y face of frontBoard (faces UP on the RIGHT when pivotCover.rotation.z = 0!)
    const p2Mat = new THREE.MeshStandardMaterial({
      map: this.textures.pages[2],
      roughness: 0.72,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const p2Mesh = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_H), p2Mat);
    p2Mesh.rotation.x = -Math.PI / 2;
    p2Mesh.position.set(PAGE_W / 2, COVER_THICK / 2 + 0.002, 0);
    p2Mesh.receiveShadow = true;
    this.pivotCover.add(p2Mesh);
    this.attachHotspotsToPage(p2Mesh, 2, 'top');

    // 6. Pivot 1 — Turning Paper Sheet (Page 3 on -Y face -> UP on left when closed/spread1; Page 4 on +Y face -> UP on right when spread2)
    this.pivotSheet1.position.set(0, COVER_THICK + stackH + 0.012, 0);
    this.pivotSheet1.rotation.z = this.sheet1Angle;
    this.bookRoot.add(this.pivotSheet1);

    const subGeoFront = new THREE.PlaneGeometry(PAGE_W, PAGE_H, 24, 6);
    this.sheet1BasePositions = new Float32Array(subGeoFront.attributes.position.array);

    const p4Mat = new THREE.MeshStandardMaterial({
      map: this.textures.pages[4],
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.FrontSide,
    });
    this.sheet1FrontMesh = new THREE.Mesh(subGeoFront, p4Mat);
    this.sheet1FrontMesh.rotation.x = -Math.PI / 2;
    this.sheet1FrontMesh.position.set(PAGE_W / 2, 0.002, 0);
    this.sheet1FrontMesh.castShadow = true;
    this.sheet1FrontMesh.receiveShadow = true;
    this.pivotSheet1.add(this.sheet1FrontMesh);
    this.attachHotspotsToPage(this.sheet1FrontMesh, 4, 'top');

    const subGeoBack = new THREE.PlaneGeometry(PAGE_W, PAGE_H, 24, 6);
    const p3Mat = new THREE.MeshStandardMaterial({
      map: this.textures.pages[3],
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.FrontSide,
    });
    this.sheet1BackMesh = new THREE.Mesh(subGeoBack, p3Mat);
    this.sheet1BackMesh.rotation.set(Math.PI / 2, 0, Math.PI, 'XYZ');
    this.sheet1BackMesh.position.set(PAGE_W / 2, -0.002, 0);
    this.sheet1BackMesh.receiveShadow = true;
    this.pivotSheet1.add(this.sheet1BackMesh);
    this.attachHotspotsToPage(this.sheet1BackMesh, 3, 'top');
  }

  private attachHotspotsToPage(
    pageMesh: THREE.Mesh,
    pageNum: 1 | 2 | 3 | 4 | 5,
    _side: 'top',
    w = PAGE_W,
    h = PAGE_H,
  ) {
    const items = HOTSPOTS.filter((hs) => hs.page === pageNum);
    items.forEach((hs) => {
      const boxW = hs.rect.w * w;
      const boxH = hs.rect.h * h;
      // PlaneGeometry lies in X-Y plane before pageMesh rotation:
      // u = 0..1 -> x in [-w/2, +w/2]
      // v = 0..1 from top -> y in [+h/2, -h/2]
      const cx = (hs.rect.x + hs.rect.w * 0.5 - 0.5) * w;
      const cy = (0.5 - (hs.rect.y + hs.rect.h * 0.5)) * h;

      const geo = new THREE.PlaneGeometry(boxW, boxH);
      const hitMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(hs.accentColor),
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const hitMesh = new THREE.Mesh(geo, hitMat);
      hitMesh.position.set(cx, cy, 0.006);
      hitMesh.userData.hotspot = hs;
      hitMesh.layers.set(1);

      // Subtle glowing frame outline
      const edges = new THREE.EdgesGeometry(geo);
      const borderMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(hs.accentColor),
        transparent: true,
        opacity: 0.28,
      });
      const outline = new THREE.LineSegments(edges, borderMat);
      outline.position.z = 0.002;
      hitMesh.add(outline);

      pageMesh.add(hitMesh);
      this.hotspotMeshes.push({ mesh: hitMesh, hotspot: hs, borderMat });
    });
  }

  private setupProjectionBeam() {
    this.beamConeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // Unit-height cone pointing up along +Y, pivoted at bottom (y=0)
    const coneGeo = new THREE.CylinderGeometry(0.88, 0.14, 1, 32, 1, true);
    coneGeo.translate(0, 0.5, 0);
    this.beamCone = new THREE.Mesh(coneGeo, this.beamConeMat);
    this.beamGroup.add(this.beamCone);

    // Rising light particles inside beam
    const pCount = 48;
    const positions = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const t = Math.random();
      const ang = Math.random() * Math.PI * 2;
      const r = 0.08 + t * 0.55;
      positions[i * 3] = Math.cos(ang) * r;
      positions[i * 3 + 1] = t;
      positions[i * 3 + 2] = Math.sin(ang) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.05,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.beamParticles = new THREE.Points(pGeo, pMat);
    this.beamGroup.add(this.beamParticles);

    this.beamGroup.visible = false;
    this.scene.add(this.beamGroup);
  }

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('resize', this.onResize);
  }

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6) return; // Was an orbit drag, not a click

    this.updatePointer(e);

    // 1. Check if clicking a dissectible part on the active hovering 3D model
    if (this.activeModel) {
      this.raycaster.layers.set(0);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const modelHits = this.raycaster.intersectObject(this.activeModel.root, true);
      for (const hit of modelHits) {
        const partId = hit.object.userData.partId as string | undefined;
        if (partId) {
          const next = this.selectedPartId === partId ? null : partId;
          this.setSelectedPart(next);
          this.callbacks.onPartSelect(next);
          return;
        }
      }
    }

    // 2. Check visible page hotspots
    const visibleMeshes = this.hotspotMeshes
      .filter((item) => item.hotspot.spread === this.currentSpread)
      .map((item) => item.mesh);

    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(visibleMeshes, false);
    if (hits.length > 0) {
      const hs = hits[0].object.userData.hotspot as HotspotItem;
      this.activateHotspot(hs, hits[0].object);
      this.callbacks.onHotspotSelect(hs);
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastHoverRaycast < 45) return;
    this.lastHoverRaycast = now;

    this.updatePointer(e);

    // Check 3D model hover first
    if (this.activeModel) {
      this.raycaster.layers.set(0);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const modelHits = this.raycaster.intersectObject(this.activeModel.root, true);
      if (modelHits.some((h) => Boolean(h.object.userData.partId))) {
        this.renderer.domElement.style.cursor = 'pointer';
        if (this.hoveredHotspot) {
          this.hoveredHotspot = null;
          this.callbacks.onHotspotHover(null);
        }
        return;
      }
    }

    // Check visible book hotspots
    const visibleMeshes = this.hotspotMeshes
      .filter((item) => item.hotspot.spread === this.currentSpread)
      .map((item) => item.mesh);

    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(visibleMeshes, false);
    if (hits.length > 0) {
      const hs = hits[0].object.userData.hotspot as HotspotItem;
      this.renderer.domElement.style.cursor = 'pointer';
      if (this.hoveredHotspot?.id !== hs.id) {
        this.hoveredHotspot = hs;
        this.callbacks.onHotspotHover(hs);
      }
    } else {
      this.renderer.domElement.style.cursor = 'grab';
      if (this.hoveredHotspot) {
        this.hoveredHotspot = null;
        this.callbacks.onHotspotHover(null);
      }
    }
  };

  private onResize = () => {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  // -------------------------------------------------------------------------
  // Public Control Methods
  // -------------------------------------------------------------------------

  public setSpread(spread: SpreadIndex) {
    this.currentSpread = spread;
    if (spread === 0) {
      this.targetCoverAngle = Math.PI;
      this.targetSheet1Angle = Math.PI;
    } else if (spread === 1) {
      this.targetCoverAngle = 0;
      this.targetSheet1Angle = Math.PI;
    } else {
      this.targetCoverAngle = 0;
      this.targetSheet1Angle = 0;
    }

    // Clear active model if it belongs to a different spread
    if (this.activeHotspot && this.activeHotspot.spread !== spread) {
      this.clearActiveModel();
    }
  }

  public focusHotspotById(id: string) {
    const entry = this.hotspotMeshes.find((m) => m.hotspot.id === id);
    if (!entry) return;
    if (this.currentSpread !== entry.hotspot.spread) {
      this.setSpread(entry.hotspot.spread);
    }
    this.activateHotspot(entry.hotspot, entry.mesh);
  }

  private activateHotspot(hs: HotspotItem, mesh: THREE.Object3D) {
    this.activeHotspot = hs;
    this.selectedPartId = null;
    this.dissectFactor = 0;

    if (this.activeModel) {
      this.modelAnchor.remove(this.activeModel.root);
      this.activeModel.dispose();
      this.activeModel = null;
    }

    // Build realistic dissectible 3D model
    this.activeModel = buildScientificModel(hs);
    this.modelAnchor.add(this.activeModel.root);
    this.modelScale = 0.05;
    this.modelAnchor.scale.setScalar(0.05);

    // Position projection ray origin right at the clicked illustration on the page
    mesh.updateWorldMatrix(true, false);
    mesh.getWorldPosition(this.beamOriginWorld);
    this.beamProgress = 0;
    this.beamGroup.visible = true;

    const accent = new THREE.Color(hs.accentColor);
    if (this.beamConeMat) {
      this.beamConeMat.color.copy(accent);
    }
    if (this.beamParticles) {
      (this.beamParticles.material as THREE.PointsMaterial).color.copy(accent).lerp(new THREE.Color(0xffffff), 0.35);
    }
  }

  public clearActiveModel() {
    this.activeHotspot = null;
    this.selectedPartId = null;
    this.beamGroup.visible = false;
    if (this.activeModel) {
      this.modelAnchor.remove(this.activeModel.root);
      this.activeModel.dispose();
      this.activeModel = null;
    }
  }

  public setDissectFactor(val: number) {
    this.dissectFactor = THREE.MathUtils.clamp(val, 0, 1);
  }

  public setSelectedPart(partId: string | null) {
    this.selectedPartId = partId;
  }

  public resetCamera() {
    this.camera.position.set(0, 4.9, 5.2);
    this.controls.target.set(0, 0.55, 0);
    this.controls.update();
  }

  // -------------------------------------------------------------------------
  // Render Loop
  // -------------------------------------------------------------------------

  private applyPageCurl(mesh: THREE.Mesh | null, angle: number, flipSign: number) {
    if (!mesh || !this.sheet1BasePositions) return;
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    const base = this.sheet1BasePositions;
    const bendAmp = Math.sin(angle) * 0.28;

    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const u = (bx + PAGE_W / 2) / PAGE_W; // 0 at spine, 1 at outer edge
      const curve = Math.sin(u * Math.PI) * bendAmp * flipSign;
      pos.setXYZ(i, bx, by, base[i * 3 + 2] + curve);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }

  private updateFrame(dt: number, elapsed: number) {
    // Smooth book center glide (centered when closed, centered spread when open)
    const targetBookX = this.currentSpread === 0 ? PAGE_W * 0.5 : 0;
    this.bookRoot.position.x = THREE.MathUtils.damp(this.bookRoot.position.x, targetBookX, 6.5, dt);

    // Smooth RTL hinges
    this.coverAngle = THREE.MathUtils.damp(this.coverAngle, this.targetCoverAngle, 6.2, dt);
    this.pivotCover.rotation.z = this.coverAngle;
    // Closed on left sits atop paper stack (0.198); open on right rests flat on desk (0.035)
    const coverT = 1 - this.coverAngle / Math.PI; // 0 = closed left, 1 = open right
    this.pivotCover.position.y = THREE.MathUtils.lerp(0.198, 0.035, coverT);

    this.sheet1Angle = THREE.MathUtils.damp(this.sheet1Angle, this.targetSheet1Angle, 5.8, dt);
    this.pivotSheet1.rotation.z = this.sheet1Angle;
    // Left side sits atop Page 5 (0.162); right side lands cleanly atop Page 2 (0.078)
    const sheetT = 1 - this.sheet1Angle / Math.PI;
    this.pivotSheet1.position.y = THREE.MathUtils.lerp(0.162, 0.078, sheetT);

    // Hide rightStackMesh since front hardcover board rests directly on desk when open
    if (this.rightStackMesh) {
      this.rightStackMesh.visible = false;
    }

    // Dynamic realistic page curl on turning Sheet 1
    if (Math.sin(this.sheet1Angle) > 0.004) {
      this.applyPageCurl(this.sheet1FrontMesh, this.sheet1Angle, 1);
      this.applyPageCurl(this.sheet1BackMesh, this.sheet1Angle, -1);
    }

    // Update hotspot highlight glows on active spread
    this.hotspotMeshes.forEach(({ mesh, hotspot, borderMat }) => {
      const isVisibleSpread = hotspot.spread === this.currentSpread;
      mesh.visible = isVisibleSpread;
      if (!isVisibleSpread) return;

      const isActive = this.activeHotspot?.id === hotspot.id;
      const isHovered = this.hoveredHotspot?.id === hotspot.id;
      const mat = mesh.material as THREE.MeshBasicMaterial;

      const targetFill = isActive ? 0.22 : isHovered ? 0.14 : 0.02;
      const targetBorder = isActive ? 0.95 : isHovered ? 0.85 : 0.35 + Math.sin(elapsed * 2.4 + hotspot.index) * 0.12;
      mat.opacity = THREE.MathUtils.damp(mat.opacity, targetFill, 10, dt);
      borderMat.opacity = THREE.MathUtils.damp(borderMat.opacity, targetBorder, 10, dt);
    });

    // Update holographic projection beam & floating 3D model
    if (this.activeModel && this.activeHotspot) {
      this.modelScale = THREE.MathUtils.damp(this.modelScale, 1.0, 7.5, dt);
      this.modelAnchor.scale.setScalar(this.modelScale);
      this.modelAnchor.position.y = this.beamTargetWorld.y + Math.sin(elapsed * 1.4) * 0.05;
      this.activeModel.update(elapsed, dt, this.dissectFactor, this.selectedPartId);

      // Update projection ray cone connecting hotspot on page to hovering 3D model
      if (this.beamCone && this.beamConeMat) {
        // Re-sample world origin in case book is gliding smoothly
        const entry = this.hotspotMeshes.find((m) => m.hotspot.id === this.activeHotspot!.id);
        if (entry) {
          entry.mesh.getWorldPosition(this.beamOriginWorld);
        }
        _deltaVec.subVectors(this.modelAnchor.position, this.beamOriginWorld);
        _deltaVec.y -= 0.72; // Meet bottom pedestal ring of model
        const len = Math.max(0.2, _deltaVec.length());

        this.beamGroup.position.copy(this.beamOriginWorld);
        this.beamGroup.quaternion.setFromUnitVectors(_upVec, _deltaVec.normalize());
        this.beamCone.scale.set(1, len, 1);

        this.beamProgress = Math.min(1, this.beamProgress + dt * 3.5);
        this.beamConeMat.opacity = this.beamProgress * (0.20 + Math.sin(elapsed * 3.2) * 0.04);

        if (this.beamParticles) {
          this.beamParticles.scale.set(1, len, 1);
          this.beamParticles.rotation.y = elapsed * 0.6;
        }
      }
    }

    if (this.controls.enableDamping) {
      this.controls.update();
    }
  }

  private startLoop() {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();
      this.updateFrame(dt, elapsed);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('resize', this.onResize);

    this.clearActiveModel();
    this.textures?.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
