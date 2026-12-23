import { useMutation } from "@tanstack/react-query";
import { summarize } from "@/api/summarize";
import type { Meeting } from "@/models/meeting";

export function useSummarize(onSuccess: (meeting: Meeting) => void) {
  return useMutation({
    mutationFn: summarize,
    retry: false,
    networkMode: "always",
    onSuccess,
  });
}
