import {
  Camera,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  RingGeometry,
} from "three";
import type { DisasterEvent, EventCluster, FilterState } from "@/types/events";
import { geoToVector3 } from "@/lib/geo/coordinates";
import { clusterEvents } from "@/lib/geo/clustering";
import { isCategoryActive } from "@/hooks/useEventFilters";
import { CATEGORY_COLOR } from "@/lib/utils/category";

const MAX_INSTANCES = 900;
const MAX_PULSE_RINGS = 50;
const DIM_MIX = 0.78;
// Bounds the O(n^2) cluster-merge step below; excess events are dropped
// per category rather than letting a single huge feed stall the main thread.
const MAX_EVENTS_PER_CATEGORY = 1500;

export type MarkerEntry =
  | { isCluster: true; cluster: EventCluster }
  | { isCluster: false; event: DisasterEvent };

interface PulseRing {
  mesh: Mesh;
  phase: number;
}

/**
 * Owns the instanced dot markers, earthquake pulse rings, and the DOM
 * overlay used for cluster count badges (cheaper than per-marker sprites
 * with text, and avoids React re-renders on every camera move).
 */
export class MarkerLayer {
  readonly group = new Group();
  private dotMesh: InstancedMesh;
  private entries: MarkerEntry[] = [];
  private pulseGroup = new Group();
  private pulseRings: PulseRing[] = [];
  private labelContainer: HTMLDivElement;
  private labelEls = new Map<string, HTMLDivElement>();
  private dummy = new Object3D();
  private container: HTMLElement;

  constructor(container: HTMLElement) {
    this.container = container;

    const geometry = new IcosahedronGeometry(1, 1);
    const material = new MeshBasicMaterial({ toneMapped: false });
    this.dotMesh = new InstancedMesh(geometry, material, MAX_INSTANCES);
    this.dotMesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.dotMesh.count = 0;
    this.group.add(this.dotMesh);
    this.group.add(this.pulseGroup);

    this.labelContainer = document.createElement("div");
    this.labelContainer.style.position = "absolute";
    this.labelContainer.style.inset = "0";
    this.labelContainer.style.pointerEvents = "none";
    this.labelContainer.style.overflow = "hidden";
    container.appendChild(this.labelContainer);
  }

  get instancedMesh(): InstancedMesh {
    return this.dotMesh;
  }

  getEntry(instanceId: number): MarkerEntry | undefined {
    return this.entries[instanceId];
  }

  update(
    events: DisasterEvent[],
    filters: FilterState,
    thresholdDeg: number,
    radius: number,
    selectedEventId: string | null
  ) {
    const byCategory = new Map<string, DisasterEvent[]>();
    for (const event of events) {
      const list = byCategory.get(event.category);
      if (list) list.push(event);
      else byCategory.set(event.category, [event]);
    }

    const newEntries: MarkerEntry[] = [];
    for (const categoryEvents of byCategory.values()) {
      const bounded = categoryEvents.slice(0, MAX_EVENTS_PER_CATEGORY);
      const clusters = clusterEvents(bounded, thresholdDeg);
      for (const cluster of clusters) {
        if (cluster.events.length > 1) {
          newEntries.push({ isCluster: true, cluster });
        } else {
          const event = cluster.events[0];
          if (event) newEntries.push({ isCluster: false, event });
        }
      }
    }

    this.entries = newEntries.slice(0, MAX_INSTANCES);
    this.rebuildInstances(radius, filters, selectedEventId);
    this.rebuildPulseRings(radius);
    this.rebuildLabels();
  }

  private rebuildInstances(radius: number, filters: FilterState, selectedEventId: string | null) {
    const count = this.entries.length;
    this.dotMesh.count = count;

    for (let i = 0; i < count; i++) {
      const entry = this.entries[i];
      if (!entry) continue;

      const point = entry.isCluster ? entry.cluster.point : entry.event.point;
      const category = entry.isCluster ? entry.cluster.dominantCategory : entry.event.category;
      const isSelected = !entry.isCluster && entry.event.id === selectedEventId;
      const active = isCategoryActive(filters, category);
      const isCluster = entry.isCluster;

      const pos = geoToVector3(point, radius * 1.006);
      const baseScale = isCluster
        ? 0.014 + Math.min(entry.cluster.events.length, 40) * 0.0009
        : 0.01;
      const scale = (isSelected ? baseScale * 1.6 : baseScale) * radius;

      this.dummy.position.copy(pos);
      this.dummy.scale.setScalar(scale);
      this.dummy.lookAt(0, 0, 0);
      this.dummy.updateMatrix();
      this.dotMesh.setMatrixAt(i, this.dummy.matrix);

      const baseColor = new Color(CATEGORY_COLOR[category]);
      const finalColor = active
        ? baseColor
        : baseColor.clone().lerp(new Color("#14171d"), DIM_MIX);

      this.dotMesh.setColorAt(i, finalColor);
    }

    this.dotMesh.instanceMatrix.needsUpdate = true;
    if (this.dotMesh.instanceColor) this.dotMesh.instanceColor.needsUpdate = true;
  }

  private rebuildPulseRings(radius: number) {
    for (const ring of this.pulseRings) {
      this.pulseGroup.remove(ring.mesh);
      ring.mesh.geometry.dispose();
      (ring.mesh.material as MeshBasicMaterial).dispose();
    }
    this.pulseRings = [];

    const quakeEntries = this.entries.filter(
      (e): e is { isCluster: false; event: DisasterEvent } =>
        !e.isCluster && e.event.category === "earthquake"
    );

    const top = [...quakeEntries]
      .sort((a, b) => (b.event.magnitude ?? 0) - (a.event.magnitude ?? 0))
      .slice(0, MAX_PULSE_RINGS);

    for (const { event } of top) {
      const pos = geoToVector3(event.point, radius * 1.008);
      const geometry = new RingGeometry(0.6, 0.75, 32);
      const material = new MeshBasicMaterial({
        color: CATEGORY_COLOR.earthquake,
        transparent: true,
        opacity: 0.5,
        side: DoubleSide,
        depthWrite: false,
      });
      const mesh = new Mesh(geometry, material);
      mesh.position.copy(pos);
      mesh.lookAt(0, 0, 0);
      const baseScale = (0.01 + (event.magnitude ?? 3) * 0.0028) * radius;
      mesh.userData.baseScale = baseScale;
      mesh.scale.setScalar(baseScale);
      this.pulseGroup.add(mesh);
      this.pulseRings.push({ mesh, phase: Math.random() });
    }
  }

  private rebuildLabels() {
    const seen = new Set<string>();
    for (const entry of this.entries) {
      if (!entry.isCluster) continue;
      const id = entry.cluster.id;
      seen.add(id);
      let el = this.labelEls.get(id);
      if (!el) {
        el = document.createElement("div");
        el.className =
          "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/25 bg-space-900/70 backdrop-blur-sm px-1.5 py-0.5 text-[10px] font-mono tracking-wide text-white/90 shadow-[0_0_12px_rgba(94,231,255,0.25)]";
        this.labelContainer.appendChild(el);
        this.labelEls.set(id, el);
      }
      el.textContent = String(entry.cluster.events.length);
    }
    for (const [id, el] of this.labelEls) {
      if (!seen.has(id)) {
        el.remove();
        this.labelEls.delete(id);
      }
    }
  }

  animate(elapsedSeconds: number, camera: Camera, radius: number) {
    for (const ring of this.pulseRings) {
      const life = (elapsedSeconds * 0.35 + ring.phase) % 1;
      const base = (ring.mesh.userData.baseScale as number) ?? radius * 0.02;
      ring.mesh.scale.setScalar(base * (1 + life * 3));
      (ring.mesh.material as MeshBasicMaterial).opacity = 0.55 * (1 - life);
    }
    this.updateLabelPositions(camera as PerspectiveCamera, radius);
  }

  private updateLabelPositions(camera: PerspectiveCamera, radius: number) {
    if (this.labelEls.size === 0) return;
    const rect = this.container.getBoundingClientRect();
    const cameraDir = camera.position.clone().normalize();

    for (const entry of this.entries) {
      if (!entry.isCluster) continue;
      const el = this.labelEls.get(entry.cluster.id);
      if (!el) continue;

      const pos = geoToVector3(entry.cluster.point, radius * 1.01);
      const facingCamera = pos.clone().normalize().dot(cameraDir);

      if (facingCamera < 0.1) {
        el.style.display = "none";
        continue;
      }

      const projected = pos.clone().project(camera);
      const x = (projected.x * 0.5 + 0.5) * rect.width;
      const y = (-projected.y * 0.5 + 0.5) * rect.height;

      el.style.display = "block";
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    }
  }

  dispose() {
    this.dotMesh.geometry.dispose();
    (this.dotMesh.material as MeshBasicMaterial).dispose();
    for (const ring of this.pulseRings) {
      ring.mesh.geometry.dispose();
      (ring.mesh.material as MeshBasicMaterial).dispose();
    }
    this.labelContainer.remove();
  }
}
