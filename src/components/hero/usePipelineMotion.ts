import { useEffect, type RefObject } from "react";
import type { IsoPoint } from "../../lib/iso";

interface PipelineMotion {
  parcelRef: RefObject<HTMLDivElement | null>;
  stationRefs: RefObject<(HTMLDivElement | null)[]>;
  /** Portrait and stations, in percent of the scene width. */
  stops: IsoPoint[];
  enabled: boolean;
  running: boolean;
}

/** Time from one station to the next, including the stop. */
const LEG_MS = 1700;
const TRAVEL_SHARE = 0.68;
const PAUSE_LEGS = 0.6;
/** The parcel sets off when the scene has assembled itself. */
const BUILD_MS = 1800;

/**
 * Only transform and opacity change, so the browser runs the whole loop on
 * the compositor and the main thread stays idle.
 */
export const usePipelineMotion = ({
  parcelRef,
  stationRefs,
  stops,
  enabled,
  running,
}: PipelineMotion) => {
  useEffect(() => {
    const parcel = parcelRef.current;
    if (!enabled || !running || !parcel || !("animate" in parcel)) {
      return;
    }

    const legs = stops.length - 1;
    const total = legs + PAUSE_LEGS;
    const timing = {
      duration: total * LEG_MS,
      delay: BUILD_MS,
      iterations: Infinity,
    };
    const at = ({ x, y }: IsoPoint) => `translate(${x}cqw, ${y}cqw)`;

    const animations = [
      parcel.animate(
        [
          ...stops.slice(0, legs).flatMap((stop, leg) => [
            {
              offset: leg / total,
              transform: at(stop),
              opacity: 1,
              easing: "ease-in-out",
            },
            {
              offset: (leg + TRAVEL_SHARE) / total,
              transform: at(stops[leg + 1]),
              opacity: 1,
            },
          ]),
          { offset: 1, transform: at(stops[legs]), opacity: 1 },
        ],
        timing,
      ),
      ...stationRefs.current.flatMap((station, index) => {
        if (!station) {
          return [];
        }
        const arrival = index + TRAVEL_SHARE * 0.88;
        const rest = "translateY(0)";
        return station.animate(
          [
            { offset: 0, transform: rest },
            { offset: arrival / total, transform: rest, easing: "ease-out" },
            {
              offset: (arrival + 0.16) / total,
              transform: "translateY(-10px)",
            },
            {
              offset: (arrival + 0.4) / total,
              transform: "translateY(-10px)",
              easing: "ease-in-out",
            },
            { offset: (arrival + 0.7) / total, transform: rest },
            { offset: 1, transform: rest },
          ],
          timing,
        );
      }),
    ];

    return () => animations.forEach((animation) => animation.cancel());
  }, [enabled, parcelRef, running, stationRefs, stops]);
};
