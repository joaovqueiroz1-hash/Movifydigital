import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const { supabaseResponse, user, supabase } = await updateSession(request);

  // Public routes — always accessible
  if (pathname.startsWith("/login") || pathname.startsWith("/magic-link")) {
    if (user) {
      // Already logged in — redirect to correct portal
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role === "admin") {
        return NextResponse.redirect(new URL("/admin/dashboard", request.url));
      } else if (profile?.role === "member") {
        return NextResponse.redirect(new URL("/team/my-tasks", request.url));
      } else if (profile?.role === "client") {
        return NextResponse.redirect(new URL("/client/approve", request.url));
      }
    }
    return supabaseResponse;
  }

  // Protected routes — require authentication
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Fetch profile role for authorization
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = profile?.role;

  if (pathname.startsWith("/admin")) {
    if (role !== "admin") {
      if (role === "member") return NextResponse.redirect(new URL("/team/my-tasks", request.url));
      if (role === "client") return NextResponse.redirect(new URL("/client/approve", request.url));
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  if (pathname.startsWith("/team")) {
    if (role !== "member" && role !== "admin") {
      if (role === "client") return NextResponse.redirect(new URL("/client/approve", request.url));
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  if (pathname.startsWith("/client")) {
    if (role !== "client" && role !== "admin") {
      if (role === "member") return NextResponse.redirect(new URL("/team/my-tasks", request.url));
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
