export interface EducationItem {
  id: string;
  titleKey: string;
  institutionKey: string;
  periodKey: string;
  /** Position on the time axis, in years. No end means ongoing. */
  from: number;
  to?: number;
  /** Row on the drawing. Overlapping studies use separate rows. */
  row: number;
}

export const educationItems: EducationItem[] = [
  {
    id: "phd",
    titleKey: "academic.education.items.phd.title",
    institutionKey: "academic.education.items.phd.institution",
    periodKey: "academic.education.items.phd.period",
    from: 2025,
    row: 2,
  },
  {
    id: "postgraduate",
    titleKey: "academic.education.items.postgraduate.title",
    institutionKey: "academic.education.items.postgraduate.institution",
    periodKey: "academic.education.items.postgraduate.period",
    from: 2025,
    to: 2026,
    row: 1,
  },
  {
    id: "mba",
    titleKey: "academic.education.items.mba.title",
    institutionKey: "academic.education.items.mba.institution",
    periodKey: "academic.education.items.mba.period",
    from: 2024,
    to: 2025,
    row: 1,
  },
  {
    id: "master",
    titleKey: "academic.education.items.master.title",
    institutionKey: "academic.education.items.master.institution",
    periodKey: "academic.education.items.master.period",
    from: 2023,
    to: 2025,
    row: 0,
  },
  {
    id: "engineer",
    titleKey: "academic.education.items.engineer.title",
    institutionKey: "academic.education.items.engineer.institution",
    periodKey: "academic.education.items.engineer.period",
    from: 2019,
    to: 2023,
    row: 0,
  },
];
