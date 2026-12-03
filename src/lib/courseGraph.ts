import type { Analysis, Concept, Note, Relation } from "../types";

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[\s·\-—_/\\()[\]（）【】]/g, "");
}

function stableId(name: string): string {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 33 + name.charCodeAt(index)) % 10000000;
  }
  return `course-${hash.toString(36)}`;
}

export function buildCourseGraph(notes: Note[]): Analysis | null {
  const analyzedNotes = notes.filter(
    (note): note is Note & { analysis: Analysis } => Boolean(note.analysis),
  );
  if (analyzedNotes.length === 0) return null;

  const conceptMap = new Map<string, Concept>();
  const oldIdToNewId = new Map<string, string>();
  const keywords: string[] = [];
  const summaries: string[] = [];

  for (const note of analyzedNotes) {
    summaries.push(note.analysis.summary);
    keywords.push(...note.analysis.keywords);

    for (const concept of note.analysis.concepts) {
      const key = normalizeName(concept.name);
      const existing = conceptMap.get(key);
      oldIdToNewId.set(`${note.id}:${concept.id}`, existing?.id ?? stableId(key));

      if (!existing) {
        conceptMap.set(key, {
          ...concept,
          id: stableId(key),
          source: `汇总自 ${analyzedNotes.length} 篇课程笔记`,
          noteIds: [note.id],
        });
        continue;
      }

      existing.importance = Math.max(existing.importance, concept.importance);
      existing.noteIds = [...new Set([...(existing.noteIds ?? []), note.id])];
      if (concept.definition.length > existing.definition.length) {
        existing.definition = concept.definition;
      }
    }
  }

  const relationMap = new Map<string, Relation>();
  for (const note of analyzedNotes) {
    for (const relation of note.analysis.relations) {
      const source = oldIdToNewId.get(`${note.id}:${relation.source}`);
      const target = oldIdToNewId.get(`${note.id}:${relation.target}`);
      if (!source || !target || source === target) continue;
      const key = `${source}|${target}|${relation.label}`;
      const existing = relationMap.get(key);
      if (existing) {
        existing.confidence = Math.max(existing.confidence, relation.confidence);
      } else {
        relationMap.set(key, { ...relation, source, target });
      }
    }
  }

  const concepts = [...conceptMap.values()].slice(0, 40);
  const conceptIds = new Set(concepts.map((concept) => concept.id));
  const relations = [...relationMap.values()]
    .filter(
      (relation) => conceptIds.has(relation.source) && conceptIds.has(relation.target),
    )
    .slice(0, 80);

  return {
    summary: `已汇总 ${analyzedNotes.length} 篇已分析笔记。${summaries[0] ?? ""}`,
    keywords: [...new Set(keywords)].slice(0, 10),
    concepts,
    relations,
    updatedAt: `${analyzedNotes.length} 篇笔记`,
  };
}
