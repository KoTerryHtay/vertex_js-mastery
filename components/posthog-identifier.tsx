"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect } from "react";
import posthog from "posthog-js";

/**
 * Identifies the signed-in Clerk user with PostHog so that client-side
 * events are tied to the correct person profile.
 * Mounted once in the root layout inside <ClerkProvider>.
 */
export function PostHogIdentifier() {
  const { user, isLoaded } = useUser();

  useEffect(() => {
    if (!isLoaded) return;

    if (user) {
      posthog.identify(user.id, {
        email: user.primaryEmailAddress?.emailAddress,
        name: user.fullName ?? undefined,
        username: user.username ?? undefined,
      });
    } else {
      // Reset when the user signs out so the anonymous id is fresh
      posthog.reset();
    }
  }, [isLoaded, user]);

  return null;
}
