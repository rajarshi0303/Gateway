import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtectedRoute = createRouteMatcher(["/dashboard(.*)"]);
const isOnboardingRoute = createRouteMatcher(["/onboarding(.*)"]);
const isCreateOrgRoute = createRouteMatcher([
  "/onboarding/create-organization",
]);
const isAdminRoute = createRouteMatcher([
  "/dashboard/team(.*)",
  "/dashboard/settings(.*)",
  "/dashboard/cost-governance(.*)",
]);
const isInviteRoute = createRouteMatcher(["/invite(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  if (isInviteRoute(request)) {
    return;
  }

  if (isProtectedRoute(request)) {
    await auth.protect();
    const { orgId, orgRole } = await auth();
    if (!orgId) {
      return NextResponse.redirect(
        new URL("/onboarding/create-organization", request.url),
      );
    }
    if (isAdminRoute(request) && orgRole !== "org:admin") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  if (isOnboardingRoute(request)) {
    await auth.protect();
    const { orgId } = await auth();
    if (orgId && isCreateOrgRoute(request)) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
