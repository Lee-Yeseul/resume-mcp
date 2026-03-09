import { z } from "zod";
import { mkdir, writeFile } from "node:fs/promises";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export const renderResumeMdConfig = {
  description:
    "마크다운 이력서를 생성합니다. LLM이 생성한 sections 데이터를 마크다운으로 조합하여 resume.md를 생성하고, 원본 공고를 job_posting.txt로 저장합니다.",
  inputSchema: z.object({
    company: z.string().describe("회사명 (출력 폴더명에 사용)"),
    job_posting: z.string().describe("원본 공고 텍스트"),
    sections: z
      .record(z.string())
      .describe("LLM이 생성한 이력서 섹션 콘텐츠 (마크다운)"),
    format: z
      .enum(["detailed", "brief"])
      .default("detailed")
      .describe('마크다운 변형 (기본: "detailed")'),
  }),
};

type RenderResumeMdArgs = z.infer<typeof renderResumeMdConfig.inputSchema>;

function buildMarkdown(
  sections: Record<string, string>,
  format: "detailed" | "brief"
): string {
  const lines: string[] = [];

  if (sections.name) {
    lines.push(`# ${sections.name}`, "");
  }
  if (sections.contact) {
    lines.push(sections.contact, "");
  }

  const sectionOrder = [
    { key: "motivation", title: "지원동기" },
    { key: "experience", title: "경력" },
    { key: "projects", title: "프로젝트" },
    { key: "skills", title: "기술 스택" },
    { key: "education", title: "학력" },
    { key: "certifications", title: "자격증" },
  ];

  for (const { key, title } of sectionOrder) {
    const content = sections[key];
    if (!content) continue;

    if (format === "brief") {
      lines.push(`## ${title}`, "", content, "");
    } else {
      lines.push(`## ${title}`, "", content, "", "---", "");
    }
  }

  return lines.join("\n").trimEnd() + "\n";
}

export async function renderResumeMdHandler(
  args: RenderResumeMdArgs
): Promise<CallToolResult> {
  const { company, job_posting, sections, format } = args;

  const markdown = buildMarkdown(sections, format);

  const date = new Date().toISOString().slice(0, 10);
  const outputDir = `${process.cwd()}/output/${company}-${date}`;
  await mkdir(outputDir, { recursive: true });

  const mdPath = `${outputDir}/resume.md`;
  const jobPath = `${outputDir}/job_posting.txt`;

  await Promise.all([
    writeFile(mdPath, markdown, "utf-8"),
    writeFile(jobPath, job_posting, "utf-8"),
  ]);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({
          status: "ok",
          files: {
            resume: mdPath,
            job_posting: jobPath,
          },
          output_dir: outputDir,
        }),
      },
    ],
  };
}
