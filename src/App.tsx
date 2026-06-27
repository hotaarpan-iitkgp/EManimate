/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { EvolutionStep, VectorSettings, MachineBranch } from "./types";
import { MotorVisualizer } from "./components/MotorVisualizer";
import { TorqueGraph } from "./components/TorqueGraph";
import { stepsData } from "./data/stepsData";
import {
  Activity,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  Zap,
  Info,
  Layers,
  Settings,
  Cpu,
  Sun,
  Moon,
} from "lucide-react";

export default function App() {
  // Central State Management
  const [activeBranch, setActiveBranch] = useState<MachineBranch>(MachineBranch.DC_MACHINE);
  const [currentStep, setCurrentStep] = useState<EvolutionStep>(EvolutionStep.SINGLE_WIRE);
  const [theta, setTheta] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [fieldB, setFieldB] = useState<number>(1.2); // Default B-field in Tesla
  const [currentI, setCurrentI] = useState<number>(3.0); // Default current in Amperes
  const [animationSpeed, setAnimationSpeed] = useState<number>(1.0);
  const [stalled, setStalled] = useState<boolean>(false);
  const [isDescExpanded, setIsDescExpanded] = useState<boolean>(true);
  const [isLightMode, setIsLightMode] = useState<boolean>(false);

  // Synchronous State Management
  const [syncDelta, setSyncDelta] = useState<number>(30);
  const [syncLoad, setSyncLoad] = useState<number>(1.0);
  const [excitationIf, setExcitationIf] = useState<number>(2.0);
  const [rotorState, setRotorState] = useState<"starting" | "synchronous">("starting");

  const [vectors, setVectors] = useState<VectorSettings>({
    showBField: true,
    showCurrent: true,
    showForce: true,
    showLenzLoops: true,
    showSyncFieldLines: true,
    showResultantRmf: true,
  });

  const stepInfo = stepsData[currentStep];

  const isInductionStep =
    currentStep === EvolutionStep.INDUCTION_PHASE_1 ||
    currentStep === EvolutionStep.INDUCTION_PHASE_2 ||
    currentStep === EvolutionStep.INDUCTION_PHASE_3 ||
    currentStep === EvolutionStep.INDUCTION_PHASE_4;

  const isSynchronousStep =
    currentStep === EvolutionStep.SYNC_PHASE_1 ||
    currentStep === EvolutionStep.SYNC_PHASE_2 ||
    currentStep === EvolutionStep.SYNC_PHASE_3 ||
    currentStep === EvolutionStep.SYNC_PHASE_4;

  // Helper to change step
  const handleStepChange = (step: EvolutionStep) => {
    setCurrentStep(step);
    setStalled(false);
    setTheta(0);
  };

  // Reset Stage to original values
  const handleResetStage = () => {
    setTheta(0);
    setFieldB(1.2);
    setCurrentI(3.0);
    setAnimationSpeed(1.0);
    setStalled(false);
    setIsPlaying(true);
    setSyncDelta(30);
    setSyncLoad(1.0);
    setExcitationIf(2.0);
    setRotorState("starting");
    setVectors({
      showBField: true,
      showCurrent: true,
      showForce: true,
      showLenzLoops: true,
      showSyncFieldLines: true,
      showResultantRmf: true,
    });
  };

  // Push rotor out of stall
  const handleManualPush = () => {
    setStalled(false);
    const currentAngle = theta % 360;
    if (Math.abs(currentAngle - 90) < 10) {
      setTheta(96);
    } else if (Math.abs(currentAngle - 270) < 10) {
      setTheta(276);
    } else {
      setTheta((theta + 15) % 360);
    }
    setIsPlaying(true);
  };

  // Toggle visual overlay vectors
  const toggleVector = (key: keyof VectorSettings) => {
    setVectors((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Dynamic values calculation for dashboard metrics
  const getInstantaneousForce = () => {
    if (isSynchronousStep) {
      return getInstantaneousTorque() / 1.5;
    }
    // F_z proportional to I * B
    return currentI * fieldB * 1.85;
  };

  const getInstantaneousTorque = () => {
    const b = fieldB;
    const i = currentI;
    const rad = (theta * Math.PI) / 180;
    
    if (currentStep === EvolutionStep.SINGLE_WIRE) {
      return 0; // Wire doesn't rotate, so net torque is zero
    } else if (currentStep === EvolutionStep.SINGLE_LOOP) {
      return i * b * Math.cos(rad) * 1.5;
    } else if (currentStep === EvolutionStep.INDUCTION_PHASE_1) {
      return 0; // Open circuit terminals, zero torque
    } else if (currentStep === EvolutionStep.INDUCTION_PHASE_2) {
      return 0; // Coil is static and clamped, current flows but no rotational release
    } else if (currentStep === EvolutionStep.INDUCTION_PHASE_3) {
      // Unidirectional induced drag torque: τ = τ_max * cos²(θ)
      return Math.pow(Math.cos(rad), 2) * Math.abs(i * b) * 1.5;
    } else if (currentStep === EvolutionStep.INDUCTION_PHASE_4) {
      // Net torque for three offset coils: sum of cos² on each coil
      const r1 = rad;
      const r2 = rad + Math.PI / 3;
      const r3 = rad + (Math.PI * 2) / 3;
      const t1 = Math.pow(Math.cos(r1), 2) * Math.abs(i * b) * 1.5;
      const t2 = Math.pow(Math.cos(r2), 2) * Math.abs(i * b) * 1.5;
      const t3 = Math.pow(Math.cos(r3), 2) * Math.abs(i * b) * 1.5;
      return t1 + t2 + t3;
    } else if (currentStep === EvolutionStep.SPLIT_RING) {
      return Math.abs(i * b * Math.cos(rad)) * 1.5;
    } else if (currentStep === EvolutionStep.MULTI_COIL) {
      // Step 4: Three coils composite torque
      const r1 = rad;
      const r2 = rad + Math.PI / 3;
      const r3 = rad + (Math.PI * 2) / 3;
      const t1 = Math.abs(i * b * Math.cos(r1));
      const t2 = Math.abs(i * b * Math.cos(r2));
      const t3 = Math.abs(i * b * Math.cos(r3));
      return Math.max(t1, t2, t3) * 1.5;
    } else if (currentStep === EvolutionStep.SYNC_PHASE_1) {
      return 2.4 * fieldB * Math.sin((syncDelta * Math.PI) / 180);
    } else if (currentStep === EvolutionStep.SYNC_PHASE_2) {
      const tMax = 2.4 * fieldB;
      return syncLoad > tMax ? 0.0 : syncLoad;
    } else if (currentStep === EvolutionStep.SYNC_PHASE_3) {
      return 2.0 * fieldB;
    } else if (currentStep === EvolutionStep.SYNC_PHASE_4) {
      const tMax = 0.5 * fieldB * excitationIf * 2.0;
      return syncLoad > tMax ? 0.0 : syncLoad;
    }
    return 0;
  };

  const getStepMetadata = (step: EvolutionStep) => {
    switch (step) {
      case EvolutionStep.SINGLE_WIRE:
        return { label: "Step 01", name: "Single Wire" };
      case EvolutionStep.SINGLE_LOOP:
        return { label: "Step 02", name: "Single Loop" };
      case EvolutionStep.SPLIT_RING:
        return { label: "Step 03", name: "Commutator" };
      case EvolutionStep.MULTI_COIL:
        return { label: "Step 04", name: "Multi-Coil" };
      case EvolutionStep.INDUCTION_PHASE_1:
        return { label: "Phase 1", name: "Faraday EMF" };
      case EvolutionStep.INDUCTION_PHASE_2:
        return { label: "Phase 2", name: "Lenz Current" };
      case EvolutionStep.INDUCTION_PHASE_3:
        return { label: "Phase 3", name: "Lorentz Drag" };
      case EvolutionStep.INDUCTION_PHASE_4:
        return { label: "Phase 4", name: "Squirrel Cage" };
      case EvolutionStep.SYNC_PHASE_1:
        return { label: "Step 01", name: "Torque Angle" };
      case EvolutionStep.SYNC_PHASE_2:
        return { label: "Step 02", name: "Locking Analogy" };
      case EvolutionStep.SYNC_PHASE_3:
        return { label: "Step 03", name: "3-Phase RMF" };
      case EvolutionStep.SYNC_PHASE_4:
        return { label: "Step 04", name: "Excitation" };
    }
  };

  const forceVal = getInstantaneousForce();
  const torqueVal = getInstantaneousTorque();

  return (
    <div className={`h-screen w-screen flex flex-col font-sans overflow-hidden select-none transition-colors duration-300 ${isLightMode ? "bg-gray-100 text-gray-800" : "bg-[#0A0A0A] text-[#E0E0E0]"}`}>
      
      {/* 1. TOP NAVIGATION / PROGRESS TRACKER */}
      <nav className={`h-16 border-b flex items-center px-6 justify-between shrink-0 z-20 transition-all duration-300 ${isLightMode ? "bg-white border-gray-200 text-gray-800 shadow-sm" : "bg-[#111111] border-white/10 text-white"}`}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-red-600 rounded flex items-center justify-center font-bold text-white shadow-lg shadow-red-900/20">
            M
          </div>
          <h1 className={`text-sm font-semibold tracking-wider ${isLightMode ? "text-gray-800" : "text-white"}`}>
            MOTOR EVOLUTION <span className={`font-light ${isLightMode ? "text-gray-400" : "text-white/30"}`}>v2.4</span>
          </h1>
        </div>

        {/* Branch Selection & Steps Segment Tabs */}
        <div className="flex items-center gap-6">
          {/* Pathway Branch Switcher */}
          <div className={`flex p-1 rounded-lg border text-[11px] font-mono transition-all duration-300 ${isLightMode ? "bg-gray-100 border-gray-300" : "bg-neutral-900/60 border-white/5"}`}>
            <button
              onClick={() => {
                setActiveBranch(MachineBranch.DC_MACHINE);
                if (isInductionStep || isSynchronousStep) {
                  setCurrentStep(EvolutionStep.SINGLE_WIRE);
                }
              }}
              className={`px-3 py-1 rounded font-semibold tracking-wider transition-all uppercase cursor-pointer ${
                activeBranch === MachineBranch.DC_MACHINE
                  ? isLightMode
                    ? "bg-amber-500 text-white shadow"
                    : "bg-amber-500 text-black shadow-md"
                  : isLightMode
                    ? "text-gray-500 hover:text-gray-900"
                    : "text-white/60 hover:text-white"
              }`}
            >
              DC Motor
            </button>
            <button
              onClick={() => {
                setActiveBranch(MachineBranch.AC_INDUCTION);
                if (!isInductionStep) {
                  setCurrentStep(EvolutionStep.INDUCTION_PHASE_1);
                }
              }}
              className={`px-3 py-1 rounded font-semibold tracking-wider transition-all uppercase cursor-pointer ${
                activeBranch === MachineBranch.AC_INDUCTION
                  ? isLightMode
                    ? "bg-amber-500 text-white shadow"
                    : "bg-amber-500 text-black shadow-md"
                  : isLightMode
                    ? "text-gray-500 hover:text-gray-900"
                    : "text-white/60 hover:text-white"
              }`}
            >
              AC Induction
            </button>
            <button
              onClick={() => {
                setActiveBranch(MachineBranch.SYNCHRONOUS);
                if (!isSynchronousStep) {
                  setCurrentStep(EvolutionStep.SYNC_PHASE_1);
                }
              }}
              className={`px-3 py-1 rounded font-semibold tracking-wider transition-all uppercase cursor-pointer ${
                activeBranch === MachineBranch.SYNCHRONOUS
                  ? isLightMode
                    ? "bg-amber-500 text-white shadow"
                    : "bg-amber-500 text-black shadow-md"
                  : isLightMode
                    ? "text-gray-500 hover:text-gray-900"
                    : "text-white/60 hover:text-white"
              }`}
            >
              Synchronous
            </button>
          </div>

          {/* Step Indicator segment tabs */}
          <div className="flex items-center gap-1">
            {(activeBranch === MachineBranch.DC_MACHINE
              ? [EvolutionStep.SINGLE_WIRE, EvolutionStep.SINGLE_LOOP, EvolutionStep.SPLIT_RING, EvolutionStep.MULTI_COIL]
              : activeBranch === MachineBranch.AC_INDUCTION
              ? [EvolutionStep.SINGLE_WIRE, EvolutionStep.SINGLE_LOOP, EvolutionStep.INDUCTION_PHASE_1, EvolutionStep.INDUCTION_PHASE_2, EvolutionStep.INDUCTION_PHASE_3, EvolutionStep.INDUCTION_PHASE_4]
              : [EvolutionStep.SYNC_PHASE_1, EvolutionStep.SYNC_PHASE_2, EvolutionStep.SYNC_PHASE_3, EvolutionStep.SYNC_PHASE_4]
            ).map((stepVal) => {
              const isActive = currentStep === stepVal;
              const { label, name } = getStepMetadata(stepVal);
              return (
                <button
                  key={stepVal}
                  onClick={() => handleStepChange(stepVal)}
                  className={`flex flex-col items-center px-3 py-1.5 transition-all cursor-pointer ${
                    isActive
                      ? "border-b-2 border-amber-500 opacity-100"
                      : "opacity-40 hover:opacity-100"
                  }`}
                  id={`step-indicator-tab-${stepVal}`}
                >
                  <span className={`text-[9px] uppercase tracking-widest font-bold mb-0.5 ${isActive ? "text-amber-500" : isLightMode ? "text-gray-400" : "text-white/40"}`}>
                    {label}
                  </span>
                  <span className={`text-[12px] font-medium ${isLightMode ? (isActive ? "text-gray-900" : "text-gray-500") : "text-white"}`}>{name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls shortcuts in Nav bar */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsLightMode(!isLightMode)}
            className={`p-2 rounded-full border transition-all cursor-pointer flex items-center justify-center ${
              isLightMode
                ? "bg-gray-100 border-gray-300 text-gray-600 hover:bg-gray-200"
                : "bg-white/5 border-white/10 text-white hover:bg-white/10"
            }`}
            title={isLightMode ? "Switch to Dark Mode" : "Switch to Light Mode"}
            id="theme-toggle-btn"
          >
            {isLightMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            onClick={handleResetStage}
            className={`px-4 py-1.5 rounded-full text-[11px] font-mono transition-all uppercase tracking-wider ${
              isLightMode
                ? "bg-gray-100 border border-gray-300 hover:bg-gray-200 text-gray-700"
                : "bg-white/5 border border-white/10 hover:bg-white/10 text-white"
            }`}
            title="Reset simulation parameters"
          >
            Reset Stage
          </button>
          <button
            onClick={() => {
              if (stalled) setStalled(false);
              setIsPlaying(!isPlaying);
            }}
            className={`px-4 py-1.5 border rounded-full text-[11px] font-bold uppercase tracking-wider transition-all ${
              isPlaying
                ? isLightMode
                  ? "bg-amber-100 border-amber-300 text-amber-700 hover:bg-amber-200"
                  : "bg-amber-600/20 border-amber-500/50 text-amber-400 hover:bg-amber-600/30"
                : isLightMode
                  ? "bg-red-100 border-red-300 text-red-700 hover:bg-red-200"
                  : "bg-red-600/25 border-red-500/50 text-red-400 hover:bg-red-600/40"
            }`}
          >
            {isPlaying ? "Pause Simulation" : "Play Simulation"}
          </button>
        </div>
      </nav>

      <div className="flex-1 flex overflow-hidden w-full relative">
        
        {/* 2. SIDEBAR CONTROLS (Left side) */}
        <aside className={`w-[300px] lg:w-[320px] border-r p-5 flex flex-col gap-6 overflow-y-auto shrink-0 transition-all duration-300 ${isLightMode ? "bg-gray-50 border-gray-200 text-gray-800" : "bg-[#0D0D0D] border-white/10 text-[#E0E0E0]"}`}>
          
          {/* Sliders container */}
          <div>
            <h3 className={`text-[10px] uppercase tracking-widest font-bold mb-4 flex items-center gap-1.5 ${isLightMode ? "text-gray-400" : "text-white/40"}`}>
              <Settings className={`w-3.5 h-3.5 ${isLightMode ? "text-gray-400" : "text-white/40"}`} /> System Parameters
            </h3>
            
            <div className="space-y-5">
              {/* B-Field Strength Slider */}
              <div>
                <div className="flex justify-between text-xs mb-1.5 font-mono">
                  <span className="text-emerald-500 font-semibold">Magnetic Field (B)</span>
                  <span className={isLightMode ? "text-gray-700 font-bold" : "text-white/80"}>{fieldB.toFixed(2)} T</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="2.0"
                  step="0.1"
                  value={fieldB}
                  onChange={(e) => setFieldB(parseFloat(e.target.value))}
                  className={`w-full accent-emerald-500 h-1 rounded-full appearance-none cursor-pointer transition-colors ${isLightMode ? "bg-gray-200 hover:bg-gray-300" : "bg-white/10 hover:bg-white/20"}`}
                />
              </div>

              {/* Current Magnitude Slider */}
              <div>
                <div className="flex justify-between text-xs mb-1.5 font-mono">
                  <span className={`font-semibold ${isInductionStep || isSynchronousStep ? "text-amber-500/50" : "text-amber-500"}`}>Current (I)</span>
                  <span className={isLightMode ? "text-gray-700 font-bold" : "text-white/80"}>
                    {isInductionStep ? (
                      currentStep === EvolutionStep.INDUCTION_PHASE_1 ? "0.00 A (Open)" : "Auto (Induced)"
                    ) : isSynchronousStep ? (
                      currentStep === EvolutionStep.SYNC_PHASE_3 ? "3-Phase balanced" : "N/A (Rotor-Driven)"
                    ) : (
                      `${currentI.toFixed(2)} A`
                    )}
                  </span>
                </div>
                <input
                  type="range"
                  min="-5.0"
                  max="5.0"
                  step="0.5"
                  value={currentI}
                  onChange={(e) => setCurrentI(parseFloat(e.target.value))}
                  disabled={isInductionStep || isSynchronousStep}
                  className={`w-full accent-amber-500 h-1 rounded-full appearance-none transition-colors ${
                    isInductionStep || isSynchronousStep ? "opacity-30 cursor-not-allowed" : "cursor-pointer"
                  } ${isLightMode ? "bg-gray-200 hover:bg-gray-300" : "bg-white/10 hover:bg-white/20"}`}
                />
              </div>

              {/* Synchronous Specific: Torque Angle (δ) Slider */}
              {currentStep === EvolutionStep.SYNC_PHASE_1 && (
                <div className="animate-fadeIn">
                  <div className="flex justify-between text-xs mb-1.5 font-mono">
                    <span className="text-amber-500 font-semibold">Torque Angle (δ)</span>
                    <span className={isLightMode ? "text-gray-700 font-bold" : "text-white/80"}>{syncDelta}°</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="180"
                    step="5"
                    value={syncDelta}
                    onChange={(e) => setSyncDelta(parseInt(e.target.value))}
                    className={`w-full accent-amber-500 h-1 rounded-full appearance-none cursor-pointer transition-colors ${isLightMode ? "bg-gray-200 hover:bg-gray-300" : "bg-white/10 hover:bg-white/20"}`}
                  />
                </div>
              )}

              {/* Synchronous Specific: Load Torque Slider */}
              {(currentStep === EvolutionStep.SYNC_PHASE_2 || currentStep === EvolutionStep.SYNC_PHASE_4) && (
                <div className="animate-fadeIn">
                  <div className="flex justify-between text-xs mb-1.5 font-mono">
                    <span className="text-red-400 font-semibold">Load Torque (T_load)</span>
                    <span className={isLightMode ? "text-gray-700 font-bold" : "text-white/80"}>{syncLoad.toFixed(2)} N·m</span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="3.0"
                    step="0.1"
                    value={syncLoad}
                    onChange={(e) => setSyncLoad(parseFloat(e.target.value))}
                    className={`w-full accent-red-500 h-1 rounded-full appearance-none cursor-pointer transition-colors ${isLightMode ? "bg-gray-200 hover:bg-gray-300" : "bg-white/10 hover:bg-white/20"}`}
                  />
                </div>
              )}

              {/* Synchronous Specific: Field Excitation Slider */}
              {currentStep === EvolutionStep.SYNC_PHASE_4 && (
                <div className="animate-fadeIn">
                  <div className="flex justify-between text-xs mb-1.5 font-mono">
                    <span className="text-blue-400 font-semibold">Rotor Excitation (I_f)</span>
                    <span className={isLightMode ? "text-gray-700 font-bold" : "text-white/80"}>{excitationIf.toFixed(2)} A</span>
                  </div>
                  <input
                    type="range"
                    min="0.0"
                    max="4.0"
                    step="0.1"
                    value={excitationIf}
                    onChange={(e) => setExcitationIf(parseFloat(e.target.value))}
                    className={`w-full accent-blue-500 h-1 rounded-full appearance-none cursor-pointer transition-colors ${isLightMode ? "bg-gray-200 hover:bg-gray-300" : "bg-white/10 hover:bg-white/20"}`}
                  />
                </div>
              )}

              {/* Animation Speed Slider */}
              <div>
                <div className="flex justify-between text-xs mb-1.5 font-mono">
                  <span className={isLightMode ? "text-gray-500" : "text-white/60"}>Animation Speed</span>
                  <span className={isLightMode ? "text-gray-700 font-bold" : "text-white/80"}>{animationSpeed.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="3.0"
                  step="0.1"
                  value={animationSpeed}
                  onChange={(e) => setAnimationSpeed(parseFloat(e.target.value))}
                  className={`w-full h-1 rounded-full appearance-none cursor-pointer transition-colors ${isLightMode ? "accent-gray-600 bg-gray-200 hover:bg-gray-300" : "accent-white/40 bg-white/10 hover:bg-white/20"}`}
                />
              </div>
            </div>
          </div>

          {/* Overlays Switch Group */}
          <div>
            <h3 className={`text-[10px] uppercase tracking-widest font-bold mb-4 flex items-center gap-1.5 ${isLightMode ? "text-gray-400" : "text-white/40"}`}>
              <Layers className={`w-3.5 h-3.5 ${isLightMode ? "text-gray-400" : "text-white/40"}`} /> Visual Overlays
            </h3>
            
            <div className="space-y-2.5">
              {/* Show B Field Lines */}
              <button
                onClick={() => toggleVector("showBField")}
                className="w-full flex items-center justify-between cursor-pointer group text-left"
              >
                <span className={`text-xs transition-colors ${isLightMode ? "text-gray-600 group-hover:text-gray-900" : "text-white/70 group-hover:text-white"}`}>Show B-Field Lines</span>
                <div className={`w-8 h-4 rounded-full flex items-center px-1 transition-all duration-300 ${
                  vectors.showBField ? "bg-emerald-500/20 border border-emerald-500/40" : isLightMode ? "bg-gray-200 border border-gray-300" : "bg-white/5 border border-white/10"
                }`}>
                  <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
                    vectors.showBField ? "bg-emerald-400 ml-auto shadow-[0_0_8px_rgba(74,222,128,0.6)]" : isLightMode ? "bg-gray-400 mr-auto" : "bg-neutral-500 mr-auto"
                  }`}></div>
                </div>
              </button>

              {/* Show Current Flow */}
              <button
                onClick={() => toggleVector("showCurrent")}
                className="w-full flex items-center justify-between cursor-pointer group text-left"
              >
                <span className={`text-xs transition-colors ${isLightMode ? "text-gray-600 group-hover:text-gray-900" : "text-white/70 group-hover:text-white"}`}>Current Vectors (I)</span>
                <div className={`w-8 h-4 rounded-full flex items-center px-1 transition-all duration-300 ${
                  vectors.showCurrent ? "bg-amber-500/20 border border-amber-500/40" : isLightMode ? "bg-gray-200 border border-gray-300" : "bg-white/5 border border-white/10"
                }`}>
                  <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
                    vectors.showCurrent ? "bg-amber-400 ml-auto shadow-[0_0_8px_rgba(251,191,36,0.6)]" : isLightMode ? "bg-gray-400 mr-auto" : "bg-neutral-500 mr-auto"
                  }`}></div>
                </div>
              </button>

              {/* Show Forces */}
              <button
                onClick={() => toggleVector("showForce")}
                className="w-full flex items-center justify-between cursor-pointer group text-left"
              >
                <span className={`text-xs transition-colors ${isLightMode ? "text-gray-600 group-hover:text-gray-900" : "text-white/70 group-hover:text-white"}`}>Force Vectors (F)</span>
                <div className={`w-8 h-4 rounded-full flex items-center px-1 transition-all duration-300 ${
                  vectors.showForce ? "bg-red-500/20 border border-red-500/40" : isLightMode ? "bg-gray-200 border border-gray-300" : "bg-white/5 border border-white/10"
                }`}>
                  <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
                    vectors.showForce ? "bg-red-400 ml-auto shadow-[0_0_8px_rgba(248,113,113,0.6)]" : isLightMode ? "bg-gray-400 mr-auto" : "bg-neutral-500 mr-auto"
                  }`}></div>
                </div>
              </button>

              {/* Show Lenz Loops (Induction mode only) */}
              {isInductionStep && (
                <button
                  onClick={() => toggleVector("showLenzLoops")}
                  className="w-full flex items-center justify-between cursor-pointer group text-left animate-fadeIn"
                >
                  <span className={`text-xs transition-colors ${isLightMode ? "text-gray-600 group-hover:text-gray-900" : "text-white/70 group-hover:text-white"}`}>Lenz Flux Loops</span>
                  <div className={`w-8 h-4 rounded-full flex items-center px-1 transition-all duration-300 ${
                    vectors.showLenzLoops ? "bg-emerald-500/20 border border-emerald-500/40" : isLightMode ? "bg-gray-200 border border-gray-300" : "bg-white/5 border border-white/10"
                  }`}>
                    <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
                      vectors.showLenzLoops ? "bg-emerald-400 ml-auto shadow-[0_0_8px_rgba(74,222,128,0.6)]" : isLightMode ? "bg-gray-400 mr-auto" : "bg-neutral-500 mr-auto"
                    }`}></div>
                  </div>
                </button>
              )}

              {/* Show Locking Field Lines (Synchronous mode only) */}
              {isSynchronousStep && (
                <>
                  <button
                    onClick={() => toggleVector("showSyncFieldLines")}
                    className="w-full flex items-center justify-between cursor-pointer group text-left animate-fadeIn"
                  >
                    <span className={`text-xs transition-colors ${isLightMode ? "text-gray-600 group-hover:text-gray-900" : "text-white/70 group-hover:text-white"}`}>Locking Field Lines</span>
                    <div className={`w-8 h-4 rounded-full flex items-center px-1 transition-all duration-300 ${
                      vectors.showSyncFieldLines ? "bg-amber-500/20 border border-amber-500/40" : isLightMode ? "bg-gray-200 border border-gray-300" : "bg-white/5 border border-white/10"
                    }`}>
                      <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
                        vectors.showSyncFieldLines ? "bg-amber-400 ml-auto shadow-[0_0_8px_rgba(245,158,11,0.6)]" : isLightMode ? "bg-gray-400 mr-auto" : "bg-neutral-500 mr-auto"
                      }`}></div>
                    </div>
                  </button>

                  <button
                    onClick={() => toggleVector("showResultantRmf")}
                    className="w-full flex items-center justify-between cursor-pointer group text-left animate-fadeIn mt-2"
                  >
                    <span className={`text-xs transition-colors ${isLightMode ? "text-gray-600 group-hover:text-gray-900" : "text-white/70 group-hover:text-white"}`}>Resultant RMF Vector</span>
                    <div className={`w-8 h-4 rounded-full flex items-center px-1 transition-all duration-300 ${
                      vectors.showResultantRmf ? "bg-sky-500/20 border border-sky-500/40" : isLightMode ? "bg-gray-200 border border-gray-300" : "bg-white/5 border border-white/10"
                    }`}>
                      <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
                        vectors.showResultantRmf ? "bg-sky-400 ml-auto shadow-[0_0_8px_rgba(56,189,248,0.6)]" : isLightMode ? "bg-gray-400 mr-auto" : "bg-neutral-500 mr-auto"
                      }`}></div>
                    </div>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Real-time metrics readouts */}
          <div className={`mt-auto pt-4 border-t ${isLightMode ? "border-gray-200" : "border-white/5"}`}>
            <div className={`p-4 rounded-lg font-mono text-[11px] leading-relaxed transition-all duration-300 ${isLightMode ? "bg-white border border-gray-200 shadow-sm text-gray-700" : "bg-black/40 border border-white/5"}`}>
              <div className={`mb-2.5 pb-1 uppercase tracking-wider font-bold border-b ${isLightMode ? "text-gray-400 border-gray-100" : "text-white/40 border-white/5"}`}>
                Live Metrics
              </div>
              <div className="flex justify-between mb-1.5">
                <span>FORCE (F)</span>
                <span className="text-red-500 font-bold">{forceVal.toFixed(2)} N</span>
              </div>
              <div className="flex justify-between mb-1.5">
                <span>THETA (θ)</span>
                <span className={isLightMode ? "text-gray-800 font-semibold" : "text-white/80"}>{theta.toFixed(1)}°</span>
              </div>
              <div className="flex justify-between">
                <span>TORQUE (τ)</span>
                <span className="text-amber-600 font-bold">{torqueVal.toFixed(2)} Nm</span>
              </div>
            </div>
          </div>
        </aside>

        {/* 3. MAIN WORKSPACE ZONE */}
        <main className="flex-1 flex flex-col h-full relative overflow-hidden">
          
          {/* Main 3D Canvas / Stage (Radial gradient canvas matching dark/light background) */}
          <div className={`flex-1 overflow-hidden relative transition-all duration-300 ${isLightMode ? "bg-[radial-gradient(circle_at_50%_50%,_#ffffff_0%,_#f3f4f6_100%)]" : "bg-[radial-gradient(circle_at_50%_50%,_#1a1a1a_0%,_#050505_100%)]"}`}>
            <MotorVisualizer
              currentStep={currentStep}
              theta={theta}
              setTheta={setTheta}
              fieldB={fieldB}
              currentI={currentI}
              vectors={vectors}
              isPlaying={isPlaying}
              setIsPlaying={setIsPlaying}
              animationSpeed={animationSpeed}
              stalled={stalled}
              setStalled={setStalled}
              isLightMode={isLightMode}
              syncDelta={syncDelta}
              syncLoad={syncLoad}
              excitationIf={excitationIf}
              rotorState={rotorState}
            />

            {/* Float Overlay: Step Description Panel */}
            <div className="absolute top-6 right-6 max-w-sm pointer-events-none z-10">
              <div className={`backdrop-blur-md p-4 rounded-xl shadow-2xl pointer-events-auto transition-all duration-300 border ${isLightMode ? "bg-white/95 border-gray-200 text-gray-800" : "bg-black/80 border-white/10 text-white"}`}>
                <div className="flex items-center justify-between gap-4">
                  <span className={`text-[10px] font-bold uppercase tracking-wider block ${isLightMode ? "text-amber-600" : "text-amber-500"}`}>
                    {getStepMetadata(currentStep).label}: {getStepMetadata(currentStep).name}
                  </span>
                  <button
                    onClick={() => setIsDescExpanded(!isDescExpanded)}
                    className={`px-2 py-0.5 rounded transition-colors pointer-events-auto text-[10px] font-mono border ${isLightMode ? "hover:bg-gray-100 text-gray-600 border-gray-300 hover:text-gray-900" : "hover:bg-white/10 text-white/60 hover:text-white border-white/20"}`}
                    title={isDescExpanded ? "Collapse description" : "Expand description"}
                  >
                    {isDescExpanded ? "Hide" : "Show Info"}
                  </button>
                </div>
                
                {isDescExpanded && (
                  <div className="mt-2 animate-fadeIn">
                    <h2 className={`text-sm font-bold tracking-tight mb-1.5 uppercase ${isLightMode ? "text-gray-900" : "text-white"}`}>
                      {stepInfo.title.includes(": ") ? stepInfo.title.split(": ")[1] : stepInfo.title}
                    </h2>
                    <p className={`text-[11px] leading-relaxed font-sans ${isLightMode ? "text-gray-600" : "text-white/80"}`}>
                      {stepInfo.description}
                    </p>

                    <div className={`mt-3 pt-3 flex gap-4 border-t ${isLightMode ? "border-gray-100" : "border-white/5"}`}>
                      <div className="text-[10px] font-mono">
                        <span className={`block uppercase text-[8px] mb-0.5 ${isLightMode ? "text-gray-400" : "text-white/40"}`}>Current Status</span>
                        {stalled ? (
                          <span className="text-amber-500 font-bold">● STALLED</span>
                        ) : isPlaying ? (
                          <span className="text-green-500 font-bold">● ACTIVE</span>
                        ) : (
                          <span className="text-neutral-400">● PAUSED</span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono">
                        <span className={`block uppercase text-[8px] mb-0.5 ${isLightMode ? "text-gray-400" : "text-white/40"}`}>Coil Form</span>
                        <span className={isLightMode ? "text-gray-700 font-semibold" : "text-white/80"}>
                          {currentStep === EvolutionStep.SINGLE_WIRE
                            ? "Single Wire"
                            : currentStep === EvolutionStep.MULTI_COIL
                            ? "3-Coil Armature"
                            : "Single Rect. Loop"}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Stall alert overlays floating over stage */}
            {stalled && currentStep === EvolutionStep.SINGLE_LOOP && (
              <div className={`absolute bottom-6 left-6 max-w-sm backdrop-blur-md p-4 rounded-xl shadow-2xl z-20 border ${isLightMode ? "bg-white/95 border-amber-300 shadow-amber-200/50" : "bg-amber-950/90 border-amber-500/40 text-neutral-200"}`}>
                <div className={`flex items-center gap-2 font-bold text-xs mb-1.5 ${isLightMode ? "text-amber-600" : "text-amber-400"}`}>
                  <AlertTriangle className="w-4 h-4" />
                  <span>Stall Node Encountered (τ = 0)</span>
                </div>
                <p className={`text-xs leading-relaxed mb-3 font-sans ${isLightMode ? "text-gray-600" : "text-neutral-200"}`}>
                  The forces are pulling directly outward along the rotor plane. The lever arm length is zero, dropping the rotational torque to zero.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleManualPush}
                    className="flex-1 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold py-1.5 px-3 rounded-lg text-xs uppercase tracking-wider transition-all shadow-md shadow-amber-500/10 cursor-pointer"
                    id="manual-push-btn"
                  >
                    Apply Mechanical Push
                  </button>
                  <button
                    onClick={() => handleStepChange(EvolutionStep.SPLIT_RING)}
                    className={`flex-1 font-semibold py-1.5 px-3 rounded-lg text-xs transition-all cursor-pointer ${isLightMode ? "bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-300" : "bg-neutral-800 hover:bg-neutral-700 text-white"}`}
                  >
                    Install Commutator
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 4. BOTTOM DATA / GRAPH PANEL */}
          <div className={`h-[245px] lg:h-[275px] border-t p-5 flex gap-6 shrink-0 select-none transition-colors duration-300 ${isLightMode ? "bg-white border-gray-200" : "bg-[#0F0F0F] border-t border-white/10"}`}>
            
            {/* Left Graph Panel */}
            <div className="flex-1 flex flex-col min-w-0 h-full">
              <TorqueGraph
                step={currentStep}
                theta={theta}
                currentI={currentI}
                fieldB={fieldB}
                isLightMode={isLightMode}
                syncDelta={syncDelta}
                syncLoad={syncLoad}
                excitationIf={excitationIf}
                rotorState={rotorState}
              />
            </div>

            {/* Right Engineering Context Sidebar Card */}
            <div className={`w-[320px] lg:w-[380px] flex flex-col shrink-0 pl-6 border-l ${isLightMode ? "border-gray-200" : "border-white/5"}`}>
              <h3 className={`text-[10px] uppercase tracking-widest font-bold mb-2 ${isLightMode ? "text-gray-400" : "text-white/40"}`}>
                Engineering Context
              </h3>
              <div className={`flex-1 p-3 rounded text-xs leading-relaxed overflow-y-auto font-sans transition-colors duration-300 ${isLightMode ? "bg-amber-50/60 border border-amber-200 text-gray-700" : "bg-amber-500/5 border border-amber-500/10 text-neutral-300"}`}>
                <div className="mb-2">
                  <strong className="text-red-500 uppercase tracking-wide text-[10px] font-mono block mb-0.5">
                    Limitation:
                  </strong>
                  <span className={isLightMode ? "text-gray-600" : "text-white/80"}>{stepInfo.limitations}</span>
                </div>
                <div>
                  <strong className="text-emerald-500 uppercase tracking-wide text-[10px] font-mono block mb-0.5">
                    Engineering Fix:
                  </strong>
                  <span className={isLightMode ? "text-gray-600" : "text-white/80"}>{stepInfo.engineeringFix}</span>
                </div>
              </div>
            </div>

          </div>

        </main>

      </div>
    </div>
  );
}
