import { z } from "zod";
import { mkdir, writeFile } from "node:fs/promises";
import Handlebars from "handlebars";
import { loadTemplate } from "../utils/template-loader.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export const renderResumeConfig = {
  description:
    "HTML 이력서를 렌더링합니다. LLM이 생성한 sections 데이터를 Handlebars 템플릿에 채워 resume.html을 생성하고, 원본 공고를 job_posting.txt로 저장합니다.",
  inputSchema: z.object({
    company: z.string().describe("회사명 (출력 폴더명에 사용)"),
    job_posting: z.string().describe("원본 공고 텍스트"),
    template: z
      .string()
      .default("default")
      .describe('템플릿 이름 (기본: "default")'),
    sections: z
      .record(z.string())
      .describe("LLM이 생성한 이력서 섹션 콘텐츠 (name, contact, motivation, experience_html, projects_html, skills_html, education_html, certifications_html)"),
  }),
};

type RenderResumeArgs = z.infer<typeof renderResumeConfig.inputSchema>;

export async function renderResumeHandler(
  args: RenderResumeArgs
): Promise<CallToolResult> {
  const { company, job_posting, template, sections } = args;

  let templateContent: string;
  try {
    templateContent = await loadTemplate(template);
  } catch {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            error: `템플릿 '${template}'을(를) 찾을 수 없습니다. list_templates로 사용 가능한 템플릿을 확인하세요.`,
          }),
        },
      ],
      isError: true,
    };
  }

  const compiled = Handlebars.compile(templateContent);
  const html = compiled(sections);

  const date = new Date().toISOString().slice(0, 10);
  const outputDir = `${process.cwd()}/output/${company}-${date}`;
  await mkdir(outputDir, { recursive: true });

  const htmlPath = `${outputDir}/resume.html`;
  const jobPath = `${outputDir}/job_posting.txt`;

  await Promise.all([
    writeFile(htmlPath, html, "utf-8"),
    writeFile(jobPath, job_posting, "utf-8"),
  ]);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({
          status: "ok",
          files: {
            resume: htmlPath,
            job_posting: jobPath,
          },
          output_dir: outputDir,
        }),
      },
    ],
  };
}
