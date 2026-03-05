import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { callFrappeApi } from "./frappe-api.mjs";

const TOOL_NAME = "frappe_api";

const defaultBaseUrl = process.env.FRAPPE_BASE_URL || "http://localhost:8000";
const defaultAuthToken = process.env.FRAPPE_AUTH_TOKEN || "";

const server = new Server(
  {
    name: "frappe-api-mcp",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: TOOL_NAME,
        description:
          "Call any Frappe REST API endpoint via /api using configured token authentication.",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            method: {
              type: "string",
              enum: ["GET", "POST", "PUT", "PATCH", "DELETE"],
              default: "GET",
            },
            path: {
              type: "string",
              description: "API path under /api, e.g. /resource/ToDo",
            },
            query: {
              type: "object",
              description: "Query string values",
              additionalProperties: true,
            },
            body: {
              description: "JSON request body",
            },
            headers: {
              type: "object",
              description: "Additional request headers",
              additionalProperties: { type: "string" },
            },
          },
          required: ["path"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== TOOL_NAME) {
    return {
      isError: true,
      content: [{ type: "text", text: `Unknown tool: ${request.params.name}` }],
    };
  }

  const args = request.params.arguments || {};

  try {
    const result = await callFrappeApi({
      baseUrl: defaultBaseUrl,
      authToken: defaultAuthToken,
      method: args.method,
      path: args.path,
      query: args.query,
      body: args.body,
      headers: args.headers,
    });

    const payload = JSON.stringify(result, null, 2);
    const isError = !result.ok;

    return {
      isError,
      content: [{ type: "text", text: payload }],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      isError: true,
      content: [{ type: "text", text: `frappe_api failed: ${message}` }],
    };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
