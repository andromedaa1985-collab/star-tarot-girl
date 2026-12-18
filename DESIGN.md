# Tarot Girl Design System — Lusion Sculptural Kinetic Studio

**Benchmark Lineage**: Lusion v3 (`lusion.co`) — real-time interactive sculptural canvas, tactile 3D perspective card physics, generous architectural portals, and one electric cobalt accent (`#1a2ffb`) over cool studio ice-alabaster (`#f0f1fa`) and sculptural obsidian (`#07080e`).

## 1. Color & Material Tokens

| Token | Light Mode (Studio Ice-Alabaster) | Dark Mode (Sculptural Obsidian) | Role |
| :--- | :--- | :--- | :--- |
| `--app-bg` | `#f0f1fa` | `#07080e` | Interactive kinetic canvas ground |
| `--app-surface` | `#ffffff` | `#10121d` | Sculptural portal cards & floating drawers |
| `--app-surface-hover` | `#e6e8f6` | `#171a29` | Soft interactive lift surface |
| `--app-text` | `#0b0d14` | `#eef0fb` | Primary sculptural ink |
| `--app-text-muted` | `#585d72` | `#8f95b2` | Secondary copy & mono telemetry |
| `--lusion-cobalt` | `#1a2ffb` | `#4a60ff` | Sole electric kinetic accent |

## 2. Signature Interactive Mechanics

1. **Real-Time Kinetic Ribbon Field (`LusionFieldCanvas.tsx`)**: 60fps spring-damped `<canvas>` sculptural ribbons and orbital arcs reacting smoothly to pointer velocity and inertia (`prefers-reduced-motion` renders a static sculptural frame).
2. **3D Sculptural Card Exhibition Stage (`LusionCardStage.tsx`)**: Actual `mecha-v1` black-titanium porcelain android sculptures presented in true 3D perspective with pointer-driven spring tilt (`rotateX`/`rotateY`), two depth-recessed flanking parallax cards, photographic satin specular sheen, and drag/click/keyboard navigation.
3. **Expanding-Dot Cobalt Sweep Pill (`lusion-pill-cta`)**: Signature capsule CTA with a live cobalt dot that sweeps smoothly across the button into `#1a2ffb` on hover using `cubic-bezier(0.22, 1, 0.36, 1)`.
4. **Floating Frame Navigation (`Layout.tsx`)**: Floating top bar with centered glass route pills and a full-height curved `目录` overlay drawer (`border-radius: 28px`) replacing any rigid left sidebar; mobile uses a floating capsule dock.
