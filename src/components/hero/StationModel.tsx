import { IsoBox, IsoPlane, IsoRack } from "../scene/IsoShapes";
import type { StationId } from "./pipeline";

/** Side of the square under every station, in tiles. */
const PLATFORM = 3.4;

/** Boxes are listed from the back to the front. */
const Body = ({ id }: { id: StationId }) => {
  switch (id) {
    case "code":
      // A stack of commits.
      return [0, 1, 2].map((layer) => (
        <IsoBox
          key={layer}
          x={0}
          y={0}
          z={layer * 17}
          width={1.9}
          depth={1.9}
          height={10}
          tone={layer === 2 ? "cyan" : "slate"}
        />
      ));
    case "build":
      // Container yard.
      return (
        <>
          <IsoBox
            x={0}
            y={-0.75}
            width={2.6}
            depth={1.1}
            height={30}
            tone="azure"
          />
          <IsoBox
            x={0}
            y={-0.75}
            z={32}
            width={2.6}
            depth={1.1}
            height={30}
            tone="cyan"
          />
          <IsoBox
            x={0}
            y={0.75}
            width={2.6}
            depth={1.1}
            height={30}
            tone="slate"
          />
        </>
      );
    case "infrastructure":
      return [
        [-0.7, -0.7],
        [0.7, -0.7],
        [-0.7, 0.7],
        [0.7, 0.7],
      ].map(([dx, dy], index) => (
        <IsoRack
          key={`${dx}:${dy}`}
          x={dx}
          y={dy}
          height={index === 0 ? 52 : 40}
          tone={index % 3 === 0 ? "violet" : "azure"}
        />
      ));
    case "cloud":
      return (
        <>
          <IsoRack
            x={-0.55}
            y={-0.55}
            width={1.6}
            depth={1.6}
            height={138}
            tone="azure"
          />
          <IsoRack x={0.95} y={-0.6} height={84} tone="cyan" />
          <IsoRack x={-0.6} y={0.95} height={62} tone="azure" />
          <IsoBox x={0.95} y={0.95} height={26} tone="slate" />
        </>
      );
    case "observability":
      // Bars of a chart.
      return [70, 34, 54, 22].map((height, index) => (
        <IsoBox
          key={height}
          x={-1.05 + index * 0.7}
          y={0}
          width={0.5}
          depth={1.5}
          height={height}
          tone={index % 2 === 0 ? "cyan" : "azure"}
        />
      ));
  }
};

/** Station centred on the scene origin. */
export const StationModel = ({ id }: { id: StationId }) => (
  <>
    <IsoPlane
      x={-PLATFORM / 2}
      y={-PLATFORM / 2}
      width={PLATFORM}
      depth={PLATFORM}
      stroke="rgba(72,165,255,0.6)"
      fill="#0a1b31"
    />
    <g className="hero-pipeline__body">
      <Body id={id} />
    </g>
  </>
);
