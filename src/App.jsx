import { useEffect, useRef, useState } from "react";
import BodyScene from "./BodyScene";
import bodyMap from "./hubs.json";

const HUB_DISPLAY_ORDER = [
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
const ORGAN_HUB_PRIORITY = [
  "Recovery",
  "Brain",
  "Cardiovascular",
  "Metabolism",
  "Digestion",
  "Hormones",
  "Glucose",
];
const MIN_WHEEL_DELTA = 20;
const WHEEL_IDLE_DELAY = 100;
const TOUCH_SWIPE_THRESHOLD = 40;
const PHONE_AND_TABLET_QUERY = "(max-width: 1024px)";
const MOBILE_LAYOUT_QUERY = "(max-width: 900px)";

function getHubOrganKeys(hub) {
  return Array.isArray(hub.organ.key) ? hub.organ.key : [hub.organ.key];
}

function getHubMarkerKeys(hub) {
  const additionalKeys = (hub.organ.additionalHighlights ?? []).map(
    (highlight) => highlight.key,
  );

  return [...getHubOrganKeys(hub), ...additionalKeys];
}

const orderedHubs = [...bodyMap.hubs].sort(
  (first, second) =>
    HUB_DISPLAY_ORDER.indexOf(first.name) -
    HUB_DISPLAY_ORDER.indexOf(second.name),
);
if (orderedHubs.length === 0) {
  throw new Error("No hubs are configured in src/hubs.json.");
}

const allOrganMarkerKeys = [
  ...new Set(bodyMap.hubs.flatMap(getHubMarkerKeys)),
];
const organHubByKey = new Map();

ORGAN_HUB_PRIORITY.forEach((hubName) => {
  const hub = bodyMap.hubs.find((item) => item.name === hubName);
  if (!hub) return;

  getHubMarkerKeys(hub).forEach((key) => {
    if (!organHubByKey.has(key)) organHubByKey.set(key, hubName);
  });
});

export default function App() {
  const [activeHubName, setActiveHubName] = useState("Immunity");
  const [selectedOrganKey, setSelectedOrganKey] = useState(null);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const hubNavRef = useRef(null);
  const hubNavDragRef = useRef({
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    hasDragged: false,
  });
  const suppressHubClickRef = useRef(false);
  const workspaceTouchStartRef = useRef(null);
  const activeHubIndexRef = useRef(
    orderedHubs.findIndex((hub) => hub.name === "Immunity"),
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setIsModelLoading(false), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  const activeHub =
    orderedHubs.find((hub) => hub.name === activeHubName) ?? orderedHubs[0];
  const activeHubIndex = orderedHubs.findIndex(
    (hub) => hub.name === activeHub.name,
  );
  const activeHubProgress =
    orderedHubs.length > 1
      ? Math.round((activeHubIndex / (orderedHubs.length - 1)) * 100)
      : 100;
  const hubOrganKeys = getHubOrganKeys(activeHub);
  const isSelectedGlucoseOrgan =
    activeHub.name === "Glucose" && hubOrganKeys.includes(selectedOrganKey);
  const highlightedOrganKeys =
    selectedOrganKey && !isSelectedGlucoseOrgan
      ? [selectedOrganKey]
      : hubOrganKeys;
  const activeOrganMarkerKeys = selectedOrganKey
    ? [selectedOrganKey]
    : [hubOrganKeys[0]];
  const isFullBodyHighlighted = highlightedOrganKeys.includes("body");
  const cameraFocusKeys =
    selectedOrganKey && !isSelectedGlucoseOrgan
      ? [selectedOrganKey]
      : getHubMarkerKeys(activeHub);
  const viewerClassName = [
    "viewer-shell",
    isModelLoading && "is-loading",
    isFullBodyHighlighted && "is-body-highlighted",
  ]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    if (!window.matchMedia(PHONE_AND_TABLET_QUERY).matches) return;

    const nav = hubNavRef.current;
    const activeTab = nav?.querySelector(".hub-tab.active");
    if (!nav || !activeTab) return;

    const navBounds = nav.getBoundingClientRect();
    const activeTabBounds = activeTab.getBoundingClientRect();
    nav.scrollTo({
      left:
        nav.scrollLeft +
        activeTabBounds.left -
        navBounds.left +
        activeTabBounds.width / 2 -
        nav.clientWidth / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }, [activeHubName]);

  const selectHub = (hubName) => {
    activeHubIndexRef.current = Math.max(
      orderedHubs.findIndex((hub) => hub.name === hubName),
      0,
    );
    setActiveHubName(hubName);
    setSelectedOrganKey(null);
  };

  const handleWorkspaceTouchStart = (event) => {
    const touch = event.touches[0];
    workspaceTouchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
    };
  };

  const handleWorkspaceTouchEnd = (event) => {
    const start = workspaceTouchStartRef.current;
    workspaceTouchStartRef.current = null;
    if (!start) return;

    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (
      Math.abs(deltaY) < TOUCH_SWIPE_THRESHOLD ||
      Math.abs(deltaY) <= Math.abs(deltaX)
    ) {
      return;
    }

    const direction = deltaY < 0 ? 1 : -1;
    const nextHubIndex = activeHubIndexRef.current + direction;
    if (nextHubIndex < 0 || nextHubIndex >= orderedHubs.length) return;

    selectHub(orderedHubs[nextHubIndex].name);
  };

  const selectOrgan = (organKey) => {
    const hubName = organHubByKey.get(organKey);
    if (hubName) {
      activeHubIndexRef.current = orderedHubs.findIndex(
        (hub) => hub.name === hubName,
      );
      setActiveHubName(hubName);
    }
    setSelectedOrganKey(organKey);
  };

  const handleHubNavPointerDown = (event) => {
    if (
      !window.matchMedia(PHONE_AND_TABLET_QUERY).matches ||
      event.pointerType !== "mouse" ||
      event.button !== 0
    ) {
      return;
    }

    suppressHubClickRef.current = false;
    hubNavDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: event.currentTarget.scrollLeft,
      hasDragged: false,
    };

    const captureTarget =
      event.target instanceof HTMLElement ? event.target : event.currentTarget;
    captureTarget.setPointerCapture(event.pointerId);
  };

  const handleHubNavPointerMove = (event) => {
    const drag = hubNavDragRef.current;
    if (drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    if (Math.abs(deltaX) > 4) drag.hasDragged = true;
    if (!drag.hasDragged) return;

    event.currentTarget.scrollLeft = drag.startScrollLeft - deltaX;
    event.preventDefault();
  };

  const handleHubNavPointerUp = (event) => {
    const drag = hubNavDragRef.current;
    if (drag.pointerId !== event.pointerId) return;

    if (drag.hasDragged) {
      suppressHubClickRef.current = true;
      window.setTimeout(() => {
        suppressHubClickRef.current = false;
      }, 250);
    }
    drag.pointerId = null;
  };

  const handleHubNavPointerCancel = () => {
    hubNavDragRef.current.pointerId = null;
  };

  const handleHubNavClickCapture = (event) => {
    if (!suppressHubClickRef.current) return;

    event.preventDefault();
    event.stopPropagation();
    suppressHubClickRef.current = false;
  };

  useEffect(() => {
    let wheelDelta = 0;
    let wheelDirection = 0;
    let wheelIdleTimer;

    const handleWheel = (event) => {
      if (event.ctrlKey || event.deltaY === 0) return;

      const mainSection = document.querySelector(".body-map-experience");
      if (!mainSection) return;

      const isMobileLayout = window.matchMedia(MOBILE_LAYOUT_QUERY).matches;
      if (isMobileLayout) {
        if (!mainSection.contains(event.target)) return;
      } else {
        const mainSectionTop = mainSection.getBoundingClientRect().top;
        if (mainSectionTop > 1) {
          if (event.deltaY > 0 && event.deltaY >= mainSectionTop) {
            event.preventDefault();
            window.scrollBy(0, mainSectionTop);
          }
          return;
        }
      }

      const direction = Math.sign(event.deltaY);
      const nextHubIndex = activeHubIndexRef.current + direction;
      if (nextHubIndex < 0 || nextHubIndex >= orderedHubs.length) {
        window.clearTimeout(wheelIdleTimer);
        wheelDelta = 0;
        wheelDirection = 0;
        return;
      }

      if (!isMobileLayout) event.preventDefault();
      if (direction !== wheelDirection) {
        wheelDelta = 0;
        wheelDirection = direction;
      }
      wheelDelta += Math.abs(event.deltaY);
      window.clearTimeout(wheelIdleTimer);
      wheelIdleTimer = window.setTimeout(() => {
        if (wheelDelta >= MIN_WHEEL_DELTA) {
          const nextIndex = Math.min(
            Math.max(activeHubIndexRef.current + wheelDirection, 0),
            orderedHubs.length - 1,
          );

          if (nextIndex !== activeHubIndexRef.current) {
            activeHubIndexRef.current = nextIndex;
            setActiveHubName(orderedHubs[nextIndex].name);
            setSelectedOrganKey(null);
          }
        }

        wheelDelta = 0;
        wheelDirection = 0;
      }, WHEEL_IDLE_DELAY);
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.clearTimeout(wheelIdleTimer);
    };
  }, []);

  return (
    <main className="body-map-page">
      <section className="mito-section" aria-labelledby="mito-heading">
        <header className="mito-heading">
          <h2 id="mito-heading">Everything starts in the mitochondria</h2>
          <p>
            Mitochondria produce the energy every cell depends on. When they
            work well, the effects reach your skin, brain, gut, hormones and
            heart. Explore how one organelle connects to all the systems that
            matter most to your health.
          </p>
        </header>
      </section>

      <section
        className="body-map-experience"
        aria-label="Body system exploration"
      >
        <header className="hub-header">
          <nav
            ref={hubNavRef}
            className="hub-nav"
            aria-label="Biological hubs"
            onPointerDown={handleHubNavPointerDown}
            onPointerMove={handleHubNavPointerMove}
            onPointerUp={handleHubNavPointerUp}
            onPointerCancel={handleHubNavPointerCancel}
            onClickCapture={handleHubNavClickCapture}
          >
            {orderedHubs.map((hub) => {
              const isActive = activeHubName === hub.name;

              return (
                <button
                  key={hub.name}
                  type="button"
                  className={`hub-tab ${isActive ? "active" : ""}`}
                  onClick={() => selectHub(hub.name)}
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
            aria-valuenow={activeHubProgress}
            aria-valuetext={`${activeHub.name}, hub ${activeHubIndex + 1} of ${orderedHubs.length}`}
          >
            <div
              className="hub-progress-fill"
              style={{ width: `${activeHubProgress}%` }}
            />
          </div>
        </header>

        <div
          className="body-map-workspace"
          onTouchStart={handleWorkspaceTouchStart}
          onTouchEnd={handleWorkspaceTouchEnd}
        >
          <header className="hub-heading">
            <h1>{activeHub.name}</h1>
          </header>

          <aside
            className="listings-panel"
            aria-label={`${activeHub.name} listings`}
          >
            <ul className="hub-listings">
              {activeHub.listings.map((listing) => (
                <li key={listing} className="listing-pill">
                  {listing}
                </li>
              ))}
            </ul>
          </aside>

          <section className="viewer-column" aria-label="Interactive body map">
            <div className={viewerClassName}>
              <BodyScene
                highlightedOrganKeys={
                  isFullBodyHighlighted ? [] : highlightedOrganKeys
                }
                highlightFullBody={isFullBodyHighlighted}
                organMarkerKeys={allOrganMarkerKeys}
                activeOrganMarkerKeys={activeOrganMarkerKeys}
                cameraFocusKeys={cameraFocusKeys}
                activeHubName={activeHub.name}
                showAbdominalGlow={
                  activeHub.name === "Hormones" ||
                  selectedOrganKey === "abdomen"
                }
                onOrganSelect={selectOrgan}
              />

              {isModelLoading && (
                <div
                  className="body-loader"
                  role="status"
                  aria-label="Loading 3D body"
                >
                  <div className="body-loader-spinner" aria-hidden="true" />
                  <span>Loading body...</span>
                </div>
              )}
            </div>
          </section>
        </div>
      </section>
      <div className="body-map-experience-scroll-buffer" aria-hidden="true" />
    </main>
  );
}
