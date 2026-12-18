# Mitochondrial Body Map

An interactive body map connecting mitochondrial health with major body
systems. Choose a system to view its related topics and explore the highlighted
areas on the 3D model.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`.

## Using the map

- Select a system pill to view its related topics and body highlights.
- Select a `+` marker on the model to focus on that area.
- On phones and tablets, swipe or drag the system row to see more systems.
- On desktop, scroll through the explorer to move between systems.

## Project files

- `src/App.jsx` — page layout, system selection, and navigation.
- `src/BodyScene.jsx` — 3D model, organ highlights, and camera controls.
- `src/hubs.json` — system names, organ mappings, and related topics.
- `src/styles.css` — page layout and responsive styles.
- `public/models/new male body.glb` — body model used in the scene.

## Model credits

The scene scales and positions the body model before adding its glass appearance
and organ highlights.

The earlier body model in `public/models/human-base-rigged.glb` was the
[Innerscene human base mesh](https://www.innerscene.com/tools/library/3d-parts/human-base-mesh-with-editable-53-bone-rig-8e7c8ab1),
released under CC0 1.0.

The organ highlight locations are based on `open-anatomy-3d`. Model attribution:
Anatomy: BodyParts3D © The Database Center for Life Science
(CC BY 4.0); female organs: Human Reference Atlas 3D Reference Organs, HuBMAP
(CC BY 4.0); female body: MakeHuman (CC0). Modified by
[open-anatomy-3d](https://github.com/MervinR07/open-anatomy-3d), CC BY 4.0.
