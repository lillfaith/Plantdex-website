"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Rarity } from "@/lib/types";
import { CARD_FOIL } from "@/lib/card-foil";
import { haptic } from "@/lib/haptics";
import {
  bandStop,
  edgeSides,
  leanDegrees,
  needsTiltPermission,
  requestTiltPermission,
  shouldTick,
  smooth,
  tiltFromOrientation,
  tiltSupported,
  type Tilt,
} from "@/lib/card-tilt";

const STORAGE_KEY = "plantdex.card-tilt.v1";

/**
 * A card that leans with the phone. On the foil tiers a holographic edge appears around the card once it is tipped enough (and fades as it comes level), with a light haptic tick each time the sweep crosses a stop.
 *
 * Nothing here moves on its own: the lean is the player's own movement, read from the phone's orientation sensor, and a card held still is still and
 * silent. Position is written straight onto the element's custom properties (no React state per frame). Under `prefers-reduced-motion` the wrapper does
 * nothing at all, and the edge and ticks exist only for the tiers that already carry foil (`CARD_FOIL`); a Common card tilts without either.
 *
 * iOS asks first: the sensor is only read after the player's first tap on the card (no extra button or label) and the system prompt it raises (the app's motion usage string says the
 * readings stay on the phone). The choice is remembered so a returning player's card simply leans.
 */
export function CardTilt({
  rarity,
  children,
}: {
  rarity: Rarity;
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement | null>(null);
  const [offer, setOffer] = useState(false);
  const [running, setRunning] = useState(false);
  const [cardNode, setCardNode] = useState<HTMLElement | null>(null);
  const holo = Boolean(CARD_FOIL[rarity]);

  /* eslint-disable react-hooks/set-state-in-effect -- the sensor, reduced-motion and storage exist only on the client; deciding after mount avoids a hydration mismatch */
  useEffect(() => {
    if (typeof window === "undefined") return;
    let reduced = false;
    try {
      reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      reduced = false;
    }
    if (reduced || !tiltSupported()) return;
    if (needsTiltPermission()) {
      let remembered = false;
      try {
        remembered = window.localStorage.getItem(STORAGE_KEY) === "on";
      } catch {
        remembered = false;
      }
      // A remembered choice starts listening at once; if the system wants another tap the sensor stays quiet and the offer is shown after a moment.
      if (remembered) setRunning(true);
      const timer = setTimeout(() => setOffer(true), remembered ? 1200 : 0);
      return () => clearTimeout(timer);
    }
    setRunning(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // The edge is drawn INSIDE the card's own box (so it leans with the card and never wraps the Front/Back controls); it is a portal into that element.
  useEffect(() => {
    setCardNode(
      host.current?.querySelector<HTMLElement>(".flip-scene") ?? null,
    );
  }, []);

  useEffect(() => {
    if (!running) return;
    const root = host.current;
    // The lean and the edge belong to the CARD itself (the flip scene), not to the Front/Back controls beneath it.
    const node = root?.querySelector<HTMLElement>(".flip-scene") ?? root;
    if (!node) return;
    let neutral: { beta: number; gamma: number } | null = null;
    let current: Tilt = { x: 0, y: 0 };
    let stop = bandStop(0);
    let lastTick = 0;
    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;
      neutral ??= { beta: event.beta, gamma: event.gamma };
      current = smooth(
        current,
        tiltFromOrientation(event.beta, event.gamma, neutral),
      );
      const lean = leanDegrees(current);
      node.style.setProperty("--tilt-x", current.x.toFixed(3));
      node.style.setProperty("--tilt-y", current.y.toFixed(3));
      node.style.setProperty(
        "--tilt-mag",
        Math.min(1, Math.hypot(current.x, current.y)).toFixed(3),
      );
      if (holo) {
        const sides = edgeSides(current);
        node.style.setProperty("--edge-l", sides.left.toFixed(3));
        node.style.setProperty("--edge-r", sides.right.toFixed(3));
        node.style.setProperty("--edge-t", sides.top.toFixed(3));
        node.style.setProperty("--edge-b", sides.bottom.toFixed(3));
      }
      node.style.transform = `perspective(900px) rotateX(${lean.rotateX.toFixed(2)}deg) rotateY(${lean.rotateY.toFixed(2)}deg)`;
      // The sensor has spoken, so the offer is not needed any more.
      setOffer(false);
      if (!holo) return;
      const next = bandStop(current.x);
      const now = Date.now();
      if (shouldTick(stop, next, now, lastTick)) {
        lastTick = now;
        haptic("tap");
      }
      stop = next;
    };
    window.addEventListener("deviceorientation", onOrientation);
    return () => {
      window.removeEventListener("deviceorientation", onOrientation);
      node.style.transform = "";
    };
  }, [running, holo]);

  async function enable() {
    const granted = await requestTiltPermission();
    try {
      window.localStorage.setItem(STORAGE_KEY, granted ? "on" : "off");
    } catch {
      /* the choice is just not remembered */
    }
    if (granted) {
      setOffer(false);
      setRunning(true);
    }
  }

  return (
    <div data-card-tilt="true">
      <div
        ref={host}
        className="card-tilt-host relative"
        data-holo={holo ? "true" : undefined}
        onClick={offer ? () => void enable() : undefined}
      >
        {children}
      </div>
      {holo && running && cardNode && createPortal(<HoloEdge />, cardNode)}
    </div>
  );
}

/** Four foil edges, one per side of the card, each lit only by `--edge-*` (set from the tilt) and clipped to its own side. Decorative, non-interactive. */
function HoloEdge() {
  return (
    <span aria-hidden="true" data-holo-edge="true" className="holo-edge">
      <span className="holo-side holo-side-l">
        <i />
      </span>
      <span className="holo-side holo-side-r">
        <i />
      </span>
      <span className="holo-side holo-side-t">
        <i />
      </span>
      <span className="holo-side holo-side-b">
        <i />
      </span>
    </span>
  );
}
