import { useEffect } from "react";

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Playtrove` : "Playtrove: find your next game";
  }, [title]);
}
