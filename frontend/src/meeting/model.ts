import { z } from "zod";

const text = z.string().min(1);
export const reportSchema = z.object({
  title: text,
  summary: text,
  tasks: z.array(
    z.object({
      title: text,
      source: text,
      assignee: text.nullable(),
      deadline: text.nullable(),
    }),
  ),
});
export type Meeting = z.infer<typeof reportSchema> & {
  id: string;
  date: number;
  text: string;
};
