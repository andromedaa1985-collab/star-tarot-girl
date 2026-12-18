# Tarot Girl Design System — Lusion Real-Time 3D WebGL Studio

**Benchmark Lineage**: Lusion v3 (`lusion.co`) — full-viewport real-time Three.js WebGL PBR physics world, GLSL fluid silk-plasma shader, 22 glossy liquid-chrome / cobalt / glass 3D colliding sculptures, 7 extruded physical 3D tarot monoliths, magnetic reactive cursor, and vertical rolling split-text controls.

## 1. Real-Time 3D WebGL Architecture (`LusionWebGLStage.tsx`)

- **HDR Studio Reflections**: Procedural `PMREMGenerator` + `RoomEnvironment` casting realistic softbox reflections onto chrome torus knots, cobalt lacquer spheres, optical glass octahedra, brushed metallic card edges, and clearcoated `mecha-v1` tarot fronts.
- **GLSL Fluid Shader Backplane**: Real-time trigonometric fluid surface reacting to pointer wake (`uPointer`) and radial click shockwaves (`uShock`, `uShockPos`) across both Deep Obsidian (`#07080e`, default) and Studio Ice-Alabaster (`#f0f1fa`).
- **22 Sculptural Physics Bodies**: Spring-tethered 3D forms with pointer repulsion fields, angular spin torque, pairwise sphere collision resolution, and click-to-burst radial shockwaves.
- **7 Extruded 3D Tarot Monoliths**: Physical `BoxGeometry` slabs mapped with high-res `mecha-v1` fronts, metallic card backs, and anodized titanium-cobalt edges — supporting pointer drag-to-orbit inertia, click-to-flip 180° 3D rotation, and hover raycast lift.
- **Reactive Magnetic Cursor (`LusionCursor.tsx`) & Rolling Text (`LusionRollingText.tsx`)**: Desktop fine-pointer reticle morphing into `DRAG`, `FLIP 3D`, `SELECT`, `DRAW`, and `MENU` badges alongside vertical rolling text swaps.
