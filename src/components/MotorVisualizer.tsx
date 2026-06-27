/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EvolutionStep, VectorSettings } from "../types";

interface MotorVisualizerProps {
  currentStep: EvolutionStep;
  theta: number;
  setTheta: React.Dispatch<React.SetStateAction<number>>;
  fieldB: number;
  currentI: number;
  vectors: VectorSettings;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  animationSpeed: number;
  stalled: boolean;
  setStalled: (stalled: boolean) => void;
  isLightMode?: boolean;
  // Synchronous additions
  syncDelta?: number;
  syncLoad?: number;
  excitationIf?: number;
  rotorState?: "starting" | "synchronous";
}

export const MotorVisualizer: React.FC<MotorVisualizerProps> = ({
  currentStep,
  theta,
  setTheta,
  fieldB,
  currentI,
  vectors,
  isPlaying,
  setIsPlaying,
  animationSpeed,
  stalled,
  setStalled,
  isLightMode = false,
  syncDelta = 30,
  syncLoad = 1.2,
  excitationIf = 2.0,
  rotorState = "synchronous",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Refs for scene variables to access in requestAnimationFrame
  const stepRef = useRef(currentStep);
  const thetaRef = useRef(theta);
  const magnetAngleRef = useRef(0);
  const playRef = useRef(isPlaying);
  const bRef = useRef(fieldB);
  const iRef = useRef(currentI);
  const speedRef = useRef(animationSpeed);
  const vectorsRef = useRef(vectors);
  const stalledRef = useRef(stalled);
  const lightModeRef = useRef(isLightMode);

  // Synchronous additions
  const syncDeltaRef = useRef(syncDelta);
  const syncLoadRef = useRef(syncLoad);
  const excitationIfRef = useRef(excitationIf);
  const rotorStateRef = useRef(rotorState);

  // Keep refs in sync with props
  useEffect(() => { stepRef.current = currentStep; }, [currentStep]);
  useEffect(() => { thetaRef.current = theta; }, [theta]);
  useEffect(() => { playRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { bRef.current = fieldB; }, [fieldB]);
  useEffect(() => { iRef.current = currentI; }, [currentI]);
  useEffect(() => { speedRef.current = animationSpeed; }, [animationSpeed]);
  useEffect(() => { vectorsRef.current = vectors; }, [vectors]);
  useEffect(() => { stalledRef.current = stalled; }, [stalled]);
  useEffect(() => { lightModeRef.current = isLightMode; }, [isLightMode]);
  
  useEffect(() => { syncDeltaRef.current = syncDelta; }, [syncDelta]);
  useEffect(() => { syncLoadRef.current = syncLoad; }, [syncLoad]);
  useEffect(() => { excitationIfRef.current = excitationIf; }, [excitationIf]);
  useEffect(() => { rotorStateRef.current = rotorState; }, [rotorState]);

  // Three.js internal objects for runtime updates
  const sceneObjectsRef = useRef<{
    scene?: THREE.Scene;
    gridHelper?: THREE.GridHelper;
    wireGroup?: THREE.Group;
    loopGroup?: THREE.Group;
    rotorGroup?: THREE.Group;
    shaftMesh?: THREE.Mesh;
    northPole?: THREE.Mesh;
    southPole?: THREE.Mesh;
    magnetsGroup?: THREE.Group;
    mountGlowTop?: THREE.Mesh;
    mountGlowBottom?: THREE.Mesh;
    secondaryLoopsGroup?: THREE.Group;
    secondaryCones?: THREE.Mesh[];
    bFieldLines: THREE.Line[];
    bFieldArrows: THREE.Mesh[];
    electrons: THREE.Mesh[];
    electronTracks: { path: THREE.Vector3[]; mesh: THREE.Mesh }[];
    forceArrows: THREE.ArrowHelper[];
    currentArrows: THREE.ArrowHelper[];
    torqueArc?: THREE.Group;
    commutatorGroup?: THREE.Group;
    brushesGroup?: THREE.Group;
    rotorCoreMesh?: THREE.Mesh;
    bottomCross?: THREE.Mesh;
    openBottomLeft?: THREE.Mesh;
    openBottomRight?: THREE.Mesh;
    terminalPadLeft?: THREE.Mesh;
    terminalPadRight?: THREE.Mesh;
    polarityGroupLeft?: THREE.Group;
    polarityGroupRight?: THREE.Group;
    plusSignLeft?: THREE.Group;
    minusSignLeft?: THREE.Mesh;
    plusSignRight?: THREE.Group;
    minusSignRight?: THREE.Mesh;
    // Synchronous motor additions
    synchronousGroup?: THREE.Group;
    syncVectorsGroup?: THREE.Group;
    syncRingsGroup?: THREE.Group;
    syncStatorWindingGroup?: THREE.Group;
    syncRotorElectromagnetGroup?: THREE.Group;
    syncStatorFluxArrow?: THREE.ArrowHelper;
    syncRotorFluxArrow?: THREE.ArrowHelper;
    syncTensionLine?: THREE.Line;
    syncOuterRingGroup?: THREE.Group;
    syncInnerRingGroup?: THREE.Group;
    syncRingsTensionLines?: THREE.Line[];
    syncStatorCoilMaterials?: THREE.MeshStandardMaterial[];
    syncRotorDamperBars?: THREE.Mesh[];
    syncRotorDamperHalos?: THREE.Mesh[];
    syncDischargeResistor?: THREE.Mesh;
    // Interactive Locking Analogy Additions
    syncFieldLinesGroup?: THREE.Group;
    syncFieldLines?: THREE.Line[];
    syncStatorAxis?: THREE.Line;
    syncRotorAxis?: THREE.Line;
    syncAngleArc?: THREE.Line;
    syncAngleCone?: THREE.Mesh;
    // 3-Phase RMF Flux Line Additions
    syncRmfFluxGroup?: THREE.Group;
    syncRmfCores?: THREE.Mesh[];
    syncRmfGlows?: THREE.Mesh[];
    syncRmfArrows?: THREE.Mesh[];
    syncResultantRmfArrow?: THREE.ArrowHelper;
    syncStatorPoleLabels?: THREE.Mesh[];
    syncDynamicPoleLabelsN?: THREE.Mesh[];
    syncDynamicPoleLabelsS?: THREE.Mesh[];
  }>({
    bFieldLines: [],
    bFieldArrows: [],
    electrons: [],
    electronTracks: [],
    forceArrows: [],
    currentArrows: [],
  });

  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    // --- 1. SETUP THREE.JS ---
    const width = containerRef.current.clientWidth || 600;
    const height = containerRef.current.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isLightMode ? "#ffffff" : "#121212");

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(6, 4, 8);

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;

    // Grid Helper
    const gridColor1 = isLightMode ? "#cccccc" : "#262626";
    const gridColor2 = isLightMode ? "#e5e7eb" : "#171717";
    const gridHelper = new THREE.GridHelper(20, 20, gridColor1, gridColor2);
    gridHelper.position.y = -3;
    scene.add(gridHelper);

    // Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 + 0.1; // Don't go too far below ground
    controls.minDistance = 3;
    controls.maxDistance = 15;

    // Zoom to mouse pointer functionality
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handleWheel = (event: WheelEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      // Check intersections with objects in the scene
      const intersects = raycaster.intersectObjects(scene.children, true);
      const targetPoint = new THREE.Vector3();
      let hasIntersection = false;

      if (intersects.length > 0) {
        for (const hit of intersects) {
          // Skip grid helper or non-mesh objects
          if (hit.object !== gridHelper && !(hit.object instanceof THREE.GridHelper)) {
            targetPoint.copy(hit.point);
            hasIntersection = true;
            break;
          }
        }
      }

      // Fallback: intersect with horizontal plane at current controls target height
      if (!hasIntersection) {
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -controls.target.y);
        raycaster.ray.intersectPlane(plane, targetPoint);
        hasIntersection = true;
      }

      // Smoothly move the camera target towards the mouse cursor point on zoom-in
      if (hasIntersection && targetPoint.length() < 15) {
        if (event.deltaY < 0) {
          // Zooming in - shift controls target closer to mouse position
          controls.target.lerp(targetPoint, 0.15);
        }
      }
    };

    renderer.domElement.addEventListener("wheel", handleWheel, { passive: true });

    // Lighting
    const ambientLight = new THREE.AmbientLight("#ffffff", 0.6);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight("#ffffff", 0.8);
    dirLight1.position.set(5, 10, 7);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight("#a855f7", 0.3); // subtle purple fill
    dirLight2.position.set(-5, -5, -5);
    scene.add(dirLight2);

    const pointLight = new THREE.PointLight("#fbbf24", 0.5, 10);
    pointLight.position.set(0, 2, 0);
    scene.add(pointLight);

    // --- 2. CREATE MAGNETS ---
    const magnetsGroup = new THREE.Group();
    scene.add(magnetsGroup);

    const magnetGeom = new THREE.BoxGeometry(1.5, 4, 4);
    
    // Custom materials for metallic look
    const northMat = new THREE.MeshStandardMaterial({
      color: "#ef4444", // Red
      metalness: 0.7,
      roughness: 0.3,
      emissive: "#3b0712",
    });

    const southMat = new THREE.MeshStandardMaterial({
      color: "#3b82f6", // Blue
      metalness: 0.7,
      roughness: 0.3,
      emissive: "#051b3b",
    });

    const northPole = new THREE.Mesh(magnetGeom, northMat);
    northPole.position.set(4, 0, 0);
    magnetsGroup.add(northPole);

    const southPole = new THREE.Mesh(magnetGeom, southMat);
    southPole.position.set(-4, 0, 0);
    magnetsGroup.add(southPole);

    // Add visual "N" and "S" text panels to magnets
    const textCanvasN = document.createElement("canvas");
    textCanvasN.width = 128;
    textCanvasN.height = 128;
    const ctxN = textCanvasN.getContext("2d");
    if (ctxN) {
      ctxN.fillStyle = "#ef4444";
      ctxN.fillRect(0, 0, 128, 128);
      ctxN.fillStyle = "#ffffff";
      ctxN.font = "bold 80px monospace";
      ctxN.textAlign = "center";
      ctxN.textBaseline = "middle";
      ctxN.fillText("N", 64, 64);
    }
    const textureN = new THREE.CanvasTexture(textCanvasN);
    const labelGeomN = new THREE.PlaneGeometry(1.2, 1.2);
    const labelMatN = new THREE.MeshBasicMaterial({ map: textureN, side: THREE.DoubleSide });
    const labelN = new THREE.Mesh(labelGeomN, labelMatN);
    labelN.position.set(3.19, 0, 0);
    labelN.rotation.y = Math.PI / 2;
    magnetsGroup.add(labelN);

    const textCanvasS = document.createElement("canvas");
    textCanvasS.width = 128;
    textCanvasS.height = 128;
    const ctxS = textCanvasS.getContext("2d");
    if (ctxS) {
      ctxS.fillStyle = "#3b82f6";
      ctxS.fillRect(0, 0, 128, 128);
      ctxS.fillStyle = "#ffffff";
      ctxS.font = "bold 80px monospace";
      ctxS.textAlign = "center";
      ctxS.textBaseline = "middle";
      ctxS.fillText("S", 64, 64);
    }
    const textureS = new THREE.CanvasTexture(textCanvasS);
    const labelGeomS = new THREE.PlaneGeometry(1.2, 1.2);
    const labelMatS = new THREE.MeshBasicMaterial({ map: textureS, side: THREE.DoubleSide });
    const labelS = new THREE.Mesh(labelGeomS, labelMatS);
    labelS.position.set(-3.19, 0, 0);
    labelS.rotation.y = -Math.PI / 2;
    magnetsGroup.add(labelS);

    // --- 3. CREATE CENTRAL SHAFT ---
    const shaftGeom = new THREE.CylinderGeometry(0.12, 0.12, 6, 16);
    const shaftMat = new THREE.MeshStandardMaterial({
      color: "#262626",
      metalness: 0.9,
      roughness: 0.1,
    });
    const shaftMesh = new THREE.Mesh(shaftGeom, shaftMat);
    scene.add(shaftMesh);

    // --- 4. CREATE B-FIELD LINES (GREEN) ---
    const bFieldLines: THREE.Line[] = [];
    const bFieldArrows: THREE.Mesh[] = [];
    const initialFluxColor = isLightMode ? "#047857" : "#10b981";
    const bLineMaterial = new THREE.LineBasicMaterial({
      color: initialFluxColor, // Green
      transparent: true,
      opacity: isLightMode ? 0.6 : 0.4,
    });

    const bArrowGeom = new THREE.ConeGeometry(0.08, 0.2, 8);
    const bArrowMat = new THREE.MeshBasicMaterial({
      color: initialFluxColor,
      transparent: true,
      opacity: isLightMode ? 0.95 : 0.75,
    });

    // We make 12 flow lines parallel to X-axis going from North (+X) to South (-X)
    // Actually, magnetic field flows from North to South, which means from +X (North) to -X (South).
    const lineYOffsets = [-1.5, -0.5, 0.5, 1.5];
    const lineZOffsets = [-1.5, -0.5, 0.5, 1.5];

    lineYOffsets.forEach((yVal) => {
      lineZOffsets.forEach((zVal) => {
        // Skip positions close to center to not clutter the inner coils
        if (Math.abs(yVal) < 1 && Math.abs(zVal) < 1) return;

        const points = [
          new THREE.Vector3(3.1, yVal, zVal),
          new THREE.Vector3(-3.1, yVal, zVal),
        ];
        const lineGeom = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(lineGeom, bLineMaterial);
        magnetsGroup.add(line);
        bFieldLines.push(line);

        // Add 1 flying arrow indicator per line
        const arrow = new THREE.Mesh(bArrowGeom, bArrowMat);
        arrow.rotation.z = Math.PI / 2; // points along -X
        magnetsGroup.add(arrow);
        bFieldArrows.push(arrow);
      });
    });

    // --- 5. MAIN CONTAINER GROUPS FOR ROTATING ELEMENTS ---
    const motorGroup = new THREE.Group();
    scene.add(motorGroup);

    // Step 1: Single Wire Group (Non-rotating or slightly bending)
    const wireGroup = new THREE.Group();
    scene.add(wireGroup);

    // Step 2-3: Single Loop Group
    const loopGroup = new THREE.Group();
    motorGroup.add(loopGroup);

    // Mount stress glow visual elements (for Step 2B)
    const mountGlowTopGeom = new THREE.CylinderGeometry(0.25, 0.25, 0.15, 16);
    const mountGlowBottomGeom = new THREE.CylinderGeometry(0.25, 0.25, 0.15, 16);
    const mountGlowMat = new THREE.MeshBasicMaterial({
      color: "#ef4444", // Crimson Red
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const mountGlowTop = new THREE.Mesh(mountGlowTopGeom, mountGlowMat);
    mountGlowTop.position.set(0, 2, 0);
    const mountGlowBottom = new THREE.Mesh(mountGlowBottomGeom, mountGlowMat);
    mountGlowBottom.position.set(0, -2, 0);
    loopGroup.add(mountGlowTop, mountGlowBottom);
    mountGlowTop.visible = false;
    mountGlowBottom.visible = false;

    // Secondary Flux Loops Group (Lenz's Law Loops)
    const secondaryLoopsGroup = new THREE.Group();
    scene.add(secondaryLoopsGroup);
    const secondaryLines: THREE.Line[] = [];
    const secondaryCones: THREE.Mesh[] = [];

    const loopYPositions = [-1.0, 0, 1.0];
    const legRadius = 0.5;

    const legEllipseMat = new THREE.LineBasicMaterial({
      color: "#10b981", // Green
      transparent: true,
      opacity: 0.8,
    });

    const coneGeom = new THREE.ConeGeometry(0.06, 0.18, 8);
    const coneMat = new THREE.MeshBasicMaterial({ color: "#10b981", transparent: true, opacity: 0.8 });

    loopYPositions.forEach((yPos) => {
      // Left leg loop (centered at -1.2, yPos, 0)
      const pointsL: THREE.Vector3[] = [];
      const segments = 32;
      for (let i = 0; i <= segments; i++) {
        const t = (i / segments) * Math.PI * 2;
        pointsL.push(new THREE.Vector3(-1.2 + legRadius * Math.cos(t), yPos, legRadius * Math.sin(t)));
      }
      const geomL = new THREE.BufferGeometry().setFromPoints(pointsL);
      const lineL = new THREE.Line(geomL, legEllipseMat);
      secondaryLoopsGroup.add(lineL);
      secondaryLines.push(lineL);

      // Left leg cone inside loop (placed at -0.7, yPos, 0)
      const coneL = new THREE.Mesh(coneGeom, coneMat);
      coneL.position.set(-0.7, yPos, 0);
      coneL.rotation.x = -Math.PI / 2;
      secondaryLoopsGroup.add(coneL);
      secondaryCones.push(coneL);

      // Right leg loop (centered at 1.2, yPos, 0)
      const pointsR: THREE.Vector3[] = [];
      for (let i = 0; i <= segments; i++) {
        const t = (i / segments) * Math.PI * 2;
        pointsR.push(new THREE.Vector3(1.2 + legRadius * Math.cos(t), yPos, legRadius * Math.sin(t)));
      }
      const geomR = new THREE.BufferGeometry().setFromPoints(pointsR);
      const lineR = new THREE.Line(geomR, legEllipseMat);
      secondaryLoopsGroup.add(lineR);
      secondaryLines.push(lineR);

      // Right leg cone inside loop (placed at 0.7, yPos, 0)
      const coneR = new THREE.Mesh(coneGeom, coneMat);
      coneR.position.set(0.7, yPos, 0);
      coneR.rotation.x = -Math.PI / 2;
      secondaryLoopsGroup.add(coneR);
      secondaryCones.push(coneR);
    });

    // Step 4: Multi-Coil Core and Armature Group
    const armatureGroup = new THREE.Group();
    motorGroup.add(armatureGroup);

    // --- 5.1 STEP 1: DEFINE THE SINGLE WIRE (along Y-axis) ---
    // In step 1, the wire is straight but bends under Lorentz force.
    // We will build a dynamically updated tube using a quadratic bezier curve or a series of points.
    const wirePointsCount = 20;
    const wirePositions = new Float32Array(wirePointsCount * 3);
    const wireGeom = new THREE.BufferGeometry();
    wireGeom.setAttribute("position", new THREE.BufferAttribute(wirePositions, 3));
    const copperMat = new THREE.MeshStandardMaterial({
      color: "#b45309", // Copper/Amber
      metalness: 0.9,
      roughness: 0.2,
    });
    // For wire visual depth, we can construct 10 segments of Cylinder meshes that we position,
    // or just a thick Line. Let's make a beautiful copper cylinder that bends or just a thick Line for simplicity and reliability.
    // Let's create a custom Line with thick material or a cylinder mesh. To bend it easily, we'll use a CatmullRomCurve3
    // and rebuild a TubeGeometry on demand or just use a Segmented Cylinder. Let's build a Segmented cylinder or a bendable cylinder!
    // To make it look beautiful, we can represent the wire in Step 1 as a list of 11 small cylinders linked together!
    // That way we can easily offset them in the Z-direction based on force.
    const wireSegmentsGroup = new THREE.Group();
    wireGroup.add(wireSegmentsGroup);

    const segmentCount = 12;
    const wireSegments: THREE.Mesh[] = [];
    const segmentGeom = new THREE.CylinderGeometry(0.08, 0.08, 4 / segmentCount, 8);
    segmentGeom.rotateX(Math.PI / 2); // Make cylinder point along local coordinate axis if needed

    for (let s = 0; s < segmentCount; s++) {
      const segMesh = new THREE.Mesh(segmentGeom, copperMat);
      // Position initially along the Y-axis from -2 to +2
      const yPos = -2 + (s / (segmentCount - 1)) * 4;
      segMesh.position.set(0, yPos, 0);
      wireSegmentsGroup.add(segMesh);
      wireSegments.push(segMesh);
    }

    // --- 5.2 STEP 2-3: THE SINGLE RECTANGULAR LOOP ---
    // A loop from y = -2 to +2, x = -1.2 to +1.2
    const loopWireMat = new THREE.MeshStandardMaterial({
      color: "#d97706", // Copper
      metalness: 0.8,
      roughness: 0.2,
    });

    const loopWireGeom = new THREE.CylinderGeometry(0.07, 0.07, 4, 16);
    const loopCrossGeom = new THREE.CylinderGeometry(0.07, 0.07, 2.4, 16);
    loopCrossGeom.rotateZ(Math.PI / 2); // align along X

    const sideA = new THREE.Mesh(loopWireGeom, loopWireMat);
    sideA.position.set(1.2, 0, 0);
    loopGroup.add(sideA);

    const sideB = new THREE.Mesh(loopWireGeom, loopWireMat);
    sideB.position.set(-1.2, 0, 0);
    loopGroup.add(sideB);

    const topCross = new THREE.Mesh(loopCrossGeom, loopWireMat);
    topCross.position.set(0, 2, 0);
    loopGroup.add(topCross);

    const bottomCross = new THREE.Mesh(loopCrossGeom, loopWireMat);
    bottomCross.position.set(0, -2, 0);
    loopGroup.add(bottomCross);
    sceneObjectsRef.current.bottomCross = bottomCross;

    // Open terminal parts for Induction Phase 1 (Faraday EMF)
    const openWireGeom = new THREE.CylinderGeometry(0.07, 0.07, 0.9, 16);
    openWireGeom.rotateZ(Math.PI / 2); // align along X

    const openBottomLeft = new THREE.Mesh(openWireGeom, loopWireMat);
    openBottomLeft.position.set(-0.75, -2, 0);
    loopGroup.add(openBottomLeft);
    sceneObjectsRef.current.openBottomLeft = openBottomLeft;

    const openBottomRight = new THREE.Mesh(openWireGeom, loopWireMat);
    openBottomRight.position.set(0.75, -2, 0);
    loopGroup.add(openBottomRight);
    sceneObjectsRef.current.openBottomRight = openBottomRight;

    // Shiny gold terminal pads at the ends of the open wire
    const terminalPadMat = new THREE.MeshStandardMaterial({
      color: "#f59e0b", // Golden Amber
      metalness: 0.9,
      roughness: 0.1,
    });
    const terminalPadGeom = new THREE.SphereGeometry(0.12, 16, 16);

    const terminalPadLeft = new THREE.Mesh(terminalPadGeom, terminalPadMat);
    terminalPadLeft.position.set(-0.3, -2, 0);
    loopGroup.add(terminalPadLeft);
    sceneObjectsRef.current.terminalPadLeft = terminalPadLeft;

    const terminalPadRight = new THREE.Mesh(terminalPadGeom, terminalPadMat);
    terminalPadRight.position.set(0.3, -2, 0);
    loopGroup.add(terminalPadRight);
    sceneObjectsRef.current.terminalPadRight = terminalPadRight;

    // Dynamic Polarity indicators: +/- groups
    const plusMat = new THREE.MeshBasicMaterial({ color: "#ef4444" }); // Red
    const minusMat = new THREE.MeshBasicMaterial({ color: "#3b82f6" }); // Blue

    const plusSignLeft = new THREE.Group();
    const hBarL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.06), plusMat);
    const vBarL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, 0.06), plusMat);
    plusSignLeft.add(hBarL, vBarL);
    plusSignLeft.visible = false;

    const minusSignLeft = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.06), minusMat);
    minusSignLeft.visible = false;

    const polarityGroupLeft = new THREE.Group();
    polarityGroupLeft.position.set(-0.3, -2.4, 0);
    polarityGroupLeft.add(plusSignLeft, minusSignLeft);
    loopGroup.add(polarityGroupLeft);
    sceneObjectsRef.current.polarityGroupLeft = polarityGroupLeft;
    sceneObjectsRef.current.plusSignLeft = plusSignLeft;
    sceneObjectsRef.current.minusSignLeft = minusSignLeft;

    const plusSignRight = new THREE.Group();
    const hBarR = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.06), plusMat);
    const vBarR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.25, 0.06), plusMat);
    plusSignRight.add(hBarR, vBarR);
    plusSignRight.visible = false;

    const minusSignRight = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 0.06), minusMat);
    minusSignRight.visible = false;

    const polarityGroupRight = new THREE.Group();
    polarityGroupRight.position.set(0.3, -2.4, 0);
    polarityGroupRight.add(plusSignRight, minusSignRight);
    loopGroup.add(polarityGroupRight);
    sceneObjectsRef.current.polarityGroupRight = polarityGroupRight;
    sceneObjectsRef.current.plusSignRight = plusSignRight;
    sceneObjectsRef.current.minusSignRight = minusSignRight;

    // --- 5.3 COMMUTATOR & BRUSHES ---
    const commutatorGroup = new THREE.Group();
    // Position it at the bottom of the shaft
    commutatorGroup.position.set(0, -1.8, 0);
    motorGroup.add(commutatorGroup);

    // Commutator segments
    // Split ring: two half-cylinders
    const ringGeomLeft = new THREE.CylinderGeometry(0.32, 0.32, 0.6, 16, 1, false, 0, Math.PI - 0.15);
    const ringGeomRight = new THREE.CylinderGeometry(0.32, 0.32, 0.6, 16, 1, false, Math.PI, Math.PI - 0.15);

    const commMatLeft = new THREE.MeshStandardMaterial({
      color: "#f59e0b", // Amber copper
      metalness: 0.9,
      roughness: 0.1,
    });
    const commMatRight = new THREE.MeshStandardMaterial({
      color: "#f59e0b",
      metalness: 0.9,
      roughness: 0.1,
    });

    const commLeft = new THREE.Mesh(ringGeomLeft, commMatLeft);
    const commRight = new THREE.Mesh(ringGeomRight, commMatRight);
    commutatorGroup.add(commLeft, commRight);

    // Brushes: static yellow blocks making contact at -1.8 Y
    const brushesGroup = new THREE.Group();
    brushesGroup.position.set(0, -1.8, 0);
    scene.add(brushesGroup); // add directly to scene so they don't rotate!

    const brushGeom = new THREE.BoxGeometry(0.3, 0.2, 0.15);
    const brushMat = new THREE.MeshStandardMaterial({
      color: "#eab308", // Yellow contact brushes
      metalness: 0.4,
      roughness: 0.4,
      emissive: "#3f2e03",
    });

    const brushLeft = new THREE.Mesh(brushGeom, brushMat);
    brushLeft.position.set(0.42, 0, 0); // contact left ring
    
    const brushRight = new THREE.Mesh(brushGeom, brushMat);
    brushRight.position.set(-0.42, 0, 0); // contact right ring
    brushesGroup.add(brushLeft, brushRight);

    // Add visual sparks/spark particles for contact
    const sparkParticlesGeom = new THREE.BufferGeometry();
    const sparkCount = 8;
    const sparkPos = new Float32Array(sparkCount * 3);
    sparkParticlesGeom.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: "#fbbf24",
      size: 0.12,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    const sparkPointsLeft = new THREE.Points(sparkParticlesGeom, sparkMat);
    const sparkPointsRight = new THREE.Points(sparkParticlesGeom.clone(), sparkMat);
    sparkPointsLeft.position.set(0.35, 0, 0);
    sparkPointsRight.position.set(-0.35, 0, 0);
    brushesGroup.add(sparkPointsLeft, sparkPointsRight);

    // --- 5.4 STEP 4: MULTI-COIL CYLINDRICAL ARMATURE ---
    // A laminated steel rotor core (gray cylinder) with slots, and 3 interleaved coils at 60 degree offsets
    const rotorCoreGeom = new THREE.CylinderGeometry(1.0, 1.0, 3.2, 24);
    const rotorCoreMat = new THREE.MeshStandardMaterial({
      color: "#404040", // Dark grey iron
      metalness: 0.6,
      roughness: 0.5,
    });
    const rotorCoreMesh = new THREE.Mesh(rotorCoreGeom, rotorCoreMat);
    armatureGroup.add(rotorCoreMesh);

    // Multi-Coils: We construct 3 nested rectangular loops
    const coilGroup1 = new THREE.Group(); // 0 deg
    const coilGroup2 = new THREE.Group(); // 60 deg
    coilGroup2.rotation.y = Math.PI / 3;
    const coilGroup3 = new THREE.Group(); // 120 deg
    coilGroup3.rotation.y = (Math.PI * 2) / 3;

    armatureGroup.add(coilGroup1, coilGroup2, coilGroup3);

    // Materials for the 3 coils to distinguish them
    const coilMat1 = new THREE.MeshStandardMaterial({ color: "#f87171", metalness: 0.8, roughness: 0.3 }); // Coil 1 (Reddish)
    const coilMat2 = new THREE.MeshStandardMaterial({ color: "#f472b6", metalness: 0.8, roughness: 0.3 }); // Coil 2 (Pinkish)
    const coilMat3 = new THREE.MeshStandardMaterial({ color: "#c084fc", metalness: 0.8, roughness: 0.3 }); // Coil 3 (Purplish)

    const buildCoilOnGroup = (group: THREE.Group, material: THREE.Material) => {
      // Loop slightly smaller or larger to prevent overlap
      const cSideA = new THREE.Mesh(loopWireGeom, material);
      cSideA.position.set(1.05, 0, 0);
      const cSideB = new THREE.Mesh(loopWireGeom, material);
      cSideB.position.set(-1.05, 0, 0);
      const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 16), material);
      cTop.rotation.z = Math.PI / 2;
      cTop.position.set(0, 1.6, 0);
      const cBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 16), material);
      cBottom.rotation.z = Math.PI / 2;
      cBottom.position.set(0, -1.6, 0);

      group.add(cSideA, cSideB, cTop, cBottom);
    };

    buildCoilOnGroup(coilGroup1, coilMat1);
    buildCoilOnGroup(coilGroup2, coilMat2);
    buildCoilOnGroup(coilGroup3, coilMat3);

    // --- 6. GLOWING AMBER ELECTRONS (Amber spheres) ---
    // We create multiple spheres that fly along the wire paths
    const electronGeom = new THREE.SphereGeometry(0.07, 16, 16);
    const electronMat = new THREE.MeshBasicMaterial({
      color: "#fbbf24", // Amber glowing
      depthTest: false,
    });

    const activeElectrons: THREE.Mesh[] = [];
    const electronSpeed = 1.2;

    // We instantiate 16 electrons that can be dynamically placed/animated
    for (let e = 0; e < 24; e++) {
      const electron = new THREE.Mesh(electronGeom, electronMat);
      electron.renderOrder = 100;
      scene.add(electron);
      activeElectrons.push(electron);
    }

    // --- 7. FORCE ARROWS (CRIMSON RED) ---
    // Dynamic force vectors helper
    const forceArrows: THREE.ArrowHelper[] = [];

    // We can use THREE.ArrowHelper to draw the vectors dynamically.
    // One force arrow for Step 1.
    // Two force arrows for Step 2 and 3.
    // Up to six force arrows for Step 4.
    const createForceArrow = (color: string) => {
      const dir = new THREE.Vector3(0, 0, 1);
      const origin = new THREE.Vector3(0, 0, 0);
      const arrow = new THREE.ArrowHelper(dir, origin, 1, color, 0.3, 0.15);
      scene.add(arrow);
      return arrow;
    };

    const arrowColor = "#ef4444"; // Crimson Red
    const arrow1 = createForceArrow(arrowColor);
    const arrow2 = createForceArrow(arrowColor);
    const arrow3 = createForceArrow(arrowColor);
    const arrow4 = createForceArrow(arrowColor);
    const arrow5 = createForceArrow(arrowColor);
    const arrow6 = createForceArrow(arrowColor);

    forceArrows.push(arrow1, arrow2, arrow3, arrow4, arrow5, arrow6);

    // Current direction arrows (Amber/Yellow)
    const currentArrows: THREE.ArrowHelper[] = [];
    const currentArrowColor = isLightMode ? "#d97706" : "#fbbf24";
    const createCurrentArrow = () => {
      const dir = new THREE.Vector3(0, 1, 0);
      const origin = new THREE.Vector3(0, 0, 0);
      const arrow = new THREE.ArrowHelper(dir, origin, 1.0, currentArrowColor, 0.25, 0.12);
      scene.add(arrow);
      return arrow;
    };
    const cArrow1 = createCurrentArrow();
    const cArrow2 = createCurrentArrow();
    currentArrows.push(cArrow1, cArrow2);

    // --- 8. TORQUE ARC REPRESENTATION ---
    // Torque arc around the shaft at the center
    const torqueArcGroup = new THREE.Group();
    scene.add(torqueArcGroup);

    const arcShape = new THREE.Shape();
    arcShape.absarc(0, 0, 0.8, 0, Math.PI * 1.5, false);
    const arcPoints = arcShape.getPoints(24);
    const arcGeom = new THREE.BufferGeometry().setFromPoints(arcPoints);
    const arcLineMat = new THREE.LineBasicMaterial({
      color: "#ef4444",
      strokeWidth: 4,
    } as any);
    const torqueArcLine = new THREE.Line(arcGeom, arcLineMat);
    torqueArcLine.rotation.x = Math.PI / 2; // align horizontal
    torqueArcGroup.add(torqueArcLine);

    // Tip of torque arrow
    const torqueConeGeom = new THREE.ConeGeometry(0.12, 0.25, 8);
    const torqueConeMat = new THREE.MeshBasicMaterial({ color: "#ef4444" });
    const torqueCone = new THREE.Mesh(torqueConeGeom, torqueConeMat);
    torqueCone.position.set(0, 0, -0.8);
    torqueCone.rotation.y = Math.PI; // point tangentially
    torqueArcGroup.add(torqueCone);

    // --- 8.1. SYNCHRONOUS MOTOR 3D REPRESENTATION ---
    const synchronousGroup = new THREE.Group();
    scene.add(synchronousGroup);

    // Sub-group for Phase 1: Vectors
    const syncVectorsGroup = new THREE.Group();
    synchronousGroup.add(syncVectorsGroup);

    const syncStatorFluxArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0.1, 0),
      2.6,
      "#10b981", // Green for stator flux
      0.3,
      0.15
    );
    const syncRotorFluxArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0.1, 0),
      2.2,
      "#f59e0b", // Orange/Yellow for rotor flux
      0.3,
      0.15
    );
    syncVectorsGroup.add(syncStatorFluxArrow, syncRotorFluxArrow);

    // Tension line representing magnetic rubber band/spring
    const tensionPoints = [
      new THREE.Vector3(2.6, 0.1, 0),
      new THREE.Vector3(2.2, 0.1, 0)
    ];
    const tensionGeom = new THREE.BufferGeometry().setFromPoints(tensionPoints);
    const tensionMat = new THREE.LineDashedMaterial({
      color: "#f43f5e", // Pink/red
      dashSize: 0.15,
      gapSize: 0.1,
    });
    const syncTensionLine = new THREE.Line(tensionGeom, tensionMat);
    syncTensionLine.computeLineDistances();
    syncVectorsGroup.add(syncTensionLine);

    // Sub-group for Phase 2: Concentric Rings (Physical Analogy)
    const syncRingsGroup = new THREE.Group();
    synchronousGroup.add(syncRingsGroup);

    const syncOuterRingGroup = new THREE.Group();
    const syncInnerRingGroup = new THREE.Group();
    syncRingsGroup.add(syncOuterRingGroup, syncInnerRingGroup);

    // Outer stator ring (large flat ring with magnets)
    const outerRingGeom = new THREE.TorusGeometry(3.6, 0.15, 8, 32);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: "#444444",
      metalness: 0.6,
      roughness: 0.4,
    });
    const outerRingMesh = new THREE.Mesh(outerRingGeom, outerRingMat);
    outerRingMesh.rotation.x = Math.PI / 2;
    syncOuterRingGroup.add(outerRingMesh);

    // Stator magnets (North Red at 0 deg, South Blue at 180 deg)
    const ringPoleGeom = new THREE.BoxGeometry(0.5, 0.6, 0.8);
    const ringPoleMatN = new THREE.MeshStandardMaterial({ color: "#ef4444", metalness: 0.6, roughness: 0.3 }); // Red
    const ringPoleMatS = new THREE.MeshStandardMaterial({ color: "#3b82f6", metalness: 0.6, roughness: 0.3 }); // Blue

    const outerN = new THREE.Mesh(ringPoleGeom, ringPoleMatN);
    outerN.position.set(3.6, 0, 0);
    const outerS = new THREE.Mesh(ringPoleGeom, ringPoleMatS);
    outerS.position.set(-3.6, 0, 0);
    syncOuterRingGroup.add(outerN, outerS);

    // Labels for stator outer magnets
    const outerNLabel = createTextLabel("N", "#ffffff", "#ef4444");
    outerNLabel.position.set(3.6, 0.32, 0);
    const outerSLabel = createTextLabel("S", "#ffffff", "#3b82f6");
    outerSLabel.position.set(-3.6, 0.32, 0);
    syncOuterRingGroup.add(outerNLabel, outerSLabel);

    // Inner rotor ring
    const innerRingGeom = new THREE.TorusGeometry(2.4, 0.12, 8, 32);
    const innerRingMesh = new THREE.Mesh(innerRingGeom, outerRingMat);
    innerRingMesh.rotation.x = Math.PI / 2;
    syncInnerRingGroup.add(innerRingMesh);

    // Rotor magnets (South Blue opposite to outer N, North Red opposite to outer S when aligned)
    const innerS = new THREE.Mesh(ringPoleGeom, ringPoleMatS); // South is Blue, aligns with outer North
    innerS.position.set(2.4, 0, 0);
    const innerN = new THREE.Mesh(ringPoleGeom, ringPoleMatN); // North is Red, aligns with outer South
    innerN.position.set(-2.4, 0, 0);
    syncInnerRingGroup.add(innerS, innerN);

    // Labels for rotor inner magnets
    const innerSLabel = createTextLabel("S", "#ffffff", "#3b82f6");
    innerSLabel.position.set(2.4, 0.16, 0); // slightly smaller offset since inner ring is smaller
    const innerNLabel = createTextLabel("N", "#ffffff", "#ef4444");
    innerNLabel.position.set(-2.4, 0.16, 0);
    syncInnerRingGroup.add(innerSLabel, innerNLabel);

    // Elastic springs/lines between outer N and inner S, and outer S and inner N
    const springGeom1 = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(3.6, 0, 0),
      new THREE.Vector3(2.4, 0, 0)
    ]);
    const springGeom2 = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-3.6, 0, 0),
      new THREE.Vector3(-2.4, 0, 0)
    ]);
    const springMat = new THREE.LineBasicMaterial({
      color: "#ec4899", // Magenta/pink
      linewidth: 3,
    });
    const syncSpring1 = new THREE.Line(springGeom1, springMat);
    const syncSpring2 = new THREE.Line(springGeom2, springMat);
    syncRingsGroup.add(syncSpring1, syncSpring2);

    // Dynamic field lines and alignment axes to clarify the angle between fields
    const syncFieldLinesGroup = new THREE.Group();
    syncRingsGroup.add(syncFieldLinesGroup);

    const syncFieldLines: THREE.Line[] = [];
    // A nice glowing warm yellow/orange color for magnetic field flux lines
    const fieldLineMat = new THREE.LineDashedMaterial({
      color: "#f59e0b",
      dashSize: 0.12,
      gapSize: 0.06,
      linewidth: 2.5,
      transparent: true,
      opacity: 0.85
    });

    for (let i = 0; i < 6; i++) {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(20 * 3), 3));
      const line = new THREE.Line(geom, fieldLineMat);
      syncFieldLinesGroup.add(line);
      syncFieldLines.push(line);
    }

    const statorAxisGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-4.2, 0, 0),
      new THREE.Vector3(4.2, 0, 0)
    ]);
    const statorAxisMat = new THREE.LineDashedMaterial({
      color: "#f87171", // Soft red for stator magnet field axis
      dashSize: 0.15,
      gapSize: 0.1,
      linewidth: 2,
      transparent: true,
      opacity: 0.75
    });
    const syncStatorAxis = new THREE.Line(statorAxisGeom, statorAxisMat);
    syncStatorAxis.computeLineDistances();
    syncFieldLinesGroup.add(syncStatorAxis);

    const rotorAxisGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-4.2, 0, 0),
      new THREE.Vector3(4.2, 0, 0)
    ]);
    const rotorAxisMat = new THREE.LineDashedMaterial({
      color: "#60a5fa", // Soft blue for rotor magnet field axis
      dashSize: 0.15,
      gapSize: 0.1,
      linewidth: 2,
      transparent: true,
      opacity: 0.75
    });
    const syncRotorAxis = new THREE.Line(rotorAxisGeom, rotorAxisMat);
    syncRotorAxis.computeLineDistances();
    syncFieldLinesGroup.add(syncRotorAxis);

    // Angle Arc between stator axis and rotor axis to clarify torque/load angle (δ)
    const angleArcGeom = new THREE.BufferGeometry();
    angleArcGeom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(16 * 3), 3));
    const angleArcMat = new THREE.LineBasicMaterial({
      color: "#10b981", // Emerald green for operating load angle
      linewidth: 3,
      transparent: true,
      opacity: 0.9
    });
    const syncAngleArc = new THREE.Line(angleArcGeom, angleArcMat);
    syncFieldLinesGroup.add(syncAngleArc);

    const angleConeGeom = new THREE.ConeGeometry(0.1, 0.22, 8);
    const angleConeMat = new THREE.MeshBasicMaterial({ color: "#10b981" });
    const syncAngleCone = new THREE.Mesh(angleConeGeom, angleConeMat);
    syncAngleCone.rotation.x = Math.PI / 2; // Lie flat in XZ plane
    syncFieldLinesGroup.add(syncAngleCone);

    // Sub-group for Phases 3, 4, 5: Stator Winding Coils (A-A', B-B', C-C')
    const syncStatorWindingGroup = new THREE.Group();
    synchronousGroup.add(syncStatorWindingGroup);

    const syncStatorCoilMaterials: THREE.MeshStandardMaterial[] = [];
    const syncStatorPoleLabels: THREE.Mesh[] = [];
    const syncDynamicPoleLabelsN: THREE.Mesh[] = [];
    const syncDynamicPoleLabelsS: THREE.Mesh[] = [];

    // 6 poles around the perimeter: A (0), C' (60), B (120), A' (180), C (240), B' (300)
    const statorAngles = [0, 60, 120, 180, 240, 300];
    const statorColors = [
      "#ef4444", // A (Red)
      "#a855f7", // C' (Purple)
      "#10b981", // B (Green)
      "#ef4444", // A' (Red)
      "#a855f7", // C (Purple)
      "#10b981", // B' (Green)
    ];
    const poleNames = ["A", "C'", "B", "A'", "C", "B'"];

    statorAngles.forEach((angleDeg, idx) => {
      const angleRad = (angleDeg * Math.PI) / 180;
      const poleGroup = new THREE.Group();
      poleGroup.position.set(Math.cos(angleRad) * 3.8, 0, Math.sin(angleRad) * 3.8);
      poleGroup.rotation.y = -angleRad;

      // Iron core back (Increased dimensions to accommodate 5 flux lines)
      const coreGeom = new THREE.BoxGeometry(0.8, 1.6, 1.4);
      const coreMat = new THREE.MeshStandardMaterial({ color: "#2d3748", metalness: 0.8, roughness: 0.3 });
      const coreMesh = new THREE.Mesh(coreGeom, coreMat);
      poleGroup.add(coreMesh);

      // Copper winding wrapped around core (Increased dimensions to accommodate 5 flux lines)
      const windingGeom = new THREE.BoxGeometry(0.5, 1.2, 1.6);
      const windingMat = new THREE.MeshStandardMaterial({
        color: statorColors[idx],
        metalness: 0.5,
        roughness: 0.5,
        emissive: new THREE.Color(statorColors[idx]).multiplyScalar(0.2),
      });
      syncStatorCoilMaterials.push(windingMat);

      const windingMesh = new THREE.Mesh(windingGeom, windingMat);
      windingMesh.position.x = -0.15;
      poleGroup.add(windingMesh);

      // Add dynamic "N" / "S" labels on the inner face of each stator pole (where it faces the rotor)
      // We will update their visibility dynamically in the animation loop based on instantaneous current values
      const dynLabelN = createTextLabel("N", "#ffffff", "#ef4444");
      dynLabelN.position.set(-0.55, 0.015, 0); // slightly higher in Y to prevent overlap/z-fighting
      dynLabelN.rotation.x = -Math.PI / 2;
      dynLabelN.rotation.z = Math.PI / 2; // orient text nicely
      dynLabelN.scale.set(0.85, 0.85, 0.85);
      poleGroup.add(dynLabelN);
      syncDynamicPoleLabelsN.push(dynLabelN);

      const dynLabelS = createTextLabel("S", "#ffffff", "#3b82f6");
      dynLabelS.position.set(-0.55, 0.01, 0);
      dynLabelS.rotation.x = -Math.PI / 2;
      dynLabelS.rotation.z = Math.PI / 2; // orient text nicely
      dynLabelS.scale.set(0.85, 0.85, 0.85);
      poleGroup.add(dynLabelS);
      syncDynamicPoleLabelsS.push(dynLabelS);

      // Add static Phase Name label on top of each stator winding pole
      const phaseLabel = createTextLabel(poleNames[idx], "#ffffff", statorColors[idx]);
      phaseLabel.position.set(0, 0.95, 0);
      phaseLabel.rotation.x = -Math.PI / 2;
      phaseLabel.rotation.z = Math.PI / 2;
      poleGroup.add(phaseLabel);
      syncStatorPoleLabels.push(phaseLabel);

      syncStatorWindingGroup.add(poleGroup);
    });

    // 3-Phase RMF Flux Line Group (representing the individual phase magnetic fields)
    const syncRmfFluxGroup = new THREE.Group();
    synchronousGroup.add(syncRmfFluxGroup);

    const syncRmfCores: THREE.Mesh[] = [];
    const syncRmfGlows: THREE.Mesh[] = [];
    const syncRmfArrows: THREE.Mesh[] = [];

    // The three phase axes angles:
    // Phase A: 0 rad (0°)
    // Phase B: 120° (2 * Math.PI / 3)
    // Phase C: 240° (4 * Math.PI / 3)
    const phaseAngles = [0, (120 * Math.PI) / 180, (240 * Math.PI) / 180];
    const phaseHexColors = ["#ef4444", "#10b981", "#a855f7"]; // Red, Green, Purple

    // Create 5 parallel lines for each of the 3 phases
    phaseAngles.forEach((angleRad, phaseIdx) => {
      const phaseGroup = new THREE.Group();
      phaseGroup.rotation.y = angleRad;
      syncRmfFluxGroup.add(phaseGroup);

      // Z offsets for the 5 parallel field lines in local coordinate system
      const zOffsets = [-0.6, -0.3, 0, 0.3, 0.6];

      zOffsets.forEach((zOffset) => {
        // Core thin cylinder
        const coreGeom = new THREE.CylinderGeometry(0.045, 0.045, 7.2, 8);
        coreGeom.rotateZ(Math.PI / 2); // align along horizontal X-axis
        const coreMat = new THREE.MeshStandardMaterial({
          color: phaseHexColors[phaseIdx],
          emissive: phaseHexColors[phaseIdx],
          emissiveIntensity: 1.0,
          transparent: true,
          opacity: 0.8,
          metalness: 0.1,
          roughness: 0.1
        });
        const coreMesh = new THREE.Mesh(coreGeom, coreMat);
        coreMesh.position.set(0, 0, zOffset);
        phaseGroup.add(coreMesh);
        syncRmfCores.push(coreMesh);

        // Glow semi-transparent wider outer envelope
        const glowGeom = new THREE.CylinderGeometry(0.14, 0.14, 7.2, 8);
        glowGeom.rotateZ(Math.PI / 2);
        const glowMat = new THREE.MeshBasicMaterial({
          color: phaseHexColors[phaseIdx],
          transparent: true,
          opacity: 0.2,
          depthWrite: false, // helps transparent overlays render cleanly
          blending: THREE.AdditiveBlending // gives a nice energy/glow style
        });
        const glowMesh = new THREE.Mesh(glowGeom, glowMat);
        glowMesh.position.set(0, 0, zOffset);
        phaseGroup.add(glowMesh);
        syncRmfGlows.push(glowMesh);

        // Prominent sliding arrowhead cone for direction flow
        const arrowGeom = new THREE.ConeGeometry(0.13, 0.3, 8);
        arrowGeom.rotateZ(-Math.PI / 2); // align with local positive X axis
        const arrowMat = new THREE.MeshBasicMaterial({
          color: phaseHexColors[phaseIdx],
          transparent: true,
          opacity: 0.9,
          depthWrite: false
        });
        const arrowMesh = new THREE.Mesh(arrowGeom, arrowMat);
        arrowMesh.position.set(0, 0, zOffset);
        phaseGroup.add(arrowMesh);
        syncRmfArrows.push(arrowMesh);
      });
    });

    // Create Resultant Stator RMF Vector Arrow (Gold / Sky Blue hybrid, glowing)
    const syncResultantRmfArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0.2, 0), // raised in Y to clear the rotor
      3.4,
      "#38bdf8", // Sky blue for RMF Resultant vector
      0.6,
      0.28
    );
    synchronousGroup.add(syncResultantRmfArrow);

    // Sub-group for Phases 4 & 5: Rotor Electromagnet
    const syncRotorElectromagnetGroup = new THREE.Group();
    synchronousGroup.add(syncRotorElectromagnetGroup);

    // Salient core body: iron central cylinder and two protruding rectangular poles
    const salientRotorGroup = new THREE.Group();
    syncRotorElectromagnetGroup.add(salientRotorGroup);

    const rotorCenterGeom = new THREE.CylinderGeometry(0.7, 0.7, 1.7, 16);
    const ironMat = new THREE.MeshStandardMaterial({ color: "#4a5568", metalness: 0.8, roughness: 0.2 });
    const rotorCenterMesh = new THREE.Mesh(rotorCenterGeom, ironMat);
    salientRotorGroup.add(rotorCenterMesh);

    // Protruding poles along the local X-axis
    const poleWidth = 1.6; // extending radially
    const poleHeight = 1.3;
    const poleDepth = 1.1;
    const salientPoleGeom = new THREE.BoxGeometry(poleWidth, poleHeight, poleDepth);
    const salientPoleN = new THREE.Mesh(salientPoleGeom, ironMat);
    salientPoleN.position.set(1.1, 0, 0); // local +x
    const salientPoleS = new THREE.Mesh(salientPoleGeom, ironMat);
    salientPoleS.position.set(-1.1, 0, 0); // local -x
    salientRotorGroup.add(salientPoleN, salientPoleS);

    // Copper field windings wrapped around these protruding poles
    const fieldWindingGeom = new THREE.BoxGeometry(1.0, 1.1, 1.3);
    const fieldWindingMat = new THREE.MeshStandardMaterial({
      color: "#b45309", // Copper amber
      metalness: 0.7,
      roughness: 0.3,
    });
    const fieldWindingN = new THREE.Mesh(fieldWindingGeom, fieldWindingMat);
    fieldWindingN.position.set(1.1, 0, 0);
    const fieldWindingS = new THREE.Mesh(fieldWindingGeom, fieldWindingMat);
    fieldWindingS.position.set(-1.1, 0, 0);
    salientRotorGroup.add(fieldWindingN, fieldWindingS);

    // Damper bars embedded in the pole faces (conductive copper bars, uninsulated)
    // 4 bars on each pole face, so 8 in total
    const damperBarGeom = new THREE.CylinderGeometry(0.06, 0.06, 1.25, 8);
    const damperCopperMat = new THREE.MeshStandardMaterial({ color: "#ca8a04", metalness: 0.8, roughness: 0.2 }); // Gold/Copper
    
    const syncRotorDamperBars: THREE.Mesh[] = [];
    const syncRotorDamperHalos: THREE.Mesh[] = [];

    // Let's position the damper bars on the face of local +X and -X salient poles
    // Local pole face is at local x = +1.9 and x = -1.9
    const zOffsets = [-0.4, -0.15, 0.15, 0.4];
    
    // Halo ring geometry representing induced currents swirling in the damper bars
    const damperHaloGeom = new THREE.TorusGeometry(0.12, 0.02, 6, 12);
    const damperHaloMat = new THREE.MeshBasicMaterial({ color: "#f59e0b", transparent: true, opacity: 0.0 });

    zOffsets.forEach((zOffset) => {
      // Pole N Face (+X)
      const barN = new THREE.Mesh(damperBarGeom, damperCopperMat);
      barN.position.set(1.85, 0, zOffset);
      salientRotorGroup.add(barN);
      syncRotorDamperBars.push(barN);

      const haloN = new THREE.Mesh(damperHaloGeom, damperHaloMat);
      haloN.position.set(1.85, 0.5, zOffset); // slide slightly up for visibility
      haloN.rotation.x = Math.PI / 2;
      salientRotorGroup.add(haloN);
      syncRotorDamperHalos.push(haloN);

      // Pole S Face (-X)
      const barS = new THREE.Mesh(damperBarGeom, damperCopperMat);
      barS.position.set(-1.85, 0, zOffset);
      salientRotorGroup.add(barS);
      syncRotorDamperBars.push(barS);

      const haloS = new THREE.Mesh(damperHaloGeom, damperHaloMat);
      haloS.position.set(-1.85, 0.5, zOffset);
      haloS.rotation.x = Math.PI / 2;
      salientRotorGroup.add(haloS);
      syncRotorDamperHalos.push(haloS);
    });

    // Discharge Resistor bypassed path on the rotor body (Phase 5 starting bypass)
    const resistorGeom = new THREE.CylinderGeometry(0.15, 0.15, 0.5, 8);
    const resistorMat = new THREE.MeshStandardMaterial({
      color: "#27272a",
      metalness: 0.5,
      roughness: 0.6,
      emissive: "#000000",
    });
    const syncDischargeResistor = new THREE.Mesh(resistorGeom, resistorMat);
    // Position on top of center iron rotor core
    syncDischargeResistor.position.set(0, 0.9, 0);
    syncDischargeResistor.rotation.z = Math.PI / 2;
    salientRotorGroup.add(syncDischargeResistor);

     // Store objects in ref for animation update loop
     sceneObjectsRef.current = {
       scene,
       gridHelper,
       wireGroup,
       loopGroup,
       rotorGroup: motorGroup,
       shaftMesh,
       northPole,
       southPole,
       magnetsGroup,
       mountGlowTop,
       mountGlowBottom,
       secondaryLoopsGroup,
       secondaryCones,
       bFieldLines,
       bFieldArrows,
       electrons: activeElectrons,
       electronTracks: [],
       forceArrows,
       currentArrows,
       torqueArc: torqueArcGroup,
       commutatorGroup,
       brushesGroup,
       rotorCoreMesh,
       // Synchronous additions
       synchronousGroup,
       syncVectorsGroup,
       syncRingsGroup,
       syncStatorWindingGroup,
       syncRotorElectromagnetGroup,
       syncStatorFluxArrow,
       syncRotorFluxArrow,
       syncTensionLine,
       syncOuterRingGroup,
       syncInnerRingGroup,
       syncRingsTensionLines: [syncSpring1, syncSpring2],
       syncStatorCoilMaterials,
       syncRotorDamperBars,
       syncRotorDamperHalos,
       syncDischargeResistor,
       syncFieldLinesGroup,
       syncFieldLines,
       syncStatorAxis,
       syncRotorAxis,
       syncAngleArc,
       syncAngleCone,
       syncRmfFluxGroup,
       syncRmfCores,
       syncRmfGlows,
       syncRmfArrows,
       syncResultantRmfArrow,
       syncStatorPoleLabels,
       syncDynamicPoleLabelsN,
       syncDynamicPoleLabelsS,
     };

    // --- 9. RESIZING ENGINE ---
    const handleResize = () => {
      if (!containerRef.current || !canvasRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(containerRef.current);

    // --- 10. ANIMATION LOOP ---
    let lastTime = performance.now();
    let bFieldAnimTime = 0;
    let electronAnimTime = 0;
    let sparkTimer = 0;

    const animate = () => {
      const frameId = requestAnimationFrame(animate);

      const now = performance.now();
      const deltaTime = (now - lastTime) / 1000;
      lastTime = now;

      // Local snapshot of variables
      const step = stepRef.current;
      let angle = thetaRef.current;
      let angleRad = (angle * Math.PI) / 180;
      const play = playRef.current;
      const bField = bRef.current;
      const currentVal = iRef.current;
      const animSpeed = speedRef.current;
      const showBVec = vectorsRef.current.showBField;
      const showIVec = vectorsRef.current.showCurrent;
      const showFVec = vectorsRef.current.showForce;
      const isStalled = stalledRef.current;

      // Check if this is an AC Induction step
      const isInductionStep =
        step === EvolutionStep.INDUCTION_PHASE_1 ||
        step === EvolutionStep.INDUCTION_PHASE_2 ||
        step === EvolutionStep.INDUCTION_PHASE_3 ||
        step === EvolutionStep.INDUCTION_PHASE_4;

      const isSynchronousStep =
        step === EvolutionStep.SYNC_PHASE_1 ||
        step === EvolutionStep.SYNC_PHASE_2 ||
        step === EvolutionStep.SYNC_PHASE_3 ||
        step === EvolutionStep.SYNC_PHASE_4;

      if (!isInductionStep && !isSynchronousStep) {
        magnetAngleRef.current = 0;
      }
      const magnetAngleRad = (magnetAngleRef.current * Math.PI) / 180;

      // Induced current in induction steps is alternating (cos), except in Phase 1 where terminals are open (current = 0).
      const activeCurrentVal = isInductionStep
        ? (step === EvolutionStep.INDUCTION_PHASE_1 ? 0 : -currentVal * Math.cos(magnetAngleRad))
        : currentVal;

      // Determine active visibility of groups
      wireGroup.visible = step === EvolutionStep.SINGLE_WIRE;
      loopGroup.visible =
        step === EvolutionStep.SINGLE_LOOP ||
        (isInductionStep && step !== EvolutionStep.INDUCTION_PHASE_4) ||
        step === EvolutionStep.SPLIT_RING;
      commutatorGroup.visible = step >= EvolutionStep.SPLIT_RING && !isInductionStep && !isSynchronousStep;
      brushesGroup.visible = step >= EvolutionStep.SPLIT_RING && !isInductionStep && !isSynchronousStep;
      armatureGroup.visible = (step === EvolutionStep.MULTI_COIL || step === EvolutionStep.INDUCTION_PHASE_4) && !isSynchronousStep;
      
      // Torque Arc is visible if force vectors are enabled and we are on an active torque step
      torqueArcGroup.visible =
        showFVec &&
        !isSynchronousStep &&
        (step === EvolutionStep.INDUCTION_PHASE_3 ||
         step === EvolutionStep.INDUCTION_PHASE_4 ||
         (step >= EvolutionStep.SINGLE_LOOP && !isInductionStep && Math.abs(currentVal * bField) > 0.1));
      
      shaftMesh.visible = (step >= EvolutionStep.SINGLE_LOOP || isInductionStep) && !isSynchronousStep;
      magnetsGroup.visible = !isSynchronousStep;

      // Synchronous Group visibility
      const refObj = sceneObjectsRef.current;
      if (refObj.synchronousGroup) {
        refObj.synchronousGroup.visible = isSynchronousStep;
        if (isSynchronousStep) {
          refObj.syncVectorsGroup!.visible = step === EvolutionStep.SYNC_PHASE_1;
          refObj.syncRingsGroup!.visible = step === EvolutionStep.SYNC_PHASE_2;
          refObj.syncStatorWindingGroup!.visible = step >= EvolutionStep.SYNC_PHASE_3;
          refObj.syncRotorElectromagnetGroup!.visible = step >= EvolutionStep.SYNC_PHASE_3;
          if (refObj.syncRmfFluxGroup) {
            refObj.syncRmfFluxGroup.visible = step >= EvolutionStep.SYNC_PHASE_3;
          }
        }
      }

      // Update open terminals / closed bottom crossbar and polarities in Phase 1
      const isPhase1 = step === EvolutionStep.INDUCTION_PHASE_1;
      if (refObj.bottomCross) refObj.bottomCross.visible = !isPhase1;
      if (refObj.openBottomLeft) refObj.openBottomLeft.visible = isPhase1;
      if (refObj.openBottomRight) refObj.openBottomRight.visible = isPhase1;
      if (refObj.terminalPadLeft) refObj.terminalPadLeft.visible = isPhase1;
      if (refObj.terminalPadRight) refObj.terminalPadRight.visible = isPhase1;
      if (refObj.polarityGroupLeft) refObj.polarityGroupLeft.visible = isPhase1;
      if (refObj.polarityGroupRight) refObj.polarityGroupRight.visible = isPhase1;

      if (isPhase1) {
        // Faraday EMF is proportional to -cos(magnetAngleRad)
        const emfVal = -Math.cos(magnetAngleRad);
        
        // Hide all by default to prevent overlap/redundancy
        if (refObj.plusSignRight) refObj.plusSignRight.visible = false;
        if (refObj.minusSignRight) refObj.minusSignRight.visible = false;
        if (refObj.plusSignLeft) refObj.plusSignLeft.visible = false;
        if (refObj.minusSignLeft) refObj.minusSignLeft.visible = false;

        // If emfVal > 0: right is +, left is -
        // If emfVal < 0: right is -, left is +
        if (emfVal > 0.05) {
          if (refObj.plusSignRight) refObj.plusSignRight.visible = true;
          if (refObj.minusSignLeft) refObj.minusSignLeft.visible = true;
        } else if (emfVal < -0.05) {
          if (refObj.minusSignRight) refObj.minusSignRight.visible = true;
          if (refObj.plusSignLeft) refObj.plusSignLeft.visible = true;
        }

        // Keep polarity indicators billboarding to face the camera
        if (refObj.polarityGroupLeft) refObj.polarityGroupLeft.quaternion.copy(camera.quaternion);
        if (refObj.polarityGroupRight) refObj.polarityGroupRight.quaternion.copy(camera.quaternion);
      }

      // Rotate motor assembly or magnets if playing and not stalled
      if (play && !isStalled) {
        // Rotation direction based on physical torque polarity:
        // Clockwise if torque is clockwise (positive I * B), counter-clockwise if negative.
        const rotationDirection = Math.sign(currentVal * bField);

        // Step-specific stalling and rotation behaviors
        if (step === EvolutionStep.SINGLE_WIRE) {
          // Wire doesn't rotate, just sits there. No loop rotation.
          angle = 0;
        } else if (isInductionStep || isSynchronousStep) {
          // Loop is stationary, magnets/RMF rotate physically
          angle = 0;
          const magSpeed = animSpeed * deltaTime * 40; // degrees per second
          magnetAngleRef.current = (magnetAngleRef.current + magSpeed) % 360;
          setTheta(magnetAngleRef.current);
        } else if (step === EvolutionStep.SINGLE_LOOP) {
          // In step 2, torque is I * B * cos(theta).
          // Stalls at vertical positions (90 and 270 degrees)
          const checkAngle = angle % 360;
          const stallWindow = 1.5; // degrees
          const nearStallNode =
            Math.abs(checkAngle - 90) < stallWindow || Math.abs(checkAngle - 270) < stallWindow;

          // Compute instantaneous physical torque direction and value
          const torqueValue = currentVal * bField * Math.cos(angleRad);
          const torqueDirection = Math.sign(torqueValue);

          if (nearStallNode) {
            // Check if we are near a stable equilibrium node (which attracts the loop and stalls it)
            // or an unstable equilibrium node (which repels it).
            // - If currentVal * bField > 0, stable is 270, unstable is 90.
            // - If currentVal * bField < 0, stable is 90, unstable is 270.
            const isStableNode = 
              (currentVal * bField > 0 && Math.abs(checkAngle - 270) < stallWindow) ||
              (currentVal * bField < 0 && Math.abs(checkAngle - 90) < stallWindow);

            if (isStableNode || torqueDirection === 0 || Math.abs(currentVal * bField) < 0.01) {
              setStalled(true);
              setIsPlaying(false);
            } else {
              // For an unstable node or when torque pulls us away, continue rotating
              const dynamicSpeedFactor = torqueDirection * (0.4 + 0.6 * Math.abs(Math.cos(angleRad)));
              angle = (angle - dynamicSpeedFactor * deltaTime * 25 * animSpeed + 360) % 360;
              angleRad = (angle * Math.PI) / 180;
              setTheta(angle);
            }
          } else if (torqueDirection !== 0) {
            // Normal physical rotation driven by the actual sign and magnitude of torque!
            // We scale the speed slightly near the zero-crossings for realistic momentum/dynamics.
            const dynamicSpeedFactor = torqueDirection * (0.4 + 0.6 * Math.abs(Math.cos(angleRad)));
            angle = (angle - dynamicSpeedFactor * deltaTime * 25 * animSpeed + 360) % 360;
            angleRad = (angle * Math.PI) / 180;
            setTheta(angle);
          }
        } else {
          // Steps 3 & 4: Continuous commutation, no stalling
          if (rotationDirection !== 0) {
            angle = (angle - rotationDirection * deltaTime * 25 * animSpeed + 360) % 360;
            setTheta(angle);
          }
        }
      } else if (!play) {
        if (isInductionStep || isSynchronousStep) {
          angle = 0;
          magnetAngleRef.current = thetaRef.current;
        } else {
          angle = thetaRef.current;
        }
      }

      // Sync local rotation of 3D motor assemblies
      angleRad = (angle * Math.PI) / 180;
      motorGroup.rotation.y = angleRad;

      // Update rotating magnets group rotation
      const currentMagnetAngleRad = (magnetAngleRef.current * Math.PI) / 180;
      if (sceneObjectsRef.current.magnetsGroup) {
        sceneObjectsRef.current.magnetsGroup.rotation.y = currentMagnetAngleRad;
      }

      // Update Synchronous Motor meshes and animations
      if (isSynchronousStep) {
        const sDelta = syncDeltaRef.current;
        const sLoad = syncLoadRef.current;
        const sIf = excitationIfRef.current;
        const sRState = rotorStateRef.current;

        // Calculate maximum torque capacity and actual operating torque angle 'delta'
        let tMax = 2.4 * bField;
        if (step === EvolutionStep.SYNC_PHASE_4) {
          tMax = 0.5 * bField * sIf * 2.0;
        }

        const isSlipped = sLoad > tMax && step !== EvolutionStep.SYNC_PHASE_1;

        // Determine delta angle (operating torque angle)
        let activeDelta = sDelta;
        if (step === EvolutionStep.SYNC_PHASE_2 || step === EvolutionStep.SYNC_PHASE_3) {
          if (isSlipped) {
            // Pulsating / slipping continuous lag
            if (play) {
              // Slip rotation: delta continuously increases relative to RMF
              activeDelta = (performance.now() * 0.15) % 360;
            } else {
              activeDelta = 110; // static overload/slip state
            }
          } else {
            activeDelta = Math.asin(Math.min(1.0, sLoad / tMax)) * 180 / Math.PI;
          }
        } else if (step === EvolutionStep.SYNC_PHASE_4) {
          if (isSlipped) {
            if (play) {
              activeDelta = (performance.now() * 0.15) % 360;
            } else {
              activeDelta = 110;
            }
          } else {
            activeDelta = Math.asin(Math.min(1.0, sLoad / tMax)) * 180 / Math.PI;
          }
        }

        // Convert angles to radians
        const statorAngleRad = (magnetAngleRef.current * Math.PI) / 180;
        const rotorAngleRad = ((magnetAngleRef.current - activeDelta) * Math.PI) / 180;

        // 1. Phase 1 Updates (Vectors)
        if (step === EvolutionStep.SYNC_PHASE_1 && refObj.syncStatorFluxArrow && refObj.syncRotorFluxArrow && refObj.syncTensionLine) {
          // Point stator flux along statorAngleRad, rotor flux along rotorAngleRad
          refObj.syncStatorFluxArrow.setDirection(new THREE.Vector3(Math.cos(statorAngleRad), 0, -Math.sin(statorAngleRad)));
          refObj.syncRotorFluxArrow.setDirection(new THREE.Vector3(Math.cos(rotorAngleRad), 0, -Math.sin(rotorAngleRad)));

          // Update tension line connecting tips
          const tPosAttr = refObj.syncTensionLine.geometry.attributes.position;
          const tArray = tPosAttr.array as Float32Array;
          tArray[0] = 2.6 * Math.cos(statorAngleRad);
          tArray[1] = 0.1;
          tArray[2] = -2.6 * Math.sin(statorAngleRad);
          tArray[3] = 2.2 * Math.cos(rotorAngleRad);
          tArray[4] = 0.1;
          tArray[5] = -2.2 * Math.sin(rotorAngleRad);
          tPosAttr.needsUpdate = true;
          refObj.syncTensionLine.computeLineDistances();
        }

        // 2. Phase 2 Updates (Concentric Rings)
        if (step === EvolutionStep.SYNC_PHASE_2 && refObj.syncOuterRingGroup && refObj.syncInnerRingGroup && refObj.syncRingsTensionLines) {
          refObj.syncOuterRingGroup.rotation.y = statorAngleRad;
          refObj.syncInnerRingGroup.rotation.y = rotorAngleRad;

          // Update Springs connecting rings
          const s1Pos = refObj.syncRingsTensionLines[0].geometry.attributes.position;
          const s1Arr = s1Pos.array as Float32Array;
          s1Arr[0] = 3.6 * Math.cos(statorAngleRad);
          s1Arr[1] = 0;
          s1Arr[2] = -3.6 * Math.sin(statorAngleRad);
          s1Arr[3] = 2.4 * Math.cos(rotorAngleRad);
          s1Arr[4] = 0;
          s1Arr[5] = -2.4 * Math.sin(rotorAngleRad);
          s1Pos.needsUpdate = true;

          const s2Pos = refObj.syncRingsTensionLines[1].geometry.attributes.position;
          const s2Arr = s2Pos.array as Float32Array;
          s2Arr[0] = 3.6 * Math.cos(statorAngleRad + Math.PI);
          s2Arr[1] = 0;
          s2Arr[2] = -3.6 * Math.sin(statorAngleRad + Math.PI);
          s2Arr[3] = 2.4 * Math.cos(rotorAngleRad + Math.PI);
          s2Arr[4] = 0;
          s2Arr[5] = -2.4 * Math.sin(rotorAngleRad + Math.PI);
          s2Pos.needsUpdate = true;

          // Toggle visibility of the detailed locking field lines and guides
          const showSyncFields = vectorsRef.current.showSyncFieldLines;
          if (refObj.syncFieldLinesGroup) {
            refObj.syncFieldLinesGroup.visible = showSyncFields;
          }

          if (showSyncFields) {
            // Update stator and rotor axes lines (rotating dashed lines)
            if (refObj.syncStatorAxis) {
              refObj.syncStatorAxis.rotation.y = statorAngleRad;
            }
            if (refObj.syncRotorAxis) {
              refObj.syncRotorAxis.rotation.y = rotorAngleRad;
            }

            // Update curved magnetic field flux lines between poles
            if (refObj.syncFieldLines) {
              const phiAvg = (statorAngleRad + rotorAngleRad) / 2;
              const phiAvgOpp = phiAvg + Math.PI;

              // Setup 3 paths for N-S coupling and 3 paths for S-N coupling
              const configs = [
                // Stator North (+3.6) -> Rotor South (+2.4)
                {
                  start: new THREE.Vector3(3.6 * Math.cos(statorAngleRad), 0, -3.6 * Math.sin(statorAngleRad)),
                  end: new THREE.Vector3(2.4 * Math.cos(rotorAngleRad), 0, -2.4 * Math.sin(rotorAngleRad)),
                  ctrl: new THREE.Vector3(3.0 * Math.cos(phiAvg), 0, -3.0 * Math.sin(phiAvg))
                },
                {
                  start: new THREE.Vector3(3.6 * Math.cos(statorAngleRad), 0, -3.6 * Math.sin(statorAngleRad)),
                  end: new THREE.Vector3(2.4 * Math.cos(rotorAngleRad), 0, -2.4 * Math.sin(rotorAngleRad)),
                  ctrl: new THREE.Vector3(3.1 * Math.cos(phiAvg + 0.16), 0.1, -3.1 * Math.sin(phiAvg + 0.16))
                },
                {
                  start: new THREE.Vector3(3.6 * Math.cos(statorAngleRad), 0, -3.6 * Math.sin(statorAngleRad)),
                  end: new THREE.Vector3(2.4 * Math.cos(rotorAngleRad), 0, -2.4 * Math.sin(rotorAngleRad)),
                  ctrl: new THREE.Vector3(3.1 * Math.cos(phiAvg - 0.16), -0.1, -3.1 * Math.sin(phiAvg - 0.16))
                },
                // Rotor North (-2.4) -> Stator South (-3.6)
                {
                  start: new THREE.Vector3(2.4 * Math.cos(rotorAngleRad + Math.PI), 0, -2.4 * Math.sin(rotorAngleRad + Math.PI)),
                  end: new THREE.Vector3(3.6 * Math.cos(statorAngleRad + Math.PI), 0, -3.6 * Math.sin(statorAngleRad + Math.PI)),
                  ctrl: new THREE.Vector3(3.0 * Math.cos(phiAvgOpp), 0, -3.0 * Math.sin(phiAvgOpp))
                },
                {
                  start: new THREE.Vector3(2.4 * Math.cos(rotorAngleRad + Math.PI), 0, -2.4 * Math.sin(rotorAngleRad + Math.PI)),
                  end: new THREE.Vector3(3.6 * Math.cos(statorAngleRad + Math.PI), 0, -3.6 * Math.sin(statorAngleRad + Math.PI)),
                  ctrl: new THREE.Vector3(3.1 * Math.cos(phiAvgOpp + 0.16), 0.1, -3.1 * Math.sin(phiAvgOpp + 0.16))
                },
                {
                  start: new THREE.Vector3(2.4 * Math.cos(rotorAngleRad + Math.PI), 0, -2.4 * Math.sin(rotorAngleRad + Math.PI)),
                  end: new THREE.Vector3(3.6 * Math.cos(statorAngleRad + Math.PI), 0, -3.6 * Math.sin(statorAngleRad + Math.PI)),
                  ctrl: new THREE.Vector3(3.1 * Math.cos(phiAvgOpp - 0.16), -0.1, -3.1 * Math.sin(phiAvgOpp - 0.16))
                }
              ];

              configs.forEach((cfg, lineIdx) => {
                const line = refObj.syncFieldLines![lineIdx];
                const posAttr = line.geometry.attributes.position;
                const arr = posAttr.array as Float32Array;

                for (let i = 0; i < 20; i++) {
                  const t = i / 19;
                  const mt = 1 - t;
                  // Quadratic Bezier Formula: B(t) = (1-t)^2 * P0 + 2*(1-t)*t * P1 + t^2 * P2
                  const x = mt * mt * cfg.start.x + 2 * mt * t * cfg.ctrl.x + t * t * cfg.end.x;
                  const y = mt * mt * cfg.start.y + 2 * mt * t * cfg.ctrl.y + t * t * cfg.end.y;
                  const z = mt * mt * cfg.start.z + 2 * mt * t * cfg.ctrl.z + t * t * cfg.end.z;

                  arr[i * 3] = x;
                  arr[i * 3 + 1] = y;
                  arr[i * 3 + 2] = z;
                }
                posAttr.needsUpdate = true;
                line.computeLineDistances();
              });
            }

            // Update emerald operating load angle (δ) arc and arrowhead cone
            if (refObj.syncAngleArc && refObj.syncAngleCone) {
              const posAttr = refObj.syncAngleArc.geometry.attributes.position;
              const arr = posAttr.array as Float32Array;

              const deltaRad = statorAngleRad - rotorAngleRad;

              for (let i = 0; i < 16; i++) {
                const t = i / 15;
                const currentAngle = rotorAngleRad + t * deltaRad;
                arr[i * 3] = 1.4 * Math.cos(currentAngle);
                arr[i * 3 + 1] = 0.05;
                arr[i * 3 + 2] = -1.4 * Math.sin(currentAngle);
              }
              posAttr.needsUpdate = true;

              if (Math.abs(deltaRad) > 0.01) {
                refObj.syncAngleCone.visible = true;
                refObj.syncAngleArc.visible = true;

                // Position arrowhead at the end of the arc (statorAngleRad)
                refObj.syncAngleCone.position.set(
                  1.4 * Math.cos(statorAngleRad),
                  0.05,
                  -1.4 * Math.sin(statorAngleRad)
                );

                // Align the cone tangentially along the rotation angle arc
                const tangentAngle = statorAngleRad + (deltaRad >= 0 ? Math.PI / 2 : -Math.PI / 2);
                refObj.syncAngleCone.rotation.y = tangentAngle;
              } else {
                refObj.syncAngleCone.visible = false;
                refObj.syncAngleArc.visible = false;
              }
            }
          }
        }

        // 3. Phase 3, 4, 5: Stator winding electromagnets RMF
        if (step >= EvolutionStep.SYNC_PHASE_3 && refObj.syncStatorCoilMaterials) {
          // 3-Phase currents: A, B, C
          const iA = Math.cos(statorAngleRad);
          const iB = Math.cos(statorAngleRad - (2 * Math.PI) / 3);
          const iC = Math.cos(statorAngleRad - (4 * Math.PI) / 3);

          // Map currents to 6 stator pole colors to show RMF rotation
          const currents = [iA, -iC, iB, -iA, iC, -iB]; // sequence matching the stator pole spatial angles

          currents.forEach((currentVal, idx) => {
            const mat = refObj.syncStatorCoilMaterials![idx];
            if (currentVal > 0) {
              // Positive current = North Pole = Red
              mat.color.setRGB(0.94, 0.27, 0.27); // #ef4444
              mat.emissive.setRGB(0.94 * currentVal * 0.5, 0.27 * currentVal * 0.5, 0.27 * currentVal * 0.5);
            } else {
              // Negative current = South Pole = Blue
              const absVal = Math.abs(currentVal);
              mat.color.setRGB(0.23, 0.51, 0.96); // #3b82f6
              mat.emissive.setRGB(0.23 * absVal * 0.5, 0.51 * absVal * 0.5, 0.96 * absVal * 0.5);
            }

            // Update dynamic pole N/S labels visibility & scale
            const labelN = refObj.syncDynamicPoleLabelsN?.[idx];
            const labelS = refObj.syncDynamicPoleLabelsS?.[idx];
            const isPoleWindingStep = step >= EvolutionStep.SYNC_PHASE_3;
            if (labelN && labelS) {
              if (isPoleWindingStep && Math.abs(currentVal) > 0.05) {
                if (currentVal > 0) {
                  labelN.visible = true;
                  labelS.visible = false;
                  const s = 0.5 + 0.5 * Math.abs(currentVal);
                  labelN.scale.set(s * 0.85, s * 0.85, s * 0.85);
                } else {
                  labelN.visible = false;
                  labelS.visible = true;
                  const s = 0.5 + 0.5 * Math.abs(currentVal);
                  labelS.scale.set(s * 0.85, s * 0.85, s * 0.85);
                }
              } else {
                labelN.visible = false;
                labelS.visible = false;
              }
            }
          });

          // Update the 3-Phase RMF flux line dimensions, emissive glows, and sliding arrows
          if (refObj.syncRmfCores && refObj.syncRmfGlows && refObj.syncRmfArrows) {
            const phaseCurrents = [iA, iB, iC];
            const showSyncLines = vectors.showSyncFieldLines;
            const phaseAngles = [0, (120 * Math.PI) / 180, (240 * Math.PI) / 180];
            const zOffsets = [-0.6, -0.3, 0.0, 0.3, 0.6];

            phaseCurrents.forEach((currentVal, phaseIdx) => {
              const absVal = Math.abs(currentVal);
              const scaleVal = 0.12 + 0.88 * absVal; // scale of thickness based on sin/cos current magnitude
              const brightnessVal = 0.1 + 0.9 * absVal; // scale of brightness / glow

              // Determine exactly how many lines should be active (0 to 5, activated one-by-one)
              let numActiveLines = 0;
              if (absVal >= 0.88) {
                numActiveLines = 5;
              } else if (absVal >= 0.68) {
                numActiveLines = 4;
              } else if (absVal >= 0.48) {
                numActiveLines = 3;
              } else if (absVal >= 0.28) {
                numActiveLines = 2;
              } else if (absVal >= 0.08) {
                numActiveLines = 1;
              } else {
                numActiveLines = 0;
              }

              // Calculate RMF local Z position for this phase group to find the nearest lines
              // local Z-axis unit vector in world coordinates is: (sin(angleRad), 0, cos(angleRad))
              // RMF vector is: (cos(statorAngleRad), 0, -sin(statorAngleRad))
              // Projection of RMF on local Z is sin(angleRad - statorAngleRad)
              const angleRad = phaseAngles[phaseIdx];
              const rmfLocalZ = 0.6 * Math.sin(angleRad - statorAngleRad);

              // Calculate distance of each offset to the rotating RMF local Z
              const lineDistances = zOffsets.map((z, idx) => ({
                idx,
                dist: Math.abs(z - rmfLocalZ)
              }));

              // Sort by distance (closest first)
              lineDistances.sort((a, b) => a.dist - b.dist);

              // Select the closest numActiveLines indices to be active
              const activeIndices = new Set<number>();
              for (let i = 0; i < numActiveLines; i++) {
                activeIndices.add(lineDistances[i].idx);
              }

              // Each of the 3 phases has exactly 5 parallel flux lines
              for (let offsetIdx = 0; offsetIdx < 5; offsetIdx++) {
                const globalIdx = phaseIdx * 5 + offsetIdx;
                
                const coreMesh = refObj.syncRmfCores![globalIdx];
                const glowMesh = refObj.syncRmfGlows![globalIdx];
                const arrowMesh = refObj.syncRmfArrows![globalIdx];

                const isLineVisible = activeIndices.has(offsetIdx);

                if (coreMesh && glowMesh) {
                  const isVisibleStep = step >= EvolutionStep.SYNC_PHASE_3;
                  coreMesh.visible = isVisibleStep && showSyncLines && isLineVisible;
                  glowMesh.visible = isVisibleStep && showSyncLines && isLineVisible;

                  if (coreMesh.visible) {
                    // Scale width (Y and Z local axes since cylinder height lies along local X-axis)
                    coreMesh.scale.set(1, scaleVal, scaleVal);
                    glowMesh.scale.set(1, scaleVal, scaleVal);

                    // Update materials
                    const coreMat = coreMesh.material as THREE.MeshStandardMaterial;
                    const glowMat = glowMesh.material as THREE.MeshBasicMaterial;

                    // Core material glows brighter with current
                    coreMat.opacity = 0.2 + 0.6 * absVal;
                    coreMat.emissiveIntensity = brightnessVal * 2.5;

                    // Glow material opacity scales with intensity
                    glowMat.opacity = 0.04 + 0.24 * absVal;
                  }
                }

                if (arrowMesh) {
                  const isVisibleStep = step >= EvolutionStep.SYNC_PHASE_3;
                  arrowMesh.visible = isVisibleStep && showSyncLines && isLineVisible;

                  if (arrowMesh.visible) {
                    const flowSign = currentVal >= 0 ? 1 : -1;
                    arrowMesh.rotation.y = flowSign > 0 ? 0 : Math.PI;

                    // Animate sliding along the cylinder from -3.6 to +3.6
                    const flowSpeed = 2.0;
                    const slideRange = 7.2;
                    // Stagger animation timing across lines and phases
                    const animOffset = (offsetIdx * 0.18) + (phaseIdx * 0.33);
                    let t = (performance.now() * 0.0006 * flowSpeed + animOffset) % 1.0;

                    let localX;
                    if (flowSign > 0) {
                      localX = -3.6 + t * slideRange;
                    } else {
                      localX = 3.6 - t * slideRange;
                    }
                    arrowMesh.position.x = localX;

                    // Scale size slightly with current
                    const arrowScale = 0.6 + 0.4 * absVal;
                    arrowMesh.scale.set(arrowScale, arrowScale, arrowScale);
                  }
                }
              }
            });
          }

          // Update the Resultant RMF Vector Arrow
          if (refObj.syncResultantRmfArrow) {
            const showRmfVec = vectors.showResultantRmf;
            const isVisibleStep = step >= EvolutionStep.SYNC_PHASE_3;
            refObj.syncResultantRmfArrow.visible = isVisibleStep && showRmfVec;
            if (refObj.syncResultantRmfArrow.visible) {
              const rmfDir = new THREE.Vector3(Math.cos(statorAngleRad), 0, -Math.sin(statorAngleRad));
              refObj.syncResultantRmfArrow.setDirection(rmfDir);
              
              // Pulsate length slightly to look alive and dynamic
              const pulse = 1.0 + 0.05 * Math.sin(performance.now() * 0.005);
              refObj.syncResultantRmfArrow.setLength(3.4 * pulse, 0.6 * pulse, 0.28 * pulse);
            }
          }
        }

        // 4. Phase 4 & 5: Rotor Electromagnet
        if (step >= EvolutionStep.SYNC_PHASE_4 && refObj.syncRotorElectromagnetGroup) {
          refObj.syncRotorElectromagnetGroup.rotation.y = rotorAngleRad;

          // Scale rotor field flux helper if it exists
          if (refObj.syncRotorFluxArrow) {
            // Scaling proportional to field excitation current I_f
            const fScale = sIf / 2.0;
            refObj.syncRotorFluxArrow.scale.set(fScale, fScale, fScale);
          }
        }
      }

      // Animate flowing B-field vectors
      bFieldAnimTime += deltaTime * bField * 2.5;
      bFieldArrows.forEach((arrow, idx) => {
        arrow.visible = showBVec && Math.abs(bField) > 0.05;
        if (arrow.visible) {
          // Slide along X from North (4.0) to South (-4.0)
          // Offset based on line index to distribute arrows
          const startX = 3.1;
          const endX = -3.1;
          const pathLen = startX - endX;
          const baseOffset = (idx / bFieldArrows.length) * pathLen;
          let currentX = startX - ((bFieldAnimTime + baseOffset) % pathLen);
          
          // Force within poles
          if (currentX < endX) currentX = startX;
          arrow.position.x = currentX;

          // Scale arrow size based on B
          const scale = 0.5 + Math.abs(bField) * 0.5;
          arrow.scale.set(scale, scale, scale);
        }
      });

      // Show/Hide stationary field line wires
      bFieldLines.forEach((line) => {
        line.visible = showBVec;
        // Fade lines slightly if B is weak
        const mat = line.material as THREE.LineBasicMaterial;
        if (lightModeRef.current) {
          mat.opacity = Math.min(0.25 + Math.abs(bField) * 0.6, 0.85);
        } else {
          mat.opacity = Math.min(0.1 + Math.abs(bField) * 0.4, 0.6);
        }
      });

      // Animate flowing electron spheres (amber sparks) along paths
      electronAnimTime += deltaTime * Math.abs(activeCurrentVal) * electronSpeed;
      
      // Hide all initially
      activeElectrons.forEach((el) => { el.visible = false; });

      // Determine commutator segment current directions based on angle for Step 3
      let currentDirectionFactor = 1;
      if (step === EvolutionStep.SPLIT_RING) {
        // Flipping polarity past 90 and 270 deg
        currentDirectionFactor = Math.cos(angleRad) >= 0 ? 1 : -1;

        // Change visual colors/materials of the commutator segments to reflect polarity
        const leftSegmentMat = commLeft.material as THREE.MeshStandardMaterial;
        const rightSegmentMat = commRight.material as THREE.MeshStandardMaterial;

        if (currentDirectionFactor > 0) {
          leftSegmentMat.color.set("#ef4444"); // Red (positive)
          rightSegmentMat.color.set("#3b82f6"); // Blue (negative)
        } else {
          leftSegmentMat.color.set("#3b82f6"); // Blue (negative)
          rightSegmentMat.color.set("#ef4444"); // Red (positive)
        }

        // Trigger contact sparks when commutator transitions
        sparkTimer += deltaTime;
        const angleMod180 = angle % 180;
        const crossingGap = Math.abs(angleMod180 - 90) < 6;
        if (crossingGap && play) {
          // Generate active random sparks at contact points
          sparkPointsLeft.visible = true;
          sparkPointsRight.visible = true;
          const posL = sparkPointsLeft.geometry.attributes.position.array as Float32Array;
          const posR = sparkPointsRight.geometry.attributes.position.array as Float32Array;
          for (let s = 0; s < sparkCount * 3; s++) {
            posL[s] = (Math.random() - 0.5) * 0.15;
            posR[s] = (Math.random() - 0.5) * 0.15;
          }
          sparkPointsLeft.geometry.attributes.position.needsUpdate = true;
          sparkPointsRight.geometry.attributes.position.needsUpdate = true;
        } else {
          sparkPointsLeft.visible = false;
          sparkPointsRight.visible = false;
        }
      } else {
        // Reset commutator material colors back to neutral metallic copper
        const leftMat = commLeft.material as THREE.MeshStandardMaterial;
        const rightMat = commRight.material as THREE.MeshStandardMaterial;
        leftMat.color.set("#f59e0b");
        rightMat.color.set("#f59e0b");
        sparkPointsLeft.visible = false;
        sparkPointsRight.visible = false;
      }

      // Hide current arrows by default
      currentArrows.forEach((arr) => { arr.visible = false; });

      if (showIVec && Math.abs(activeCurrentVal) > 0.05) {
        if (step === EvolutionStep.SINGLE_WIRE) {
          // Electron flow in straight wire from top (+2) to bottom (-2) or reverse
          const flowDir = Math.sign(currentVal);
          const pointsCount = 6;
          for (let e = 0; e < pointsCount; e++) {
            const el = activeElectrons[e];
            el.visible = true;
            
            const startY = 2;
            const endY = -2;
            const wireLen = startY - endY;
            const baseOffset = (e / pointsCount) * wireLen;
            
            let currentY = 0;
            if (flowDir > 0) {
              currentY = endY + ((electronAnimTime + baseOffset) % wireLen);
            } else {
              currentY = startY - ((electronAnimTime + baseOffset) % wireLen);
            }

            // Calculate bend offsets for wire and electrons!
            // In Step 1, Lorentz Force is along Z-axis. Force bends wire: Fz = I * B.
            // Bending formula: parabolic displacement deltaZ = maxOffset * (1 - (y/2)^2)
            const forceZ = currentVal * bField;
            const maxDisplacement = forceZ * 0.22; // scale bending
            const relativeY = currentY / 2;
            const deltaZ = maxDisplacement * (1 - relativeY * relativeY);

            el.position.set(0, currentY, deltaZ);
          }

          // Also dynamically displace/bend the physical 12 wire segments in Step 1!
          const forceZ = currentVal * bField;
          const maxDisplacement = forceZ * 0.22;
          wireSegments.forEach((segMesh) => {
            const yPos = segMesh.position.y;
            const relY = yPos / 2;
            // Parabolic bend
            const currentDeltaZ = maxDisplacement * (1 - relY * relY);
            segMesh.position.z = currentDeltaZ;
          });

          // Show conventional current arrow (opposite to electron flow)
          cArrow1.visible = true;
          const currentDirSign = Math.sign(currentVal);
          cArrow1.setDirection(new THREE.Vector3(0, currentDirSign, 0));
          cArrow1.position.set(0, 0, maxDisplacement);
          cArrow1.setLength(1.0, 0.25, 0.12);

        } else if (step === EvolutionStep.SINGLE_LOOP || isInductionStep || step === EvolutionStep.SPLIT_RING) {
          // Electrons traveling around the rectangular loop
          const halfW = 1.2;
          const halfH = 2.0;
          const totalPerim = (halfW * 2 + halfH * 2) * 2; // 12.8
          
          const loopDirection = Math.sign(activeCurrentVal) * (isInductionStep ? 1 : currentDirectionFactor);
          const activeCount = 12;

          for (let e = 0; e < activeCount; e++) {
            const el = activeElectrons[e];
            el.visible = true;

            const baseOffset = (e / activeCount) * totalPerim;
            let dist = 0;
            if (loopDirection > 0) {
              dist = totalPerim - ((electronAnimTime + baseOffset) % totalPerim);
            } else {
              dist = (electronAnimTime + baseOffset) % totalPerim;
            }

            const pt = getLoopCoordinates(dist, halfW, halfH);
            const globalPt = pt.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
            el.position.copy(globalPt);
          }

          // Show current direction helper arrows
          cArrow1.visible = true;
          cArrow2.visible = true;

          // Side A is on positive X, Side B on negative X.
          // If activeCurrentVal * currentDirectionFactor > 0, conventional current on Side A flows UP (+Y).
          const sideAConventionalDir = Math.sign(activeCurrentVal * (isInductionStep ? 1 : currentDirectionFactor));
          const sideBConventionalDir = -sideAConventionalDir;

          const posA = new THREE.Vector3(1.45, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
          const posB = new THREE.Vector3(-1.45, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);

          cArrow1.position.copy(posA);
          cArrow1.setDirection(new THREE.Vector3(0, sideAConventionalDir, 0));
          cArrow1.setLength(1.0, 0.25, 0.12);

          cArrow2.position.copy(posB);
          cArrow2.setDirection(new THREE.Vector3(0, sideBConventionalDir, 0));
          cArrow2.setLength(1.0, 0.25, 0.12);

        } else if (step === EvolutionStep.MULTI_COIL) {
          const activeCoilIdx = getActiveCoilIndex(angle);

          // Render active electrons flowing in the active coil!
          const halfW = 1.05;
          const halfH = 2.0;
          const totalPerim = (halfW * 2 + halfH * 2) * 2;
          const flowDir = Math.sign(currentVal);
          const activeCount = 10;

          const offsetAngleRad = (activeCoilIdx * 60 * Math.PI) / 180;

          for (let e = 0; e < activeCount; e++) {
            const el = activeElectrons[e];
            el.visible = true;

            const baseOffset = (e / activeCount) * totalPerim;
            let dist = 0;
            const armatureCommutatorFactor = getArmatureCommutatorFactor(angle, activeCoilIdx);
            const effectiveFlowDir = flowDir * armatureCommutatorFactor;

            if (effectiveFlowDir > 0) {
              dist = totalPerim - ((electronAnimTime + baseOffset) % totalPerim);
            } else {
              dist = (electronAnimTime + baseOffset) % totalPerim;
            }

            const pt = getLoopCoordinates(dist, halfW, halfH);
            pt.applyAxisAngle(new THREE.Vector3(0, 1, 0), offsetAngleRad);
            const globalPt = pt.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
            el.position.copy(globalPt);
          }

          // Style active/inactive coil meshes (glow active, dim inactive)
          const mat1 = coilMat1 as THREE.MeshStandardMaterial;
          const mat2 = coilMat2 as THREE.MeshStandardMaterial;
          const mat3 = coilMat3 as THREE.MeshStandardMaterial;

          mat1.emissive.set(activeCoilIdx === 0 ? "#7f1d1d" : "#000000");
          mat2.emissive.set(activeCoilIdx === 1 ? "#701a75" : "#000000");
          mat3.emissive.set(activeCoilIdx === 2 ? "#4c1d95" : "#000000");

          // Show current direction helper arrows on the active coil
          cArrow1.visible = true;
          cArrow2.visible = true;

          const coilOffsetRad = (activeCoilIdx * 60 * Math.PI) / 180;
          const armatureCommutatorFactor = getArmatureCommutatorFactor(angle, activeCoilIdx);
          const sideAConventionalDir = Math.sign(currentVal * armatureCommutatorFactor);
          const sideBConventionalDir = -sideAConventionalDir;

          const localA = new THREE.Vector3(1.30, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), coilOffsetRad);
          const localB = new THREE.Vector3(-1.30, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), coilOffsetRad);

          const posA = localA.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
          const posB = localB.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);

          cArrow1.position.copy(posA);
          cArrow1.setDirection(new THREE.Vector3(0, sideAConventionalDir, 0));
          cArrow1.setLength(1.0, 0.25, 0.12);

          cArrow2.position.copy(posB);
          cArrow2.setDirection(new THREE.Vector3(0, sideBConventionalDir, 0));
          cArrow2.setLength(1.0, 0.25, 0.12);
        } else if (step === EvolutionStep.INDUCTION_PHASE_4) {
          // Multicoil Squirrel Cage Induction: Electrons flow in all 3 short-circuited coils simultaneously!
          const halfW = 1.05;
          const halfH = 2.0;
          const totalPerim = (halfW * 2 + halfH * 2) * 2;
          const activeCount = 10; // 10 electrons per coil

          for (let k = 0; k < 3; k++) {
            const offsetAngleRad = (k * 60 * Math.PI) / 180;
            // AC induced current in this coil
            const I_k = -currentVal * Math.cos(magnetAngleRad - offsetAngleRad);
            const flowDir = Math.sign(I_k);

            for (let e = 0; e < activeCount; e++) {
              const elIdx = k * activeCount + e;
              const el = activeElectrons[elIdx];
              if (el) {
                el.visible = showIVec && Math.abs(I_k) > 0.05;

                const baseOffset = (e / activeCount) * totalPerim;
                // Speed depends on current magnitude
                const speedMult = Math.abs(I_k) / Math.max(0.1, currentVal);
                let dist = 0;
                if (flowDir > 0) {
                  dist = totalPerim - (((electronAnimTime * speedMult) + baseOffset) % totalPerim);
                } else {
                  dist = ((electronAnimTime * speedMult) + baseOffset) % totalPerim;
                }

                const pt = getLoopCoordinates(dist, halfW, halfH);
                pt.applyAxisAngle(new THREE.Vector3(0, 1, 0), offsetAngleRad);
                el.position.copy(pt);
              }
            }
          }

          // Glow coils based on dynamic alternating current intensity
          const mat1 = coilMat1 as THREE.MeshStandardMaterial;
          const mat2 = coilMat2 as THREE.MeshStandardMaterial;
          const mat3 = coilMat3 as THREE.MeshStandardMaterial;

          const I_1 = -currentVal * Math.cos(magnetAngleRad);
          const I_2 = -currentVal * Math.cos(magnetAngleRad - Math.PI / 3);
          const I_3 = -currentVal * Math.cos(magnetAngleRad - (Math.PI * 2) / 3);

          mat1.emissive.set(Math.abs(I_1) > 0.1 ? "#7f1d1d" : "#000000");
          mat2.emissive.set(Math.abs(I_2) > 0.1 ? "#701a75" : "#000000");
          mat3.emissive.set(Math.abs(I_3) > 0.1 ? "#4c1d95" : "#000000");

          // Brushes and commutator are invisible in induction steps, so current arrows are hidden
          cArrow1.visible = false;
          cArrow2.visible = false;
        }
      }

      // --- 11. CALCULATE AND RENDER FORCE VECTOR ARROWS (CRIMSON RED) ---
      // Force helper arrow logic
      // Reset all force helper arrows
      forceArrows.forEach((arr) => { arr.visible = false; });

      if (showFVec && Math.abs(activeCurrentVal * bField) > 0.05) {
        const forceMagnitude = activeCurrentVal * bField;

        if (step === EvolutionStep.SINGLE_WIRE) {
          // Straight wire experiences Lorentz Force perpendicular to current (Y) and field (X).
          // Force is along the Z-axis: Fz = I * L * B.
          const arr = forceArrows[0];
          arr.visible = true;

          const dir = new THREE.Vector3(0, 0, forceMagnitude >= 0 ? 1 : -1);
          arr.setDirection(dir);
          
          // Scaled length of vector proportional to physical B and I strength
          const len = 0.5 + Math.abs(forceMagnitude) * 0.45;
          arr.setLength(len, 0.25, 0.12);

          // Anchor arrow at wire's center with its bending offset taken into account!
          const maxDisplacement = forceMagnitude * 0.22;
          arr.position.set(0, 0, maxDisplacement);

        } else if (step === EvolutionStep.SINGLE_LOOP) {
          // Loop Side A (at x = 1.2 in local) and Side B (at x = -1.2 in local)
          // Since they are parallel to Y-axis, they experience horizontal force (along Z).
          // Side A force: pointing along +Z when conventional current is UP (i.e., forceMagnitude > 0).
          // Note: In physical 3D space, force on Side A is F_z = +I * B, force on Side B is F_z = -I * B.
          const arrA = forceArrows[0];
          const arrB = forceArrows[1];
          arrA.visible = true;
          arrB.visible = true;

          const len = 0.4 + Math.abs(forceMagnitude) * 0.4;

          // Side A position transformed to global space
          const posA = new THREE.Vector3(1.2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
          arrA.position.copy(posA);
          
          // Side B position transformed to global space
          const posB = new THREE.Vector3(-1.2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
          arrB.position.copy(posB);

          // Force vectors point straight along Z (+Z / -Z) in global space!
          // Force on A: pointing along +Z if conventional current is UP (which is when forceMagnitude > 0).
          const forceDirA = forceMagnitude > 0 ? 1 : -1;
          const forceDirB = -forceDirA;

          arrA.setDirection(new THREE.Vector3(0, 0, forceDirA));
          arrA.setLength(len, 0.25, 0.12);

          arrB.setDirection(new THREE.Vector3(0, 0, forceDirB));
          arrB.setLength(len, 0.25, 0.12);

          // Render torque rotation indicator ring
          // Spin arc in direction of active torque: Torque = I * B * cos(theta)
          const torqueValue = forceMagnitude * Math.cos(angleRad);
          const torqueDirection = Math.sign(torqueValue);
          torqueArcGroup.rotation.y = torqueDirection >= 0 ? 0 : Math.PI; // flip arrow tip
          // Scale size of torus indicator based on torque strength
          const torqueScale = 0.3 + Math.abs(torqueValue) * 0.7;
          torqueArcGroup.scale.set(torqueScale, torqueScale, torqueScale);
          torqueArcGroup.position.set(0, 0, 0);

        } else if (step === EvolutionStep.INDUCTION_PHASE_3) {
          // Stationary rectangular loop experiencing induced drag torque (Lorentz drag forces)
          const arrA = forceArrows[0];
          const arrB = forceArrows[1];

          // Side A at x = 1.2, Side B at x = -1.2
          const posA = new THREE.Vector3(1.2, 0, 0);
          arrA.position.copy(posA);
          const posB = new THREE.Vector3(-1.2, 0, 0);
          arrB.position.copy(posB);

          // B-field vector in global space (pointing from N to S, i.e., (-1,0,0) in local magnetsGroup space)
          const bVec = new THREE.Vector3(-1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), magnetAngleRad).normalize();

          // Force direction on Side A must be orthogonal to B-field and dragging in rotation direction (CCW)
          const dotVal = posA.dot(bVec);
          const torqueSign = Math.sign(dotVal) === 0 ? 1 : Math.sign(dotVal);
          const fDirA = new THREE.Vector3(bVec.z, 0, -bVec.x).multiplyScalar(torqueSign).normalize();
          const fDirB = fDirA.clone().negate();

          const maxForce = Math.abs(currentVal * bField);
          const forceVal = Math.pow(Math.cos(magnetAngleRad), 2) * maxForce;
          const lenA = 0.4 + (maxForce > 0.001 ? (forceVal / maxForce) * 1.2 : 0);
          const lenB = lenA;

          if (forceVal > 0.001) {
            arrA.setDirection(fDirA);
            arrA.setLength(lenA, 0.25, 0.12);
            arrA.visible = showFVec;

            arrB.setDirection(fDirB);
            arrB.setLength(lenB, 0.25, 0.12);
            arrB.visible = showFVec;
          } else {
            arrA.visible = false;
            arrB.visible = false;
          }

          // Torque Arc is updated dynamically
          const torqueValue = Math.pow(Math.cos(magnetAngleRad), 2) * Math.abs(currentVal * bField);
          torqueArcGroup.rotation.y = 0; // CCW drag direction
          const torqueScale = 0.3 + torqueValue * 0.7;
          torqueArcGroup.scale.set(torqueScale, torqueScale, torqueScale);
          torqueArcGroup.position.set(0, 0, 0);

        } else if (step === EvolutionStep.INDUCTION_PHASE_4) {
          // Stationary multicoil armature experiencing continuous induced drag torque
          const maxForce = Math.abs(currentVal * bField);

          // B-field vector in global space
          const bVec = new THREE.Vector3(-1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), magnetAngleRad).normalize();

          for (let k = 0; k < 3; k++) {
            const offsetAngleRad = (k * 60 * Math.PI) / 180;

            // Positions of Side A and Side B for coil k (clamped stationary rotor core)
            const posA = new THREE.Vector3(1.05, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), offsetAngleRad);
            const posB = new THREE.Vector3(-1.05, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), offsetAngleRad);

            // Force direction on Side A of coil k must be orthogonal to B-field and dragging CCW
            const dotVal = posA.dot(bVec);
            const torqueSign = Math.sign(dotVal) === 0 ? 1 : Math.sign(dotVal);
            const fDirA = new THREE.Vector3(bVec.z, 0, -bVec.x).multiplyScalar(torqueSign).normalize();
            const fDirB = fDirA.clone().negate();

            const arrA = forceArrows[2 * k];
            const arrB = forceArrows[2 * k + 1];

            if (arrA && arrB) {
              arrA.position.copy(posA);
              arrB.position.copy(posB);

              const forceVal_k = Math.pow(Math.cos(magnetAngleRad - offsetAngleRad), 2) * maxForce;
              const lenA = 0.4 + (maxForce > 0.001 ? (forceVal_k / maxForce) * 1.2 : 0);
              const lenB = lenA;

              if (forceVal_k > 0.001) {
                arrA.setDirection(fDirA);
                arrA.setLength(lenA, 0.25, 0.12);
                arrA.visible = showFVec;

                arrB.setDirection(fDirB);
                arrB.setLength(lenB, 0.25, 0.12);
                arrB.visible = showFVec;
              } else {
                arrA.visible = false;
                arrB.visible = false;
              }
            }
          }

          // Net smooth CCW torque arc with near-constant scale
          torqueArcGroup.rotation.y = 0; // CCW drag
          torqueArcGroup.scale.set(1.0, 1.0, 1.0);
          torqueArcGroup.position.set(0, 0, 0);

        } else if (step === EvolutionStep.SPLIT_RING) {
          // Single loop with Commutator (no stall node!)
          // Polarity factor switches every 180 degrees.
          // Force on Side A: F_A = forceMagnitude * currentDirectionFactor
          const arrA = forceArrows[0];
          const arrB = forceArrows[1];
          arrA.visible = true;
          arrB.visible = true;

          const len = 0.4 + Math.abs(forceMagnitude) * 0.4;

          const posA = new THREE.Vector3(1.2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
          arrA.position.copy(posA);

          const posB = new THREE.Vector3(-1.2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
          arrB.position.copy(posB);

          // Current flip swaps force direction, keeping torque always positive/unidirectional!
          // Force A = +Z * sgn(cos(theta))
          const forceDirA = (forceMagnitude > 0 ? 1 : -1) * currentDirectionFactor;
          const forceDirB = -forceDirA;

          arrA.setDirection(new THREE.Vector3(0, 0, forceDirA));
          arrA.setLength(len, 0.25, 0.12);

          arrB.setDirection(new THREE.Vector3(0, 0, forceDirB));
          arrB.setLength(len, 0.25, 0.12);

          // Torque arc remains constant in positive direction
          const torqueValue = Math.abs(forceMagnitude * Math.cos(angleRad));
          const torqueDirection = Math.sign(currentVal * bField); // depends only on slider polarity
          torqueArcGroup.rotation.y = torqueDirection >= 0 ? 0 : Math.PI;
          const torqueScale = 0.3 + Math.abs(torqueValue) * 0.7;
          torqueArcGroup.scale.set(torqueScale, torqueScale, torqueScale);

        } else if (step === EvolutionStep.MULTI_COIL) {
          // Multi-Coil active sectors. Highlight and display forces ONLY on the active coil!
          const activeCoilIdx = getActiveCoilIndex(angle);
          const coilOffsetRad = (activeCoilIdx * 60 * Math.PI) / 180;
          
          const arrA = forceArrows[0];
          const arrB = forceArrows[1];
          arrA.visible = true;
          arrB.visible = true;

          const len = 0.4 + Math.abs(forceMagnitude) * 0.4;

          // Local side positions of the active coil
          const localA = new THREE.Vector3(1.05, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), coilOffsetRad);
          const localB = new THREE.Vector3(-1.05, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), coilOffsetRad);

          // Rotate to global space
          const posA = localA.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
          const posB = localB.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);

          arrA.position.copy(posA);
          arrB.position.copy(posB);

          // Commuted current direction in this active coil segment
          const armatureCommutatorFactor = getArmatureCommutatorFactor(angle, activeCoilIdx);
          const forceDirA = (forceMagnitude > 0 ? 1 : -1) * armatureCommutatorFactor;
          const forceDirB = -forceDirA;

          arrA.setDirection(new THREE.Vector3(0, 0, forceDirA));
          arrA.setLength(len, 0.25, 0.12);

          arrB.setDirection(new THREE.Vector3(0, 0, forceDirB));
          arrB.setLength(len, 0.25, 0.12);

          // Calculate composite/summed smooth torque
          const r1 = angleRad;
          const r2 = angleRad + Math.PI / 3;
          const r3 = angleRad + (Math.PI * 2) / 3;
          const t1 = Math.abs(forceMagnitude * Math.cos(r1));
          const t2 = Math.abs(forceMagnitude * Math.cos(r2));
          const t3 = Math.abs(forceMagnitude * Math.cos(r3));
          const netTorque = Math.max(t1, t2, t3);

          const torqueDirection = Math.sign(currentVal * bField);
          torqueArcGroup.rotation.y = torqueDirection >= 0 ? 0 : Math.PI;
          const torqueScale = 0.3 + Math.abs(netTorque) * 0.7;
          torqueArcGroup.scale.set(torqueScale, torqueScale, torqueScale);
        }
      }

      // --- 12. UPDATE INDUCTION SPECIFIC VISUALS (SECONDARY LOOPS & MOUNT STRESS GLOWS) ---
      const showLenzLoops = vectorsRef.current.showLenzLoops;
      if (sceneObjectsRef.current.secondaryLoopsGroup) {
        // Flux loops are visible in Phase 2 & 3 (where induced current flows) and if user enabled them
        sceneObjectsRef.current.secondaryLoopsGroup.visible =
          showLenzLoops &&
          (step === EvolutionStep.INDUCTION_PHASE_2 ||
           step === EvolutionStep.INDUCTION_PHASE_3);
        // Keep them stationary around the static coil arms!
        sceneObjectsRef.current.secondaryLoopsGroup.rotation.y = 0;
      }

      // Update directions of the Lenz flux loop cones dynamically!
      const secondaryCones = sceneObjectsRef.current.secondaryCones;
      if (secondaryCones && (step === EvolutionStep.INDUCTION_PHASE_2 || step === EvolutionStep.INDUCTION_PHASE_3)) {
        // Find conventional current direction for Side A and Side B
        const sideAConventionalDir = Math.sign(activeCurrentVal);
        const sideBConventionalDir = -sideAConventionalDir;

        for (let i = 0; i < secondaryCones.length; i++) {
          const cone = secondaryCones[i];
          if (i % 2 === 0) {
            // Left Leg cone (Leg B, current is sideBConventionalDir)
            // If sideBConventionalDir > 0 (UP), cone points along +Z, rotation is +Math.PI / 2
            // If sideBConventionalDir < 0 (DOWN), cone points along -Z, rotation is -Math.PI / 2
            const dir = sideBConventionalDir !== 0 ? sideBConventionalDir : 1;
            cone.rotation.set(dir * Math.PI / 2, 0, 0);
          } else {
            // Right Leg cone (Leg A, current is sideAConventionalDir)
            // If sideAConventionalDir > 0 (UP), cone points along -Z, rotation is -Math.PI / 2
            // If sideAConventionalDir < 0 (DOWN), cone points along +Z, rotation is +Math.PI / 2
            const dir = sideAConventionalDir !== 0 ? -sideAConventionalDir : -1;
            cone.rotation.set(dir * Math.PI / 2, 0, 0);
          }
        }
      }

      const mountGlowTop = sceneObjectsRef.current.mountGlowTop;
      const mountGlowBottom = sceneObjectsRef.current.mountGlowBottom;
      if (mountGlowTop && mountGlowBottom) {
        if (step === EvolutionStep.INDUCTION_PHASE_3 || step === EvolutionStep.INDUCTION_PHASE_4) {
          mountGlowTop.visible = true;
          mountGlowBottom.visible = true;
          // Stress glow is proportional to active induced torque
          const activeTorque = step === EvolutionStep.INDUCTION_PHASE_4
            ? Math.abs(currentVal * bField) * 1.5
            : Math.pow(Math.cos(magnetAngleRad), 2) * Math.abs(currentVal * bField);
          const glowIntensity = Math.min(activeTorque * 0.7, 0.95);
          (mountGlowTop.material as THREE.MeshBasicMaterial).opacity = glowIntensity;
          (mountGlowBottom.material as THREE.MeshBasicMaterial).opacity = glowIntensity;
        } else {
          mountGlowTop.visible = false;
          mountGlowBottom.visible = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    // Trigger first frame
    const frameId = requestAnimationFrame(animate);

    // Cleanups on unmount
    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("wheel", handleWheel);
      renderer.dispose();
    };
  }, []);

  // Update scene background and grid helper reactively when isLightMode changes
  useEffect(() => {
    const { scene, gridHelper, bFieldLines, bFieldArrows, currentArrows } = sceneObjectsRef.current;
    if (!scene) return;

    // Background color
    scene.background = new THREE.Color(isLightMode ? "#ffffff" : "#121212");

    // Grid helper update
    if (gridHelper) {
      scene.remove(gridHelper);
      const gridColor1 = isLightMode ? "#cccccc" : "#262626";
      const gridColor2 = isLightMode ? "#e5e7eb" : "#171717";
      const newGrid = new THREE.GridHelper(20, 20, gridColor1, gridColor2);
      newGrid.position.y = -3;
      scene.add(newGrid);
      sceneObjectsRef.current.gridHelper = newGrid;
    }

    // Dynamic flux line styling based on isLightMode
    const fluxColor = isLightMode ? "#047857" : "#10b981"; // Stronger emerald green for light mode
    
    bFieldLines.forEach((line) => {
      const mat = line.material as THREE.LineBasicMaterial;
      mat.color.set(fluxColor);
    });

    bFieldArrows.forEach((arrow) => {
      const mat = arrow.material as THREE.MeshBasicMaterial;
      mat.color.set(fluxColor);
      mat.opacity = isLightMode ? 0.95 : 0.75;
    });

    // Dynamic current arrow styling
    const cColor = isLightMode ? "#d97706" : "#fbbf24"; // Stronger amber/orange in light mode
    if (currentArrows) {
      currentArrows.forEach((arrow) => {
        arrow.setColor(new THREE.Color(cColor));
      });
    }
  }, [isLightMode]);

  // Coordinate mapper around rectangle wire loop
  // total perimeter: Width (2.4) + Height (4.0) + Width (2.4) + Height (4.0) = 12.8
  // starts at top center of loop (0, halfH, 0)
  const getLoopCoordinates = (dist: number, halfW: number, halfH: number): THREE.Vector3 => {
    // Path:
    // Seg 1 (Top right): (0, halfH, 0) -> (halfW, halfH, 0)  [len = halfW]
    // Seg 2 (Right side): (halfW, halfH, 0) -> (halfW, -halfH, 0) [len = 2 * halfH]
    // Seg 3 (Bottom): (halfW, -halfH, 0) -> (-halfW, -halfH, 0) [len = 2 * halfW]
    // Seg 4 (Left side): (-halfW, -halfH, 0) -> (-halfW, halfH, 0) [len = 2 * halfH]
    // Seg 5 (Top left): (-halfW, halfH, 0) -> (0, halfH, 0) [len = halfW]

    let d = dist;

    // Seg 1
    if (d <= halfW) {
      return new THREE.Vector3(d, halfH, 0);
    }
    d -= halfW;

    // Seg 2
    if (d <= 2 * halfH) {
      return new THREE.Vector3(halfW, halfH - d, 0);
    }
    d -= 2 * halfH;

    // Seg 3
    if (d <= 2 * halfW) {
      return new THREE.Vector3(halfW - d, -halfH, 0);
    }
    d -= 2 * halfW;

    // Seg 4
    if (d <= 2 * halfH) {
      return new THREE.Vector3(-halfW, -halfH + d, 0);
    }
    d -= 2 * halfH;

    // Seg 5
    return new THREE.Vector3(-halfW + d, halfH, 0);
  };

  // Helper to determine active coil index (0, 1, 2) in Step 4
  const getActiveCoilIndex = (deg: number): number => {
    const norm = (deg + 30) % 180;
    if (norm >= 0 && norm < 60) return 0; // Coil 1 is active closest to horizontal
    if (norm >= 60 && norm < 120) return 2; // Coil 3 active sector
    return 1; // Coil 2 active sector
  };

  // Helper to get commutator routing polarity segment
  const getArmatureCommutatorFactor = (angleDeg: number, activeCoilIdx: number): number => {
    // Commutator segments route current so active forces always pull in peak directions
    const totalOffset = angleDeg + activeCoilIdx * 60;
    const rad = (totalOffset * Math.PI) / 180;
    return Math.cos(rad) >= 0 ? 1 : -1;
  };

  const createTextLabel = (text: string, color: string, bgColor: string = "transparent"): THREE.Mesh => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 128, 128);
      if (bgColor !== "transparent") {
        ctx.fillStyle = bgColor;
        ctx.beginPath();
        ctx.arc(64, 64, 58, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = color;
      ctx.font = "bold 85px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 64, 64);
    }
    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const geom = new THREE.PlaneGeometry(0.5, 0.5);
    const mesh = new THREE.Mesh(geom, material);
    mesh.rotation.x = -Math.PI / 2; // lie flat in XZ plane
    return mesh;
  };

  return (
    <div className="relative w-full h-full flex flex-col min-h-[350px]" ref={containerRef}>
      <canvas ref={canvasRef} className="w-full h-full outline-none block" />
      {/* Visual orientation indicator overlay */}
      <div className={`absolute top-4 left-4 ${isLightMode ? "bg-white/85 border-gray-200 text-gray-800" : "bg-neutral-900/65 border-neutral-800 text-neutral-300"} border rounded-lg p-2.5 backdrop-blur-md pointer-events-none select-none font-mono`}>
        <h5 className={`text-[10px] ${isLightMode ? "text-gray-500" : "text-neutral-400"} font-semibold mb-1 uppercase tracking-wider`}>3D Stage</h5>
        <div className="flex flex-col gap-1 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded ${isLightMode ? "bg-emerald-600" : "bg-emerald-500"} block`}></span>
            <span className={isLightMode ? "text-gray-700" : "text-neutral-300"}>Magnetic Field (B)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded ${isLightMode ? "bg-amber-600" : "bg-amber-500"} block`}></span>
            <span className={isLightMode ? "text-gray-700" : "text-neutral-300"}>Current Flow (+ve)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-red-500 block"></span>
            <span className={isLightMode ? "text-gray-700" : "text-neutral-300"}>Force/Torque (F)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
