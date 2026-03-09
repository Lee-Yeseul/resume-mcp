import { z } from "zod";
import { listTemplates } from "../utils/template-loader.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export const listTemplatesConfig = {
  description:
    "사용 가능한 이력서 HTML 템플릿 목록을 반환합니다.",
  inputSchema: z.object({}),
};

export async function listTemplatesHandler(): Promise<CallToolResult> {
  const templates = await listTemplates();

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({ templates }, null, 2),
      },
    ],
  };
}
