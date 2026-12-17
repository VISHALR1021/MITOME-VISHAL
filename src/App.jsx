import { useEffect, useRef, useState } from "react";
import BodyScene from "./BodyScene";
import bodyMap from "./hubs.json";

const anatomicalHubOrder = [
  "Immunity",
  "Brain",
  "Cardiovascular",
  "Metabolism",
  "Skin",
  "Mood",
  "Glucose",
  "Recovery",
  "Digestion",
  "Longevity",
  "Hormones",
];
const hubsByAnatomicalOrder = [...bodyMap.hubs].sort(
  (first, second) =>
    anatomicalHubOrder.indexOf(first.name) -
    anatomicalHubOrder.indexOf(second.name),
);
const organMarkerKeys = [
  ...new Set(
    bodyMap.hubs.flatMap((hub) => {
      const organKeys = Array.isArray(hub.organ.key)
        ? hub.organ.key
        : [hub.organ.key];
      const additionalKeys = (hub.organ.additionalHighlights ?? []).map(
        (highlight) => highlight.key,
      );

      return [...organKeys, ...additionalKeys];
    }),
  ),
];
const preferredHubOrder = [
  "Recovery",
  "Brain",
  "Cardiovascular",
  "Metabolism",
  "Digestion",
  "Hormones",
  "Glucose",
];
const organHubByKey = new Map();

preferredHubOrder.forEach((hubName) => {
  const hub = bodyMap.hubs.find((item) => item.name === hubName);
  if (!hub) return;

  const organKeys = Array.isArray(hub.organ.key)
    ? hub.organ.key
    : [hub.organ.key];
  const additionalKeys = (hub.organ.additionalHighlights ?? []).map(
    (highlight) => highlight.key,
  );

  [...organKeys, ...additionalKeys].forEach((key) => {
    if (!organHubByKey.has(key)) organHubByKey.set(key, hubName);
  });
});

export default function App() {
  const [activeHubName, setActiveHubName] = useState("Immunity");
  const [selectedOrganKey, setSelectedOrganKey] = useState(null);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const activeHubIndexRef = useRef(
    hubsByAnatomicalOrder.findIndex((hub) => hub.name === "Immunity"),
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setIsModelLoading(false), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  const activeHub =
    hubsByAnatomicalOrder.find((hub) => hub.name === activeHubName) ??
    hubsByAnatomicalOrder[0];
  const activeHubOrderIndex = hubsByAnatomicalOrder.findIndex(
    (hub) => hub.name === activeHub.name,
  );
  const hubProgress =
    hubsByAnatomicalOrder.length > 1
      ? Math.round(
          (activeHubOrderIndex / (hubsByAnatomicalOrder.length - 1)) * 100,
        )
      : 100;
  const activeOrgan = activeHub?.organ ?? { key: "body", label: "Full Body" };
  const hubOrganKeys = Array.isArray(activeOrgan.key)
    ? activeOrgan.key
    : [activeOrgan.key];
  const isSelectedGlucoseOrgan =
    activeHub.name === "Glucose" && hubOrganKeys.includes(selectedOrganKey);
  const activeOrganKeys =
    selectedOrganKey && !isSelectedGlucoseOrgan
      ? [selectedOrganKey]
      : hubOrganKeys;
  const activeMarkerKeys = selectedOrganKey
    ? [selectedOrganKey]
    : [hubOrganKeys[0]];
  const highlightBody = activeOrganKeys.includes("body");
  const focusKeys =
    selectedOrganKey && !isSelectedGlucoseOrgan
      ? [selectedOrganKey]
      : [
          ...hubOrganKeys,
          ...(activeOrgan.additionalHighlights ?? []).map(
            (highlight) => highlight.key,
          ),
        ];

  const chooseHub = (hubName) => {
    activeHubIndexRef.current = Math.max(
      hubsByAnatomicalOrder.findIndex((hub) => hub.name === hubName),
      0,
    );
    setActiveHubName(hubName);
    setSelectedOrganKey(null);
  };

  const chooseOrgan = (organKey) => {
    const hubName = organHubByKey.get(organKey);
    if (hubName) {
      activeHubIndexRef.current = hubsByAnatomicalOrder.findIndex(
        (hub) => hub.name === hubName,
      );
      setActiveHubName(hubName);
    }
    setSelectedOrganKey(organKey);
  };

  useEffect(() => {
    let accumulatedDelta = 0;
    let accumulatedDirection = 0;
    let wheelTimeout;

    const handleWheel = (event) => {
      if (event.ctrlKey || event.deltaY === 0) return;

      const mainContent = document.querySelector(".main-content");
      if (!mainContent) return;

      const mainContentTop = mainContent.getBoundingClientRect().top;
      if (mainContentTop > 1) {
        if (event.deltaY > 0 && event.deltaY >= mainContentTop) {
          event.preventDefault();
          window.scrollBy(0, mainContentTop);
        }
        return;
      }

      const direction = Math.sign(event.deltaY);
      const nextHubIndex = activeHubIndexRef.current + direction;
      if (nextHubIndex < 0 || nextHubIndex >= hubsByAnatomicalOrder.length) {
        window.clearTimeout(wheelTimeout);
        accumulatedDelta = 0;
        accumulatedDirection = 0;
        return;
      }

      event.preventDefault();
      if (direction !== accumulatedDirection) {
        accumulatedDelta = 0;
        accumulatedDirection = direction;
      }
      accumulatedDelta += Math.abs(event.deltaY);
      window.clearTimeout(wheelTimeout);
      wheelTimeout = window.setTimeout(() => {
        if (accumulatedDelta >= 20) {
          const nextIndex = Math.min(
            Math.max(activeHubIndexRef.current + accumulatedDirection, 0),
            hubsByAnatomicalOrder.length - 1,
          );

          if (nextIndex !== activeHubIndexRef.current) {
            activeHubIndexRef.current = nextIndex;
            setActiveHubName(hubsByAnatomicalOrder[nextIndex].name);
            setSelectedOrganKey(null);
          }
        }

        accumulatedDelta = 0;
        accumulatedDirection = 0;
      }, 100);
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.clearTimeout(wheelTimeout);
    };
  }, []);

  return (
    <main className="page">
      <section className="mito-section" aria-labelledby="mito-heading">
        <div className="mito-heading">
          <h2 id="mito-heading">Everything starts in the mitochondria</h2>
          <p>
            Mitochondria produce the energy every cell depends on. When they
            work well, the effects reach your skin, brain, gut, hormones and
            heart. Explore how one organelle connects to all the systems that
            matter most to your health.
          </p>
        </div>
      </section>

      <section className="main-content" aria-label="Main Content">
        <header className="hub-header">
          <nav className="hub-nav" aria-label="Biological hubs">
            {hubsByAnatomicalOrder.map((hub) => {
              const isActive = activeHubName === hub.name;

              return (
                <button
                  key={hub.name}
                  type="button"
                  className={`hub-tab ${isActive ? "active" : ""}`}
                  onClick={() => chooseHub(hub.name)}
                  aria-pressed={isActive}
                >
                  {hub.name}
                </button>
              );
            })}
          </nav>
          <div
            className="hub-progress"
            role="progressbar"
            aria-label="Hub walkthrough progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={hubProgress}
            aria-valuetext={`${activeHub.name}, hub ${activeHubOrderIndex + 1} of ${hubsByAnatomicalOrder.length}`}
          >
            <div
              className="hub-progress-fill"
              style={{ width: `${hubProgress}%` }}
            />
          </div>
        </header>

        <div className="workspace">
          <div className="hub-heading">
            <h1>{activeHub.name}</h1>
          </div>

          <aside
            className="listings-panel"
            aria-label={`${activeHub.name} listings`}
          >
            <div className="hub-listings">
              {(activeHub?.listings ?? []).map((listing) => (
                <span key={listing} className="listing-pill">
                  {listing}
                </span>
              ))}
            </div>
          </aside>

          <section className="viewer-column" aria-label="Interactive body map">
            <div
              className={`viewer-shell ${isModelLoading ? "is-loading" : ""} ${
                highlightBody ? "is-body-highlighted" : ""
              }`}
              data-theme="light"
            >
              <BodyScene
                highlightedKeys={highlightBody ? [] : activeOrganKeys}
                highlightBody={highlightBody}
                markerKeys={organMarkerKeys}
                activeMarkerKeys={activeMarkerKeys}
                focusKeys={focusKeys}
                activeHubName={activeHub.name}
                showAbdominalGlow={
                  activeHub?.name === "Hormones" ||
                  selectedOrganKey === "abdomen"
                }
                onOrganSelect={chooseOrgan}
              />

              {isModelLoading && (
                <div
                  className="body-loader"
                  role="status"
                  aria-label="Loading 3D body"
                >
                  <div className="body-loader-spinner" />
                  <span>Loading body...</span>
                </div>
              )}
            </div>
          </section>
        </div>
      </section>
      <div className="main-content-scroll-buffer" aria-hidden="true" />
    </main>
  );
}
