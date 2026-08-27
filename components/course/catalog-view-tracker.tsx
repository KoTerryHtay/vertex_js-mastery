"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

/**
 * Fires `catalog_viewed` once per mount — top-of-funnel.
 */
export function CatalogViewTracker({ courseCount }: { courseCount: number }) {
  useEffect(() => {
    posthog.capture("catalog_viewed", {
      course_count: courseCount,
      $current_url: window.location.pathname + window.location.search,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
