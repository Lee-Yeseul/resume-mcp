import { readFile, access } from "node:fs/promises";
import yaml from "js-yaml";

const REQUIRED_FIELDS = ["name", "phone", "email"];
const OPTIONAL_FIELDS = [
  "github",
  "blog",
  "education",
  "experience",
  "certifications",
];

export type ProfileResult =
  | { status: "ok"; profile_format: "yaml"; profile: Record<string, unknown> }
  | { status: "ok"; profile_format: "md"; profile: string }
  | {
      status: "missing_profile";
      message: string;
      required_fields: string[];
      optional_fields: string[];
    };

export async function loadProfile(): Promise<ProfileResult> {
  // Try profile.yaml first
  const yamlPath = `${process.cwd()}/profile.yaml`;
  try {
    await access(yamlPath);
    const content = await readFile(yamlPath, "utf-8");
    const parsed = yaml.load(content) as Record<string, unknown>;
    return { status: "ok", profile_format: "yaml", profile: parsed };
  } catch {
    // yaml not found, try md
  }

  // Try profile.md
  const mdPath = `${process.cwd()}/profile.md`;
  try {
    await access(mdPath);
    const content = await readFile(mdPath, "utf-8");
    return { status: "ok", profile_format: "md", profile: content };
  } catch {
    // md not found either
  }

  return {
    status: "missing_profile",
    message:
      "프로필 파일(profile.yaml 또는 profile.md)을 찾을 수 없습니다.",
    required_fields: REQUIRED_FIELDS,
    optional_fields: OPTIONAL_FIELDS,
  };
}
