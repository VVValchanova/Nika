import type { NextRequest } from "next/server";

async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  if (path.some(segment => segment === "." || segment === ".." || segment.includes("/"))) {
    return Response.json({ detail: "Невалиден адрес." }, { status: 400 });
  }
  const unsafe = !["GET", "HEAD"].includes(request.method);
  const origin = request.headers.get("origin");
  const originHost = origin && URL.canParse(origin) ? new URL(origin).host : null;
  if (unsafe && (request.headers.get("sec-fetch-site") === "cross-site" ||
      (origin && originHost !== request.headers.get("host")))) {
    return Response.json({ detail: "Невалиден произход на заявката." }, { status: 403 });
  }
  const api = process.env.BACKEND_URL ?? process.env.NEXT_PUBLIC_API ?? "http://127.0.0.1:8000";
  const url = new URL("/api/" + path.map(encodeURIComponent).join("/"), api);
  url.search = request.nextUrl.search;
  const headers = new Headers();
  const isStripeWebhook = path.join("/") === "payments/stripe/webhook";
  for (const name of isStripeWebhook ? ["content-type", "stripe-signature"] : ["cookie", "content-type"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  try {
    const upstream = await fetch(url, {
      method: request.method,
      headers,
      body: ["POST", "PUT", "PATCH"].includes(request.method) ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      redirect: "manual",
    });
    const result = new Headers({ "Cache-Control": "no-store" });
    const type = upstream.headers.get("content-type");
    if (type) result.set("content-type", type);
    for (const cookie of upstream.headers.getSetCookie()) result.append("set-cookie", cookie);
    return new Response(upstream.body, { status: upstream.status, headers: result });
  } catch {
    return Response.json({ detail: "Няма връзка със сървъра. Опитайте отново." }, { status: 503 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
