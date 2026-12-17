# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## 3D body model

The current test model is `public/models/new male body.glb`. It is a static
mesh, so the scene normalizes it to the existing body height and position before
applying the same glass skin material and mouth-cavity cover. The organ overlays
use the same positions and sizes as the previous body model, mapped to the
test model's scale.

The previous mannequin in `public/models/human-base-rigged.glb` was the
[Innerscene human base mesh](https://www.innerscene.com/tools/library/3d-parts/human-base-mesh-with-editable-53-bone-rig-8e7c8ab1),
released under CC0 1.0.

The existing organ-anchor positions are derived from `open-anatomy-3d`, whose
model attribution is: Anatomy: BodyParts3D © The Database Center for Life
Science (CC BY 4.0); female organs: Human Reference Atlas 3D Reference Organs,
HuBMAP (CC BY 4.0); female body: MakeHuman (CC0). Modified by
[open-anatomy-3d](https://github.com/MervinR07/open-anatomy-3d), CC BY 4.0.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
