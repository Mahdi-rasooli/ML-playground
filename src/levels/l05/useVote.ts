import { useMemo } from "react";
import { vote, type Vote } from "./model";

export function useVote(point: { income: number; ed: number }, k: number, stretch: number): Vote {
  return useMemo(() => vote(point, k, stretch), [point, k, stretch]);
}
