import { z } from "zod";
import { loadProfile } from "../utils/profile-loader.js";
import { loadProjects } from "../utils/project-loader.js";
import { listTemplates } from "../utils/template-loader.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export const fetchCareerDataConfig = {
  description:
    "커리어 데이터를 수집합니다. cwd에서 프로필(profile.yaml/md) + 프로젝트(projects/) + 템플릿 목록을 읽어 JSON으로 반환합니다.",
  inputSchema: z.object({}),
};

export async function fetchCareerDataHandler(): Promise<CallToolResult> {
  const [profileResult, projects, templates] = await Promise.all([
    loadProfile(),
    loadProjects(),
    listTemplates(),
  ]);

  if (profileResult.status === "missing_profile") {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "missing_profile",
              message: profileResult.message,
              required_fields: profileResult.required_fields,
              optional_fields: profileResult.optional_fields,
              projects,
              available_templates: templates,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            status: "ok",
            profile_format: profileResult.profile_format,
            profile: profileResult.profile,
            projects,
            available_templates: templates,
          },
          null,
          2
        ),
      },
    ],
  };
}
