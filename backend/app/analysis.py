from __future__ import annotations

import hashlib
import html
import re
from datetime import datetime
from typing import Any


CONCEPT_RULES: dict[str, dict[str, Any]] = {
    "React": {
        "aliases": ("react", "组件化"),
        "type": "工具",
        "definition": "采用组件化思想构建用户界面的 JavaScript 库。",
    },
    "组件": {
        "aliases": ("组件", "component"),
        "type": "核心概念",
        "definition": "封装界面与逻辑、可独立复用的 UI 基本单元。",
    },
    "状态管理": {
        "aliases": ("状态管理", "state", "状态"),
        "type": "核心概念",
        "definition": "对应用运行状态进行组织、更新和共享的机制。",
    },
    "虚拟 DOM": {
        "aliases": ("虚拟 dom", "virtual dom"),
        "type": "原理",
        "definition": "以 JavaScript 对象描述 UI 结构，并通过 Diff 提高更新效率。",
    },
    "HTTP": {
        "aliases": ("http", "请求响应"),
        "type": "核心概念",
        "definition": "浏览器与服务器之间传输超文本资源的应用层协议。",
    },
    "浏览器渲染": {
        "aliases": ("浏览器渲染", "渲染流水线", "渲染树", "dom 树", "布局", "绘制"),
        "type": "原理",
        "definition": "浏览器将 HTML、CSS 转换为可显示页面的完整处理过程。",
    },
    "异步任务": {
        "aliases": ("异步任务", "任务队列", "worker", "celery"),
        "type": "方法",
        "definition": "将耗时操作移出同步请求，通过队列在后台执行并反馈进度。",
    },
    "进程": {
        "aliases": ("进程", "process"),
        "type": "核心概念",
        "definition": "操作系统资源分配的基本单位，拥有独立地址空间。",
    },
    "线程": {
        "aliases": ("线程", "thread"),
        "type": "核心概念",
        "definition": "CPU 调度的基本单位，同一进程内的线程共享资源。",
    },
    "进程调度": {
        "aliases": ("进程调度", "调度算法", "时间片轮转", "cpu 调度"),
        "type": "方法",
        "definition": "操作系统按照特定策略为就绪进程分配 CPU 的过程。",
    },
    "死锁": {
        "aliases": ("死锁", "循环等待", "互斥"),
        "type": "核心概念",
        "definition": "多个执行单元互相等待资源，导致都无法继续运行的状态。",
    },
    "关系模型": {
        "aliases": ("关系模型", "关系数据库", "主键", "外键"),
        "type": "核心概念",
        "definition": "以二维表、主键和外键组织实体及其联系的数据模型。",
    },
    "SQL": {
        "aliases": ("sql", "select", "连接查询"),
        "type": "工具",
        "definition": "用于定义、操作和查询关系数据库的标准语言。",
    },
    "知识图谱": {
        "aliases": ("知识图谱", "knowledge graph", "语义网络"),
        "type": "核心概念",
        "definition": "以节点和关系组织知识的图结构，可用于语义搜索与推理。",
    },
    "三元组": {
        "aliases": ("三元组", "主体", "谓词", "客体"),
        "type": "方法",
        "definition": "由主体、谓词和客体组成的结构化知识表示单元。",
    },
}

RELATION_PATTERNS = (
    ("React", "组件", "采用"),
    ("组件", "状态管理", "包含"),
    ("组件", "虚拟 DOM", "生成"),
    ("HTTP", "浏览器渲染", "触发"),
    ("浏览器渲染", "异步任务", "并行处理"),
    ("进程", "线程", "包含"),
    ("进程调度", "进程", "选择"),
    ("进程", "死锁", "可能发生"),
    ("关系模型", "SQL", "使用"),
    ("知识图谱", "三元组", "采用"),
    ("异步任务", "HTTP", "扩展"),
)


def plain_text(content: str) -> str:
    text = re.sub(r"<style[^>]*>.*?</style>", " ", content, flags=re.I | re.S)
    text = re.sub(r"<script[^>]*>.*?</script>", " ", text, flags=re.I | re.S)
    text = re.sub(r"</(p|h[1-6]|li|blockquote|div)>", "\n", text, flags=re.I)
    text = re.sub(r"<br\s*/?>", "\n", text, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    return re.sub(r"[ \t]+", " ", text).strip()


def split_sentences(text: str) -> list[str]:
    return [
        sentence.strip()
        for sentence in re.split(r"[。！？!?；;\n]+", text)
        if len(sentence.strip()) > 8
    ]


def stable_id(note_id: str, name: str) -> str:
    digest = hashlib.sha1(f"{note_id}:{name}".encode("utf-8")).hexdigest()[:10]
    return f"{note_id}-concept-{digest}"


def analyze_text(note_id: str, title: str, content: str, tags: list[str]) -> dict[str, Any]:
    text = plain_text(content)
    normalized = f"{title} {text}".lower()
    matched = [
        (name, rule)
        for name, rule in CONCEPT_RULES.items()
        if any(alias in normalized for alias in rule["aliases"])
    ]
    sentences = split_sentences(text)

    concepts = []
    for index, (name, rule) in enumerate(matched):
        supporting = next((sentence for sentence in sentences if name in sentence), "")
        definition = (
            supporting[:70] + ("…" if len(supporting) > 70 else "")
            if supporting
            else rule["definition"]
        )
        concepts.append(
            {
                "id": stable_id(note_id, name),
                "name": name,
                "type": rule["type"],
                "definition": definition,
                "importance": max(60, 96 - index * 4),
                "source": f"笔记原文 · 相关段落 {index + 1}",
            }
        )

    if not concepts:
        concepts.append(
            {
                "id": stable_id(note_id, title or "课堂重点"),
                "name": title or "课堂重点",
                "type": "核心概念",
                "definition": "由课堂笔记标题归纳出的主题知识点。",
                "importance": 90,
                "source": "笔记标题",
            }
        )

    names = {concept["name"] for concept in concepts}
    by_name = {concept["name"]: concept for concept in concepts}
    relations = [
        {
            "source": by_name[source]["id"],
            "target": by_name[target]["id"],
            "label": label,
            "confidence": max(78, 96 - index * 3),
        }
        for index, (source, target, label) in enumerate(RELATION_PATTERNS)
        if source in names and target in names
    ]

    if not relations and len(concepts) > 1:
        relations = [
            {
                "source": concepts[0]["id"],
                "target": concept["id"],
                "label": "相关",
                "confidence": max(72, 88 - index * 3),
            }
            for index, concept in enumerate(concepts[1:6], start=1)
        ]

    summary_sentences = sentences[:2]
    summary = "。".join(summary_sentences) if summary_sentences else "当前笔记内容较短，暂未形成摘要。"
    if summary and not summary.endswith("。"):
        summary += "。"

    keywords = list(dict.fromkeys([concept["name"] for concept in concepts] + tags))[:8]
    return {
        "summary": summary,
        "keywords": keywords,
        "concepts": concepts,
        "relations": relations,
        "updatedAt": datetime.now().strftime("%H:%M"),
    }
