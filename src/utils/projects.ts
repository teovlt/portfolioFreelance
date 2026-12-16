import { ProjectCategory, ProjectPlatform, type Project } from "@/types/project";

// Order in which the sections appear on the public site
export const projectCategoryOrder = [ProjectCategory.CLIENT, ProjectCategory.DEMO, ProjectCategory.PERSONAL];

// Projects saved before categories existed have none and count as personal
export const projectCategory = (project: Project) => project.category ?? ProjectCategory.PERSONAL;

export const sortProjects = (projects: Project[]) =>
  [...projects].sort(
    (a, b) => projectCategoryOrder.indexOf(projectCategory(a)) - projectCategoryOrder.indexOf(projectCategory(b)) || a.order - b.order,
  );

// Projects saved before platforms existed are websites
export const projectPlatform = (project: Project) => project.platform ?? ProjectPlatform.WEB;
export const isApp = (project: Project) => projectPlatform(project) === ProjectPlatform.APP;

// The screens shown on the devices. A site: desktop shots, each with the phone shot at the same
// position (or a crop of the desktop one when it has none). An app: its phone shots.
export const projectScreens = (project: Project) => {
  const desktop = [project.image, ...(project.gallery ?? [])].filter(Boolean);
  const mobile = (project.mobileGallery ?? []).filter(Boolean);
  if (isApp(project)) {
    const shots = mobile.length ? mobile : desktop;
    return shots.map((src) => ({ desktop: src, mobile: src }));
  }
  return desktop.map((src, i) => ({ desktop: src, mobile: mobile[i] ?? mobile[0] ?? src }));
};

// Fallback colours for projects without their own, taken from the site's palette per kind
export const projectColor = (project: Project) =>
  project.color ??
  {
    [ProjectCategory.CLIENT]: "hsl(var(--primary))",
    [ProjectCategory.DEMO]: "hsl(var(--accent))",
    [ProjectCategory.PERSONAL]: "hsl(var(--foreground))",
  }[projectCategory(project)];
