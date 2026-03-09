#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import {
  fetchCareerDataConfig,
  fetchCareerDataHandler,
} from "./tools/fetch-career-data.js";
import {
  renderResumeConfig,
  renderResumeHandler,
} from "./tools/render-resume.js";
import {
  renderResumeMdConfig,
  renderResumeMdHandler,
} from "./tools/render-resume-md.js";
import {
  listTemplatesConfig,
  listTemplatesHandler,
} from "./tools/list-templates.js";

const server = new McpServer({
  name: "resume-generator",
  version: "0.1.0",
});

server.registerTool("fetch_career_data", fetchCareerDataConfig, fetchCareerDataHandler);
server.registerTool("render_resume", renderResumeConfig, renderResumeHandler);
server.registerTool("render_resume_md", renderResumeMdConfig, renderResumeMdHandler);
server.registerTool("list_templates", listTemplatesConfig, listTemplatesHandler);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("Resume Generator MCP Server running on stdio");
