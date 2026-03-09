import { readdir, readFile, stat } from "node:fs/promises";
import matter from "gray-matter";

export interface ProjectEntry {
  name: string;
  readme: string;
  frontmatter: Record<string, unknown> | null;
}

export async function loadProjects(): Promise<ProjectEntry[]> {
  const projectsDir = `${process.cwd()}/projects`;

  let entries: string[];
  try {
    entries = await readdir(projectsDir);
  } catch {
    return [];
  }

  const projects: ProjectEntry[] = [];

  for (const entry of entries) {
    const entryPath = `${projectsDir}/${entry}`;
    const entryStat = await stat(entryPath).catch(() => null);
    if (!entryStat?.isDirectory()) continue;

    const readmePath = `${entryPath}/README.md`;
    let readmeContent: string;
    try {
      readmeContent = await readFile(readmePath, "utf-8");
    } catch {
      continue;
    }

    const { content, data } = matter(readmeContent);
    projects.push({
      name: entry,
      readme: content,
      frontmatter: Object.keys(data).length > 0 ? data : null,
    });
  }

  return projects;
}
