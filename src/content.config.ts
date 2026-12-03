import { glob } from "astro/loaders";
import { defineCollection, z } from "astro:content";

const agentCourseFolders = new Set([
  "berkeley_advanced_llm_agents",
  "berkeley_agentic_ai",
  "hf_agents",
  "stanford_self_improving_agents",
]);

const blog = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "./src/content/blog",
    generateId: ({ entry }) => {
      const [folder] = entry.split("/");
      const id = entry.replace(/\.(md|mdx)$/i, "");

      // Keep published agent lesson URLs stable after moving their source folders.
      return agentCourseFolders.has(folder) ? `agents/${id}` : id;
    },
  }),

  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date().optional(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { blog };