/**
 * Al Noor Grand Hotel & Suites - Configuration
 * ------------------------------------------------------------------
 * HOW TO UPDATE URLs:
 * 1. Change HOTEL_NAME below to update the brand title shown on both pages.
 * 2. Replace CHAT_WEBHOOK_URL with your n8n Chat Trigger Webhook URL
 *    (found in your n8n workflow under the Chat Trigger node).
 * 3. Replace MCP_SERVER_URL with your n8n MCP Server Trigger URL
 *    (found in your n8n workflow under the MCP Server Trigger node).
 * 4. Save this file and refresh your browser — no build step is needed.
 *
 * NOTE: If your browser blocks direct requests to MCP_SERVER_URL due to
 * CORS, enable CORS headers on your n8n MCP endpoint or serve behind a
 * reverse proxy that adds Access-Control-Allow-Origin headers.
 */
const CONFIG = {
  HOTEL_NAME: "Al Noor Grand Hotel & Suites",
  CHAT_WEBHOOK_URL: "https://aggent.app.n8n.cloud/webhook/c78a0f19-15b7-4ea6-8b9d-3cbed1e9708d",
  MCP_SERVER_URL: "https://aggent.app.n8n.cloud/mcp/153b7368-1fb4-4a4c-9824-6feb32794964"
};
