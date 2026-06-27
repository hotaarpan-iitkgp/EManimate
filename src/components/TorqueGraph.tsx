/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { EvolutionStep } from "../types";

interface TorqueGraphProps {
  step: EvolutionStep;
  theta: number;
  currentI: number;
  fieldB: number;
  isLightMode?: boolean;
  syncDelta?: number;
  syncLoad?: number;
  excitationIf?: number;
  rotorState?: "starting" | "synchronous";
}

export const TorqueGraph: React.FC<TorqueGraphProps> = ({
  step,
  theta,
  currentI,
  fieldB,
  isLightMode = false,
  syncDelta = 30,
  syncLoad = 1.0,
  excitationIf = 2.0,
  rotorState = "starting",
}) => {
  const isSync =
    step === EvolutionStep.SYNC_PHASE_1 ||
    step === EvolutionStep.SYNC_PHASE_2 ||
    step === EvolutionStep.SYNC_PHASE_3 ||
    step === EvolutionStep.SYNC_PHASE_4;

  // Peak scaling factor for visualization
  const maxVal = isSync ? 3.0 : Math.abs(currentI * fieldB);
  const displayMax = maxVal === 0 ? 1 : maxVal;

  // Grid / Dimension constants with automatic resize tracking
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = React.useState({ width: 360, height: 140 });

  React.useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      if (width > 0 && height > 0) {
        setDimensions({ width, height });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const { width, height } = dimensions;
  const paddingX = 45;
  const paddingY = 20;

  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;
  const centerY = paddingY + chartHeight / 2;

  const isSyncAngleAxis =
    step === EvolutionStep.SYNC_PHASE_1 ||
    step === EvolutionStep.SYNC_PHASE_2 ||
    step === EvolutionStep.SYNC_PHASE_4;

  // Helper to map angle (0-360 or 0-180) and torque/EMF/current to SVG coordinates
  const getCoords = (angle: number, value: number) => {
    const denom = isSyncAngleAxis ? 180 : 360;
    const x = paddingX + (Math.min(denom, Math.max(0, angle)) / denom) * chartWidth;
    let y = centerY;
    
    const isSymmetric = 
      step === EvolutionStep.SINGLE_LOOP || 
      step === EvolutionStep.SINGLE_WIRE ||
      step === EvolutionStep.INDUCTION_PHASE_1 ||
      step === EvolutionStep.INDUCTION_PHASE_2 ||
      step === EvolutionStep.SYNC_PHASE_3; // 3-phase currents are symmetric

    if (isSymmetric) {
      // Range is [-displayMax, displayMax]
      y = centerY - (value / displayMax) * (chartHeight / 2);
    } else {
      // Range is [0, displayMax] (mapped from centerY to top)
      y = centerY - (value / displayMax) * (chartHeight / 2);
    }
    return { x, y };
  };

  // Generate paths based on current step
  const getPaths = () => {
    const paths: { d: string; color: string; strokeDasharray?: string; label: string }[] = [];

    if (step === EvolutionStep.SINGLE_WIRE) {
      let d = "";
      for (let a = 0; a <= 360; a += 5) {
        const force = currentI * fieldB;
        const { x, y } = getCoords(a, force);
        d += (a === 0 ? "M " : "L ") + `${x} ${y}`;
      }
      paths.push({
        d,
        color: "rgb(239, 68, 68)", // Crimson Red
        label: "Lorentz Force (F_z)",
      });
    } else if (step === EvolutionStep.SINGLE_LOOP) {
      let d = "";
      for (let a = 0; a <= 360; a += 2) {
        const rad = (a * Math.PI) / 180;
        const torque = currentI * fieldB * Math.cos(rad);
        const { x, y } = getCoords(a, torque);
        d += (a === 0 ? "M " : "L ") + `${x} ${y}`;
      }
      paths.push({
        d,
        color: "rgb(239, 68, 68)",
        label: "Torque (τ) = IAB cos(θ)",
      });
    } else if (step === EvolutionStep.SPLIT_RING) {
      let d = "";
      for (let a = 0; a <= 360; a += 2) {
        const rad = (a * Math.PI) / 180;
        const torque = Math.abs(currentI * fieldB * Math.cos(rad));
        const { x, y } = getCoords(a, torque);
        d += (a === 0 ? "M " : "L ") + `${x} ${y}`;
      }
      paths.push({
        d,
        color: "rgb(239, 68, 68)",
        label: "Rectified Torque |τ|",
      });
    } else if (step === EvolutionStep.MULTI_COIL) {
      let d1 = "";
      let d2 = "";
      let d3 = "";
      let dNet = "";

      for (let a = 0; a <= 360; a += 2) {
        const r1 = (a * Math.PI) / 180;
        const r2 = ((a + 60) * Math.PI) / 180;
        const r3 = ((a + 120) * Math.PI) / 180;

        const t1 = Math.abs(currentI * fieldB * Math.cos(r1));
        const t2 = Math.abs(currentI * fieldB * Math.cos(r2));
        const t3 = Math.abs(currentI * fieldB * Math.cos(r3));

        const tNet = Math.max(t1, t2, t3);

        const p1 = getCoords(a, t1);
        const p2 = getCoords(a, t2);
        const p3 = getCoords(a, t3);
        const pNet = getCoords(a, tNet);

        d1 += (a === 0 ? "M " : "L ") + `${p1.x} ${p1.y}`;
        d2 += (a === 0 ? "M " : "L ") + `${p2.x} ${p2.y}`;
        d3 += (a === 0 ? "M " : "L ") + `${p3.x} ${p3.y}`;
        dNet += (a === 0 ? "M " : "L ") + `${pNet.x} ${pNet.y}`;
      }

      paths.push({
        d: d1,
        color: "rgba(239, 68, 68, 0.25)",
        strokeDasharray: "3,3",
        label: "Coil 1 (0°)",
      });
      paths.push({
        d: d2,
        color: "rgba(236, 72, 153, 0.25)",
        strokeDasharray: "3,3",
        label: "Coil 2 (60°)",
      });
      paths.push({
        d: d3,
        color: "rgba(168, 85, 247, 0.25)",
        strokeDasharray: "3,3",
        label: "Coil 3 (120°)",
      });
      paths.push({
        d: dNet,
        color: "rgb(239, 68, 68)",
        label: "Net Armature Torque",
      });
    } else if (step === EvolutionStep.INDUCTION_PHASE_1) {
      // Phase 1: EMF Generation
      let d = "";
      for (let a = 0; a <= 360; a += 2) {
        const rad = (a * Math.PI) / 180;
        const emf = -Math.cos(rad) * displayMax;
        const { x, y } = getCoords(a, emf);
        d += (a === 0 ? "M " : "L ") + `${x} ${y}`;
      }
      paths.push({
        d,
        color: "rgb(59, 130, 246)", // Blue for EMF
        label: "Induced EMF e(θ) = -ωΦ_max cos(θ)",
      });
    } else if (step === EvolutionStep.INDUCTION_PHASE_2) {
      // Phase 2: Induced Current
      let d = "";
      for (let a = 0; a <= 360; a += 2) {
        const rad = (a * Math.PI) / 180;
        const current = -Math.cos(rad) * displayMax;
        const { x, y } = getCoords(a, current);
        d += (a === 0 ? "M " : "L ") + `${x} ${y}`;
      }
      paths.push({
        d,
        color: "rgb(245, 158, 11)", // Amber/Yellow
        label: "Induced Current i(θ) = I_max cos(θ)",
      });
    } else if (step === EvolutionStep.INDUCTION_PHASE_3) {
      // Phase 3: Induced Torque
      let d = "";
      for (let a = 0; a <= 360; a += 2) {
        const rad = (a * Math.PI) / 180;
        const torque = Math.pow(Math.cos(rad), 2) * displayMax;
        const { x, y } = getCoords(a, torque);
        d += (a === 0 ? "M " : "L ") + `${x} ${y}`;
      }
      paths.push({
        d,
        color: "rgb(16, 185, 129)", // Emerald Green
        label: "Induced Torque τ(θ) = τ_max cos²(θ)",
      });
    } else if (step === EvolutionStep.SYNC_PHASE_1) {
      // Phase 1: Torque Angle Curve
      let d = "";
      const tMax = 2.4 * fieldB;
      for (let a = 0; a <= 180; a += 2) {
        const rad = (a * Math.PI) / 180;
        const torque = tMax * Math.sin(rad);
        const { x, y } = getCoords(a, torque);
        d += (a === 0 ? "M " : "L ") + `${x} ${y}`;
      }
      paths.push({
        d,
        color: "rgb(16, 185, 129)", // Emerald Green
        label: "Sync Torque τ(δ)",
      });
    } else if (step === EvolutionStep.SYNC_PHASE_2) {
      // Phase 2: Tension/Locking Analogy (Torque Curve + Load Line)
      let dTorque = "";
      const tMax = 2.4 * fieldB;
      for (let a = 0; a <= 180; a += 2) {
        const rad = (a * Math.PI) / 180;
        const torque = tMax * Math.sin(rad);
        const p = getCoords(a, torque);
        dTorque += (a === 0 ? "M " : "L ") + `${p.x} ${p.y}`;
      }
      paths.push({
        d: dTorque,
        color: "rgb(16, 185, 129)",
        label: "Sync Torque τ(δ)",
      });

      // Load line (horizontal flat line)
      const pStart = getCoords(0, syncLoad);
      const pEnd = getCoords(180, syncLoad);
      const dLoad = `M ${pStart.x} ${pStart.y} L ${pEnd.x} ${pEnd.y}`;
      paths.push({
        d: dLoad,
        color: "rgb(239, 68, 68)", // Red
        strokeDasharray: "4,4",
        label: "Load Torque",
      });
    } else if (step === EvolutionStep.SYNC_PHASE_3) {
      // Phase 3: Balanced 3-Phase currents!
      let dA = "";
      let dB = "";
      let dC = "";
      for (let a = 0; a <= 360; a += 5) {
        const rad = (a * Math.PI) / 180;
        const iA = Math.cos(rad) * 2.0;
        const iB = Math.cos(rad - (2 * Math.PI) / 3) * 2.0;
        const iC = Math.cos(rad - (4 * Math.PI) / 3) * 2.0;

        const pA = getCoords(a, iA);
        const pB = getCoords(a, iB);
        const pC = getCoords(a, iC);

        dA += (a === 0 ? "M " : "L ") + `${pA.x} ${pA.y}`;
        dB += (a === 0 ? "M " : "L ") + `${pB.x} ${pB.y}`;
        dC += (a === 0 ? "M " : "L ") + `${pC.x} ${pC.y}`;
      }
      paths.push({ d: dA, color: "rgb(239, 68, 68)", label: "Phase A" });
      paths.push({ d: dB, color: "rgb(16, 185, 129)", label: "Phase B" });
      paths.push({ d: dC, color: "rgb(168, 85, 247)", label: "Phase C" });
    } else if (step === EvolutionStep.SYNC_PHASE_4) {
      // Phase 4: Excitation current effect on Torque-Angle
      let dTorque = "";
      const tMax = 0.5 * fieldB * excitationIf * 2.0;
      for (let a = 0; a <= 180; a += 2) {
        const rad = (a * Math.PI) / 180;
        const torque = tMax * Math.sin(rad);
        const p = getCoords(a, torque);
        dTorque += (a === 0 ? "M " : "L ") + `${p.x} ${p.y}`;
      }
      paths.push({
        d: dTorque,
        color: "rgb(59, 130, 246)", // Blue for excitation-driven torque
        label: "Torque τ(δ) ∝ I_f",
      });

      // Load line
      const pStart = getCoords(0, syncLoad);
      const pEnd = getCoords(180, syncLoad);
      const dLoad = `M ${pStart.x} ${pStart.y} L ${pEnd.x} ${pEnd.y}`;
      paths.push({
        d: dLoad,
        color: "rgb(239, 68, 68)",
        strokeDasharray: "4,4",
        label: "Load Torque",
      });
    }

    return paths;
  };

  // Current operating value
  const getCurrentValue = () => {
    const rad = (theta * Math.PI) / 180;
    if (step === EvolutionStep.SINGLE_WIRE) {
      return currentI * fieldB;
    } else if (step === EvolutionStep.SINGLE_LOOP) {
      return currentI * fieldB * Math.cos(rad);
    } else if (step === EvolutionStep.SPLIT_RING) {
      return Math.abs(currentI * fieldB * Math.cos(rad));
    } else if (step === EvolutionStep.MULTI_COIL) {
      const r1 = rad;
      const r2 = rad + Math.PI / 3;
      const r3 = rad + (Math.PI * 2) / 3;

      const t1 = Math.abs(currentI * fieldB * Math.cos(r1));
      const t2 = Math.abs(currentI * fieldB * Math.cos(r2));
      const t3 = Math.abs(currentI * fieldB * Math.cos(r3));

      return Math.max(t1, t2, t3);
    } else if (step === EvolutionStep.INDUCTION_PHASE_1) {
      return -Math.cos(rad) * displayMax;
    } else if (step === EvolutionStep.INDUCTION_PHASE_2) {
      return -Math.cos(rad) * displayMax;
    } else if (step === EvolutionStep.INDUCTION_PHASE_3) {
      return Math.pow(Math.cos(rad), 2) * displayMax;
    } else if (step === EvolutionStep.SYNC_PHASE_1) {
      return 2.4 * fieldB * Math.sin((syncDelta * Math.PI) / 180);
    } else if (step === EvolutionStep.SYNC_PHASE_2) {
      const tMax = 2.4 * fieldB;
      const isSlipped = syncLoad > tMax;
      return isSlipped ? 0.0 : syncLoad;
    } else if (step === EvolutionStep.SYNC_PHASE_3) {
      return Math.cos(rad) * 2.0;
    } else if (step === EvolutionStep.SYNC_PHASE_4) {
      const tMax = 0.5 * fieldB * excitationIf * 2.0;
      const isSlipped = syncLoad > tMax;
      return isSlipped ? 0.0 : syncLoad;
    }
    return 0;
  };

  const currentValue = getCurrentValue();

  const getTrackerPos = () => {
    if (step === EvolutionStep.SYNC_PHASE_1) {
      return getCoords(syncDelta, currentValue);
    } else if (step === EvolutionStep.SYNC_PHASE_2) {
      const tMax = 2.4 * fieldB;
      const isSlipped = syncLoad > tMax;
      const activeDelta = isSlipped ? (theta % 180) : Math.asin(Math.min(1.0, syncLoad / tMax)) * 180 / Math.PI;
      return getCoords(activeDelta, currentValue);
    } else if (step === EvolutionStep.SYNC_PHASE_3) {
      return getCoords(theta, currentValue);
    } else if (step === EvolutionStep.SYNC_PHASE_4) {
      const tMax = 0.5 * fieldB * excitationIf * 2.0;
      const isSlipped = syncLoad > tMax;
      const activeDelta = isSlipped ? (theta % 180) : Math.asin(Math.min(1.0, syncLoad / tMax)) * 180 / Math.PI;
      return getCoords(activeDelta, currentValue);
    }
    return getCoords(theta, currentValue);
  };

  const trackerPos = getTrackerPos();
  const paths = getPaths();

  const getHeaderInfo = () => {
    switch (step) {
      case EvolutionStep.SINGLE_WIRE:
        return {
          title: "Force Plot",
          valStr: `F_z = ${(currentValue * 2.5).toFixed(2)} N`,
        };
      case EvolutionStep.INDUCTION_PHASE_1:
        return {
          title: "EMF Generation (Faraday's Law)",
          valStr: `e_ind = ${(currentValue * 5.0).toFixed(2)} V`,
        };
      case EvolutionStep.INDUCTION_PHASE_2:
        return {
          title: "Induced Current (Lenz's Law)",
          valStr: `i_ind = ${(currentValue * 3.5).toFixed(2)} A`,
        };
      case EvolutionStep.INDUCTION_PHASE_3:
        return {
          title: "Induced Drag Torque (Lorentz Force)",
          valStr: `τ_ind = ${(currentValue * 1.8).toFixed(2)} N·m`,
        };
      case EvolutionStep.SYNC_PHASE_1:
        return {
          title: "Torque-Angle Relation",
          valStr: `τ = ${currentValue.toFixed(2)} N·m`,
        };
      case EvolutionStep.SYNC_PHASE_2:
        return {
          title: "Elastic Locking Analogy",
          valStr: `τ_lock = ${currentValue.toFixed(2)} N·m`,
        };
      case EvolutionStep.SYNC_PHASE_3:
        return {
          title: "Balanced 3-Phase Currents",
          valStr: `i_A = ${currentValue.toFixed(2)} A`,
        };
      case EvolutionStep.SYNC_PHASE_4:
        return {
          title: "Rotor Excitation τ-δ",
          valStr: `τ_sync = ${currentValue.toFixed(2)} N·m`,
        };
      default:
        return {
          title: "Torque / Angle Output",
          valStr: `τ_net = ${(currentValue * 1.8).toFixed(2)} N·m`,
        };
    }
  };

  const { title: chartTitle, valStr: readOutVal } = getHeaderInfo();

  return (
    <div className={`rounded-xl p-3 shadow-sm flex flex-col h-full justify-between transition-colors duration-300 border ${isLightMode ? "bg-gray-50 border-gray-200 text-gray-700" : "bg-neutral-900/80 border-neutral-800 text-neutral-400 backdrop-blur-md"}`}>
      <div className="flex items-center justify-between mb-1.5">
        <h4 className={`text-xs font-mono font-medium tracking-wider uppercase ${isLightMode ? "text-gray-400" : "text-neutral-400"}`}>
          {chartTitle}
        </h4>
        <div className={`text-[10px] font-mono px-2 py-0.5 rounded border ${isLightMode ? "text-emerald-700 bg-emerald-50 border-emerald-200" : "text-emerald-400 bg-emerald-950/40 border-emerald-900/50"}`}>
          {readOutVal}
        </div>
      </div>

      <div ref={containerRef} className="flex-1 min-h-0 w-full h-full relative my-1">
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible select-none">
          {/* Grids and Axes */}
          <line
            x1={paddingX}
            y1={centerY}
            x2={width - paddingX}
            y2={centerY}
            stroke={isLightMode ? "#d1d5db" : "#262626"}
            strokeWidth="1.5"
          />
          {/* Top border grid */}
          <line
            x1={paddingX}
            y1={paddingY}
            x2={width - paddingX}
            y2={paddingY}
            stroke={isLightMode ? "#e5e7eb" : "#1c1c1c"}
            strokeWidth="1"
            strokeDasharray="2,2"
          />
          {/* Bottom border grid */}
          <line
            x1={paddingX}
            y1={height - paddingY}
            x2={width - paddingX}
            y2={height - paddingY}
            stroke={isLightMode ? "#e5e7eb" : "#1c1c1c"}
            strokeWidth="1"
            strokeDasharray="2,2"
          />

          {/* Vertical axis markers */}
          {(isSyncAngleAxis
            ? [0, 45, 90, 135, 180]
            : [0, 90, 180, 270, 360]
          ).map((angle, index) => {
            const { x } = getCoords(angle, 0);
            let label = `${angle}°`;
            return (
              <g key={angle}>
                <line
                  x1={x}
                  y1={paddingY}
                  x2={x}
                  y2={height - paddingY}
                  stroke={isLightMode ? "#e5e7eb" : "#1c1c1c"}
                  strokeWidth="1"
                  strokeDasharray="2,4"
                />
                <text
                  x={x}
                  y={height - paddingY + 12}
                  textAnchor="middle"
                  className={`${isLightMode ? "fill-gray-400" : "fill-neutral-500"} font-mono text-[9px]`}
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Y Axis labels */}
          <text
            x={paddingX - 8}
            y={paddingY + 3}
            textAnchor="end"
            className={`${isLightMode ? "fill-gray-400" : "fill-neutral-500"} font-mono text-[9px]`}
          >
            +Max
          </text>
          <text
            x={paddingX - 8}
            y={centerY + 3}
            textAnchor="end"
            className={`${isLightMode ? "fill-gray-400" : "fill-neutral-500"} font-mono text-[9px]`}
          >
            0
          </text>
          {(step === EvolutionStep.SINGLE_LOOP ||
            step === EvolutionStep.INDUCTION_PHASE_1 ||
            step === EvolutionStep.INDUCTION_PHASE_2) && (
            <text
              x={paddingX - 8}
              y={height - paddingY + 3}
              textAnchor="end"
              className={`${isLightMode ? "fill-gray-400" : "fill-neutral-500"} font-mono text-[9px]`}
            >
              -Max
            </text>
          )}

          {/* Render lines */}
          {paths.map((p, idx) => (
            <path
              key={idx}
              d={p.d}
              fill="none"
              stroke={p.color}
              strokeWidth={p.strokeDasharray ? "1.5" : "2.5"}
              strokeDasharray={p.strokeDasharray}
              className="transition-all duration-300"
            />
          ))}

          {/* Dynamic tracking vertical bar */}
          <line
            x1={trackerPos.x}
            y1={paddingY}
            x2={trackerPos.x}
            y2={height - paddingY}
            stroke={isLightMode ? "rgba(180, 83, 9, 0.4)" : "rgba(251, 191, 36, 0.3)"}
            strokeWidth="1.5"
            strokeDasharray="3,1"
          />

          {/* Glowing dot representing current position */}
          <circle
            cx={trackerPos.x}
            cy={trackerPos.y}
            r="5"
            fill={
              step === EvolutionStep.SYNC_PHASE_1 || step === EvolutionStep.SYNC_PHASE_2
                ? "rgb(16, 185, 129)"
                : step === EvolutionStep.SYNC_PHASE_3
                ? "rgb(239, 68, 68)"
                : step === EvolutionStep.SYNC_PHASE_4
                ? "rgb(59, 130, 246)"
                : step === EvolutionStep.INDUCTION_PHASE_1
                ? "rgb(59, 130, 246)"
                : step === EvolutionStep.INDUCTION_PHASE_2
                ? "rgb(245, 158, 11)"
                : step === EvolutionStep.INDUCTION_PHASE_3
                ? "rgb(16, 185, 129)"
                : "rgb(239, 68, 68)"
            }
            className="animate-pulse"
            style={{
              filter: isLightMode
                ? "none"
                : `drop-shadow(0 0 4px ${
                    step === EvolutionStep.SYNC_PHASE_1 || step === EvolutionStep.SYNC_PHASE_2
                      ? "rgba(16, 185, 129, 0.8)"
                      : step === EvolutionStep.SYNC_PHASE_3
                      ? "rgba(239, 68, 68, 0.8)"
                      : step === EvolutionStep.SYNC_PHASE_4
                      ? "rgba(59, 130, 246, 0.8)"
                      : step === EvolutionStep.INDUCTION_PHASE_1
                      ? "rgba(59, 130, 246, 0.8)"
                      : step === EvolutionStep.INDUCTION_PHASE_2
                      ? "rgba(245, 158, 11, 0.8)"
                      : step === EvolutionStep.INDUCTION_PHASE_3
                      ? "rgba(16, 185, 129, 0.8)"
                      : "rgba(239, 68, 68, 0.8)"
                  })`,
            }}
          />
        </svg>
      </div>

      {/* Legend */}
      <div className={`flex flex-wrap gap-x-4 gap-y-1 mt-3 pt-2 justify-center border-t ${isLightMode ? "border-gray-200" : "border-neutral-800/60"}`}>
        {step === EvolutionStep.MULTI_COIL ? (
          <>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-red-500/25 border-t border-dashed border-red-500"></span>
              <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>Coil 1</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-pink-500/25 border-t border-dashed border-pink-500"></span>
              <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>Coil 2</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-purple-500/25 border-t border-dashed border-purple-500"></span>
              <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>Coil 3</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-red-500"></span>
              <span className={`text-[9px] font-mono font-semibold ${isLightMode ? "text-red-600" : "text-red-400"}`}>Net Torque</span>
            </div>
          </>
        ) : step === EvolutionStep.SYNC_PHASE_1 ? (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-emerald-500 rounded-full"></span>
            <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>Synchronous Torque τ(δ)</span>
          </div>
        ) : step === EvolutionStep.SYNC_PHASE_2 ? (
          <>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-emerald-500 rounded-full"></span>
              <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>Synchronous Torque τ(δ)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-red-500 border-t border-dashed border-red-500"></span>
              <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>Load Torque</span>
            </div>
          </>
        ) : step === EvolutionStep.SYNC_PHASE_3 ? (
          <>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-red-500 rounded-full"></span>
              <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>Phase A Current</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-emerald-500 rounded-full"></span>
              <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>Phase B Current</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-purple-500 rounded-full"></span>
              <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>Phase C Current</span>
            </div>
          </>
        ) : step === EvolutionStep.SYNC_PHASE_4 ? (
          <>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-blue-500 rounded-full"></span>
              <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>Excited Torque τ(δ) ∝ I_f</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-red-500 border-t border-dashed border-red-500"></span>
              <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>Load Torque</span>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-0.5 rounded-full"
              style={{
                backgroundColor:
                  step === EvolutionStep.INDUCTION_PHASE_1
                    ? "rgb(59, 130, 246)"
                    : step === EvolutionStep.INDUCTION_PHASE_2
                    ? "rgb(245, 158, 11)"
                    : step === EvolutionStep.INDUCTION_PHASE_3
                    ? "rgb(16, 185, 129)"
                    : "rgb(239, 68, 68)",
              }}
            ></span>
            <span className={`text-[9px] font-mono ${isLightMode ? "text-gray-500" : "text-neutral-400"}`}>
              {step === EvolutionStep.SINGLE_WIRE
                ? "Lorentz Force Vector"
                : step === EvolutionStep.INDUCTION_PHASE_1
                ? "Induced EMF e(θ)"
                : step === EvolutionStep.INDUCTION_PHASE_2
                ? "Induced Current i(θ)"
                : step === EvolutionStep.INDUCTION_PHASE_3
                ? "Induced Drag Torque τ(θ)"
                : "Rotor Net Torque"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
