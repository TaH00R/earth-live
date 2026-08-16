import {
  AmbientLight,
  Clock,
  DirectionalLight,
  MathUtils,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { DisasterEvent, EventCluster, FilterState, GeoPoint } from "@/types/events";
import { createEarth } from "./createEarth";
import { createAtmosphere } from "./createAtmosphere";
import { createStarfield } from "./createStarfield";
import { MarkerLayer, type MarkerEntry } from "./MarkerLayer";
import { geoToVector3 } from "@/lib/geo/coordinates";

export const EARTH_RADIUS = 2;
const MIN_DISTANCE = EARTH_RADIUS * 1.28;
const MAX_DISTANCE = EARTH_RADIUS * 6.5;
const DEFAULT_DISTANCE = EARTH_RADIUS * 3.4;
const EVENT_FOCUS_DISTANCE = EARTH_RADIUS * 1.75;
const CLUSTER_FOCUS_DISTANCE = EARTH_RADIUS * 2.3;

export interface GlobeEngineCallbacks {
  onSelectEvent: (event: DisasterEvent) => void;
  onSelectCluster: (cluster: EventCluster) => void;
  onBackgroundClick: () => void;
  onZoomChange?: (distance: number, min: number, max: number) => void;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function distanceToThresholdDeg(distance: number): number {
  const t = MathUtils.clamp(
    (distance - MIN_DISTANCE) / (MAX_DISTANCE - MIN_DISTANCE),
    0,
    1
  );
  return MathUtils.lerp(1.2, 26, t);
}

export class GlobeEngine {
  private scene = new Scene();
  private camera: PerspectiveCamera;
  private renderer: WebGLRenderer;
  private controls: OrbitControls;
  private markerLayer: MarkerLayer;
  private clock = new Clock();
  private raycaster = new Raycaster();
  private pointer = new Vector2();
  private container: HTMLElement;
  private callbacks: GlobeEngineCallbacks;
  private frameId: number | null = null;
  private flightId: number | null = null;
  private lastEvents: DisasterEvent[] = [];
  private lastFilters: FilterState = { categories: "all", timeRange: "24h" };
  private selectedEventId: string | null = null;
  private lastThresholdDeg = -1;
  private pointerDownPos = new Vector2();
  private isPointerDrag = false;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: GlobeEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.camera = new PerspectiveCamera(
      42,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    this.camera.position.set(0, EARTH_RADIUS * 0.4, DEFAULT_DISTANCE);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = MIN_DISTANCE;
    this.controls.maxDistance = MAX_DISTANCE;
    this.controls.rotateSpeed = 0.45;
    this.controls.zoomSpeed = 0.7;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.35;
    this.controls.enablePan = false;

    this.scene.add(createEarth(EARTH_RADIUS));
    this.scene.add(createAtmosphere(EARTH_RADIUS));
    this.scene.add(createStarfield());

    const sun = new DirectionalLight(0xffffff, 2.0);
    sun.position.set(5, 3, 5);
    this.scene.add(sun);
    this.scene.add(new AmbientLight(0x1a2233, 1.1));

    this.markerLayer = new MarkerLayer(container);
    this.scene.add(this.markerLayer.group);

    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDown);
    this.renderer.domElement.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("resize", this.onResize);

    this.animate();
  }

  private onPointerDown = (event: PointerEvent) => {
    this.pointerDownPos.set(event.clientX, event.clientY);
    this.isPointerDrag = false;
  };

  private onPointerUp = (event: PointerEvent) => {
    const moved = this.pointerDownPos.distanceTo(new Vector2(event.clientX, event.clientY));
    if (moved > 6) return;
    this.handleClick(event);
  };

  private handleClick(event: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersections = this.raycaster.intersectObject(this.markerLayer.instancedMesh);

    if (intersections.length === 0) {
      this.callbacks.onBackgroundClick();
      return;
    }

    const instanceId = intersections[0]?.instanceId;
    if (instanceId === undefined) return;

    const entry: MarkerEntry | undefined = this.markerLayer.getEntry(instanceId);
    if (!entry) return;

    if (entry.isCluster) {
      this.focusOnCluster(entry.cluster);
      this.callbacks.onSelectCluster(entry.cluster);
    } else {
      this.focusOnEvent(entry.event);
      this.callbacks.onSelectEvent(entry.event);
    }
  }

  private onResize = () => {
    const { clientWidth, clientHeight } = this.container;
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(clientWidth, clientHeight);
  };

  setData(events: DisasterEvent[], filters: FilterState, selectedEventId: string | null) {
    this.lastEvents = events;
    this.lastFilters = filters;
    this.selectedEventId = selectedEventId;
    this.refreshMarkers(true);
  }

  private refreshMarkers(force = false) {
    const distance = this.camera.position.length();
    const thresholdDeg = distanceToThresholdDeg(distance);
    if (!force && Math.abs(thresholdDeg - this.lastThresholdDeg) < 0.4) return;
    this.lastThresholdDeg = thresholdDeg;
    this.markerLayer.update(
      this.lastEvents,
      this.lastFilters,
      thresholdDeg,
      EARTH_RADIUS,
      this.selectedEventId
    );
  }

  focusOnEvent(event: DisasterEvent) {
    this.flyTo(event.point, EVENT_FOCUS_DISTANCE);
  }

  focusOnCluster(cluster: EventCluster) {
    this.flyTo(cluster.point, CLUSTER_FOCUS_DISTANCE);
  }

  resetView() {
    this.selectedEventId = null;
    this.flyTo(null, DEFAULT_DISTANCE);
  }

  flyTo(point: GeoPoint | null, distance: number, duration = 1100) {
    this.controls.autoRotate = false;
    if (this.flightId !== null) cancelAnimationFrame(this.flightId);

    const startPos = this.camera.position.clone();
    const startDir = startPos.clone().normalize();
    const startDist = startPos.length();
    const startTarget = this.controls.target.clone();

    const endDir = point ? geoToVector3(point, 1).normalize() : startDir.clone();
    const endTarget = new Vector3(0, 0, 0);
    const startTime = performance.now();

    const step = (now: number) => {
      const t = Math.min((now - startTime) / duration, 1);
      const eased = easeInOutCubic(t);

      const dir = startDir.clone().lerp(endDir, eased).normalize();
      const dist = MathUtils.lerp(startDist, distance, eased);
      this.camera.position.copy(dir.multiplyScalar(dist));
      this.controls.target.lerpVectors(startTarget, endTarget, eased);
      this.controls.update();

      if (t < 1) {
        this.flightId = requestAnimationFrame(step);
      } else {
        this.flightId = null;
      }
    };

    this.flightId = requestAnimationFrame(step);
  }

  private animate = () => {
    if (this.disposed) return;
    this.frameId = requestAnimationFrame(this.animate);

    this.controls.update();
    this.refreshMarkers();

    const elapsed = this.clock.getElapsedTime();
    this.markerLayer.animate(elapsed, this.camera, EARTH_RADIUS);

    this.callbacks.onZoomChange?.(
      this.camera.position.length(),
      MIN_DISTANCE,
      MAX_DISTANCE
    );

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    if (this.frameId !== null) cancelAnimationFrame(this.frameId);
    if (this.flightId !== null) cancelAnimationFrame(this.flightId);
    window.removeEventListener("resize", this.onResize);
    this.renderer.domElement.removeEventListener("pointerdown", this.onPointerDown);
    this.renderer.domElement.removeEventListener("pointerup", this.onPointerUp);
    this.markerLayer.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    this.scene.traverse((obj) => {
      const mesh = obj as unknown as { geometry?: { dispose: () => void } };
      mesh.geometry?.dispose();
    });
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
