import { useSyncExternalStore } from "react";

/** False while the tab is hidden. Polling stops then and resumes at once when the tab returns (G-REL-01). */
export const usePageVisible = () =>
  useSyncExternalStore(
    (notify) => {
      document.addEventListener("visibilitychange", notify);
      return () => document.removeEventListener("visibilitychange", notify);
    },
    () => !document.hidden,
    () => true,
  );
