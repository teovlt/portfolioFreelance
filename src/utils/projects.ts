import { ProjectCategory, ProjectPlatform, type Project } from "@/types/project";

// Projects saved before categories existed have none and count as personal
export const projectCategory = (project: Project) => project.category ?? ProjectCategory.PERSONAL;

// The order set in the admin, whatever the kind of project
export const sortProjects = (projects: Project[]) => [...projects].sort((a, b) => a.order - b.order);

// Projects saved before platforms existed are websites
export const projectPlatform = (project: Project) => project.platform ?? ProjectPlatform.WEB;
export const isApp = (project: Project) => projectPlatform(project) === ProjectPlatform.APP;

// The screens shown on the devices: a site's desktop shots on the laptop, an
// app's phone shots (or its desktop ones while it has none)
export const projectScreens = (project: Project) => {
  const desktop = [project.image, ...(project.gallery ?? [])].filter(Boolean);
  const mobile = isApp(project) ? (project.mobileGallery ?? []).filter(Boolean) : [];
  return (mobile.length ? mobile : desktop).map((src) => ({ desktop: src, mobile: src }));
};

// Fallback colours for projects without their own, taken from the site's palette per kind
export const projectColor = (project: Project) =>
  project.color ??
  {
    [ProjectCategory.CLIENT]: "hsl(var(--primary))",
    [ProjectCategory.DEMO]: "hsl(var(--accent))",
    [ProjectCategory.PERSONAL]: "hsl(var(--foreground))",
  }[projectCategory(project)];
