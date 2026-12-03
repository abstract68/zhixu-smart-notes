import { stripHtml } from "../data";
import type { Analysis, Concept, ConceptType, Note, Relation } from "../types";

interface ConceptRule {
  name: string;
  aliases: string[];
  type: ConceptType;
  definition: string;
}

const conceptRules: ConceptRule[] = [
  {
    name: "React",
    aliases: ["react", "组件化"],
    type: "工具",
    definition: "采用组件化思想构建用户界面的 JavaScript 库。",
  },
  {
    name: "组件",
    aliases: ["组件", "component"],
    type: "核心概念",
    definition: "封装界面与逻辑、可独立复用的 UI 基本单元。",
  },
  {
    name: "状态管理",
    aliases: ["状态管理", "state", "状态"],
    type: "核心概念",
    definition: "对应用运行状态进行组织、更新和共享的机制。",
  },
  {
    name: "虚拟 DOM",
    aliases: ["虚拟 dom", "virtual dom"],
    type: "原理",
    definition: "以 JavaScript 对象描述 UI 结构，并通过 Diff 提高更新效率。",
  },
  {
    name: "HTTP",
    aliases: ["http", "请求响应"],
    type: "核心概念",
    definition: "浏览器与服务器之间传输超文本资源的应用层协议。",
  },
  {
    name: "浏览器渲染",
    aliases: ["浏览器渲染", "渲染流水线", "渲染树", "dom 树", "布局", "绘制"],
    type: "原理",
    definition: "浏览器将 HTML、CSS 转换为可显示页面的完整处理过程。",
  },
  {
    name: "异步任务",
    aliases: ["异步任务", "任务队列", "worker", "celery"],
    type: "方法",
    definition: "将耗时操作移出同步请求，通过队列在后台执行并反馈进度。",
  },
  {
    name: "进程",
    aliases: ["进程", "process"],
    type: "核心概念",
    definition: "操作系统资源分配的基本单位，拥有独立地址空间。",
  },
  {
    name: "线程",
    aliases: ["线程", "thread"],
    type: "核心概念",
    definition: "CPU 调度的基本单位，同一进程内的线程共享资源。",
  },
  {
    name: "进程调度",
    aliases: ["进程调度", "调度算法", "时间片轮转", "cpu 调度"],
    type: "方法",
    definition: "操作系统按照特定策略为就绪进程分配 CPU 的过程。",
  },
  {
    name: "死锁",
    aliases: ["死锁", "循环等待", "互斥"],
    type: "核心概念",
    definition: "多个执行单元互相等待资源，导致都无法继续运行的状态。",
  },
  {
    name: "关系模型",
    aliases: ["关系模型", "关系数据库", "主键", "外键"],
    type: "核心概念",
    definition: "以二维表、主键和外键组织实体及其联系的数据模型。",
  },
  {
    name: "SQL",
    aliases: ["sql", "select", "连接查询"],
    type: "工具",
    definition: "用于定义、操作和查询关系数据库的标准语言。",
  },
  {
    name: "知识图谱",
    aliases: ["知识图谱", "knowledge graph", "语义网络"],
    type: "核心概念",
    definition: "以节点和关系组织知识的图结构，可用于语义搜索与推理。",
  },
  {
    name: "三元组",
    aliases: ["三元组", "主体", "谓词", "客体"],
    type: "方法",
    definition: "由主体、谓词和客体组成的结构化知识表示单元。",
  },
];

const relationPatterns: Array<{
  source: string;
  target: string;
  label: string;
}> = [
  { source: "React", target: "组件", label: "采用" },
  { source: "组件", target: "状态管理", label: "包含" },
  { source: "组件", target: "虚拟 DOM", label: "生成" },
  { source: "HTTP", target: "浏览器渲染", label: "触发" },
  { source: "浏览器渲染", target: "异步任务", label: "并行处理" },
  { source: "进程", target: "线程", label: "包含" },
  { source: "进程调度", target: "进程", label: "选择" },
  { source: "进程", target: "死锁", label: "可能发生" },
  { source: "关系模型", target: "SQL", label: "使用" },
  { source: "知识图谱", target: "三元组", label: "采用" },
  { source: "异步任务", target: "HTTP", label: "扩展" },
];

function hashValue(text: string): number {
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) % 100000;
  }
  return hash;
}

function splitSentences(text: string): string[] {
  return text
    .split(/[。！？!?；;\n]+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 8);
}

function makeSummary(text: string): string {
  const sentences = splitSentences(text);
  if (sentences.length === 0) {
    return "还没有足够的内容可供分析，请先补充课堂笔记。";
  }

  const selected: string[] = [];
  const targetLength = Math.min(115, text.length * 0.35);
  let currentLength = 0;

  for (const sentence of sentences) {
    if (currentLength >= targetLength && selected.length >= 2) break;
    selected.push(sentence);
    currentLength += sentence.length;
  }

  const summary = selected.join("。");
  return `${summary}${summary.endsWith("。") ? "" : "。"}`;
}

function extractFallbackPhrases(text: string): string[] {
  const englishTerms = text.match(/\b[A-Z][A-Za-z0-9+#.-]{1,18}\b/g) ?? [];
  const bracketTerms =
    text.match(/[《「“"]([^》」”"]{2,12})[》」”"]/g)?.map((item) => item.slice(1, -1)) ?? [];
  const candidates = [...englishTerms, ...bracketTerms];
  return [...new Set(candidates.map((term) => term.trim()).filter((term) => term.length > 1))];
}

function inferDefinition(term: string, text: string): string {
  const sentence = splitSentences(text).find((item) => item.includes(term));
  if (!sentence) return `${term} 是本次课堂内容中的重点知识点。`;
  return sentence.length > 70 ? `${sentence.slice(0, 67)}…` : sentence;
}

export function analyzeNote(note: Note): Analysis {
  const text = `${note.title} ${stripHtml(note.content)}`;
  const normalized = text.toLowerCase();
  const matchedRules = conceptRules.filter((rule) =>
    rule.aliases.some((alias) => normalized.includes(alias.toLowerCase())),
  );
  const fallbackTerms = extractFallbackPhrases(text);
  const seed = hashValue(note.id + note.content);
  const concepts: Concept[] = matchedRules.map((rule, index) => ({
    id: `${note.id}-concept-${index}`,
    name: rule.name,
    type: rule.type,
    definition: inferDefinition(rule.name, text) || rule.definition,
    importance: Math.max(60, 96 - index * 4 - (seed % 5)),
    source: `笔记原文 · 相关段落 ${index + 1}`,
  }));

  for (const term of fallbackTerms.slice(0, Math.max(0, 5 - concepts.length))) {
    if (concepts.some((concept) => concept.name === term)) continue;
    concepts.push({
      id: `${note.id}-fallback-${concepts.length}`,
      name: term,
      type: "核心概念",
      definition: inferDefinition(term, text),
      importance: 68 - concepts.length,
      source: "笔记原文 · 自动提取",
    });
  }

  if (concepts.length === 0) {
    concepts.push(
      {
        id: `${note.id}-topic`,
        name: note.title,
        type: "核心概念",
        definition: inferDefinition(note.title, text),
        importance: 90,
        source: "笔记标题",
      },
      {
        id: `${note.id}-review`,
        name: "课堂复习",
        type: "方法",
        definition: "结合摘要与原文回顾本课重点，并补齐知识关联。",
        importance: 62,
        source: "学习建议",
      },
    );
  }

  const names = new Set(concepts.map((concept) => concept.name));
  const relations: Relation[] = relationPatterns
    .filter((pattern) => names.has(pattern.source) && names.has(pattern.target))
    .map((pattern, index) => ({
      source: concepts.find((concept) => concept.name === pattern.source)!.id,
      target: concepts.find((concept) => concept.name === pattern.target)!.id,
      label: pattern.label,
      confidence: 96 - index * 3,
    }));

  if (relations.length === 0 && concepts.length > 1) {
    for (let index = 1; index < concepts.length; index += 1) {
      relations.push({
        source: concepts[0].id,
        target: concepts[index].id,
        label: index % 2 === 0 ? "关联" : "包含",
        confidence: 86 - index * 2,
      });
    }
  }

  const keywords = [
    ...concepts.map((concept) => concept.name),
    ...note.tags,
    ...matchedRules.flatMap((rule) => rule.aliases.slice(1, 2)),
  ]
    .filter((item, index, list) => item && list.indexOf(item) === index)
    .slice(0, 8);

  return {
    summary: makeSummary(stripHtml(note.content)),
    keywords,
    concepts,
    relations,
    updatedAt: new Date().toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

