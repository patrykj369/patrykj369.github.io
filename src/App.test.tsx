import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import App from "./App";
import { courseCategories } from "./data/credentials";
import { expertiseCategories } from "./data/expertise";
import { projects } from "./data/projects";
import i18n, { resolveInitialLanguage } from "./i18n";
import enTranslations from "./i18n/locales/en.json";
import plTranslations from "./i18n/locales/pl.json";
import { fit, flight, matrixOf, project, unproject } from "./schematic/camera";
import { initialSelection, poseOf, type StepId } from "./schematic/steps";
import { buildWorld } from "./schematic/world";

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

  it("renders credentials and grouped courses", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", {
        name: "Certyfikaty i ukończone kursy",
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

  it("keeps the project gallery collapsed by default and toggles aria-expanded", () => {
    render(<App />);

    const galleryButton = screen.getAllByRole("button", {
      name: "Galeria projektu",
    })[0];

    expect(galleryButton).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryAllByRole("button", { name: "Powiększ grafikę" }),
    ).toHaveLength(0);

    fireEvent.click(galleryButton);

    expect(galleryButton).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getAllByRole("button", { name: "Powiększ grafikę" }),
    ).toHaveLength(4);

    fireEvent.click(
      screen.getAllByRole("button", { name: "Ukryj galerię" })[0],
    );

    expect(
      screen.getAllByRole("button", { name: "Galeria projektu" })[0],
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("opens modal through portal and closes on Escape with focus return", async () => {
    render(<App />);

    fireEvent.click(
      screen.getAllByRole("button", { name: "Galeria projektu" })[0],
    );
    const imageButtons = screen.getAllByRole("button", {
      name: "Powiększ grafikę",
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

  it("closes modal by close button, backdrop, and enlarged image click", async () => {
    render(<App />);

    fireEvent.click(
      screen.getAllByRole("button", { name: "Galeria projektu" })[0],
    );
    const imageButtons = screen.getAllByRole("button", {
      name: "Powiększ grafikę",
    });

    fireEvent.click(imageButtons[0]);
    const closeButtons = screen.getAllByRole("button", {
      name: "Zamknij podgląd",
    });
    fireEvent.click(
      closeButtons.find((button) =>
        button.className.includes("fixed right-4 top-4"),
      ) as HTMLElement,
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    fireEvent.click(imageButtons[0]);
    fireEvent.click(
      document.querySelector(
        '[role="dialog"] > button.relative.z-\\[10001\\]',
      ) as HTMLElement,
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    fireEvent.click(imageButtons[0]);
    fireEvent.click(
      document.querySelector(
        '[role="dialog"] > button.absolute.inset-0',
      ) as HTMLElement,
    );
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("renders the second project gallery and removes the old pipeline", () => {
    render(<App />);

    expect(
      screen.getAllByRole("button", { name: "Galeria projektu" }),
    ).toHaveLength(3);

    fireEvent.click(
      screen.getAllByRole("button", { name: "Galeria projektu" })[1],
    );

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

  it("links the Aftory and HomeLab repositories", () => {
    render(<App />);

    const hrefs = screen
      .getAllByRole("link", { name: "Zobacz repozytorium" })
      .map((link) => link.getAttribute("href"));

    expect(hrefs).toContain("https://github.com/patrykj369/aftory");
    expect(hrefs).toContain("https://github.com/patrykj369/homelab");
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

  it("links only existing resources on the architecture maps", () => {
    projects.forEach(({ topology }) => {
      const ids = topology.resources.map(({ id }) => id);

      expect(ids).toContain(topology.initialResource);
      topology.links.flat().forEach((id) => expect(ids).toContain(id));
    });
  });

  it("describes the selected part of a project", () => {
    render(<App />);

    const vault = screen.getByRole("button", { name: "Azure Key Vault" });
    expect(vault).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(vault);

    expect(vault).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Magazyn sekretów aplikacji/)).toBeInTheDocument();
  });

  it("marks planned parts in words, not only with a dashed line", () => {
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
    const trigger = screen.getByRole("button", { name: "CV w skrócie" });

    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "CV w skrócie" });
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
      screen.getAllByText("Od wypchnięcia zmian do produkcji: 2 min 23 s"),
    ).toHaveLength(2);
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
});

describe("Technical drawing", () => {
  const world = buildWorld(i18n.t, new Date("2026-12-28"));
  const frame = { left: 100, top: 50, right: 900, bottom: 650 };

  it("returns to the same ground point after a projection", () => {
    const camera = fit(world.bounds.guestbook, 34, 36, frame);
    const [px, py] = project(matrixOf(camera), 12, 30);
    const [x, y] = unproject(camera, px, py);

    expect(x).toBeCloseTo(12);
    expect(y).toBeCloseTo(30);
  });

  it("starts and ends a flight exactly at its cameras", () => {
    const from = fit(world.bounds.guestbook, 34, 36, frame);
    const to = fit(world.bounds.homelab, -34, 30, frame);
    const path = flight(from, to, 1000);

    expect(path.at(0)).toEqual(from);
    expect(path.at(1)).toEqual(to);
    // It climbs on the way, so the whole drawing comes into view.
    expect(path.at(0.5).scale).toBeLessThan(from.scale);
    expect(path.at(0.001).scale).toBeCloseTo(from.scale, 0);
    expect(path.at(0.999).x).toBeCloseTo(to.x, 0);
  });

  it("has a camera for every step on the page", () => {
    render(<App />);
    const steps = [...document.querySelectorAll<HTMLElement>("[data-step]")];

    expect(steps).toHaveLength(21);
    steps.forEach(({ dataset }) => {
      const { camera } = poseOf(dataset.step as StepId, {
        world,
        frame,
        selection: initialSelection,
      });
      Object.values(camera).forEach((value) =>
        expect(Number.isFinite(value)).toBe(true),
      );
    });
  });

  it("marks only existing, deployed parts as evidence of skills", () => {
    expertiseCategories
      .flatMap(({ evidence }) => evidence)
      .forEach((id) => {
        const solid = world.solids.find((candidate) => candidate.id === id);
        expect(solid).toBeDefined();
        expect(solid?.planned).toBeFalsy();
      });
  });

  it("draws one plate for every course", () => {
    const plates = world.solids
      .filter(({ group }) => group === "courses")
      .flatMap((solid) => solid.plates);

    expect(plates).toHaveLength(
      courseCategories.flatMap(({ courses }) => courses).length,
    );
  });
});
