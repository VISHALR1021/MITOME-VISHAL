import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Html,
  OrbitControls,
  PerspectiveCamera,
  useGLTF,
} from "@react-three/drei";
import { DecalGeometry } from "three/addons/geometries/DecalGeometry.js";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";

const BODY_TARGET = [0, .92, 0];
const BODY_AURA_COLOR = "#7ab3ce";
const BODY_VIEW_AZIMUTH = 0.2;
const MANNEQUIN_MODEL_URL = "/models/new male body.glb";
const CURRENT_BODY_HEIGHT = 1.681;
const CURRENT_BODY_CENTER_Z = 0.131;
const ARM_RELAXED_ROTATION = 0.5;
const LEG_STANCE_ROTATION = 0.1;
const HAND_FINGER_CURL = [0.02, 0.03, 0.02];
const HAND_THUMB_CURL = [0.02, 0.04, 0.03];
const HAND_FINGER_SPREAD = [0.08, 0.24, 0.31, 0.35];
const MOUTH_CAVITY_CENTER = [0, 1.44, 0.085];
const MOUTH_CAVITY_SCALE = [0.025, 0.012, 1];
const ANATOMY_REFERENCE_HEIGHT = 1.62;
const ANATOMY_REFERENCE_WIDTH = 0.47605762034713733;
const ORGAN_LABELS = {
  brain: "Brain",
  heart: "Heart",
  liver: "Liver",
  small_intestine: "Small Intestine",
  pituitary: "Pituitary",
  pancreas: "Pancreas",
};
// These organ bounds preserve the positions and sizes used by the former model.
const ORGAN_ANCHORS = {
  brain: {
    center: [-0.0002479739, 1.5627730489, -0.0095118135],
    size: [0.1307521038, 0.0968379894, 0.1586386561],
  },
  heart: {
    center: [0.0221325997, 1.2066818476, 0.0123162698],
    size: [0.1224382333, 0.0895521317, 0.081824776],
  },
  liver: {
    center: [-0.0105387755, 1.1191334724, 0.0183511898],
    size: [0.1767644063, 0.1110961084, 0.1194253495],
  },
  small_intestine: {
    center: [0.0058397353, 0.99376309, 0.0287204646],
    size: [0.1593260786, 0.215675354, 0.074173575],
  },
  pituitary: {
    center: [-0.0020036364, 1.5295414925, 0.0272108],
    size: [0.0143577023, 0.0109399321, 0.0085365385],
  },
  pancreas: {
    center: [0.005472647, 1.0741614103, 0.0121613129],
    size: [0.0904315673, 0.0515703075, 0.0312993074],
  },
};
const ORGAN_MARKER_SIDES = {
  body: "left",
  liver: "right",
  small_intestine: "left",
  pituitary: "right",
  abdomen: "left",
  pancreas: "right",
  brain: "left",
  heart: "right",
};

function getBodyCameraOffset(distance) {
  return new THREE.Vector3(
    Math.sin(BODY_VIEW_AZIMUTH) * distance,
    0,
    Math.cos(BODY_VIEW_AZIMUTH) * distance,
  );
}

// --------------------------------------------------
// 1. ORGAN SILHOUETTES
// Simplified SVG shapes, not realistic 3D organ meshes.
// --------------------------------------------------
const ORGAN_SVGS = {
  liver: `
    <path d="
      M12 34
      C20 18 48 13 68 20
      C79 24 91 32 92 43
      C93 52 84 58 76 63
      C65 71 57 77 43 79
      C29 81 15 73 10 61
      C6 51 7 42 12 34Z
    "/>
  `,

  small_intestine: `
  <path d="
    M25 15
    C13 15 12 28 22 31
    C34 35 66 25 76 34
    C88 45 75 52 62 48
    C48 44 25 39 19 52
    C12 68 30 78 43 68
    C54 60 70 61 77 70
    C83 78 68 88 55 82
    C40 75 24 86 17 75
  "
  fill="none"
  stroke="url(#organFill)"
  stroke-width="11"
  stroke-linecap="round"
  stroke-linejoin="round"
  />
`,

  pituitary: `
    <path d="
      M50 15
      C63 15 77 27 75 43
      C73 57 62 68 50 76
      C38 68 27 57 25 43
      C23 27 37 15 50 15Z
    "/>
  `,

  pancreas: `
    <path d="
      M9 54
      C19 39 33 32 47 38
      C60 44 72 34 88 41
      C95 44 94 53 86 57
      C72 62 61 57 49 66
      C34 76 17 72 9 62
      C6 59 6 57 9 54Z
    "/>
  `,

  brain: `
  <path d="
    M49 12
    C43 7 35 8 31 13
    C24 12 18 18 19 25
    C12 29 13 39 17 44
    C12 51 15 60 21 63
    C19 72 27 78 34 76
    C39 83 47 81 49 75
    L49 15
    Z
  "/>
  <path d="
    M51 12
    C57 7 65 8 69 13
    C76 12 82 18 81 25
    C88 29 87 39 83 44
    C88 51 85 60 79 63
    C81 72 73 78 66 76
    C61 83 53 81 51 75
    L51 15
    Z
  "/>
  <path d="
    M50 12
    L50 78
  "/>
  <path d="
    M30 19 C36 21 39 25 38 31
    M20 34 C27 33 32 37 33 43
    M20 52 C27 48 33 51 35 57
    M29 68 C36 64 41 67 43 73
    M70 19 C64 21 61 25 62 31
    M80 34 C73 33 68 37 67 43
    M80 52 C73 48 67 51 65 57
    M71 68 C64 64 59 67 57 73
  "/>
`,

  heart: `
    <path
  transform="translate(-6.5, -8.5) scale(1.2)"
  d="M54.5,14.6 C53.7,11.2 49.3,11.5 49.3,14.8 C49.3,17.3 52.1,18.8 52.1,22.1 C51.4,22.1 50.1,22.3 49.2,23.3 C48.4,21.0 46.1,14.2 40.7,15.6 C39.5,15.9 39.5,18.2 41.2,18.6 C43.8,19.2 45.4,22.8 45.4,25.6 C43.2,26.5 41.7,28.6 41.4,31.1 C37.8,30.3 33.7,31.7 32.1,34.8 C31.2,36.5 32.9,38.8 35.1,38.2 C37.1,37.6 38.8,38.3 40.1,39.6 C37.0,43.2 35.1,48.0 35.6,53.2 C36.2,59.3 39.4,65.3 43.1,70.5 C47.5,76.7 53.6,83.9 61.2,85.8 C64.6,86.6 67.2,84.1 69.1,81.4 C73.4,75.3 75.8,67.6 75.9,60.0 C76.0,52.3 72.8,44.7 67.0,39.8 C66.8,37.3 67.3,34.2 69.5,32.7 C71.3,31.5 70.8,28.5 68.7,28.7 C66.3,28.9 64.3,30.7 63.8,33.1 C60.9,32.6 57.5,33.5 55.4,35.6 C55.0,32.4 55.2,27.1 56.4,23.9 C57.8,20.3 55.3,17.9 54.5,14.6 Z M48.7,32.4 C49.6,31.7 50.8,31.4 52.0,31.5 C52.2,34.0 51.5,36.8 49.9,38.9 C48.3,37.1 47.8,34.5 48.7,32.4 Z"
/>
  `,
};

// --------------------------------------------------
// GLOBAL ORGAN VISUAL STYLE
// Change these values to style every organ at once.
// --------------------------------------------------

const ORGAN_GLOW_STYLE = {
  color: "#00fbff",

  fillOpacity: 0.35,
  glowOpacity: 0.8,
  blur: 90,

  // Remove visible outlines
  edgeColor: "#4afcff",
  edgeOpacity: 0,
  edgeWidth: 0,

  opacity: 1,
};

// --------------------------------------------------
// 2. CREATE A TRANSLUCENT GLASS BODY MATERIAL
// --------------------------------------------------

function createSkinMaterial() {
  const waveUniforms = {
    centerY: { value: 0 },
    width: { value: 0.1 },
    intensity: { value: 0 },
    color: { value: new THREE.Color(BODY_AURA_COLOR) },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: "#deebf3",
    metalness: 0.015,
    roughness: 0.0035,

    clearcoat: 1.8,
    clearcoatRoughness: 0.025,

    emissive: "#d5eeff",
    emissiveIntensity: 0.5,

    transparent: true,
    opacity: 100,
    transmission: .75,
    thickness: 0.05,
    ior: 1.28,
    attenuationColor: "#d4e0ea",
    attenuationDistance: 4,

    side: THREE.DoubleSide,
    depthWrite: false,
    flatShading: false,
  });

  material.userData.bodyWaveUniforms = waveUniforms;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBodyWaveCenterY = waveUniforms.centerY;
    shader.uniforms.uBodyWaveWidth = waveUniforms.width;
    shader.uniforms.uBodyWaveIntensity = waveUniforms.intensity;
    shader.uniforms.uBodyWaveColor = waveUniforms.color;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying float vBodyWorldY;",
      )
      .replace(
        "#include <worldpos_vertex>",
        "#include <worldpos_vertex>\nvBodyWorldY = (modelMatrix * vec4(transformed, 1.0)).y;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uBodyWaveCenterY;
        uniform float uBodyWaveWidth;
        uniform float uBodyWaveIntensity;
        uniform vec3 uBodyWaveColor;
        varying float vBodyWorldY;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float bodyWaveDistance = abs(vBodyWorldY - uBodyWaveCenterY);
        float bodyWave = exp(-pow(bodyWaveDistance / uBodyWaveWidth, 1.5));
        diffuseColor.rgb = mix(
          diffuseColor.rgb,
          uBodyWaveColor,
          bodyWave * uBodyWaveIntensity * 0.75
        );`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += uBodyWaveColor * bodyWave * uBodyWaveIntensity;`,
      );
  };
  material.customProgramCacheKey = () => "body-wave";

  return material;
}

function createOrganTexture(organKey) {
  const shape =
    ORGAN_SVGS[organKey] || '<ellipse cx="50" cy="50" rx="35" ry="28" />';

  const style = ORGAN_GLOW_STYLE;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg"
      width="512"
      height="512"
      viewBox="0 0 100 100">

      <defs>
        <radialGradient id="organFill">
          <stop
            offset="0%"
            stop-color="${style.color}"
            stop-opacity="${style.fillOpacity * 1.4}"
          />

          <stop
            offset="55%"
            stop-color="${style.color}"
            stop-opacity="${style.fillOpacity}"
          />

          <stop
            offset="100%"
            stop-color="${style.color}"
            stop-opacity="${style.fillOpacity * 0.35}"
          />
        </radialGradient>

        <filter
          id="organGlow"
          x="-75%"
          y="-75%"
          width="260%"
          height="260%"
        >
          <feGaussianBlur
            in="SourceAlpha"
            stdDeviation="${style.blur}"
            result="blur"
          />

          <feFlood
            flood-color="${style.color}"
            flood-opacity="${style.glowOpacity}"
            result="glowColor"
          />

          <feComposite
            in="glowColor"
            in2="blur"
            operator="in"
            result="softGlow"
          />

          <feMerge>
            <feMergeNode in="softGlow"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>

      <g filter="url(#organGlow)">

        <g
        fill="url(#organFill)"
        stroke="none"
        >
        ${shape}
        </g>    

      </g>
    </svg>
  `;

  const texture = new THREE.TextureLoader().load(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
  );

  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  return texture;
}

// --------------------------------------------------
// 4. BUILD THE BODY AND MAP EXISTING ORGAN POSITIONS
// --------------------------------------------------

function createSkinnedSurface(mesh) {
  const geometry = mesh.geometry.clone();
  const positions = geometry.getAttribute("position");
  const vertex = new THREE.Vector3();

  for (let index = 0; index < positions.count; index += 1) {
    mesh.getVertexPosition(index, vertex);
    positions.setXYZ(index, vertex.x, vertex.y, vertex.z);
  }

  positions.needsUpdate = true;
  geometry.computeVertexNormals();

  const surface = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  );
  surface.matrixAutoUpdate = false;
  surface.matrix.copy(mesh.matrixWorld);
  surface.matrixWorld.copy(mesh.matrixWorld);

  return surface;
}

function createOrganBounds(bodyBounds) {
  const bodySize = bodyBounds.getSize(new THREE.Vector3());
  const bodyCenter = bodyBounds.getCenter(new THREE.Vector3());
  const scale = bodySize.y / ANATOMY_REFERENCE_HEIGHT;
  const organBounds = {};

  Object.entries(ORGAN_ANCHORS).forEach(([key, anchor]) => {
    const center = new THREE.Vector3(
      bodyCenter.x + anchor.center[0] * scale,
      bodyBounds.min.y + anchor.center[1] * scale,
      bodyCenter.z + anchor.center[2] * scale,
    );
    const size = new THREE.Vector3(...anchor.size).multiplyScalar(scale);
    organBounds[key] = new THREE.Box3().setFromCenterAndSize(center, size);
  });

  return organBounds;
}

function getBodyBounds(root) {
  const bounds = new THREE.Box3();
  root.traverse((object) => {
    if (!object.isMesh) return;
    object.updateWorldMatrix(true, false);
    bounds.union(new THREE.Box3().setFromObject(object));
  });
  return bounds;
}

function normalizeStaticBody(root) {
  root.updateMatrixWorld(true);
  const sourceBounds = getBodyBounds(root);
  const sourceSize = sourceBounds.getSize(new THREE.Vector3());

  if (sourceSize.y <= 0) {
    throw new Error("New male body has no measurable height");
  }

  root.scale.multiplyScalar(CURRENT_BODY_HEIGHT / sourceSize.y);
  root.updateMatrixWorld(true);

  const normalizedBounds = getBodyBounds(root);
  const normalizedCenter = normalizedBounds.getCenter(new THREE.Vector3());

  root.position.x -= normalizedCenter.x;
  root.position.y -= normalizedBounds.min.y;
  root.position.z += CURRENT_BODY_CENTER_Z - normalizedCenter.z;
  root.updateMatrixWorld(true);
}

function poseNeutralStance(root) {
  ["l", "r"].forEach((side) => {
    const thighName = `thigh_${side}`;
    const thigh = root.getObjectByName(thighName);
    if (!thigh) throw new Error(`Missing mannequin rig bone: ${thighName}`);
    thigh.rotateZ(side === "l" ? LEG_STANCE_ROTATION : -LEG_STANCE_ROTATION);

    const upperArmName = `upperarm_${side}`;
    const upperArm = root.getObjectByName(upperArmName);
    if (!upperArm) {
      throw new Error(`Missing mannequin rig bone: ${upperArmName}`);
    }
    upperArm.rotateZ(
      side === "l" ? -ARM_RELAXED_ROTATION : ARM_RELAXED_ROTATION,
    );
  });

  root.updateMatrixWorld(true);

  ["l", "r"].forEach((side) => {
    const lowerArmName = `lowerarm_${side}`;
    const lowerArm = root.getObjectByName(lowerArmName);
    const handName = `hand_${side}`;
    const hand = root.getObjectByName(handName);
    if (!lowerArm)
      throw new Error(`Missing mannequin rig bone: ${lowerArmName}`);
    if (!hand) throw new Error(`Missing mannequin rig bone: ${handName}`);

    const elbowPosition = lowerArm.getWorldPosition(new THREE.Vector3());
    const wristPosition = hand.getWorldPosition(new THREE.Vector3());
    const forearmDirection = wristPosition.sub(elbowPosition).normalize();
    const worldDelta = new THREE.Quaternion().setFromUnitVectors(
      forearmDirection,
      new THREE.Vector3(0, -1, 0),
    );
    const targetWorldRotation = worldDelta.multiply(
      lowerArm.getWorldQuaternion(new THREE.Quaternion()),
    );
    const parentWorldRotation = lowerArm.parent
      .getWorldQuaternion(new THREE.Quaternion())
      .invert();
    lowerArm.quaternion.copy(parentWorldRotation.multiply(targetWorldRotation));
    root.updateMatrixWorld(true);
  });

  ["l", "r"].forEach((side) => {
    ["index", "middle", "ring", "pinky"].forEach((finger, fingerIndex) => {
      HAND_FINGER_CURL.forEach((angle, jointIndex) => {
        const boneName = `${finger}_0${jointIndex + 1}_${side}`;
        const bone = root.getObjectByName(boneName);
        if (!bone) throw new Error(`Missing mannequin rig bone: ${boneName}`);
        bone.rotateX(angle);
        if (jointIndex === 0) {
          bone.rotateZ(
            side === "l"
              ? HAND_FINGER_SPREAD[fingerIndex]
              : -HAND_FINGER_SPREAD[fingerIndex],
          );
        }
      });
    });

    HAND_THUMB_CURL.forEach((angle, jointIndex) => {
      const boneName = `thumb_0${jointIndex + 1}_${side}`;
      const bone = root.getObjectByName(boneName);
      if (!bone) throw new Error(`Missing mannequin rig bone: ${boneName}`);
      bone.rotateX(angle);
    });
  });
}

function createMouthCavityFill(root, cavityCenter) {
  const head = root.getObjectByName("head");
  if (!head) throw new Error("Missing mannequin rig bone: head");

  const material = createSkinMaterial();
  material.transmission = 0;
  material.opacity = 1;
  material.transparent = false;
  material.depthWrite = true;

  const fill = new THREE.Mesh(new THREE.CircleGeometry(1, 24), material);
  fill.name = "mouth-cavity-fill";
  fill.renderOrder = 4;

  fill.position.copy(head.worldToLocal(new THREE.Vector3(...cavityCenter)));
  fill.scale.set(...MOUTH_CAVITY_SCALE);
  head.add(fill);
}

function buildBody(scene) {
  const root = cloneSkeleton(scene);
  const skinMeshes = [];
  const surfaceMeshes = [];
  const isRiggedBody = Boolean(root.getObjectByName("thigh_l"));

  if (isRiggedBody) {
    poseNeutralStance(root);
  } else {
    normalizeStaticBody(root);
  }
  root.updateMatrixWorld(true);

  root.traverse((object) => {
    if (!object.isMesh) return;

    if (object.isSkinnedMesh) object.skeleton.update();
    object.material = createSkinMaterial();
    object.renderOrder = 3;
    skinMeshes.push(object);
    surfaceMeshes.push(
      object.isSkinnedMesh ? createSkinnedSurface(object) : object,
    );
  });

  if (isRiggedBody) {
    createMouthCavityFill(root, MOUTH_CAVITY_CENTER);
  }
  root.updateMatrixWorld(true);

  const bodyBounds = new THREE.Box3();
  surfaceMeshes.forEach((mesh) => {
    mesh.updateMatrixWorld(true);
    bodyBounds.union(new THREE.Box3().setFromObject(mesh));
  });
  const organBounds = createOrganBounds(bodyBounds);

  return {
    root,
    skinMeshes,
    surfaceMeshes,
    organBounds,
  };
}

// --------------------------------------------------
// 5. PROJECT A FLAT ORGAN SHAPE ONTO THE FRONT SKIN
// --------------------------------------------------

function createOrganOverlay(root, surfaceMeshes, bounds, organKey) {
  if (!bounds || bounds.isEmpty()) return null;

  const texture = createOrganTexture(organKey);
  if (!texture) return null;

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();

  bounds.getCenter(center);
  bounds.getSize(size);

  // Cast a ray from in front of the body towards the skin.
  const raycaster = new THREE.Raycaster();

  raycaster.set(
    new THREE.Vector3(center.x, center.y, bounds.max.z + 2),
    new THREE.Vector3(0, 0, -1),
  );

  const hits = raycaster.intersectObjects(surfaceMeshes, false);

  if (!hits.length) {
    texture.dispose();
    return null;
  }

  const hit = hits[0];

  // Get the actual skin surface position.
  const surfacePoint = hit.point.clone();

  // Get the surface normal in world coordinates.
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(
    hit.object.matrixWorld,
  );

  const normal = hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();

  // Orient the decal to match the skin surface.
  const orientation = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      normal,
    ),
  );

  // Size of the projected organ silhouette.
  const width = Math.max(size.x * 1.18, 0.045);
  const height = Math.max(size.y * 1.18, 0.045);

  const decalSize = new THREE.Vector3(width, height, 0.12);

  // Project the organ shape directly onto the skin mesh.
  const geometry = new DecalGeometry(
    hit.object,
    surfacePoint,
    orientation,
    decalSize,
  );

  // DecalGeometry produces world-space vertices.
  // Convert them into the body's local coordinate system.
  root.updateMatrixWorld(true);

  geometry.applyMatrix4(root.matrixWorld.clone().invert());

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: .9,
    side: THREE.DoubleSide,

    depthTest: true,
    depthWrite: false,

    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,

    toneMapped: false,
  });

  const overlay = new THREE.Mesh(geometry, material);

  overlay.renderOrder = 4;

  root.add(overlay);

  return overlay;
}

function createAbdominalDecal(root, surfaceMeshes) {
  const bodyBounds = new THREE.Box3();

  surfaceMeshes.forEach((mesh) => {
    bodyBounds.union(new THREE.Box3().setFromObject(mesh));
  });

  const bodySize = new THREE.Vector3();
  const bodyCenter = new THREE.Vector3();

  bodyBounds.getSize(bodySize);
  bodyBounds.getCenter(bodyCenter);

  // Approximate abdominal position relative to the full body.
  const target = new THREE.Vector3(
    bodyCenter.x,
    bodyBounds.min.y + bodySize.y * 0.55,
    bodyBounds.max.z,
  );

  const raycaster = new THREE.Raycaster();

  raycaster.set(
    new THREE.Vector3(target.x, target.y, bodyBounds.max.z + 2),
    new THREE.Vector3(0, 0, -1),
  );

  const hits = raycaster.intersectObjects(surfaceMeshes, false);

  if (!hits.length) return null;

  const hit = hits[0];

  const normalMatrix = new THREE.Matrix3().getNormalMatrix(
    hit.object.matrixWorld,
  );

  const normal = hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();

  const orientation = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      normal,
    ),
  );

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg"
    width="512" height="512" viewBox="0 0 512 512">
    <defs>
      <radialGradient id="glow">
        <stop offset="0%" stop-color="${ORGAN_GLOW_STYLE.color}" stop-opacity="0.48"/>
        <stop offset="45%" stop-color="${ORGAN_GLOW_STYLE.color}" stop-opacity="0.25"/>
        <stop offset="75%" stop-color="${ORGAN_GLOW_STYLE.color}" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="${ORGAN_GLOW_STYLE.color}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="256" cy="256" rx="245" ry="245" fill="url(#glow)"/>
  </svg>
`;

  const texture = new THREE.TextureLoader().load(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
  );

  texture.colorSpace = THREE.SRGBColorSpace;

  const decalSize = new THREE.Vector3(
    (bodySize.y * ANATOMY_REFERENCE_WIDTH * 0.5) / ANATOMY_REFERENCE_HEIGHT,
    bodySize.y * 0.25,
    0.35,
  );

  const geometry = new DecalGeometry(
    hit.object,
    hit.point,
    orientation,
    decalSize,
  );

  root.updateMatrixWorld(true);

  geometry.applyMatrix4(root.matrixWorld.clone().invert());

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.1,
    depthTest: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const decal = new THREE.Mesh(geometry, material);

  decal.renderOrder = 4;
  root.add(decal);

  return decal;
}

// --------------------------------------------------
// 6. MALE BODY MODEL
// --------------------------------------------------

function animateGlow(
  mesh,
  {
    time,
    speed = 3.2,
    phase = 0,
    active = true,
    minOpacity = 0.2,
    maxOpacity = 1,
  },
) {
  if (!mesh?.material) return;

  const wave = (Math.sin(time * speed - phase) + 1) / 2;

  mesh.material.opacity = active
    ? minOpacity + wave * (maxOpacity - minOpacity)
    : minOpacity;
}

function OrganMarker({ organKey, position, label, side, active, onClick }) {
  return (
    <Html center position={position} zIndexRange={[20, 0]}>
      <div
        className={`organ-marker ${active ? "open" : ""}`}
        data-organ-key={organKey}
        data-side={side}
      >
        <button
          type="button"
          className="organ-marker-button"
          aria-label={`Select ${label}`}
          aria-expanded={active}
          onClick={(event) => {
            event.stopPropagation();
            onClick();
          }}
        >
          <span className="organ-marker-icon" aria-hidden="true">
            {active ? "×" : "+"}
          </span>
        </button>
        <span className="organ-marker-label">{label}</span>
      </div>
    </Html>
  );
}

function BodyModel({
  highlightedKeys = [],
  markerKeys = [],
  activeMarkerKeys = [],
  focusKeys = [],
  activeHubName = "",
  highlightBody = false,
  showAbdominalGlow = false,
  onOrganSelect,
}) {
  const { scene } = useGLTF(MANNEQUIN_MODEL_URL);
  const viewportSize = useThree((state) => state.size);

  const { root, skinMeshes, surfaceMeshes, organBounds } = useMemo(
    () => buildBody(scene),
    [scene],
  );
  const bodyWaveRange = useMemo(() => {
    const bounds = new THREE.Box3();
    surfaceMeshes.forEach((mesh) =>
      bounds.union(new THREE.Box3().setFromObject(mesh)),
    );

    return {
      minY: bounds.min.y,
      maxY: bounds.max.y,
      height: Math.max(bounds.max.y - bounds.min.y, 0.001),
    };
  }, [surfaceMeshes]);

  const organOverlays = useMemo(() => {
    const overlays = {};

    Object.keys(ORGAN_SVGS).forEach((key) => {
      overlays[key] = createOrganOverlay(
        root,
        surfaceMeshes,
        organBounds[key],
        key,
      );
    });

    return overlays;
  }, [root, surfaceMeshes, organBounds]);
  const additionalOrganOverlays = useRef({});

  const organMarkers = useMemo(() => {
    const bodyBounds = new THREE.Box3();
    surfaceMeshes.forEach((mesh) =>
      bodyBounds.union(new THREE.Box3().setFromObject(mesh)),
    );

    if (bodyBounds.isEmpty()) return [];

    const bodySize = bodyBounds.getSize(new THREE.Vector3());
    const bodyCenter = bodyBounds.getCenter(new THREE.Vector3());
    const bodyWidth =
      (bodySize.y * ANATOMY_REFERENCE_WIDTH) / ANATOMY_REFERENCE_HEIGHT;

    return markerKeys.flatMap((key) => {
      const bounds = organBounds[key];
      const isBodyMarker = key === "body";
      const center =
        key === "body" || key === "abdomen"
          ? new THREE.Vector3(
            bodyCenter.x,
            bodyBounds.min.y + bodySize.y * (key === "abdomen" ? 0.55 : 0.68),
            bodyBounds.max.z,
          )
          : bounds?.getCenter(new THREE.Vector3());

      if (!center || (bounds && bounds.isEmpty())) return [];

      const side = ORGAN_MARKER_SIDES[key] || "right";
      const direction = side === "right" ? 1 : -1;
      const markerCenter = center.clone();
      markerCenter.x += bodyWidth * (isBodyMarker ? 0.4 : 0.18) * direction;
      const raycaster = new THREE.Raycaster();
      raycaster.set(
        new THREE.Vector3(markerCenter.x, markerCenter.y, bodyBounds.max.z + 2),
        new THREE.Vector3(0, 0, -1),
      );
      const hit = raycaster.intersectObjects(surfaceMeshes, false)[0];
      const position = hit
        ? hit.point.clone().add(new THREE.Vector3(0, 0, 0.015))
        : markerCenter;
      const label =
        key === "body"
          ? "Full Body"
          : key === "abdomen"
            ? "Abdominal Section"
            : ORGAN_LABELS[key] || key.replaceAll("_", " ");

      return [{ key, label, position, side }];
    });
  }, [markerKeys, organBounds, surfaceMeshes]);

  const focusKeySignature = focusKeys.join("|");
  const focusView = useMemo(() => {
    const bodyBounds = new THREE.Box3();
    surfaceMeshes.forEach((mesh) =>
      bodyBounds.union(new THREE.Box3().setFromObject(mesh)),
    );

    if (bodyBounds.isEmpty()) return null;

    const bodySize = bodyBounds.getSize(new THREE.Vector3());
    const bodyCenter = bodyBounds.getCenter(new THREE.Vector3());
    const bodyWidth =
      (bodySize.y * ANATOMY_REFERENCE_WIDTH) / ANATOMY_REFERENCE_HEIGHT;
    const bounds = new THREE.Box3();
    const keys = focusKeySignature ? focusKeySignature.split("|") : [];

    if (keys.includes("body")) {
      bounds.copy(bodyBounds);
    } else {
      keys.forEach((key) => {
        if (key === "abdomen") {
          const center = new THREE.Vector3(
            bodyCenter.x,
            bodyBounds.min.y + bodySize.y * 0.55,
            bodyCenter.z,
          );
          const halfSize = new THREE.Vector3(
            bodyWidth * 0.2,
            bodySize.y * 0.08,
            bodySize.z * 0.2,
          );
          bounds.expandByPoint(center.clone().sub(halfSize));
          bounds.expandByPoint(center.clone().add(halfSize));
          return;
        }

        const organBoundsForKey = organBounds[key];
        if (organBoundsForKey && !organBoundsForKey.isEmpty()) {
          bounds.union(organBoundsForKey);
        }
      });
    }

    if (bounds.isEmpty()) bounds.copy(bodyBounds);
    if (!keys.includes("body")) {
      bounds.max.y = bodyBounds.max.y;
    }

    const focusSize = bounds.getSize(new THREE.Vector3());
    const target = bounds.getCenter(new THREE.Vector3());
    const aspect = Math.max(viewportSize.width / viewportSize.height, 0.1);
    const wideViewportScale = THREE.MathUtils.clamp(
      Math.pow(Math.max(aspect / 1.35, 1), 1.3),
      1,
      1.35,
    );
    if (wideViewportScale > 1) {
      target.x += bodyWidth * 0.12 * ((wideViewportScale - 1) / 0.35);
    }
    target.x += bodyWidth * 0.1;
    if (keys.includes("body") && wideViewportScale > 1) {
      target.y += bodySize.y * (0.05 + (wideViewportScale - 1) * 0.1);
    } else {
      target.y += bodySize.y * 0.02;
    }
    target.y -= bodySize.y * 0.06;

    if (!keys.includes("body")) {
      target.y -= focusSize.y * 0.22;
    }

    const framePadding = keys.includes("body") ? 0.8 : 0.52;
    const frameHeight = Math.max(
      focusSize.y / framePadding,
      focusSize.x / (aspect * framePadding),
      0.65,
    );
    const distance =
      frameHeight / (2 * Math.tan(THREE.MathUtils.degToRad(30) / 2));

    return {
      target,
      distance: THREE.MathUtils.clamp(
        distance,
        1.35,
        keys.includes("body") ? 10 : 6,
      ),
    };
  }, [
    focusKeySignature,
    organBounds,
    surfaceMeshes,
    viewportSize.height,
    viewportSize.width,
  ]);
  const focusTransition = useRef(null);
  const bodyWaveStartTime = useRef(null);

  useEffect(() => {
    if (!focusView) return;

    focusTransition.current = {
      target: focusView.target.clone(),
      camera: focusView.target
        .clone()
        .add(getBodyCameraOffset(focusView.distance)),
    };
  }, [focusView]);

  const abdominalDecal = useMemo(
    () => createAbdominalDecal(root, surfaceMeshes),
    [root, surfaceMeshes],
  );

  // Keep visibility controlled by the selected hub.
  useEffect(() => {
    const selectedKeys = new Set(highlightedKeys);

    selectedKeys.forEach((key) => {
      if (organOverlays[key] || additionalOrganOverlays.current[key]) return;

      additionalOrganOverlays.current[key] = createOrganOverlay(
        root,
        surfaceMeshes,
        organBounds[key],
        key,
      );
    });

    Object.entries(organOverlays).forEach(([key, overlay]) => {
      if (overlay) {
        overlay.visible = selectedKeys.has(key);
      }
    });

    Object.entries(additionalOrganOverlays.current).forEach(
      ([key, overlay]) => {
        if (overlay) {
          overlay.visible = selectedKeys.has(key);
        }
      },
    );
  }, [organOverlays, highlightedKeys, root, surfaceMeshes, organBounds]);

  useEffect(() => {
    if (abdominalDecal) {
      abdominalDecal.visible = showAbdominalGlow;
    }
  }, [abdominalDecal, showAbdominalGlow]);

  // Animate all glow targets through the same helper.
  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const transition = focusTransition.current;

    if (transition && state.controls) {
      const progress = 1 - Math.exp(-5 * delta);
      state.camera.position.lerp(transition.camera, progress);
      state.controls.target.lerp(transition.target, progress);
      state.controls.update();

      if (
        state.camera.position.distanceTo(transition.camera) < 0.01 &&
        state.controls.target.distanceTo(transition.target) < 0.01
      ) {
        focusTransition.current = null;
      }
    }

    let bodyWaveCenterY = bodyWaveRange.maxY;
    let bodyWaveIntensity = 0;
    if (highlightBody) {
      if (bodyWaveStartTime.current === null) bodyWaveStartTime.current = time;
      const progress = ((time - bodyWaveStartTime.current) / 8) % 1;
      const easedProgress = 0.5 - 0.5 * Math.cos(Math.PI * progress);
      bodyWaveCenterY =
        bodyWaveRange.maxY - easedProgress * bodyWaveRange.height;
      bodyWaveIntensity = 1.25 * Math.pow(Math.sin(Math.PI * progress), 1.4);
    } else {
      bodyWaveStartTime.current = null;
    }

    skinMeshes.forEach((mesh) => {
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];

      materials.forEach((material) => {
        if (!material?.isMeshPhysicalMaterial) return;

        material.emissive.set(highlightBody ? BODY_AURA_COLOR : "#79dbff75");

        material.emissiveIntensity = 0.05;
        material.opacity = 0.9;

        const waveUniforms = material.userData.bodyWaveUniforms;
        if (waveUniforms) {
          waveUniforms.centerY.value = bodyWaveCenterY;
          waveUniforms.width.value = bodyWaveRange.height * 0.09;
          waveUniforms.intensity.value = bodyWaveIntensity;
        }
      });
    });

    // Selected organs pulse with a top-to-bottom phase offset.
    [
      ...Object.values(organOverlays),
      ...Object.values(additionalOrganOverlays.current),
    ].forEach((overlay) => {
      if (!overlay || !overlay.visible) return;

      const centerY = new THREE.Box3()
        .setFromObject(overlay)
        .getCenter(new THREE.Vector3()).y;

      const bodyHeight = Math.max(
        new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).y,
        0.001,
      );

      const phase =
        ((root.position.y + bodyHeight - centerY) / bodyHeight) * Math.PI * 2;

      animateGlow(overlay, {
        time,
        speed: 2.5,
        phase,
        active: true,
        minOpacity: 0.15,
        maxOpacity: 1,
      });
    });

    // Abdominal glow uses the same pulse function.
    if (abdominalDecal?.visible) {
      animateGlow(abdominalDecal, {
        time,
        speed: 2.5,
        phase: Math.PI * 1.1,
        active: true,
        minOpacity: 0.1,
        maxOpacity: 1,
      });
    }
  });

  return (
    <>
      <primitive object={root} />
      {organMarkers.map(({ key, label, position, side }) => {
        const isActive = activeMarkerKeys.includes(key);

        return (
          <OrganMarker
            key={key}
            organKey={key}
            label={isActive ? activeHubName : label}
            side={side}
            position={position}
            active={isActive}
            onClick={() => onOrganSelect(key)}
          />
        );
      })}
    </>
  );
}

// --------------------------------------------------
// 7. MAIN BODY SCENE
// --------------------------------------------------

export default function BodyScene({
  highlightedKeys = [],
  markerKeys = [],
  activeMarkerKeys = [],
  focusKeys = [],
  activeHubName = "",
  highlightBody = false,
  showAbdominalGlow = false,
  onOrganSelect = () => { },
}) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: true,
      }}
      style={{
        background: "transparent",
      }}
    >
      <PerspectiveCamera
        makeDefault
        position={[
          Math.sin(BODY_VIEW_AZIMUTH) * 3.55,
          1.02,
          Math.cos(BODY_VIEW_AZIMUTH) * 3.55,
        ]}
        fov={30}
        near={0.05}
        far={50}
      />

      <hemisphereLight args={["#FFFFFF", "#ffffff", 1.2]} />

      {/* Main front light */}
      <directionalLight position={[0, 1.5, 5]} intensity={2.0} />

      {/* Left fill light */}
      <directionalLight position={[-3, 1.5, 3]} intensity={0.5} />

      {/* Right fill light */}
      <directionalLight position={[3, 1.5, 3]} intensity={0.5} />

      {/* Subtle rear separation light */}
      <directionalLight position={[0, 2, -3]} intensity={0.45} />
      <directionalLight position={[0, -3, 4]} intensity={2} />

      {/* Surrounding point lights keep glass highlights visible as the body turns. */}
      <pointLight
        position={[-2, 1.5, 2]}
        color="#e5ffff"
        intensity={5}
        distance={5}
      />
      <pointLight
        position={[2, 1.5, 2]}
        color="#ffffff"
        intensity={5}
        distance={5}
      />
      <pointLight
        position={[-2, 1.6, -2]}
        color="#d8ffff"
        intensity={5}
        distance={5}
      />
      <pointLight
        position={[2, 1.6, -2]}
        color="#ffffff"
        intensity={5}
        distance={5}
      />
      <pointLight
        position={[0, 2.7, 0]}
        color="#ffffff"
        intensity={3}
        distance={4}
      />
      <pointLight
        position={[0, -1, 0]}
        color="#d8ffff81"
        intensity={2}
        distance={4}
      />

      <BodyModel
        highlightedKeys={highlightedKeys}
        markerKeys={markerKeys}
        activeMarkerKeys={activeMarkerKeys}
        focusKeys={focusKeys}
        activeHubName={activeHubName}
        highlightBody={highlightBody}
        showAbdominalGlow={showAbdominalGlow}
        onOrganSelect={onOrganSelect}
      />

      <OrbitControls
        makeDefault
        target={BODY_TARGET}
        enableDamping
        enableZoom={false}
        enablePan={false}
        dampingFactor={0.08}
        minDistance={0.6}
        maxDistance={10}
        minPolarAngle={Math.PI / 2}
        maxPolarAngle={Math.PI / 2}
        rotateSpeed={0.7}
      />
    </Canvas>
  );
}

useGLTF.preload(MANNEQUIN_MODEL_URL);
