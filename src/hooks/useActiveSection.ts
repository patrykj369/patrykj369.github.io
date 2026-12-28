import { useEffect, useState } from "react";
import type { SectionId } from "../data/navigation";

export const useActiveSection = (ids: SectionId[]): SectionId => {
  const [active, setActive] = useState<SectionId>("home");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries.find((entry) => entry.isIntersecting);
        if (current) {
          setActive(current.target.id as SectionId);
        }
      },
      // A thin line below the header: works for sections of any height.
      { rootMargin: "-40% 0px -60% 0px" },
    );

    ids.forEach((id) => {
      const section = document.getElementById(id);
      if (section) {
        observer.observe(section);
      }
    });

    return () => observer.disconnect();
  }, [ids]);

  return active;
};
