import { projectCards, TAGS, APPROACH } from '$lib/server/content.js';

export function load() {
  const projects = projectCards();
  const used = new Set(projects.flatMap((p) => p.tags.map((t) => t.id)));
  return {
    projects,
    tags: Object.entries(TAGS).filter(([id]) => used.has(id)).map(([id, label]) => ({ id, label })),
    approaches: Object.entries(APPROACH).filter(([id]) => projects.some((p) => p.approach === id)).map(([id, label]) => ({ id, label }))
  };
}
