import { createContext, useContext } from "react";
import { initialSelection, type Selection } from "./steps";
import type { World } from "./world";
import type { ProjectSlug } from "../data/projects";

interface SchematicState {
  world: World | null;
  /** Wide screens fly over one drawing, narrow ones show it step by step. */
  immersive: boolean;
  selection: Selection;
  select: (slug: ProjectSlug, resource: string) => void;
  course: string | null;
  setCourse: (course: string | null) => void;
}

export const SchematicContext = createContext<SchematicState>({
  world: null,
  immersive: false,
  selection: initialSelection,
  select: () => undefined,
  course: null,
  setCourse: () => undefined,
});

export const useSchematic = () => useContext(SchematicContext);
