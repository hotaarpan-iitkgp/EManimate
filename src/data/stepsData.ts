/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { EvolutionStep, StepDescription } from "../types";

export const stepsData: Record<EvolutionStep, StepDescription> = {
  [EvolutionStep.SINGLE_WIRE]: {
    id: EvolutionStep.SINGLE_WIRE,
    title: "Step 1: The Single Wire",
    subtitle: "Lorentz Force on a Conductor",
    physicsLaws: [
      "Lorentz Force Law: F = I * (L × B)",
      "Right-Hand Rule for Force"
    ],
    description: "A straight conductor is placed in a horizontal magnetic field running from North (Red) to South (Blue). When an electric current flows through the wire, moving charges (electrons) experience a magnetic deflection force perpendicular to both the current direction and the magnetic field lines.",
    limitations: "While this generates a linear mechanical force, it only displaces the wire slightly. It cannot produce continuous rotary motion because the force is unidirectional and does not create a rotational couple.",
    engineeringFix: "Bend the wire into a closed rectangular loop and mount it on an axial shaft. This allows forces on opposite sides of the loop to act in opposite directions, creating a rotational moment (torque).",
    formula: "F = I * L * B * sin(α)",
    latexFormula: "\\mathbf{F} = I (\\mathbf{L} \\times \\mathbf{B})"
  },
  [EvolutionStep.SINGLE_LOOP]: {
    id: EvolutionStep.SINGLE_LOOP,
    title: "Step 2: The Single Loop",
    subtitle: "Generating Torque & The Stall Problem",
    physicsLaws: [
      "Magnetic Torque: τ = r × F",
      "Torque Equation: τ = I * A * B * sin(θ)"
    ],
    description: "By loop-mounting the wire on a central shaft, current goes 'forward' on one side and 'backward' on the other. This creates a balanced force pair (couple) pulling one side up and the other side down, generating rotational torque.",
    limitations: "As the loop rotates to the vertical position (90°), the forces pull directly outward and inward along the rotor plane. The lever arm length drops to zero, reducing the net torque to absolute zero (τ = 0). The rotor stalls because there is no mechanism to flip the current's direction, making it stick at the dead-point.",
    engineeringFix: "Choose your path! From here, you can diverge: either integrate a mechanical commutator to build a DC Motor, or rotate the magnetic field around a short-circuited coil to build an AC Induction Motor.",
    formula: "τ = I * A * B * sin(θ)",
    latexFormula: "\\boldsymbol{\\tau} = \\mathbf{r} \\times \\mathbf{F}_A + \\mathbf{r} \\times \\mathbf{F}_B"
  },
  [EvolutionStep.SPLIT_RING]: {
    id: EvolutionStep.SPLIT_RING,
    title: "Step 3: The Split-Ring Commutator",
    subtitle: "Continuous Unidirectional Rotation",
    physicsLaws: [
      "Commutation: I_coil = I * sgn(cos(θ))",
      "Rectified Torque Curve"
    ],
    description: "We add a split cylindrical copper ring that rotates with the shaft, making sliding contact with stationary carbon brushes. As the loop sweeps past the 90° dead-point, the brushes bridge the gap and touch the opposite segment. This instantly reverses the current direction inside the loop, transforming the alternating coil alignment into continuous unidirectional torque.",
    limitations: "Although rotation is now continuous, the torque is highly pulsated. It goes from peak torque at 0° to zero torque at 90°, resulting in a bumpy, pulsating, and jerky rotation (like a rectified sine wave). This is inefficient and causes high mechanical wear and speed fluctuations.",
    engineeringFix: "Add more coils offset at different angles on a cylindrical armature, and divide the commutator into more segments. The brush contacts will always route current through the coils currently experiencing the peak magnetic field.",
    formula: "τ = I * A * B * |sin(θ)|",
    latexFormula: "\\tau(\\theta) = I A B \\left| \\sin(\\theta) \\right|"
  },
  [EvolutionStep.MULTI_COIL]: {
    id: EvolutionStep.MULTI_COIL,
    title: "Step 4: The Multi-Coil Armature",
    subtitle: "Smooth Torque & Modern DC Motors",
    physicsLaws: [
      "Torque Superposition",
      "Commutator Routing Logic"
    ],
    description: "We now use three separate coils arranged at 60° angular offsets (0°, 60°, 120°) wrapped around a cylindrical core, connected to a 6-segment commutator. The brushes only power the coils that are in the ideal angular sector to receive maximum torque. The result is a smooth, high-torque output with very low ripple, forming the basis of practical industrial DC motors.",
    limitations: "This design achieves near-perfect continuous smooth rotation. Real motors scale this up to dozens of coils and use electromagnets (stator windings) instead of permanent magnets to achieve immense, adjustable torque.",
    engineeringFix: "Congratulations! You have completed the evolution from a simple straight wire to a fully functional, high-performance continuous-rotation DC motor.",
    formula: "τ_net = Σ τ_active",
    latexFormula: "\\tau_{\\text{net}}(\\theta) = \\max_{k} \\left( I A B \\left| \\sin(\\theta + k \\cdot 60^\\circ) \\right| \\right)"
  },
  [EvolutionStep.INDUCTION_PHASE_1]: {
    id: EvolutionStep.INDUCTION_PHASE_1,
    title: "Induction Phase 1: EMF Generation",
    subtitle: "Faraday's Law of Induction",
    physicsLaws: [
      "Faraday's Law: e = -dΦ/dt",
      "Magnetic Flux Variation",
      "Space Angle Induction"
    ],
    description: "We rotate the external permanent magnets around the completely stationary rectangular copper loop. As the magnetic poles sweep past, the magnetic flux passing through the loop plane changes sinusoidally over the space angle (θ_m). By Faraday's Law, this varying flux induces an Electromotive Force (EMF) at the loop terminals, without needing physical electrical contact.",
    limitations: "Since the loop terminals are open-circuited in this phase, no current can flow, and no secondary magnetic field or mechanical drag is produced.",
    engineeringFix: "Short-circuit the loop terminals to allow the induced EMF to drive an alternating current through the conductor.",
    formula: "e(θ_m) = -ω * Φ_max * cos(θ_m)",
    latexFormula: "e(\\theta_m) = -\\frac{d\\Phi}{dt} = -\\omega \\Phi_{\\text{max}} \\cos(\\theta_m)"
  },
  [EvolutionStep.INDUCTION_PHASE_2]: {
    id: EvolutionStep.INDUCTION_PHASE_2,
    title: "Induction Phase 2: Induced Current",
    subtitle: "Lenz's Law & Secondary Magnetic Field",
    physicsLaws: [
      "Lenz's Law: Opposing Flux Change",
      "Induced Current: i = e / R",
      "Secondary Local Magnetic Field"
    ],
    description: "By short-circuiting the loop, the induced EMF drives a sinusoidal AC current. According to Lenz's Law, this induced current creates its own secondary magnetic field that circulates around each coil leg. This secondary field always acts in a direction that opposes the change in the primary magnetic flux that created it.",
    limitations: "Although the coil now generates secondary flux loops, it remains statically clamped. To convert this into mechanical work, we must analyze the magnetic forces acting on the loop arms.",
    engineeringFix: "Measure the mechanical forces generated on the stationary coil legs to verify that the interaction produces a net rotary torque.",
    formula: "i(θ_m) = I_max * cos(θ_m)",
    latexFormula: "i(\\theta_m) = \\frac{e(\\theta_m)}{R} = I_{\\text{max}} \\cos(\\theta_m)"
  },
  [EvolutionStep.INDUCTION_PHASE_3]: {
    id: EvolutionStep.INDUCTION_PHASE_3,
    title: "Induction Phase 3: Induced Torque",
    subtitle: "Lorentz Force & Unidirectional Mechanical Drag",
    physicsLaws: [
      "Lorentz Force: F = I * (L × B)",
      "Electromagnetic Coupling",
      "Unidirectional Drag Torque"
    ],
    description: "In this phase of induction, the induced current in the stationary loop legs interacts with the rotating primary magnetic field. According to the Lorentz Force Law, this generates mechanical forces on the coil legs. Since the induced current changes direction in sync with the rotating magnetic field, the resulting force always pulls the loop legs in the *same* direction as the rotating magnets, producing a unidirectional mechanical drag torque that tries to rotate the coil.",
    limitations: "While torque is exerted on the single loop, a single-loop induction rotor has significant torque ripples and zero torque when aligned with the rotating field. It is not smooth enough for practical industrial use.",
    engineeringFix: "Add multiple short-circuited loops offset at different angles on a cylindrical iron armature. This acts like a squirrel cage rotor, creating continuous, smooth drag torque.",
    formula: "τ(θ_m) = τ_max * sin^2(θ_m)",
    latexFormula: "\\tau(\\theta_m) = F_{\\text{drag}} \\cdot d = \\tau_{\\text{max}} \\sin^2(\\theta_m)"
  },
  [EvolutionStep.INDUCTION_PHASE_4]: {
    id: EvolutionStep.INDUCTION_PHASE_4,
    title: "Induction Phase 4: Squirrel Cage Drag",
    subtitle: "Continuous Smooth Multicoil Induction Torque",
    physicsLaws: [
      "Multicoil Torque Superposition",
      "Squirrel Cage Rotor Analogy",
      "Symmetric Electromagnetic Drag"
    ],
    description: "In this final phase of induction, we move to a multi-coil rotor armature containing three independent, short-circuited rectangular loops offset at 60° angles. As the primary magnetic field rotates, it induces varying AC currents in all three coils simultaneously. The resulting Lorentz forces pull on all active coil legs in the direction of field rotation, producing a highly uniform, smooth, and continuous rotational drag torque.",
    limitations: "To build a true continuous AC motor, the mechanical rotating magnets are replaced by a set of stationary stator coils powered by 3-phase alternating currents, which electronically create a seamless rotating magnetic field (RMF) without any moving parts in the stator.",
    engineeringFix: "Congratulations! You have completed the full evolution from a simple straight wire to a complete continuous-rotation AC Induction Motor with smooth multicoil torque.",
    formula: "τ_net = Σ τ_coils",
    latexFormula: "\\tau_{\\text{net}}(\\theta_m) = \\sum_{k=0}^{2} \\tau_{\\text{max}} \\sin^2(\\theta_m + k \\cdot 60^\\circ)"
  },
  [EvolutionStep.SYNC_PHASE_1]: {
    id: EvolutionStep.SYNC_PHASE_1,
    title: "Synchronous Phase 1: Field Interaction",
    subtitle: "Torque Angle Theory",
    physicsLaws: [
      "Torque Angle Equation: T = K * ψ_s * ψ_r * sin(δ)",
      "Synchronous Speed Concept"
    ],
    description: "In a synchronous motor, the stator's Rotating Magnetic Field (ψ_s) and the rotor's magnetic field (ψ_r) both rotate at the exact same speed (the synchronous speed, ω_s). Rather than induction, torque is generated by the magnetic attraction between these fields. The angle between them, called the torque angle (δ), determines the amount of mechanical torque produced.",
    limitations: "With no load, the stator and rotor fields align perfectly (δ = 0°), resulting in zero torque. If the load exceeds the peak torque limit (at δ = 90°), the motor falls out of synchronism and stalls.",
    engineeringFix: "Apply a mechanical load to see how the rotor physically lags behind the stator, widening the torque angle to produce the counter-torque needed to balance the load.",
    formula: "T = K * ψ_s * ψ_r * sin(δ)",
    latexFormula: "T = K \\psi_s \\psi_r \\sin(\\delta)"
  },
  [EvolutionStep.SYNC_PHASE_2]: {
    id: EvolutionStep.SYNC_PHASE_2,
    title: "Synchronous Phase 2: Physical Analogy",
    subtitle: "Magnetic Locking & Tension",
    physicsLaws: [
      "Magnetic Field Mutual Attraction",
      "Stable Angle Equilibrium: δ < 90°"
    ],
    description: "Think of the synchronous motor as two permanent magnets connected by a flexible magnetic rubber band. The outer ring (representing the stator) is spun at synchronous speed. The inner rotor ring locks onto it. When we apply a braking load to the rotor, it physically lags behind by the torque angle δ, stretching the magnetic flux lines until the magnetic attraction matches the load torque.",
    limitations: "Using permanent magnets for the rotor makes it impossible to adjust the rotor's magnetic field strength, limiting control over power factor and motor efficiency under changing loads.",
    engineeringFix: "Replace the permanent magnet rotor with an adjustable electromagnetic winding (field winding) excited by an external DC current source.",
    formula: "T_load = T_max * sin(δ)",
    latexFormula: "T_{\\text{load}} = T_{\\text{max}} \\sin(\\delta)"
  },
  [EvolutionStep.SYNC_PHASE_3]: {
    id: EvolutionStep.SYNC_PHASE_3,
    title: "Synchronous Phase 3: Stator Evolution",
    subtitle: "Replacing Magnets with 3-Phase RMF",
    physicsLaws: [
      "Rotating Magnetic Field (RMF)",
      "Balanced 3-Phase Current Injection"
    ],
    description: "Rather than spinning physical permanent magnets, we use a stationary stator with 3-phase windings (A-A', B-B', C-C'). When balanced 3-phase sinusoidal currents are injected, their individual magnetic fields combine vectorially to produce a smooth, constant-magnitude Rotating Magnetic Field (RMF) that rotates at synchronous speed, eliminating the need for a physical rotating stator.",
    limitations: "Without external field excitation, the rotor still behaves as a basic permanent magnet or reluctance structure, lacking the flexibility to adjust the reactive power exchange.",
    engineeringFix: "Add a DC excitation current to the rotor windings to enable precise control of the rotor's flux density and overall motor power factor.",
    formula: "B_stator(t) = 1.5 * B_max",
    latexFormula: "\\mathbf{B}_{\\text{RMF}}(t) = B_s \\cos(\\omega_s t)\\hat{i} + B_s \\sin(\\omega_s t)\\hat{j}"
  },
  [EvolutionStep.SYNC_PHASE_4]: {
    id: EvolutionStep.SYNC_PHASE_4,
    title: "Synchronous Phase 4: Rotor Evolution",
    subtitle: "Electromagnet Field Winding Excitation",
    physicsLaws: [
      "DC Field Winding Excitation",
      "Rotor Flux Adjustment",
      "Under vs Over Excitation"
    ],
    description: "We replace the rotor's permanent magnets with salient electromagnetic poles wrapped with a field winding. This winding is excited by a DC current (I_f). Adjusting I_f directly scales the magnitude of the Rotor Flux vector (ψ_r). Under-excitation (low I_f) requires a wider torque angle (δ) to support the same load, while over-excitation (high I_f) strengthens the magnetic coupling, narrowing δ and making the motor highly stable.",
    limitations: "A major drawback of a pure synchronous motor is that it cannot self-start! When connected directly to an AC grid at rest, the RMF immediately sweeps past the stationary rotor poles too quickly for the rotor inertia to lock on, causing it to vibrate helplessly instead of rotating.",
    engineeringFix: "Congratulations! You have completed the entire synchronous motor evolution, understanding excitation control, torque angle, magnetic locking, and rotating magnetic fields.",
    formula: "ψ_r ∝ I_f, sin(δ) = T_load / (K * ψ_s * I_f)",
    latexFormula: "\\psi_r = L_{mr} I_f \\quad \\Rightarrow \\quad \\sin(\\delta) = \\frac{T_{\\text{load}}}{K \\psi_s I_f}"
  }
};
