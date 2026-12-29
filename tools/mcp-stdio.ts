// Общий цикл MCP-сервера поверх stdio: только инструменты, по одному JSON в строке.
import process from 'node:process';
import readline from 'node:readline';

export type Tool = { name: string; description: string; inputSchema: object };
export type Server = {
  name: string;
  instructions?: string;
  tools: Tool[];
  call: (name: string, args: Record<string, unknown>) => Promise<string> | string;
};

type Request = { id?: number | string; method: string; params?: { protocolVersion?: string; name?: string; arguments?: Record<string, unknown> } };

async function respond(server: Server, request: Request): Promise<object> {
  const { method, params } = request;

  if (method === 'initialize') {
    return { result: { protocolVersion: params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: server.name, version: '1.0.0' }, instructions: server.instructions } };
  }

  if (method === 'ping') return { result: {} };

  if (method === 'tools/list') return { result: { tools: server.tools } };

  if (method === 'tools/call' && server.tools.some((tool) => tool.name === params?.name)) {
    try {
      return { result: { content: [{ type: 'text', text: await server.call(params!.name!, params!.arguments ?? {}) }] } };
    } catch (error) {
      return { result: { isError: true, content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }] } };
    }
  }

  return { error: { code: -32601, message: `Неизвестный метод: ${method}` } };
}

export async function serve(server: Server): Promise<void> {
  for await (const line of readline.createInterface({ input: process.stdin })) {
    let request: Request;
    try {
      request = JSON.parse(line) as Request;
    } catch {
      continue;
    }
    // Уведомления без id ответа не ждут.
    if (request.id !== undefined) process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: request.id, ...(await respond(server, request)) })}\n`);
  }
}
