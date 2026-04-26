import { proxyToApi } from "@/lib/api/proxy";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return proxyToApi(req, `/tasks/${encodeURIComponent(id)}`, "GET");
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return proxyToApi(req, `/tasks/${encodeURIComponent(id)}`, "PATCH");
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return proxyToApi(req, `/tasks/${encodeURIComponent(id)}`, "DELETE");
}
