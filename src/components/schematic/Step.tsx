import clsx from "clsx";
import type { PropsWithChildren } from "react";
import { useSchematic } from "../../schematic/context";
import type { StepId } from "../../schematic/steps";
import { Figure } from "./Figure";

interface StepProps extends PropsWithChildren {
  step: StepId;
  /** Anchor, when the step can be linked to. */
  id?: string;
  /** Text beside the drawing or in a band below it. */
  layout?: "side" | "band";
  className?: string;
}

/** A stop on the way through the drawing. */
export const Step = ({
  step,
  id,
  layout = "side",
  className,
  children,
}: StepProps) => {
  const { immersive } = useSchematic();

  return (
    <div
      id={id}
      data-step={step}
      data-layout={layout}
      className={clsx("step", className)}
    >
      <div className="step__view">
        {!immersive ? <Figure step={step} /> : null}
        <div className="step__text" data-step-text>
          {children}
        </div>
      </div>
    </div>
  );
};
