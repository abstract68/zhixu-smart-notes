import type { AppData, Course, Note } from "./types";

export const unarchivedCourse: Course = {
  id: "inbox",
  name: "未归档笔记",
  shortName: "INBOX",
  color: "#7a776e",
  softColor: "#f0eee8",
  icon: "Inbox",
};

export const seedData: AppData = {
  courses: [
    unarchivedCourse,
    {
      id: "web",
      name: "Web 应用开发",
      shortName: "WEB",
      color: "#6657d9",
      softColor: "#eeebff",
      icon: "Code2",
    },
    {
      id: "os",
      name: "操作系统",
      shortName: "OS",
      color: "#e27350",
      softColor: "#fff0ea",
      icon: "Cpu",
    },
    {
      id: "db",
      name: "数据库系统",
      shortName: "DB",
      color: "#238f83",
      softColor: "#e7f7f4",
      icon: "Database",
    },
    {
      id: "ai",
      name: "人工智能导论",
      shortName: "AI",
      color: "#bf7c24",
      softColor: "#fff5df",
      icon: "Sparkles",
    },
  ],
  notes: [
    {
      id: "note-web-01",
      courseId: "web",
      title: "React 组件与状态管理",
      excerpt:
        "组件是 React 应用的基本单元。状态用于描述组件在运行过程中的数据变化，状态更新会触发视图重新渲染。",
      content:
        "<h2>组件：构建界面的基本单元</h2><p>React 采用组件化思想，将复杂界面拆分为多个独立、可复用的部分。组件接收 <strong>props</strong> 作为输入，并通过 <strong>state</strong> 管理内部状态。</p><h2>状态与渲染</h2><p>当组件的状态发生变化时，React 会重新执行组件函数并计算新的虚拟 DOM，再通过 Diff 算法将变化同步到真实 DOM。</p><blockquote>核心原则：UI 是状态的函数，状态变化驱动视图更新。</blockquote><h2>状态提升与单向数据流</h2><p>多个组件需要共享状态时，可以将状态提升到它们最近的公共父组件。数据通过 props 向下传递，事件向上通知，从而形成单向数据流。</p><ul><li>局部状态优先放在组件内部</li><li>跨层级共享考虑 Context</li><li>复杂业务状态可使用状态管理库</li></ul>",
      tags: ["React", "组件化", "状态管理"],
      updatedAt: "今天 14:32",
      createdAt: "2026-11-12 10:00",
      favorite: true,
      analysis: {
        summary:
          "本课围绕 React 组件化开发展开，介绍了组件、props、state 与单项数据流，并说明状态变化如何触发界面重新渲染。",
        keywords: ["React", "组件", "状态", "虚拟 DOM", "单向数据流", "Props"],
        concepts: [
          {
            id: "react-core",
            name: "React",
            type: "工具",
            definition: "用于构建用户界面的 JavaScript 库，核心思想是组件化与数据驱动视图。",
            importance: 100,
            source: "讲义第 1 节：React 简介",
          },
          {
            id: "component",
            name: "组件",
            type: "核心概念",
            definition: "React 应用的基本构建单元，将界面、逻辑和样式封装为独立模块。",
            importance: 94,
            source: "讲义第 2 节：组件化思想",
          },
          {
            id: "state",
            name: "状态 State",
            type: "核心概念",
            definition: "组件内部的数据，变化后触发组件重新渲染。",
            importance: 91,
            source: "讲义第 3 节：状态与渲染",
          },
          {
            id: "props",
            name: "属性 Props",
            type: "核心概念",
            definition: "父组件向子组件传递数据的方式，对子组件而言是只读输入。",
            importance: 82,
            source: "讲义第 2 节：组件之间的通信",
          },
          {
            id: "virtual-dom",
            name: "虚拟 DOM",
            type: "原理",
            definition: "用 JavaScript 对象描述真实 DOM 结构，通过 Diff 算法减少昂贵的 DOM 操作。",
            importance: 79,
            source: "讲义第 3 节：渲染过程",
          },
          {
            id: "data-flow",
            name: "单向数据流",
            type: "原理",
            definition: "数据通过 props 自上而下传递，状态变更由事件触发，使数据变化更容易追踪。",
            importance: 76,
            source: "讲义第 4 节：状态提升",
          },
        ],
        relations: [
          { source: "react-core", target: "component", label: "以组件为核心", confidence: 98 },
          { source: "component", target: "state", label: "拥有", confidence: 96 },
          { source: "component", target: "props", label: "接收", confidence: 95 },
          { source: "state", target: "virtual-dom", label: "更新后触发计算", confidence: 92 },
          { source: "props", target: "data-flow", label: "构成", confidence: 88 },
          { source: "virtual-dom", target: "react-core", label: "属于核心机制", confidence: 86 },
        ],
        updatedAt: "今天 14:36",
      },
    },
    {
      id: "note-web-02",
      courseId: "web",
      title: "HTTP 请求与浏览器渲染",
      excerpt:
        "浏览器从 URL 解析开始，经过 DNS、TCP、HTTP 请求，最终完成 HTML 解析、样式计算、布局和绘制。",
      content:
        "<h2>一次页面请求的完整过程</h2><p>从输入 URL 到页面显示，浏览器会经历 DNS 查询、建立 TCP 连接、发送 HTTP 请求和接收响应等步骤。</p><h2>浏览器渲染流水线</h2><p>浏览器解析 HTML 构建 DOM 树，解析 CSS 构建 CSSOM，两者组合成渲染树。随后进行布局，计算元素位置和尺寸，最后经过绘制与合成显示页面。</p><h2>性能关键路径</h2><p>阻塞渲染的资源会推迟首次绘制。减少关键资源数量、压缩文件体积、使用缓存，可以缩短首屏时间。</p>",
      tags: ["HTTP", "渲染流程", "性能优化"],
      updatedAt: "昨天 19:10",
      createdAt: "2026-11-11 08:30",
      favorite: false,
      analysis: null,
    },
    {
      id: "note-web-03",
      courseId: "web",
      title: "异步任务与前后端协作",
      excerpt:
        "耗时任务不应阻塞 HTTP 请求。任务提交后返回 jobId，前端通过轮询或 SSE 获取处理进度。",
      content:
        "<h2>为什么需要异步任务</h2><p>上传课件、语音转写和模型分析都可能耗时较长。同步请求容易超时，也无法给用户提供稳定的进度反馈。</p><h2>任务队列</h2><p>后端接收到任务后写入队列，由 Worker 异步执行。常见组合是 Redis 与 Celery。接口立即返回任务编号和初始状态。</p><h2>获取任务进度</h2><p>前端可以定时轮询任务接口，或者使用 Server-Sent Events 接收后端推送。任务完成后，再获取分析结果并生成知识图谱。</p>",
      tags: ["异步任务", "Redis", "前后端协作"],
      updatedAt: "11 月 12 日",
      createdAt: "2026-11-10 14:20",
      favorite: true,
      analysis: null,
    },
    {
      id: "note-os-01",
      courseId: "os",
      title: "进程调度与死锁",
      excerpt:
        "进程调度决定哪个就绪进程获得 CPU。死锁的四个必要条件包括互斥、请求并保持、不可剥夺和循环等待。",
      content:
        "<h2>进程与线程</h2><p>进程是资源分配的基本单位，线程是 CPU 调度的基本单位。同一进程内的线程共享地址空间。</p><h2>进程调度算法</h2><p>常见调度算法包括先来先服务、短作业优先、时间片轮转和多级反馈队列。调度目标通常包括提高吞吐量、降低响应时间和保证公平性。</p><h2>死锁</h2><p>死锁产生的四个必要条件是互斥、请求并保持、不可剥夺和循环等待。可以通过破坏任一必要条件来预防死锁。</p>",
      tags: ["进程", "调度", "死锁"],
      updatedAt: "11 月 10 日",
      createdAt: "2026-11-08 09:00",
      favorite: false,
      analysis: {
        summary:
          "课程介绍了进程与线程的区别、常见进程调度算法，以及死锁产生的四个必要条件。",
        keywords: ["进程", "线程", "CPU 调度", "时间片轮转", "死锁"],
        concepts: [
          {
            id: "process",
            name: "进程",
            type: "核心概念",
            definition: "系统资源分配的基本单位，拥有独立的地址空间。",
            importance: 98,
            source: "课件第 2 页",
          },
          {
            id: "thread",
            name: "线程",
            type: "核心概念",
            definition: "CPU 调度的基本单位，同一进程内的线程共享地址空间。",
            importance: 92,
            source: "课件第 3 页",
          },
          {
            id: "scheduling",
            name: "进程调度",
            type: "方法",
            definition: "操作系统按策略决定哪个就绪进程获得 CPU 使用权。",
            importance: 95,
            source: "课件第 8 页",
          },
          {
            id: "round-robin",
            name: "时间片轮转",
            type: "方法",
            definition: "每个进程轮流执行固定时间片，适合分时系统。",
            importance: 82,
            source: "课件第 11 页",
          },
          {
            id: "deadlock",
            name: "死锁",
            type: "核心概念",
            definition: "多个进程因竞争资源而相互等待，导致都无法继续执行。",
            importance: 90,
            source: "课件第 18 页",
          },
        ],
        relations: [
          { source: "process", target: "thread", label: "包含", confidence: 98 },
          { source: "scheduling", target: "process", label: "调度对象", confidence: 96 },
          { source: "scheduling", target: "round-robin", label: "包含算法", confidence: 90 },
          { source: "process", target: "deadlock", label: "可能发生", confidence: 89 },
        ],
        updatedAt: "11 月 10 日",
      },
    },
    {
      id: "note-db-01",
      courseId: "db",
      title: "关系模型与 SQL 查询",
      excerpt:
        "关系模型使用二维表表示实体与联系，SQL 查询通过 SELECT、FROM、WHERE 等子句完成数据检索。",
      content:
        "<h2>关系模型</h2><p>关系数据库使用表、行和列组织数据。主键唯一标识一行，外键用于建立表与表之间的关联。</p><h2>SQL 查询</h2><p>SELECT 指定查询字段，FROM 指定数据来源，WHERE 过滤记录，GROUP BY 对结果分组，HAVING 对分组结果进行筛选。</p><h2>连接查询</h2><p>内连接返回两个表中满足连接条件的记录，左连接保留左表的全部记录，右连接保留右表的全部记录。</p>",
      tags: ["关系模型", "SQL", "连接查询"],
      updatedAt: "11 月 8 日",
      createdAt: "2026-11-07 15:40",
      favorite: false,
      analysis: null,
    },
    {
      id: "note-ai-01",
      courseId: "ai",
      title: "知识表示与语义网络",
      excerpt:
        "知识图谱通过实体、关系和属性描述现实世界中的知识，语义网络是早期知识表示的重要形式。",
      content:
        "<h2>知识表示</h2><p>知识表示研究如何将现实世界中的事实、概念和关系组织为计算机可处理的形式。</p><h2>语义网络</h2><p>语义网络使用节点表示概念，使用带标签的边表示概念之间的语义关系。</p><h2>知识图谱</h2><p>知识图谱通常以三元组形式存储知识，包括主体、谓词和客体。它可以支持语义搜索、推荐和智能问答。</p>",
      tags: ["知识图谱", "三元组", "语义搜索"],
      updatedAt: "11 月 5 日",
      createdAt: "2026-11-04 10:10",
      favorite: true,
      analysis: {
        summary:
          "本课介绍了知识表示、语义网络和知识图谱，重点说明了使用三元组组织知识的方式。",
        keywords: ["知识表示", "语义网络", "知识图谱", "三元组"],
        concepts: [
          {
            id: "knowledge-graph",
            name: "知识图谱",
            type: "核心概念",
            definition: "以实体和关系描述客观世界知识的图结构。",
            importance: 100,
            source: "课件第 12 页",
          },
          {
            id: "semantic-net",
            name: "语义网络",
            type: "核心概念",
            definition: "使用节点和带标签的边表示概念及其语义关系。",
            importance: 88,
            source: "课件第 7 页",
          },
          {
            id: "triple",
            name: "三元组",
            type: "方法",
            definition: "由主体、谓词、客体组成的基础知识表示单元。",
            importance: 90,
            source: "课件第 15 页",
          },
          {
            id: "semantic-search",
            name: "语义搜索",
            type: "应用",
            definition: "理解查询语义并基于概念关系检索相关信息。",
            importance: 75,
            source: "课件第 20 页",
          },
        ],
        relations: [
          { source: "semantic-net", target: "knowledge-graph", label: "发展而来", confidence: 88 },
          { source: "knowledge-graph", target: "triple", label: "采用", confidence: 95 },
          { source: "knowledge-graph", target: "semantic-search", label: "支撑", confidence: 84 },
        ],
        updatedAt: "11 月 5 日",
      },
    },
  ],
  reviewRecords: {
    "note-web-01::react": {
      status: "mastered",
      confidence: 2,
      reviewCount: 3,
      lastReviewedAt: "昨天",
    },
    "note-web-01::组件": {
      status: "learning",
      confidence: 1,
      reviewCount: 1,
      lastReviewedAt: "今天 09:20",
    },
    "note-os-01::进程调度": {
      status: "learning",
      confidence: 0,
      reviewCount: 2,
      lastReviewedAt: "11 月 12 日",
    },
    "note-ai-01::知识图谱": {
      status: "mastered",
      confidence: 2,
      reviewCount: 2,
      lastReviewedAt: "11 月 10 日",
    },
  },
};

export const starterContent =
  "<h2>今天学了什么？</h2><p>在这里记录课堂重点、自己的理解和疑问。你也可以点击右上角导入 PDF，或使用工具栏快速排版。</p><blockquote>小提示：内容越完整，智能分析生成的知识图谱越准确。</blockquote>";

export function createNote(courseId = unarchivedCourse.id): Note {
  const now = new Date();
  return {
    id: `note-${now.getTime()}`,
    courseId,
    title: "未命名课堂笔记",
    excerpt: "开始记录今天的学习内容……",
    content: starterContent,
    tags: ["新建笔记"],
    updatedAt: "刚刚",
    createdAt: now.toISOString(),
    analysis: null,
    favorite: false,
  };
}

export function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<\/(p|h[1-6]|li|blockquote|div)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
