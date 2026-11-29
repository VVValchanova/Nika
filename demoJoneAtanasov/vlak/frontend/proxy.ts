import { NextResponse, type NextRequest } from "next/server";
import { isLocale, localeCookie, pathLocale, preferredLocale, stripLocale } from "./lib/locale";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const prefix = pathLocale(pathname);
  const manifestLocale = pathname === "/manifest.webmanifest" && request.nextUrl.searchParams.get("lang");
  const locale = prefix ?? (isLocale(manifestLocale) ? manifestLocale :
    preferredLocale(request.cookies.get(localeCookie)?.value, request.headers.get("accept-language")));
  const headers = new Headers(request.headers);
  headers.set("x-nika-locale", locale);
  headers.set("x-nika-path", stripLocale(pathname));
  if (!prefix) return NextResponse.next({ request: { headers } });
  const destination = request.nextUrl.clone();
  destination.pathname = stripLocale(pathname);
  return NextResponse.rewrite(destination, { request: { headers } });
}

export const config = {
  matcher: ["/manifest.webmanifest", "/((?!api(?:/|$)|_next/|.*\\.[^/]+$).*)"],
};
