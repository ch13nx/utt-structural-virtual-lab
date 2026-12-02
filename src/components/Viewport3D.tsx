import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  BeamAnalysisResult,
  BeamInput,
  BeamPointResult,
} from '../engine/structuralSolver';
import { formatNum } from '../utils/formatters';
import { RotateCcw } from 'lucide-react';

interface Viewport3DProps {
  input: BeamInput;
  result: BeamAnalysisResult;
  deformationScale: number;
}

/**
 * Chuyển đổi tỉ số ứng suất (sigma / sigmaLimit) thành màu Vertex Color Heatmap:
 * 0.00 -> Xanh dương (#2563eb)
 * 0.35 -> Xanh lá (#16a34a)
 * 0.70 -> Vàng (#eab308)
 * >= 1.00 -> Đỏ rực (#ef4444 -> #ff1a1a)
 */
function stressRatioToColor(ratio: number, target: THREE.Color): THREE.Color {
  const t = Math.max(0, ratio);
  const cBlue = new THREE.Color(0x2563eb);
  const cGreen = new THREE.Color(0x16a34a);
  const cYellow = new THREE.Color(0xeab308);
  const cRed = new THREE.Color(0xff1e1e);

  if (t <= 0.35) {
    return target.copy(cBlue).lerp(cGreen, t / 0.35);
  }
  if (t <= 0.7) {
    return target.copy(cGreen).lerp(cYellow, (t - 0.35) / 0.35);
  }
  if (t <= 1.0) {
    return target.copy(cYellow).lerp(cRed, (t - 0.7) / 0.3);
  }
  // Vượt giới hạn chảy/phá hủy: giữ màu đỏ rực nổi bật
  return target.copy(cRed);
}

/**
 * Nội suy tuyến tính giá trị M (kN·m) và độ võng y (mm) từ mảng 100 điểm dọc nhịp L
 */
function sampleBeamAtX(
  points: BeamPointResult[],
  L: number,
  x: number
): { M: number; yMm: number } {
  if (points.length === 0) return { M: 0, yMm: 0 };
  const clampedX = Math.min(Math.max(0, x), L);
  const exactIdx = (clampedX / L) * (points.length - 1);
  const i0 = Math.floor(exactIdx);
  const i1 = Math.min(points.length - 1, i0 + 1);
  const frac = exactIdx - i0;
  const p0 = points[i0];
  const p1 = points[i1];
  return {
    M: p0.M + (p1.M - p0.M) * frac,
    yMm: p0.y + (p1.y - p0.y) * frac,
  };
}

/**
 * Tạo đường biên 2D (Shape) cho tiết diện có chia nhỏ cạnh đứng
 * để màu Vertex Color thể hiện rõ trục trung hòa (xanh dương) ở giữa chiều cao dầm.
 */
function createSubdividedSectionShape(section: BeamInput['section']): THREE.Shape {
  const shape = new THREE.Shape();
  const pushSegmentPoints = (
    pts: Array<[number, number]>,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    subdivisions: number
  ) => {
    for (let s = 1; s <= subdivisions; s++) {
      const k = s / subdivisions;
      pts.push([x1 + (x2 - x1) * k, y1 + (y2 - y1) * k]);
    }
  };

  const outline: Array<[number, number]> = [];
  if (section.type === 'rect') {
    const bw = (section.b * 0.001) / 2;
    const hh = (section.h * 0.001) / 2;
    outline.push([-bw, -hh]);
    pushSegmentPoints(outline, -bw, -hh, bw, -hh, 2);
    pushSegmentPoints(outline, bw, -hh, bw, hh, 8);
    pushSegmentPoints(outline, bw, hh, -bw, hh, 2);
    pushSegmentPoints(outline, -bw, hh, -bw, -hh, 8);
  } else {
    const h = section.h * 0.001;
    const bf = section.bf * 0.001;
    const tf = Math.min(section.tf * 0.001, h / 2 - 0.002);
    const tw = Math.min(section.tw * 0.001, bf - 0.002);
    const B = bf / 2;
    const H = h / 2;
    const W = tw / 2;
    const Yi = H - tf;

    outline.push([-B, -H]);
    pushSegmentPoints(outline, -B, -H, B, -H, 2);
    pushSegmentPoints(outline, B, -H, B, -Yi, 2);
    pushSegmentPoints(outline, B, -Yi, W, -Yi, 2);
    pushSegmentPoints(outline, W, -Yi, W, Yi, 8);
    pushSegmentPoints(outline, W, Yi, B, Yi, 2);
    pushSegmentPoints(outline, B, Yi, B, H, 2);
    pushSegmentPoints(outline, B, H, -B, H, 2);
    pushSegmentPoints(outline, -B, H, -B, Yi, 2);
    pushSegmentPoints(outline, -B, Yi, -W, Yi, 2);
    pushSegmentPoints(outline, -W, Yi, -W, -Yi, 8);
    pushSegmentPoints(outline, -W, -Yi, -B, -Yi, 2);
    pushSegmentPoints(outline, -B, -Yi, -B, -H, 2);
  }

  shape.moveTo(outline[0][0], outline[0][1]);
  for (let i = 1; i < outline.length; i++) {
    shape.lineTo(outline[i][0], outline[i][1]);
  }
  shape.closePath();
  return shape;
}

function disposeGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });
  }
}

function createArrowMesh(
  length: number,
  shaftRadius: number,
  headLength: number,
  headRadius: number,
  colorHex: number
): THREE.Group {
  const arrow = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.15,
  });

  const bodyLen = Math.max(0.05, length - headLength);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, bodyLen, 14),
    mat
  );
  // Gốc mũi tên tại y = 0 là đầu nhọn chỉ xuống dưới (-Y), thân kéo lên phía trên (+Y)
  shaft.position.y = headLength + bodyLen / 2;

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(headRadius, headLength, 16),
    mat
  );
  head.rotation.x = Math.PI;
  head.position.y = headLength / 2;

  arrow.add(shaft, head);
  return arrow;
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  input,
  result,
  deformationScale,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneObjectsRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    dynamicGroup: THREE.Group;
    gridHelper: THREE.GridHelper;
  } | null>(null);
  const prevSpanRef = useRef<number>(input.L);

  const resetCameraView = () => {
    const ctx = sceneObjectsRef.current;
    if (!ctx) return;
    const dist = Math.max(2.6, input.L * 1.15);
    ctx.camera.position.set(dist * 0.45, dist * 0.38, dist * 0.95);
    ctx.controls.target.set(0, 0, 0);
    ctx.controls.update();
  };

  // Khởi tạo Three.js scene, renderer, lights, OrbitControls một lần và cleanup đúng chuẩn khi unmount
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 200);
    const initDist = Math.max(2.6, input.L * 1.15);
    camera.position.set(initDist * 0.45, initDist * 0.38, initDist * 0.95);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.8;
    controls.maxDistance = 40;
    controls.target.set(0, 0, 0);

    // Hệ thống ánh sáng kỹ thuật rõ khối
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.45);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(5, 8, 6);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const backLight = new THREE.DirectionalLight(0xe2e8f0, 0.4);
    backLight.position.set(-5, -3, -5);
    scene.add(backLight);

    const gridHelper = new THREE.GridHelper(16, 32, 0xcbd5e1, 0xe2e8f0);
    gridHelper.position.y = -0.8;
    scene.add(gridHelper);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    sceneObjectsRef.current = {
      scene,
      camera,
      renderer,
      controls,
      dynamicGroup,
      gridHelper,
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      disposeGroup(dynamicGroup);

      gridHelper.geometry.dispose();
      if (Array.isArray(gridHelper.material)) {
        gridHelper.material.forEach((m) => m.dispose());
      } else {
        gridHelper.material.dispose();
      }

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneObjectsRef.current = null;
    };
  }, []);

  // Cập nhật mô hình dầm 3D, gối tựa, tải trọng, đường đàn hồi và Vertex Color Heatmap
  useEffect(() => {
    const ctx = sceneObjectsRef.current;
    if (!ctx) return;

    const { dynamicGroup, gridHelper, camera, controls } = ctx;
    disposeGroup(dynamicGroup);

    // Tự động điều chỉnh khoảng cách camera nếu người dùng thay đổi chiều dài nhịp L đáng kể
    if (Math.abs(prevSpanRef.current - input.L) > 0.05) {
      const ratio = input.L / Math.max(0.5, prevSpanRef.current);
      camera.position.multiplyScalar(ratio);
      controls.update();
      prevSpanRef.current = input.L;
    }

    const L = input.L;
    const hMeters = input.section.h * 0.001;
    const widthMeters =
      (input.section.type === 'rect' ? input.section.b : input.section.bf) * 0.001;
    const { Ix } = result.sectionProps;

    // 1. Dựng thân dầm 3D theo tiết diện chữ nhật hoặc chữ I, uốn cong theo y(x) * deformationScale
    const shape = createSubdividedSectionShape(input.section);
    const beamGeo = new THREE.ExtrudeGeometry(shape, {
      depth: L,
      steps: 99,
      bevelEnabled: false,
    });
    // Xoay +PI/2 quanh trục Y: Z [0..L] -> X [0..L], sau đó dịch -L/2 để tâm dầm nằm tại X = 0
    beamGeo.rotateY(Math.PI / 2);
    beamGeo.translate(-L / 2, 0, 0);

    const posAttr = beamGeo.attributes.position as THREE.BufferAttribute;
    const colorArray = new Float32Array(posAttr.count * 3);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const worldX = posAttr.getX(i); // [-L/2, L/2]
      const localY = posAttr.getY(i); // [-hMeters/2, hMeters/2]
      const xFromLeft = worldX + L / 2; // [0, L]

      const { M, yMm } = sampleBeamAtX(result.points, L, xFromLeft);

      // Ứng suất pháp tại thớ có tọa độ localY: σ = |M| * 10⁶ * |y_mm| / Ix
      const yLocalMm = Math.abs(localY) * 1000;
      const sigmaVertexMPa = Ix > 0 ? (Math.abs(M) * 1e6 * yLocalMm) / Ix : 0;
      const stressRatio = input.sigmaLimit > 0 ? sigmaVertexMPa / input.sigmaLimit : 0;

      stressRatioToColor(stressRatio, tmpColor);
      colorArray[i * 3] = tmpColor.r;
      colorArray[i * 3 + 1] = tmpColor.g;
      colorArray[i * 3 + 2] = tmpColor.b;

      // Uốn cong theo đường đàn hồi y(x) nhân hệ số phóng đại biến dạng
      const dispMeters = (yMm * 0.001) * deformationScale;
      posAttr.setY(i, localY - dispMeters);
    }

    beamGeo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));
    beamGeo.computeVertexNormals();

    const beamMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.42,
      metalness: 0.18,
      side: THREE.DoubleSide,
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.castShadow = true;
    beamMesh.receiveShadow = true;
    dynamicGroup.add(beamMesh);

    // Thêm đường viền trục dầm chưa biến dạng (tham chiếu nét mờ)
    const refAxisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-L / 2, 0, 0),
      new THREE.Vector3(L / 2, 0, 0),
    ]);
    const refAxisMat = new THREE.LineDashedMaterial({
      color: 0x64748b,
      dashSize: 0.12,
      gapSize: 0.08,
      transparent: true,
      opacity: 0.65,
    });
    const refAxisLine = new THREE.Line(refAxisGeo, refAxisMat);
    refAxisLine.computeLineDistances();
    dynamicGroup.add(refAxisLine);

    // 2. Dựng gối tựa / ngàm tại 2 đầu dầm
    const supportMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.45,
      metalness: 0.55,
    });
    const basePlateMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.6,
      metalness: 0.35,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.75,
      metalness: 0.15,
    });

    const supHeight = Math.max(0.18, hMeters * 0.65);
    const supDepth = Math.max(0.16, widthMeters * 1.15);
    const yBottomBeam = -hMeters / 2;
    let lowestY = yBottomBeam;

    const addPinnedSupport = (xPos: number) => {
      const g = new THREE.Group();
      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, supHeight * 0.48, supHeight, 4),
        supportMat
      );
      cone.rotation.y = Math.PI / 4;
      cone.scale.set(1, 1, supDepth / (supHeight * 0.7));
      cone.position.y = yBottomBeam - supHeight / 2;

      const pin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, supDepth * 1.05, 16),
        basePlateMat
      );
      pin.rotation.x = Math.PI / 2;
      pin.position.y = yBottomBeam - 0.015;

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(supHeight * 1.15, 0.04, supDepth * 1.25),
        basePlateMat
      );
      base.position.y = yBottomBeam - supHeight - 0.02;

      g.add(cone, pin, base);
      g.position.x = xPos;
      dynamicGroup.add(g);
      lowestY = Math.min(lowestY, yBottomBeam - supHeight - 0.04);
    };

    const addRollerSupport = (xPos: number) => {
      const g = new THREE.Group();
      const triH = supHeight * 0.76;
      const rollerR = supHeight * 0.12;

      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, triH * 0.52, triH, 4),
        supportMat
      );
      cone.rotation.y = Math.PI / 4;
      cone.scale.set(1, 1, supDepth / (triH * 0.7));
      cone.position.y = yBottomBeam - triH / 2;

      const r1 = new THREE.Mesh(
        new THREE.CylinderGeometry(rollerR, rollerR, supDepth * 1.05, 16),
        supportMat
      );
      r1.rotation.x = Math.PI / 2;
      r1.position.set(-triH * 0.28, yBottomBeam - triH - rollerR, 0);

      const r2 = r1.clone();
      r2.position.set(triH * 0.28, yBottomBeam - triH - rollerR, 0);

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(supHeight * 1.2, 0.04, supDepth * 1.25),
        basePlateMat
      );
      base.position.y = yBottomBeam - triH - rollerR * 2 - 0.02;

      g.add(cone, r1, r2, base);
      g.position.x = xPos;
      dynamicGroup.add(g);
      lowestY = Math.min(lowestY, yBottomBeam - triH - rollerR * 2 - 0.04);
    };

    const addFixedWall = (xPos: number, side: 'left' | 'right') => {
      const wallThick = Math.max(0.14, L * 0.035);
      const wallH = Math.max(0.45, hMeters * 2.1);
      const wallD = Math.max(0.32, widthMeters * 2.0);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, wallD), wallMat);
      wall.position.set(xPos + (side === 'left' ? -wallThick / 2 : wallThick / 2), 0, 0);
      dynamicGroup.add(wall);
      lowestY = Math.min(lowestY, -wallH / 2);
    };

    if (input.supportType === 'simple') {
      addPinnedSupport(-L / 2);
      addRollerSupport(L / 2);
    } else if (input.supportType === 'cantilever') {
      addFixedWall(-L / 2, 'left');
    } else {
      addFixedWall(-L / 2, 'left');
      addFixedWall(L / 2, 'right');
    }

    // Đặt mặt lưới nền ngay dưới gối tựa / độ võng lớn nhất
    const maxDispMeters = (result.extremes.maxDeflection * 0.001) * deformationScale;
    gridHelper.position.y = Math.min(lowestY, yBottomBeam - maxDispMeters) - 0.15;

    // 3. Vector mũi tên lực tải trọng (P tập trung màu đỏ, q phân bố màu xanh dương)
    const arrowScale = Math.max(0.35, Math.min(1.1, L * 0.16));

    if (input.P > 0) {
      const pXWorld = input.a - L / 2;
      const { yMm } = sampleBeamAtX(result.points, L, input.a);
      const topBeamY = hMeters / 2 - (yMm * 0.001) * deformationScale;
      const pLen = arrowScale * (0.75 + 0.5 * Math.min(1, input.P / 250));
      const pArrow = createArrowMesh(
        pLen,
        Math.max(0.014, arrowScale * 0.032),
        Math.max(0.08, pLen * 0.26),
        Math.max(0.04, arrowScale * 0.085),
        0xdc2626
      );
      pArrow.position.set(pXWorld, topBeamY + 0.015, 0);
      dynamicGroup.add(pArrow);
    }

    if (input.q > 0) {
      const qCount = Math.max(5, Math.min(13, Math.round(L * 2) + 1));
      const qLen = arrowScale * (0.48 + 0.25 * Math.min(1, input.q / 50));
      const qShaftR = Math.max(0.009, arrowScale * 0.02);
      const qHeadL = Math.max(0.06, qLen * 0.28);
      const qHeadR = Math.max(0.028, arrowScale * 0.055);

      const topBarPoints: THREE.Vector3[] = [];
      for (let idx = 0; idx < qCount; idx++) {
        const frac = idx / (qCount - 1);
        const xFromLeft = frac * L;
        const xWorld = xFromLeft - L / 2;
        const { yMm } = sampleBeamAtX(result.points, L, xFromLeft);
        const topBeamY = hMeters / 2 - (yMm * 0.001) * deformationScale;

        const qArrow = createArrowMesh(qLen, qShaftR, qHeadL, qHeadR, 0x2563eb);
        qArrow.position.set(xWorld, topBeamY + 0.015, 0);
        dynamicGroup.add(qArrow);
        topBarPoints.push(new THREE.Vector3(xWorld, topBeamY + 0.015 + qLen, 0));
      }

      const topBarGeo = new THREE.BufferGeometry().setFromPoints(topBarPoints);
      const topBarMat = new THREE.LineBasicMaterial({ color: 0x2563eb });
      dynamicGroup.add(new THREE.Line(topBarGeo, topBarMat));
    }
  }, [input, result, deformationScale]);

  return (
    <div className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 sm:h-80">
      {/* Three.js Canvas Host */}
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top Left Overlay: Legend & Controls Hint */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col gap-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-200/90 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-2xs backdrop-blur-xs">
          <span className="h-2 w-2 rounded-full bg-blue-600" />
          <span>Mô hình 3D Three.js · Kéo để xoay, cuộn để thu phóng</span>
        </div>
      </div>

      {/* Top Right Overlay: Reset Camera Button */}
      <button
        type="button"
        onClick={resetCameraView}
        className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-2xs backdrop-blur-xs transition hover:bg-white hover:text-blue-700"
        title="Đặt lại góc nhìn camera 3D"
      >
        <RotateCcw className="h-3 w-3" />
        Góc nhìn mặc định
      </button>

      {/* Bottom Left Overlay: Stress Heatmap Colorbar */}
      <div className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-lg border border-slate-200/90 bg-white/90 px-2.5 py-1.5 text-[10px] shadow-2xs backdrop-blur-xs">
        <div className="mb-1 flex items-center justify-between gap-4 font-semibold text-slate-700">
          <span>Bản đồ ứng suất σ / σ_gh</span>
          <span className="tabular-nums text-slate-500">
            0 → {formatNum(input.sigmaLimit, 1)} MPa
          </span>
        </div>
        <div
          className="h-2 w-48 rounded-full"
          style={{
            background:
              'linear-gradient(90deg, #2563eb 0%, #16a34a 35%, #eab308 70%, #ff1e1e 100%)',
          }}
        />
        <div className="mt-0.5 flex justify-between text-[9.5px] text-slate-500 tabular-nums">
          <span>0%</span>
          <span>35%</span>
          <span>70%</span>
          <span className="font-semibold text-red-600">≥100% (Chảy/Hủy)</span>
        </div>
      </div>

      {/* Bottom Right Overlay: Active Deformation Scale */}
      <div className="pointer-events-none absolute right-2.5 bottom-2.5 rounded-md border border-slate-200/90 bg-white/90 px-2 py-1 text-[10.5px] font-medium text-slate-700 tabular-nums shadow-2xs backdrop-blur-xs">
        Phóng đại biến dạng: <strong className="text-blue-700">{deformationScale}×</strong>
      </div>
    </div>
  );
};
