import { expertiseCategories } from "../data/expertise";
import { projects, type ProjectSlug } from "../data/projects";
import { fit, type Bounds, type Camera, type Frame } from "./camera";
import { baseLook, weights, type Look } from "./look";
import {
  resourceKey,
  ROW_WIDTH,
  TRUNK_Y,
  union,
  type GroupId,
  type World,
} from "./world";

export type StepId =
  | "home"
  | "about"
  | "projects"
  | ProjectSlug
  | `${ProjectSlug}-parts`
  | `expertise-${(typeof expertiseCategories)[number]["id"]}`
  | "experience-implementation"
  | "experience-devops"
  | "experience-lecturer"
  | "credentials"
  | "academic"
  | "contact";

export interface Pose {
  camera: Camera;
  look: Look;
}

export type Selection = Record<ProjectSlug, string>;

export const initialSelection = Object.fromEntries(
  projects.map(({ slug, topology }) => [slug, topology.initialResource]),
) as Selection;

interface PoseContext {
  world: World;
  frame: Frame;
  selection: Selection;
  /** Course pointed at in the list. */
  course?: string | null;
  /** Narrow screens show one drawing per step and turn it to fit. */
  compact?: boolean;
}

const roles: GroupId[] = ["implementation", "devops", "lecturer"];

const rowBounds = (y0: number): Bounds => ({
  x0: 0,
  x1: ROW_WIDTH,
  y0,
  y1: TRUNK_Y,
  height: 5,
});

const pad = (bounds: Bounds, by: number): Bounds => ({
  x0: bounds.x0 - by,
  x1: bounds.x1 + by,
  y0: bounds.y0 - by,
  y1: bounds.y1 + by,
  height: bounds.height,
});

const projectYaw = (slug: ProjectSlug) =>
  projects.findIndex((project) => project.slug === slug) % 2 === 0 ? 34 : -34;

/** Camera and emphasis for a step of the journey. */
export const poseOf = (step: StepId, context: PoseContext): Pose => {
  const { world, frame, selection, course, compact } = context;
  const unbuilt = weights(roles);
  const pose = (
    bounds: Bounds,
    yaw: number,
    pitch: number,
    look: Partial<Look> = {},
  ): Pose => ({
    camera: fit(bounds, yaw, pitch, frame),
    look: { ...baseLook, flat: unbuilt, ...look },
  });

  if (step === "home") {
    return compact
      ? pose(union(world.bounds.guestbook, world.bounds.aftory), 52, 36)
      : pose(rowBounds(0), 0, 58, { name: 1 });
  }

  if (step === "about") {
    return pose(union(world.bounds.guestbook, world.bounds.network), 40, 24, {
      name: 1,
    });
  }

  if (step === "projects") {
    return pose(rowBounds(22), compact ? -60 : -20, 40);
  }

  const project = projects.find(
    ({ slug }) => step === slug || step === `${slug}-parts`,
  );
  if (project) {
    const { slug } = project;
    const bounds = world.bounds[slug];
    const travelled = (bounds.x0 + 2) / ROW_WIDTH;

    if (step === slug) {
      return pose(pad(bounds, 1), projectYaw(slug), 36, {
        labels: weights([slug]),
        travelled,
      });
    }

    const id = resourceKey(slug, selection[slug]);
    const solid = world.solids.find((candidate) => candidate.id === id)!;
    const exploded = solid.plates.length > 0;
    const reach = exploded ? 3 : 4.8;
    return pose(
      {
        x0: solid.x - reach,
        x1: solid.x + reach,
        y0: solid.y - reach,
        y1: solid.y + reach,
        height: exploded ? solid.height + solid.plates.length * 1.5 : 5,
      },
      -projectYaw(slug) * 0.85,
      30,
      {
        labels: weights([slug]),
        numbers: weights([slug]),
        accent: weights([id]),
        exploded: exploded ? weights([id]) : {},
        travelled,
      },
    );
  }

  const skill = expertiseCategories.findIndex(
    ({ id }) => step === `expertise-${id}`,
  );
  if (skill >= 0) {
    return pose(rowBounds(22), compact ? 60 : -12 + skill * 8, 48, {
      accent: weights(expertiseCategories[skill].evidence),
      evidence: 1,
      travelled: 1,
    });
  }

  if (step === "academic") {
    return pose(pad(world.bounds.education, 1), 38, 40, {
      labels: weights(["education"]),
      flat: {},
      travelled: 1,
    });
  }

  if (step === "credentials") {
    return pose(
      union(world.bounds.certifications, world.bounds.courses),
      -30,
      30,
      {
        flat: {},
        accent: course ? weights([course]) : {},
        labels: weights(["courses"]),
        travelled: 1,
      },
    );
  }

  if (step === "contact") {
    return pose({ ...rowBounds(-3), y1: 111 }, 0, 64, {
      flat: {},
      name: compact ? 0 : 1,
      travelled: 1,
    });
  }

  // The remaining steps build the career one role at a time.
  const stage = roles.findIndex((role) => step === `experience-${role}`);
  const built = roles.slice(0, stage + 1);
  const { implementation, devops, lecturer } = world.bounds;
  const area = [
    implementation,
    pad(union(devops, { ...devops, x0: devops.x0 - 14 }), 1),
    pad({ ...union(devops, lecturer), x0: devops.x0 - 26 }, 1),
  ][stage];

  return pose(area, [-10, 24, -14][stage], [38, 34, 46][stage], {
    flat: weights(roles.filter((role) => !built.includes(role))),
    labels: weights([roles[stage]]),
    accent: weights([roles[stage]]),
    travelled: 1,
  });
};
