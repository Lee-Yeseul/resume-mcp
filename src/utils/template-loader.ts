import { readdir, readFile } from "node:fs/promises";

export async function listTemplates(): Promise<string[]> {
  const templatesDir = `${process.cwd()}/templates`;

  let files: string[];
  try {
    files = await readdir(templatesDir);
  } catch {
    return [];
  }

  return files
    .filter((f) => f.endsWith(".html"))
    .map((f) => f.replace(/\.html$/, ""));
}

export async function loadTemplate(name: string): Promise<string> {
  const templatePath = `${process.cwd()}/templates/${name}.html`;
  return readFile(templatePath, "utf-8");
}
