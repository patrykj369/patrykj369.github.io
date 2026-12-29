import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import App from "./App";
import { cargoOf } from "./data/cargo";
import { expertiseCategories } from "./data/expertise";
import { projects } from "./data/projects";
import i18n, { resolveInitialLanguage } from "./i18n";
import enTranslations from "./i18n/locales/en.json";
import plTranslations from "./i18n/locales/pl.json";
import {
  createFlight,
  HEIGHT,
  toWindow,
  type Berth,
  type Flight,
  type FlightView,
  type Moment,
} from "./sky/flight";
import {
  BOX,
  buildAirport,
  buildBoxShadow,
  buildContainer,
  buildParachute,
  buildPlane,
  buildPlaneShadow,
  buildScrap,
  STRIDE,
} from "./sky/plane";

const collectLeafPaths = (
  value: unknown,
  parentPath = "",
  output: string[] = [],
) => {
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      collectLeafPaths(item, `${parentPath}[${index}]`, output);
    });
    return output;
  }

  if (value && typeof value === "object") {
    Object.entries(value as Record<string, unknown>).forEach(
      ([key, nested]) => {
        const nextPath = parentPath ? `${parentPath}.${key}` : key;
        collectLeafPaths(nested, nextPath, output);
      },
    );
    return output;
  }

  output.push(parentPath);
  return output;
};

describe("Portfolio app", () => {
  beforeEach(async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );
    localStorage.clear();
    window.history.replaceState({}, "", "/?lang=pl");
    await i18n.changeLanguage("pl");
  });

  it("renders in Polish by default and has required section ids", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { level: 1, name: /Patryk Jabłoński/ }),
    ).toBeInTheDocument();
    expect(document.getElementById("home")).toBeInTheDocument();
    expect(document.getElementById("about")).toBeInTheDocument();
    expect(document.getElementById("expertise")).toBeInTheDocument();
    expect(document.getElementById("experience")).toBeInTheDocument();
    expect(document.getElementById("credentials")).toBeInTheDocument();
    expect(document.getElementById("projects")).toBeInTheDocument();
    expect(document.getElementById("academic")).toBeInTheDocument();
    expect(document.getElementById("contact")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Projekty" }),
    ).toBeInTheDocument();
  });

  it("switches language and updates html lang and url param", async () => {
    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);

    expect(
      await screen.findByRole("heading", {
        name: "Projects",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Contact me" }),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
    expect(window.location.search).toContain("lang=en");

    fireEvent.click(screen.getAllByRole("button", { name: "PL" })[0]);
    expect(
      await screen.findByRole("heading", {
        name: "Projekty",
      }),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("pl");
  });

  it("renders localized hero contact CTA and points it to #contact", async () => {
    render(<App />);

    const plHeroContact = screen.getByRole("link", {
      name: "Napisz do mnie",
    });
    expect(plHeroContact).toHaveAttribute("href", "#contact");
    expect(plHeroContact).not.toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/patryk-jablonski",
    );

    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);

    const enHeroContact = await screen.findByRole("link", {
      name: "Contact me",
    });
    expect(enHeroContact).toHaveAttribute("href", "#contact");
  });

  it("shows a localized way down from the start to the next section", async () => {
    render(<App />);

    // A one-letter word is bound to the next one with a hard space.
    expect(
      screen.getByRole("link", { name: /^Przewiń w\sdół$/ }),
    ).toHaveAttribute("href", "#about");

    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);

    expect(
      await screen.findByRole("link", { name: "Scroll down" }),
    ).toHaveAttribute("href", "#about");
  });

  it("stores language selection in localStorage", async () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);

    await waitFor(() => {
      expect(localStorage.getItem("portfolio.language")).toBe("en");
    });
  });

  it("has LinkedIn, repository, and email links, and no tel links", () => {
    render(<App />);

    const links = screen.getAllByRole("link");
    const hrefs = links.map((link) => link.getAttribute("href"));

    expect(hrefs).toContain("https://www.linkedin.com/in/patryk-jablonski");
    expect(hrefs).toContain(
      "https://github.com/patrykj369/azure-terraform-docker-guestbook",
    );
    expect(hrefs).toContain(
      "https://github.com/patrykj369/zis-azure-terraform",
    );
    expect(hrefs).toContain("mailto:contact@patrykjablonski.cloud");
    expect(hrefs.some((href) => href?.startsWith("tel:"))).toBe(false);
  });

  it("renders contact email button in PL and EN with exact mailto address", async () => {
    render(<App />);

    const plEmailButton = screen.getByRole("link", {
      name: "Wyślij do mnie e-mail",
    });
    expect(plEmailButton).toHaveAttribute(
      "href",
      "mailto:contact@patrykjablonski.cloud",
    );

    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);

    const enEmailButton = await screen.findByRole("link", {
      name: "Send me an email",
    });
    expect(enEmailButton).toHaveAttribute(
      "href",
      "mailto:contact@patrykjablonski.cloud",
    );
  });

  it("renders four social icons in home and footer", () => {
    const { container } = render(<App />);

    expect(container.querySelectorAll("#home a.social-link")).toHaveLength(4);
    expect(container.querySelectorAll("footer a.social-link")).toHaveLength(4);
  });

  it("updates translated email icon labels and titles when switching language", async () => {
    render(<App />);

    const plEmailIcons = screen.getAllByRole("link", {
      name: "Mail",
    });
    expect(plEmailIcons).toHaveLength(2);
    plEmailIcons.forEach((icon) => {
      expect(icon).toHaveAttribute("title", "Mail");
      expect(icon).toHaveAttribute(
        "href",
        "mailto:contact@patrykjablonski.cloud",
      );
    });

    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);

    const enEmailIcons = await screen.findAllByRole("link", {
      name: "Mail",
    });
    expect(enEmailIcons).toHaveLength(2);
    enEmailIcons.forEach((icon) => {
      expect(icon).toHaveAttribute("title", "Mail");
      expect(icon).toHaveAttribute(
        "href",
        "mailto:contact@patrykjablonski.cloud",
      );
    });
  });

  it("resolves initial language from URL first", () => {
    window.history.replaceState({}, "", "/?lang=en");
    expect(resolveInitialLanguage()).toBe("en");
  });

  it("does not contain phone-like text in translations", () => {
    const plBundle = JSON.stringify(
      i18n.getResourceBundle("pl", "translation"),
    );
    const enBundle = JSON.stringify(
      i18n.getResourceBundle("en", "translation"),
    );
    const phoneRegex = /\+?\d[\d\s().-]{6,}/;

    expect(phoneRegex.test(plBundle)).toBe(false);
    expect(phoneRegex.test(enBundle)).toBe(false);
  });

  it("toggles mobile menu aria-expanded state", () => {
    render(<App />);
    const menuButton = screen.getByRole("button", { name: "Otwórz menu" });

    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");
  });

  it("closes the mobile menu with a touch outside of the panel", () => {
    render(<App />);
    const menuButton = screen.getByRole("button", { name: "Otwórz menu" });
    fireEvent.click(menuButton);
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.click(document.querySelector(".menu") as HTMLElement);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(document.querySelector(".menu")?.parentElement as Element);
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(document.body.style.overflow).toBe("");
  });

  describe("in a narrow window", () => {
    const { matchMedia } = window;

    beforeEach(() => {
      window.matchMedia = (query) => ({
        ...matchMedia(query),
        matches: query.includes("max-width"),
      });
    });

    afterEach(() => {
      window.matchMedia = matchMedia;
    });

    it("offers one button with the other language", async () => {
      render(<App />);
      const button = screen.getByRole("button", {
        name: "EN, przełącz na angielski",
      });

      fireEvent.click(button);
      await waitFor(() => {
        expect(document.documentElement.lang).toBe("en");
      });
      expect(button).toHaveAccessibleName("PL, switch to Polish");
    });

    it("enlarges a picture instead of closing it", () => {
      render(<App />);
      fireEvent.click(
        screen.getAllByRole("button", { name: /^Powiększ grafikę:/ })[0],
      );
      const dialog = screen.getByRole("dialog");
      const picture = within(dialog).getByRole("button", {
        name: "Powiększ grafikę",
      });

      fireEvent.click(picture);
      expect(picture).toHaveAttribute("aria-pressed", "true");
      expect(dialog).toBeInTheDocument();
    });
  });

  it("does not leave one-letter words at the end of a line in Polish", () => {
    expect(i18n.t("credentials.title", { lng: "pl" })).toBe(
      "Certyfikaty i\u00a0ukończone kursy",
    );
    expect(i18n.t("academic.title", { lng: "en" })).not.toContain("\u00a0");
  });

  it("loads the aeroplane only with technologies named on the page", () => {
    const named = new Set([
      ...expertiseCategories.flatMap(({ technologies }) => technologies),
      ...projects.flatMap(({ technologies }) => technologies),
    ]);
    const cargoes = [null, ...projects.map(({ slug }) => slug)].map(cargoOf);

    for (const cargo of cargoes) {
      expect(cargo.length).toBeGreaterThan(0);
      expect(cargo.filter((name) => !named.has(name))).toEqual([]);
    }
    expect(cargoOf("aftory")).toBe(
      projects.find(({ slug }) => slug === "aftory")?.technologies,
    );
  });

  it("builds the aeroplane, its cargo and the airport from whole triangles", () => {
    for (const vertices of [
      ...[buildPlane(), buildPlane(true), buildScrap(), buildPlaneShadow()],
      ...[buildContainer(), buildBoxShadow(), buildParachute()],
      buildAirport(),
    ]) {
      expect(vertices.length).toBeGreaterThan(0);
      expect(vertices.length % (STRIDE * 3)).toBe(0);
      expect(vertices.every(Number.isFinite)).toBe(true);
    }
  });

  describe("flight", () => {
    const berth: Berth = {
      side: 0,
      up: 0,
      depth: 15,
      every: 2,
      wind: [0.1, 0.2, 0.3],
      spread: 1,
    };
    const still: Moment = {
      aspect: 1.8,
      altitude: HEIGHT.last,
      seconds: 0,
      elapsed: 0.1,
      look: [0, 0],
      steer: [0, 0],
      fresh: false,
      strip: [13.5, -9],
    };
    /** The aeroplane of a view that has to have one. */
    const planeOf = ({ plane }: FlightView) => {
      if (!plane) throw new Error("There is no aeroplane");
      return plane;
    };
    const [first, second] = [cargoOf(null), cargoOf("network")];
    const fly = (
      flight: Flight,
      cargo: readonly string[],
      seconds: number,
      change: Partial<Moment> = {},
      from = berth,
    ) => {
      let view = flight.fly(from, cargo, { ...still, ...change });
      const seen = new Map<readonly string[], Set<number>>();
      for (let time = 0; time < seconds; time += 0.1) {
        view = flight.fly(from, cargo, { ...still, ...change, seconds: time });
        for (const drop of view.drops) {
          const labels = seen.get(drop.cargo) ?? new Set();
          seen.set(drop.cargo, labels.add(drop.label));
        }
      }
      return { view, seen };
    };

    it("drops the whole cargo in turn and changes it for a new project", () => {
      const flight = createFlight();
      const before = fly(flight, first, 40);
      expect(before.seen.get(first)?.size).toBe(first.length);
      expect(before.seen.has(second)).toBe(false);

      const after = fly(flight, second, 20);
      expect(after.seen.get(second)?.size).toBe(second.length);
      expect(after.view.cargo).toBe(second);
    });

    it("lets a cut container fall and lie on the land", () => {
      const flight = createFlight();
      const { view } = fly(flight, first, 6);
      const [drop] = view.drops;
      const { x, y } = toWindow(drop.place, still.altitude, [0, 0]);
      expect(flight.find(x, y, still, [0, 0], 0.02)).toBe(drop.id);

      flight.cut(drop.id, still.aspect, false);
      const falling = fly(flight, first, 0.3).view;
      expect(falling.drops.some(({ id }) => id === drop.id)).toBe(false);
      expect(falling.torn).toHaveLength(1);

      const later = fly(flight, first, 6).view;
      const lying = later.loose.filter(({ shadow }) => !shadow);
      expect(later.torn).toHaveLength(0);
      expect(lying).toHaveLength(1);
      expect(lying[0].label).toBe(drop.label);
      expect(lying[0].place[1]).toBeCloseTo(HEIGHT.ground + BOX.height / 2);
    });

    it("lets the reader lift a container, stack it and put it back", () => {
      const land = { altitude: HEIGHT.end };
      const moment = { ...still, ...land };
      const quiet = { ...berth, every: 0 };
      const onLand = (view: FlightView) =>
        view.loose.filter(({ shadow }) => !shadow);
      const where = (body: { place: readonly [number, number, number] }) => {
        const { x, y } = toWindow(body.place, HEIGHT.end, [0, 0]);
        return [x, y] as const;
      };
      const grip = { rise: 0, floor: -0.4 };

      const flight = createFlight();
      // Two containers fall out of sight and wait at the end of the page.
      const { drops } = fly(flight, first, 9).view;
      for (const { id } of drops.slice(0, 2)) flight.cut(id, 1.8, false);
      fly(flight, first, 8);
      const [one, two] = onLand(fly(flight, first, 1, land, quiet).view);
      const ground = HEIGHT.ground + BOX.height / 2;
      expect(one.place[1]).toBeCloseTo(ground);
      expect(two.place[1]).toBeCloseTo(ground);

      expect(flight.touches(...where(one), moment, 0.01)).toBe(true);
      expect(flight.touches(0, 0.4, moment, 0.01)).toBe(false);
      expect(flight.take(0, 0.4, moment, 0.01, grip)).toBe(false);

      // Up and over the other one. In the air it follows the hand.
      const [side, up] = where(two);
      expect(flight.take(...where(one), moment, 0.01, grip)).toBe(true);
      flight.move(side + 0.01, up + 0.2);
      const carried = onLand(fly(flight, first, 1, land, quiet).view);
      expect(carried).toHaveLength(2);
      expect(where(carried[1])[1]).toBeCloseTo(up + 0.2, 2);

      flight.release(moment, false);
      const stacked = onLand(fly(flight, first, 3, land, quiet).view);
      expect(stacked[1].place[1]).toBeCloseTo(ground + BOX.height);
      expect(stacked[1].label).toBe(one.label);

      // Without the lower one the upper one comes down.
      expect(flight.take(...where(stacked[0]), moment, 0, grip)).toBe(true);
      flight.move(side - 0.5, up + 0.1);
      const parted = onLand(fly(flight, first, 2, land, quiet).view);
      expect(parted[0].place[1]).toBeCloseTo(ground);

      // With reduced motion it lies down at once.
      flight.release(moment, true);
      const calm = onLand(flight.still(quiet, first, moment));
      expect(calm.map(({ place }) => place[1])).toEqual([
        expect.closeTo(ground),
        expect.closeTo(ground),
      ]);
    });

    it("leans to the sides and lifts its nose after the reader", () => {
      const turned = (steer: [number, number]) =>
        planeOf(fly(createFlight(), first, 5, { steer }).view);
      const level = turned([0, 0]);
      expect(turned([1, 0]).roll).toBeGreaterThan(level.roll + 0.2);
      expect(turned([-1, 0]).roll).toBeLessThan(level.roll - 0.2);
      expect(turned([0, 1]).pitch).toBeGreaterThan(level.pitch + 0.1);
      expect(turned([0, -1]).pitch).toBeLessThan(level.pitch - 0.1);
    });

    it("speeds out of the window after a click and comes back", () => {
      const flight = createFlight();
      const empty = { ...berth, every: 0 };
      const plane = planeOf(fly(flight, first, 6, {}, empty).view);
      const { x, y } = toWindow(plane.place, still.altitude, [0, 0]);
      expect(flight.find(x, y, still, [0, 0], 0.02)).toBe("plane");
      expect(flight.find(x, y + 0.4, still, [0, 0], 0.02)).toBeNull();

      const across = (seconds: number) => {
        const { view } = fly(flight, first, seconds, {}, empty);
        const { place } = planeOf(view);
        const { x: side } = toWindow(place, still.altitude, [0, 0]);
        return { ...view, side };
      };
      flight.dash();
      const out = across(1.2);
      expect(out.side).toBeGreaterThan(still.aspect / 2);
      expect(out.trails).toHaveLength(1);

      const back = across(0.8);
      expect(back.side).toBeLessThan(-0.3);
      const home = across(6);
      expect(home.side).toBeCloseTo(x, 1);
      expect(home.trails).toHaveLength(0);
    });

    it("waits outside of the window until the contact is in its place", () => {
      const flight = createFlight();
      const over = { altitude: HEIGHT.end };
      const waiting = { ...berth, every: 0, zone: [-0.3, 0.3] as const };
      const nose = (from: Berth, seconds: number) => {
        const { place } = planeOf(fly(flight, first, seconds, over, from).view);
        return toWindow([place[0] + 3, place[1], place[2]], HEIGHT.end, [0, 0])
          .x;
      };
      expect(nose(waiting, 20)).toBeLessThan(-still.aspect / 2);
      expect(nose({ ...waiting, every: 1 }, 5)).toBeGreaterThan(-0.4);
    });

    describe("with a tower on its way", () => {
      const land = { altitude: HEIGHT.end };
      const moment = { ...still, ...land };
      const past: Berth = {
        // It flies past, and has nothing to drop for a long time.
        ...{ side: 0, up: -0.04, depth: 17, every: 999, spread: 0 },
        ...{ wind: [0, 0.62, 0.02], zone: [0.2, 0.62] },
      };
      const quiet: Berth = { ...berth, every: 0 };
      const levels = (view: FlightView) =>
        view.loose
          .filter(({ shadow }) => !shadow)
          .map(({ place }) =>
            Math.round((place[1] - HEIGHT.ground) / BOX.height + 0.5),
          );

      /** Puts containers on each other the way a reader does. */
      const build = (flight: Flight, count: number) => {
        const cut = new Set<number>();
        for (let step = 0; cut.size < count && step < 60; step += 1) {
          for (const { id } of fly(flight, first, 1).view.drops) {
            if (cut.size < count) flight.cut(id, still.aspect, false);
            if (cut.size < count) cut.add(id);
          }
        }
        fly(flight, first, 8);
        for (let level = 0; level < count; level += 1) {
          const { loose } = fly(flight, first, 0.2, land, quiet).view;
          const next = loose.find(({ place, shadow }) => {
            const { x } = toWindow(place, HEIGHT.end, [0, 0]);
            return !shadow && Math.abs(x + 0.1) > 0.05;
          });
          if (!next) break;
          const { x, y } = toWindow(next.place, HEIGHT.end, [0, 0]);
          flight.take(x, y, moment, 0.01, { rise: 0, floor: -0.42 });
          flight.move(-0.1, level === 0 ? -0.3 : 0.4);
          fly(flight, first, 0.8, land, quiet);
          flight.release(moment, false);
          fly(flight, first, 2, land, quiet);
        }
        return fly(flight, first, 0.1, land, quiet).view;
      };

      it("knocks it over, comes down on the runway and burns", () => {
        const flight = createFlight();
        expect(Math.max(...levels(build(flight, 7)))).toBe(7);

        let view = fly(flight, first, 0.1, land, past).view;
        for (let step = 0; !view.wreck && step < 300; step += 1) {
          view = fly(flight, first, 0.1, land, past).view;
        }
        expect(view.plane).toBeNull();
        expect(view.scrap).not.toBeNull();

        view = fly(flight, first, 9, land, past).view;
        expect(levels(view)).toHaveLength(7);
        expect(Math.max(...levels(view))).toBeLessThan(4);
        const [side, height] = view.wreck?.place ?? [];
        expect(height).toBeCloseTo(HEIGHT.ground + 0.62, 1);
        expect(Math.abs(side ?? Infinity)).toBeLessThan(still.strip[0]);
        // The next aeroplane does not wait until the wreck is gone.
        expect(planeOf(view)).toBeTruthy();
        expect(fly(flight, first, 30, land, past).view.wreck).toBeNull();
      });

      it("flies over a lower one", () => {
        const flight = createFlight();
        expect(Math.max(...levels(build(flight, 4)))).toBe(4);
        const { view } = fly(flight, first, 18, land, past);
        expect(view.wreck).toBeNull();
        expect(Math.max(...levels(view))).toBe(4);
      });
    });

    it("draws lines in the air behind its wings, but not in a still picture", () => {
      const flight = createFlight();
      expect(fly(flight, first, 4).view.soft.length).toBeGreaterThan(0);
      expect(flight.still(berth, first, still).soft).toHaveLength(0);
    });

    it("lands the cargo at the end of the page", () => {
      const { view } = fly(
        createFlight(),
        first,
        40,
        { altitude: HEIGHT.end },
        { ...berth, up: 0.02, every: 1, wind: [0, 0.6, 0], zone: [-0.3, 0.3] },
      );
      const lying = view.loose.filter(({ shadow }) => !shadow);
      expect(lying.length).toBeGreaterThan(2);
    });
  });

  it("renders credentials and grouped courses", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", {
        name: /^Certyfikaty i\sukończone kursy$/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Cisco Certified Network Associate (CCNA)"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("MTA 98-381: Introduction to Programming Using Python"),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Chmura, DevOps i systemy operacyjne").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Bazy danych i analityka").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Automatyzacja procesów").length,
    ).toBeGreaterThan(0);
  });

  it("shows the images of every project that has them", () => {
    render(<App />);

    expect(
      screen.getAllByRole("button", { name: /^Powiększ grafikę/ }),
    ).toHaveLength(projects.flatMap(({ images }) => images).length);
  });

  it("opens modal through portal and closes on Escape with focus return", async () => {
    render(<App />);

    const imageButtons = screen.getAllByRole("button", {
      name: /^Powiększ grafikę/,
    });

    fireEvent.click(imageButtons[0]);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(dialog.parentElement).toBe(document.body);
    fireEvent.keyDown(window, { key: "Escape" });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(imageButtons[0]).toHaveFocus();
    });
  });

  it("describes the screens of Aftory in the preview", () => {
    render(<App />);
    const aftory = within(document.getElementById("aftory") as HTMLElement);
    const screens = aftory.getByRole("list", { name: "Galeria projektu" });
    expect(within(screens).getAllByRole("img")).toHaveLength(5);

    fireEvent.click(
      within(screens).getByRole("button", { name: /Planer luk$/ }),
    );

    expect(
      screen.getByRole("dialog", { name: "Planer luk" }),
    ).toHaveTextContent("Podajesz, ile czasu ma zespół");
  });

  it("closes modal by close button, backdrop, and enlarged image click", async () => {
    render(<App />);

    const imageButtons = screen.getAllByRole("button", {
      name: /^Powiększ grafikę/,
    });

    fireEvent.click(imageButtons[0]);
    expect(
      screen.getAllByRole("button", { name: "Zamknij podgląd" }),
    ).toHaveLength(3);
    fireEvent.click(document.querySelector(".viewer__close") as HTMLElement);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    fireEvent.click(imageButtons[0]);
    fireEvent.click(
      document.querySelector(".viewer__image button") as HTMLElement,
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    fireEvent.click(imageButtons[0]);
    fireEvent.click(document.querySelector(".viewer__backdrop") as HTMLElement);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("renders the second project gallery and removes the old pipeline", () => {
    render(<App />);

    expect(
      screen.getAllByRole("list", { name: "Galeria projektu" }),
    ).toHaveLength(projects.filter(({ images }) => images.length > 0).length);

    expect(
      screen.getByAltText(
        "Przegląd architektury projektu Azure Network Infrastructure Lab",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(
        "Widok wdrożenia infrastruktury w projekcie Azure Network Infrastructure Lab",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Kod")).not.toBeInTheDocument();
  });

  it("renders all experience tag groups and the simplified footer", () => {
    render(<App />);

    expect(screen.getAllByText("Generative AI").length).toBeGreaterThan(0);
    expect(screen.getAllByText("OWASP testing").length).toBeGreaterThan(0);
    expect(screen.getByText("© 2026 Patryk Jabłoński")).toBeInTheDocument();
    expect(
      within(screen.getByRole("contentinfo")).queryByText(/React/i),
    ).not.toBeInTheDocument();
  });

  it("links the repositories of the later projects", () => {
    render(<App />);

    const hrefs = screen
      .getAllByRole("link", { name: "Zobacz repozytorium" })
      .map((link) => link.getAttribute("href"));

    expect(hrefs).toContain("https://github.com/patrykj369/aftory");
    expect(hrefs).toContain("https://github.com/patrykj369/homelab");
    expect(hrefs).toContain(
      "https://github.com/patrykj369/patrykj369.github.io",
    );
  });

  it("names only workflows that this repository has", () => {
    const files = Object.keys(
      import.meta.glob("../.github/workflows/*.yml", { query: "?raw" }),
    ).map((path) => path.split("/").pop());
    const named = projects
      .find(({ slug }) => slug === "portfolio")
      ?.topology.resources.map(({ name }) => name)
      .filter((name) => name.endsWith(".yml"));

    expect(named?.sort()).toEqual(files.sort());
  });

  it("renders certification and course links from data with secure target attributes", () => {
    render(<App />);

    const certLink = screen.getByRole("link", {
      name: /Otwórz certyfikat MTA 98-361: Software Development Fundamentals/i,
    });
    const courseLink = screen.getByRole("link", {
      name: /Otwórz kurs AZ-104: Azure Administrator, Network, Monitoring, DR/i,
    });

    [certLink, courseLink].forEach((link) => {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    });
  });

  it("keeps PL and EN translation key paths synchronized", () => {
    const plPaths = collectLeafPaths(plTranslations).sort();
    const enPaths = collectLeafPaths(enTranslations).sort();

    expect(plPaths).toEqual(enPaths);
  });

  it("does not render en dash or em dash characters in visible text", () => {
    const { container } = render(<App />);
    const visibleText = container.textContent ?? "";

    expect(visibleText).not.toMatch(/[—–]/);
  });

  it("applies pointer cursor classes to the language buttons", () => {
    render(<App />);

    const languageButtons = screen.getAllByRole("button", { name: /PL|EN/ });

    languageButtons.forEach((button) => {
      expect(button.className).toContain("cursor-pointer");
    });
  });

  it("starts every parts list with an existing part", () => {
    projects.forEach(({ topology }) => {
      const ids = topology.resources.map(({ id }) => id);

      expect(ids).toContain(topology.initialResource);
    });
  });

  it("describes the selected part of a project", () => {
    render(<App />);

    const vault = within(
      document.getElementById("guestbook") as HTMLElement,
    ).getByRole("button", { name: "Azure Key Vault" });
    expect(vault).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(vault);

    expect(vault).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Magazyn sekretów aplikacji/)).toBeInTheDocument();
  });

  it("marks planned parts in words", () => {
    render(<App />);

    const planned = projects
      .flatMap(({ topology }) => topology.resources)
      .filter((resource) => resource.planned);

    planned.forEach(({ name }) => {
      expect(
        screen.getByRole("button", { name: `${name} planowane` }),
      ).toBeInTheDocument();
    });
  });

  it("opens the short CV and closes it", () => {
    render(<App />);
    const trigger = screen.getByRole("button", { name: /^CV w\sskrócie$/ });

    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: /^CV w\sskrócie$/ });
    expect(within(dialog).getAllByText(/OPTIDATA/)).toHaveLength(2);
    expect(
      within(dialog).getByRole("button", { name: "Drukuj lub zapisz PDF" }),
    ).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Zamknij" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows deployment data only when GitHub returns it", async () => {
    const answers: Record<string, unknown> = {
      runs: {
        workflow_runs: [
          {
            id: 7,
            head_sha: "abcdef0123",
            html_url: "https://github.com/run/7",
            run_started_at: "2026-01-02T10:00:00Z",
            updated_at: "2026-01-02T10:02:23Z",
          },
        ],
      },
      jobs: {
        jobs: [
          {
            name: "Build and deploy to GitHub Pages / Build",
            started_at: "2026-01-02T10:01:00Z",
            completed_at: "2026-01-02T10:01:24Z",
          },
        ],
      },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve(
              url.endsWith("/jobs") ? answers.jobs : answers.runs,
            ),
        }),
      ),
    );
    render(<App />);

    expect(screen.queryByText("Ta strona")).not.toBeInTheDocument();
    expect(await screen.findByText("Ta strona")).toBeInTheDocument();
    expect(
      screen.getByText("Od wypchnięcia zmian do produkcji: 2 min 23 s"),
    ).toBeInTheDocument();
    expect(screen.getByText(/24 s/)).toBeInTheDocument();
  });

  it("closes the mobile menu on Escape and returns focus", () => {
    render(<App />);

    const menuButton = screen.getByRole("button", { name: "Otwórz menu" });
    menuButton.focus();
    fireEvent.click(menuButton);
    fireEvent.keyDown(window, { key: "Escape" });

    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(menuButton).toHaveFocus();
  });

  it("descends into the clouds with the scroll", () => {
    const { container } = render(<App />);
    const root = document.documentElement;
    expect(root.dataset.tone).toBe("sky");

    vi.spyOn(window, "scrollY", "get").mockReturnValue(window.innerHeight);
    vi.spyOn(
      document.getElementById("contact") as HTMLElement,
      "getBoundingClientRect",
    ).mockReturnValue({ top: 9000 } as DOMRect);
    fireEvent.scroll(window);

    expect(root.dataset.tone).toBe("mist");
    expect(root.style.getPropertyValue("--dive")).toBe("1.0000");
    // Without WebGL the picture of the sky stays in place of the drawing.
    expect(container.querySelector(".sky canvas")).toHaveAttribute("hidden");
    vi.restoreAllMocks();
  });

  it("shows every project under a different light in both themes", () => {
    (["light", "dark"] as const).forEach((theme) => {
      const hours = projects.map((project) => project.hours[theme]);
      expect(new Set(hours).size).toBe(projects.length);
    });
  });

  it("lands in daylight in the light theme and at night in the dark one", () => {
    const { container } = render(<App />);
    const sky = container.querySelector<HTMLElement>(".sky");
    // Every project is far above the window.
    vi.spyOn(window, "scrollY", "get").mockReturnValue(9000);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      ...{ top: -5000, bottom: -4000, height: 1000 },
      ...{ left: 0, right: 0, width: 0 },
    } as DOMRect);
    fireEvent.scroll(window);
    expect(sky?.style.backgroundImage).toContain("noon.webp");

    fireEvent.click(screen.getByRole("button", { name: "Włącz ciemny motyw" }));
    fireEvent.scroll(window);
    expect(sky?.style.backgroundImage).toContain("night.webp");
    vi.restoreAllMocks();
  });

  it("switches the theme and remembers it", () => {
    render(<App />);
    expect(document.documentElement.dataset.theme).toBe("light");

    fireEvent.click(screen.getByRole("button", { name: "Włącz ciemny motyw" }));

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("portfolio.theme")).toBe("dark");
    expect(
      screen.getByRole("button", { name: "Włącz jasny motyw" }),
    ).toBeInTheDocument();
  });

  it("leads from a technology to the projects that use it", () => {
    render(<App />);

    const skills = within(document.getElementById("expertise") as HTMLElement);
    fireEvent.click(skills.getByRole("button", { name: "OpenID Connect" }));

    const links = [...document.querySelectorAll(".skill__used a")].map((link) =>
      link.getAttribute("href"),
    );
    expect(links).toEqual(
      expect.arrayContaining(["#guestbook", "#aftory", "#portfolio"]),
    );
  });
});
