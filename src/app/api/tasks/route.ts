import { proxyToApi } from "@/lib/api/proxy";

export async function GET(req: Request) {
  return proxyToApi(req, "/tasks", "GET");
}

export async function POST(req: Request) {
  return proxyToApi(req, "/tasks", "POST");
}
