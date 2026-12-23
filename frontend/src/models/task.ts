import { z } from "zod";

export const taskSchema = z.object({
  title: z.string().min(1),
  source: z.string().min(1),
  assignee: z.string().min(1).nullable(),
  deadline: z.string().min(1).nullable(),
});
export type Task = z.infer<typeof taskSchema>;
