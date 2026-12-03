import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Cloud,
  Code2,
  Database,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LockKeyhole,
  Maximize2,
  Network,
  Pause,
  Play,
  Presentation,
  RotateCcw,
  Server,
  ShieldCheck,
  Sparkles,
  TimerReset,
  Upload,
  Users,
  Workflow,
  Zap,
} from "lucide-react";
import type { View } from "../types";

type FeatureView = Exclude<View, "showcase">;

interface ShowcaseSection {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  duration: number;
  start: number;
  headline: string;
  description: string;
  notes: readonly string[];
  takeaway: string;
  evidence: string;
  demoLabel: string;
  demoView: FeatureView;
}

const sectionDefinitions = [
  {
    id: "background",
    number: "01",
    title: "开发背景与问题定义",
    shortTitle: "项目背景",
    duration: 50,
    headline: "课堂知识很多，真正被连接起来的却很少。",
    description:
      "大学生在课堂上需要同时听讲、记录和整理资料，期末复习时又缺乏清晰的知识脉络。知序把碎片化笔记转化为可探索、可复习的个人知识网络。",
    notes: [
      "先说明课堂笔记与期末复习之间的真实断层。",
      "强调项目目标不是“再做一个笔记软件”，而是建立可追溯的知识连接。",
      "用首页三个核心数据快速建立项目完成度。",
      "最后引出设计原则：降低记录成本，提高复习价值。",
    ],
    takeaway: "项目的核心不是生成更多文字，而是让课堂内容形成可追溯、可复习的结构。",
    evidence: "学习首页集中展示课程、笔记、知识点与关系数据。",
    demoLabel: "查看学习首页",
    demoView: "dashboard",
  },
  {
    id: "overview",
    number: "02",
    title: "产品概览与功能闭环",
    shortTitle: "功能概览",
    duration: 40,
    headline: "从记录、理解到复习，形成完整学习闭环。",
    description:
      "系统包含课程与笔记管理、PDF 导入、智能分析、知识图谱、人工校正和主动回忆复习。数据由后端持久化，并支持多用户隔离。",
    notes: [
      "不要逐项念功能，用“记录 → 分析 → 连接 → 复习”串联。",
      "强调每个模块都能在真实页面中操作。",
      "说明这是完整 Web 应用，不是静态原型。",
      "指出所有模块共享同一份知识数据，不是彼此割裂的工具。",
    ],
    takeaway: "四个模块共享同一份数据，形成从课堂记录到考前复习的完整链路。",
    evidence: "每个模块都可以从展示页右侧按钮直接进入真实应用操作。",
    demoLabel: "打开课堂笔记",
    demoView: "notes",
  },
  {
    id: "architecture",
    number: "03",
    title: "概要设计与技术架构",
    shortTitle: "技术架构",
    duration: 60,
    headline: "React 单页应用 + FastAPI 服务 + 关系数据库。",
    description:
      "前端负责富文本编辑、图谱交互和状态管理；后端负责鉴权、数据持久化和异步分析任务。前后端通过 REST API 协作，离线时自动切换本地模式。",
    notes: [
      "按浏览器、Web 服务、数据库三层讲架构。",
      "重点说明异步任务如何避免长请求阻塞。",
      "点出离线兜底是面向现场演示的工程化设计。",
      "补充一句：前端单体 SPA 配合轻量 API，符合课程项目规模。",
    ],
    takeaway: "前后端分层让复杂交互、持久化和长任务各自承担清晰职责。",
    evidence: "npm run check 同时验证前端生产构建和后端接口测试。",
    demoLabel: "查看实时工作台",
    demoView: "dashboard",
  },
  {
    id: "security",
    number: "04",
    title: "账号体系与多用户隔离",
    shortTitle: "多用户安全",
    duration: 50,
    headline: "每个账号拥有独立、可验证的数据空间。",
    description:
      "密码使用 PBKDF2 哈希保存，登录后签发随机会话令牌。后端从令牌解析当前用户，并以 user_id 约束所有课程、笔记、分析任务和复习记录。",
    notes: [
      "现场可用演示账号登录，再展示注册入口。",
      "强调后端不接收前端传入的用户身份。",
      "说明本地缓存也按用户 ID 分离。",
      "补充：数据库对课程、笔记、任务和复习记录都带 user_id。",
    ],
    takeaway: "用户身份由会话确定，而不是由前端参数声明，从源头阻止越权访问。",
    evidence: "自动测试覆盖未登录拒绝访问和两个账号的数据隔离。",
    demoLabel: "进入个人工作台",
    demoView: "dashboard",
  },
  {
    id: "ai-workflow",
    number: "05",
    title: "笔记处理与异步分析",
    shortTitle: "智能分析",
    duration: 80,
    headline: "长任务不再阻塞页面，分析过程真实可见。",
    description:
      "用户可以编辑富文本笔记、导入 PDF 并提交分析。后端创建异步任务，前端轮询进度，最终得到摘要、关键词、知识点和关系结构。",
    notes: [
      "演示新建笔记后直接点击智能分析。",
      "指出任务进度条和阶段文字来自后端任务状态。",
      "分析结果会回到富文本侧栏和知识图谱。",
      "如果后端关闭，说明系统会自动降级为本地规则分析。",
    ],
    takeaway: "异步任务让页面保持响应，离线回退则保证现场演示不中断。",
    evidence: "分析请求返回 jobId，前端轮询直到 succeeded 并回写结果。",
    demoLabel: "演示智能分析",
    demoView: "notes",
  },
  {
    id: "graph",
    number: "06",
    title: "知识图谱与人工校正",
    shortTitle: "知识图谱",
    duration: 90,
    headline: "让知识点之间真正产生可解释的联系。",
    description:
      "ECharts 图谱支持拖拽、缩放、节点搜索和关系详情。系统提供单篇、课程和全局三种视图，用户还能修改知识点、删除错误关系并补充人工关系。",
    notes: [
      "先展示单篇图谱，再切换到课程和全局图谱。",
      "点击节点说明来源溯源和定义详情。",
      "强调人工校正解决自动抽取结果不可控的问题。",
      "补充关系类型、置信度和来源片段如何控制图谱质量。",
    ],
    takeaway: "自动抽取提高效率，人工校正和来源追溯保证图谱可用。",
    evidence: "同一页面支持单篇、课程、全局三层视图与节点关系编辑。",
    demoLabel: "打开知识图谱",
    demoView: "graph",
  },
  {
    id: "review",
    number: "07",
    title: "主动回忆与复习闭环",
    shortTitle: "复习闭环",
    duration: 60,
    headline: "知识点不仅被展示，还要帮助记忆。",
    description:
      "系统自动把图谱概念转换为复习卡片。用户先回忆再揭示答案，并标记掌握程度。掌握度低的卡片会自动排在队列前面。",
    notes: [
      "点击“显示答案”，再到“已掌握”。",
      "说明掌握度、复习次数和来源笔记都会保存。",
      "用复习闭环收束项目的完整产品价值。",
      "指出掌握度较低的卡片会自动获得更高复习优先级。",
    ],
    takeaway: "复习不是简单翻看，而是通过主动回忆和即时反馈形成闭环。",
    evidence: "复习状态、掌握度和次数会随账号持久化保存。",
    demoLabel: "演示复习卡片",
    demoView: "review",
  },
  {
    id: "summary",
    number: "08",
    title: "工程亮点与项目总结",
    shortTitle: "总结问答",
    duration: 50,
    headline: "从课程作业，完成到可运行的全栈作品。",
    description:
      "项目覆盖 SPA、响应式设计、富文本编辑、复杂可视化、异步任务、数据库持久化、账号认证和多用户隔离，并通过构建与接口测试。",
    notes: [
      "用“技术难度、界面、完整度”三点总结。",
      "留出 20～30 秒回答老师关于图谱质量和扩展性的提问。",
      "最后回到学习价值：让知识从记录走向复习。",
      "收尾时再次强调多用户和异步任务，不只是一次性的页面效果。",
    ],
    takeaway: "项目完成的不只是界面，而是一套可运行、可测试、可扩展的工程方案。",
    evidence: "前端构建通过，后端 5 项测试通过，认证与云端分析均完成联调。",
    demoLabel: "返回项目首页",
    demoView: "dashboard",
  },
] as const;

const TOTAL_SECONDS = 480;
const SHOWCASE_CLOCK_KEY = "zhixu-showcase-clock";

const sections: ShowcaseSection[] = sectionDefinitions.map((section, index) => ({
  ...section,
  start: sectionDefinitions
    .slice(0, index)
    .reduce((total, item) => total + item.duration, 0),
}));

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

function activeSectionIndex(elapsed: number): number {
  for (let index = sections.length - 1; index >= 0; index -= 1) {
    if (elapsed >= sections[index].start) return index;
  }
  return 0;
}

function restoreShowcaseClock(): { elapsed: number; running: boolean } {
  const sectionId = new URLSearchParams(window.location.search).get("showcaseSection");
  const requestedSection = sections.find((section) => section.id === sectionId);
  if (requestedSection) {
    return { elapsed: requestedSection.start, running: false };
  }

  try {
    const saved = JSON.parse(
      localStorage.getItem(SHOWCASE_CLOCK_KEY) ?? "null",
    ) as { elapsed?: number; running?: boolean; updatedAt?: number } | null;
    if (!saved) return { elapsed: 0, running: false };
    const pausedElapsed = Math.max(0, Math.min(TOTAL_SECONDS, saved.elapsed ?? 0));
    const interruptedSeconds =
      saved.running && saved.updatedAt
        ? Math.floor((Date.now() - saved.updatedAt) / 1000)
        : 0;
    return {
      elapsed: Math.min(TOTAL_SECONDS, pausedElapsed + Math.max(0, interruptedSeconds)),
      running: Boolean(saved.running) && pausedElapsed < TOTAL_SECONDS,
    };
  } catch {
    return { elapsed: 0, running: false };
  }
}

export default function ShowcasePage({
  backendOnline,
  onExit,
  onNavigate,
}: {
  backendOnline: boolean;
  onExit: () => void;
  onNavigate: (view: FeatureView) => void;
}) {
  const [initialClock] = useState(restoreShowcaseClock);
  const [elapsed, setElapsed] = useState(initialClock.elapsed);
  const [running, setRunning] = useState(initialClock.running);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setElapsed((current) => {
        const next = Math.min(TOTAL_SECONDS, current + 1);
        if (next >= TOTAL_SECONDS) setRunning(false);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    localStorage.setItem(
      SHOWCASE_CLOCK_KEY,
      JSON.stringify({ elapsed, running, updatedAt: Date.now() }),
    );
  }, [elapsed, running]);

  const currentIndex = activeSectionIndex(elapsed);
  const current = sections[currentIndex];
  const sectionElapsed = Math.min(current.duration, elapsed - current.start);
  const sectionProgress = Math.min(100, (sectionElapsed / current.duration) * 100);
  const totalProgress = (elapsed / TOTAL_SECONDS) * 100;

  const timerState = useMemo(() => {
    if (elapsed >= TOTAL_SECONDS) return { label: "展示完成", tone: "complete" };
    if (sectionElapsed >= current.duration - 8) {
      return { label: "准备切换", tone: "warning" };
    }
    return { label: running ? "展示进行中" : "计时已暂停", tone: running ? "live" : "idle" };
  }, [current.duration, elapsed, running, sectionElapsed]);

  useEffect(() => {
    function handlePresentationShortcut(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, select")) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        nextSlide();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        jumpTo(Math.max(0, currentIndex - 1));
      } else if (event.code === "Space") {
        event.preventDefault();
        setRunning((value) => !value);
      }
    }
    window.addEventListener("keydown", handlePresentationShortcut);
    return () => window.removeEventListener("keydown", handlePresentationShortcut);
  }, [currentIndex]);

  function jumpTo(index: number) {
    setElapsed(sections[index].start);
    setRunning(false);
  }

  function nextSlide() {
    if (currentIndex >= sections.length - 1) {
      setElapsed(TOTAL_SECONDS);
      setRunning(false);
      return;
    }
    jumpTo(currentIndex + 1);
  }

  function renderSlide() {
    switch (current.id) {
      case "background":
        return (
          <div className="showcase-slide-grid background-slide">
            <div className="showcase-hero-copy">
              <span className="showcase-slide-kicker">WHY ZHIXU</span>
              <h1>{current.headline}</h1>
              <p>{current.description}</p>
              <div className="showcase-pain-grid">
                <article>
                  <FileText size={19} />
                  <strong>记录碎片化</strong>
                  <span>文字、PDF、课堂资料分散在不同位置。</span>
                </article>
                <article>
                  <Network size={19} />
                  <strong>知识缺少连接</strong>
                  <span>复习时只看到孤立概念，难以形成脉络。</span>
                </article>
                <article>
                  <GraduationCap size={19} />
                  <strong>复习效率低</strong>
                  <span>重复阅读多，主动回忆和反馈少。</span>
                </article>
              </div>
              <div className="problem-metric-band">
                <div><strong>4</strong><span>类学习资料</span><small>文字 · 课件 · 概念 · 关系</small></div>
                <div><strong>3</strong><span>个学习阶段</span><small>课堂 · 整理 · 复习</small></div>
                <div><strong>1</strong><span>个知识入口</span><small>统一课程与个人知识库</small></div>
                <p><Sparkles size={14} /><span>设计原则：记录时减少负担，复习时增加线索。</span></p>
              </div>
            </div>
            <div className="showcase-goal-card">
              <span><Sparkles size={16} /> 项目目标</span>
              <h2>把课堂内容变成个人知识资产</h2>
              <div className="goal-flow">
                <i>记录</i><ArrowRight size={15} /><i>分析</i><ArrowRight size={15} />
                <i>连接</i><ArrowRight size={15} /><i>复习</i>
              </div>
              <div className="goal-stats">
                <div><strong>6</strong><span>核心功能模块</span></div>
                <div><strong>3</strong><span>知识图谱层级</span></div>
                <div><strong>2</strong><span>前后端运行模式</span></div>
              </div>
            </div>
          </div>
        );

      case "overview":
        return (
          <div className="showcase-slide-stack">
            <div className="showcase-centered-title">
              <span className="showcase-slide-kicker">PRODUCT LOOP</span>
              <h1>{current.headline}</h1>
              <p>{current.description}</p>
            </div>
            <div className="product-loop">
              {[
                ["01", "课堂记录", "富文本、标签、课程分类与自动保存", FileText],
                ["02", "内容理解", "PDF 导入、异步分析、摘要与概念抽取", Sparkles],
                ["03", "知识连接", "单篇、课程、全局图谱与人工校正", Network],
                ["04", "复习巩固", "主动回忆、掌握度和复习队列", GraduationCap],
              ].map(([number, title, description, Icon], index) => (
                <article key={String(number)}>
                  <span className="loop-number">{String(number)}</span>
                  <span className="loop-icon"><Icon size={22} /></span>
                  <h3>{String(title)}</h3>
                  <p>{String(description)}</p>
                  {index < 3 && <ArrowRight className="loop-arrow" size={18} />}
                </article>
              ))}
            </div>
            <div className="learning-scenario-strip">
              <article>
                <span>课堂中</span>
                <strong>边听边记，快速排版</strong>
                <p>富文本、标签、课程分类与自动保存降低记录成本。</p>
              </article>
              <article>
                <span>课后整理</span>
                <strong>导入课件，自动提炼</strong>
                <p>异步分析把长文本整理为摘要、概念和语义关系。</p>
              </article>
              <article>
                <span>期末复习</span>
                <strong>按图谱回看，用卡片回忆</strong>
                <p>从知识网络定位薄弱点，再进入主动回忆复习队列。</p>
              </article>
            </div>
            <div className="overview-feature-strip">
              <span><CheckCircle2 size={14} /> 数据持久化</span>
              <span><CheckCircle2 size={14} /> 账号隔离</span>
              <span><CheckCircle2 size={14} /> 响应式布局</span>
              <span><CheckCircle2 size={14} /> 离线兜底</span>
            </div>
          </div>
        );

      case "architecture":
        return (
          <div className="showcase-slide-stack architecture-slide">
            <div className="showcase-two-col-heading">
              <div>
                <span className="showcase-slide-kicker">SYSTEM DESIGN</span>
                <h1>{current.headline}</h1>
              </div>
              <p>{current.description}</p>
            </div>
            <div className="architecture-canvas">
              <div className="architecture-layer frontend-layer">
                <span className="layer-label">BROWSER</span>
                <div className="architecture-node wide-node">
                  <Code2 size={23} />
                  <div><strong>React 19 SPA</strong><span>TypeScript · Vite · ECharts</span></div>
                </div>
                <div className="architecture-mini-row">
                  <span>富文本编辑</span><span>图谱交互</span><span>复习卡片</span>
                </div>
              </div>
              <div className="architecture-connector">
                <i />
                <span>REST API + Bearer Session</span>
                <i />
              </div>
              <div className="architecture-layer server-layer">
                <span className="layer-label">WEB SERVER</span>
                <div className="architecture-node wide-node">
                  <Server size={23} />
                  <div><strong>FastAPI</strong><span>SQLAlchemy · Pydantic · Async Jobs</span></div>
                </div>
                <div className="architecture-mini-row">
                  <span>身份认证</span><span>数据校验</span><span>任务调度</span>
                </div>
              </div>
              <div className="architecture-connector">
                <i /><span>user_id 隔离 · 事务写入</span><i />
              </div>
              <div className="architecture-layer data-layer">
                <span className="layer-label">DATA</span>
                <div className="architecture-data-row">
                  <div className="architecture-node"><Database size={21} /><div><strong>SQLite / PostgreSQL</strong><span>业务数据</span></div></div>
                  <div className="architecture-node"><Cloud size={21} /><div><strong>LocalStorage</strong><span>离线缓存</span></div></div>
                </div>
              </div>
            </div>
            <div className="tech-chip-row">
              <span>SPA</span><span>RWD</span><span>DOM Event</span><span>Async JavaScript</span>
              <span>Authentication</span><span>Web Server</span><span>Data Visualization</span>
            </div>
            <div className="engineering-decision-row">
              <article>
                <span>决策 01</span>
                <strong>整页单页应用</strong>
                <p>React 状态驱动多视图切换，减少重复请求，交互保持连续。</p>
              </article>
              <article>
                <span>决策 02</span>
                <strong>异步任务状态机</strong>
                <p>用 jobId 解耦提交与结果获取，避免 PDF 和长文本请求超时。</p>
              </article>
              <article>
                <span>决策 03</span>
                <strong>双模式数据策略</strong>
                <p>云端数据库作为主存储，后端不可用时自动回退到本地缓存。</p>
              </article>
            </div>
          </div>
        );

      case "security":
        return (
          <div className="showcase-slide-grid security-slide">
            <div>
              <span className="showcase-slide-kicker">MULTI-USER</span>
              <h1>{current.headline}</h1>
              <p>{current.description}</p>
              <div className="security-principles">
                <div><LockKeyhole size={19} /><strong>密码安全</strong><span>PBKDF2 + 随机盐 + 26 万次迭代</span></div>
                <div><ShieldCheck size={19} /><strong>会话安全</strong><span>随机会话令牌，数据库仅保存哈希</span></div>
                <div><Users size={19} /><strong>数据隔离</strong><span>业务查询强制携带当前 user_id</span></div>
              </div>
              <div className="security-request-example">
                <span>受保护请求示例</span>
                <code>GET /api/state</code>
                <code>Authorization: Bearer &lt;session-token&gt;</code>
                <p><LockKeyhole size={12} /> 服务端解析 Token → 当前用户 → 仅返回该用户数据</p>
              </div>
            </div>
            <div className="security-flow-card">
              <div className="security-flow-title">
                <span>一次受保护的数据请求</span>
                <i>VERIFIED</i>
              </div>
              <div className="security-flow">
                <div><span>1</span><strong>登录</strong><small>用户名 + 密码</small></div>
                <ArrowRight size={16} />
                <div><span>2</span><strong>签发</strong><small>随机 Token</small></div>
                <ArrowRight size={16} />
                <div><span>3</span><strong>校验</strong><small>会话 → 用户</small></div>
                <ArrowRight size={16} />
                <div><span>4</span><strong>查询</strong><small>仅当前用户</small></div>
              </div>
              <div className="isolation-preview">
                <div><span className="isolation-avatar">A</span><p><strong>账号 A</strong><small>独立课程与笔记</small></p></div>
                <span className="isolation-wall"><LockKeyhole size={14} /></span>
                <div><span className="isolation-avatar">B</span><p><strong>账号 B</strong><small>独立课程与笔记</small></p></div>
              </div>
              <div className="security-failure-grid">
                <div><span>无 Token</span><strong>401</strong><small>拒绝访问</small></div>
                <div><span>伪造用户 ID</span><strong>无效</strong><small>身份取自会话</small></div>
                <div><span>访问他人任务</span><strong>404</strong><small>user_id 不匹配</small></div>
              </div>
            </div>
          </div>
        );

      case "ai-workflow":
        return (
          <div className="showcase-slide-stack">
            <div className="showcase-two-col-heading">
              <div>
                <span className="showcase-slide-kicker">ASYNC AI WORKFLOW</span>
                <h1>{current.headline}</h1>
              </div>
              <p>{current.description}</p>
            </div>
            <div className="analysis-pipeline">
              {[
                ["上传资料", "富文本或 PDF 课件", Upload],
                ["提交任务", "返回 jobId，不阻塞页面", Workflow],
                ["后台处理", "清洗、提取、关联与校验", Zap],
                ["结果回写", "摘要、知识点、关系和图谱", CheckCircle2],
              ].map(([title, description, Icon], index) => (
                <article key={String(title)}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <i><Icon size={21} /></i>
                  <h3>{String(title)}</h3>
                  <p>{String(description)}</p>
                </article>
              ))}
            </div>
            <div className="analysis-code-card">
              <div className="code-card-head">
                <span><i /><i /><i /></span>
                <strong>POST /api/analysis/jobs</strong>
                <small>202 Accepted</small>
              </div>
              <pre>{`{\n  "jobId": "a93f...",\n  "status": "running",\n  "progress": 72,\n  "stage": "建立知识点语义关系"\n}`}</pre>
              <div className="code-progress"><i /></div>
              <div className="code-progress-caption">
                <span>前端轮询任务状态</span><strong>72%</strong>
              </div>
            </div>
            <div className="analysis-state-row">
              <div><span className="queued-dot" /><strong>queued</strong><small>任务入队</small></div>
              <div><span className="running-dot" /><strong>running</strong><small>分阶段处理</small></div>
              <div><span className="success-dot" /><strong>succeeded</strong><small>结果回写</small></div>
              <div><span className="failed-dot" /><strong>failed</strong><small>错误提示与本地回退</small></div>
            </div>
            <div className="analysis-quality-note">
              <ShieldCheck size={16} />
              <div>
                <strong>为什么这样设计？</strong>
                <span>长任务不会阻塞编辑页面；任务中断时用户可以重试，后端不可用时还能继续本地分析。</span>
              </div>
            </div>
          </div>
        );

      case "graph":
        return (
          <div className="showcase-slide-grid graph-showcase-slide">
            <div>
              <span className="showcase-slide-kicker">KNOWLEDGE GRAPH</span>
              <h1>{current.headline}</h1>
              <p>{current.description}</p>
              <div className="graph-capability-list">
                <span><CheckCircle2 size={15} /> 力导向图交互与拖拽缩放</span>
                <span><CheckCircle2 size={14} /> 节点定义与来源笔记溯源</span>
                <span><CheckCircle2 size={15} /> 知识点编辑与关系增删</span>
                <span><CheckCircle2 size={15} /> 同名概念跨笔记合并</span>
              </div>
              <div className="graph-view-badges">
                <span>单篇笔记</span><span>课程知识图谱</span><span>全局知识网络</span>
              </div>
              <div className="graph-quality-panel">
                <div><strong>关系约束</strong><span>包含、依赖、导致等有限关系类型</span></div>
                <div><strong>来源追溯</strong><span>节点保留原始笔记、页码和段落后备</span></div>
                <div><strong>人工修正</strong><span>支持改名、删节点、增删关系</span></div>
              </div>
            </div>
            <div className="showcase-graph-preview">
              <svg viewBox="0 0 520 360" aria-hidden="true">
                <line x1="260" y1="178" x2="120" y2="85" />
                <line x1="260" y1="178" x2="405" y2="90" />
                <line x1="260" y1="178" x2="145" y2="280" />
                <line x1="260" y1="178" x2="400" y2="278" />
                <line x1="120" y1="85" x2="405" y2="90" />
                <line x1="145" y1="280" x2="400" y2="278" />
                <circle cx="260" cy="178" r="45" className="graph-center" />
                <circle cx="120" cy="85" r="29" className="graph-violet" />
                <circle cx="405" cy="90" r="32" className="graph-gold" />
                <circle cx="145" cy="280" r="25" className="graph-mint" />
                <circle cx="400" cy="278" r="27" className="graph-coral" />
                <text x="260" y="182">知识图谱</text>
                <text x="120" y="89">组件</text>
                <text x="405" y="94">React</text>
                <text x="145" y="284">状态</text>
                <text x="400" y="282">数据流</text>
              </svg>
              <div className="graph-legend">
                <span><i className="violet" />核心概念</span>
                <span><i className="gold" />工具</span>
                <span><i className="mint" />原理</span>
                <span><i className="coral" />方法</span>
              </div>
            </div>
          </div>
        );

      case "review":
        return (
          <div className="showcase-slide-grid review-showcase-slide">
            <div>
              <span className="showcase-slide-kicker">ACTIVE RECALL</span>
              <h1>{current.headline}</h1>
              <p>{current.description}</p>
              <div className="review-loop">
                <span>提取知识点</span><ArrowRight size={15} />
                <span>主动回忆</span><ArrowRight size={15} />
                <span>揭示答案</span><ArrowRight size={15} />
                <span>记录掌握度</span>
              </div>
              <div className="review-metric-row">
                <div><strong>3</strong><span>掌握等级</span></div>
                <div><strong>∞</strong><span>可持续复习</span></div>
                <div><strong>0</strong><span>额外录入成本</span></div>
              </div>
              <div className="learning-science-note">
                <span><BrainCircuit size={17} /> 学习机制</span>
                <ul>
                  <li>先回忆再揭示，避免“看懂了”替代真正掌握。</li>
                  <li>即时记录掌握度，为下一次复习排序。</li>
                  <li>卡片来源可追溯回笔记，方便重新理解上下文。</li>
                </ul>
              </div>
            </div>
            <div className="showcase-flashcard">
              <div className="flashcard-top">
                <span>Web 应用开发</span>
                <small>待复习 · 第 1 张</small>
              </div>
              <div className="flashcard-prompt">请回忆这个知识点</div>
              <h2>虚拟 DOM</h2>
              <span className="flashcard-type">原理</span>
              <div className="flashcard-answer">
                用 JavaScript 对象描述真实 DOM 结构，并通过 Diff 算法减少昂贵的 DOM 操作。
              </div>
              <div className="flashcard-actions">
                <span><RotateCcw size={14} /> 还不熟</span>
                <span><CheckCircle2 size={14} /> 有印象</span>
                <span className="mastered"><Sparkles size={14} /> 已掌握</span>
              </div>
            </div>
          </div>
        );

      case "summary":
      default:
        return (
          <div className="showcase-slide-stack summary-slide">
            <div className="showcase-centered-title">
              <span className="showcase-slide-kicker">DELIVERY SUMMARY</span>
              <h1>{current.headline}</h1>
              <p>{current.description}</p>
            </div>
            <div className="summary-highlight-grid">
              <article>
                <span className="summary-number">01</span>
                <BrainCircuit size={25} />
                <h3>复杂业务可视化</h3>
                <p>将富文本、自动分析和可编辑图谱整合为同一套学习流程。</p>
              </article>
              <article>
                <span className="summary-number">02</span>
                <ShieldCheck size={25} />
                <h3>完整工程能力</h3>
                <p>包含 SPA、RWD、Web Server、异步 JavaScript、认证与多用户数据隔离。</p>
              </article>
              <article>
                <span className="summary-number">03</span>
                <GraduationCap size={25} />
                <h3>真实学习价值</h3>
                <p>知识不仅被整理，还能通过主动回忆进入长期复习过程。</p>
              </article>
            </div>
            <div className="summary-validation-row">
              <span><CheckCircle2 size={14} /> TypeScript 构建通过</span>
              <span><CheckCircle2 size={14} /> 后端 5 项接口测试通过</span>
              <span><CheckCircle2 size={14} /> 多用户隔离已验证</span>
              <span><CheckCircle2 size={14} /> 离线与云端分析已联调</span>
            </div>
            <div className="summary-footer">
              <div><strong>THANKS FOR WATCHING</strong><span>感谢老师聆听，欢迎提问</span></div>
              <div className="summary-tech">
                <span>React</span><span>FastAPI</span><span>ECharts</span><span>SQL</span>
              </div>
            </div>
          </div>
        );
    }
  }

  return (
    <div className="showcase-page">
      <header className="showcase-header">
        <div className="showcase-brand">
          <div className="brand-mark">
            <span /><span /><span />
          </div>
          <div><strong>知序</strong><small>WEB 课程项目验收</small></div>
        </div>
        <div className="showcase-header-center">
          <Presentation size={16} />
          <strong>8 分钟项目展示</strong>
          <span>2024214202 · 胥可</span>
        </div>
        <div className="showcase-header-actions">
          <span className={`showcase-live-status ${backendOnline ? "online" : ""}`}>
            <i /> {backendOnline ? "系统在线" : "本地演示"}
          </span>
          <button
            className="showcase-open-feature"
            onClick={() => onNavigate(current.demoView)}
          >
            <LayoutDashboard size={14} />
            打开当前功能
          </button>
          <button
            className="showcase-icon-button"
            title="全屏展示"
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen()
            }
          >
            <Maximize2 size={16} />
          </button>
          <button className="showcase-exit-button" onClick={onExit}>
            <ArrowLeft size={15} />
            返回应用
          </button>
        </div>
      </header>

      <main className="showcase-layout">
        <aside className="showcase-agenda">
          <div className="agenda-heading">
            <span className="eyebrow">PRESENTATION PLAN</span>
            <h2>演示流程</h2>
            <p>点击章节可快速跳转，自动计时帮助你控制在 8 分钟内。</p>
          </div>
          <div className="agenda-progress">
            <div><span>整体进度</span><strong>{Math.round(totalProgress)}%</strong></div>
            <i><b style={{ width: `${totalProgress}%` }} /></i>
          </div>
          <div className="agenda-list">
            {sections.map((section, index) => (
              <button
                key={section.id}
                className={`${index === currentIndex ? "active" : ""} ${elapsed >= section.start + section.duration ? "passed" : ""}`}
                onClick={() => jumpTo(index)}
              >
                <span className="agenda-index">{section.number}</span>
                <div>
                  <strong>{section.shortTitle}</strong>
                  <small>{formatTime(section.start)} · {section.duration}s</small>
                </div>
                {elapsed >= section.start + section.duration ? (
                  <CheckCircle2 size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>
            ))}
          </div>
        </aside>

        <section className="showcase-stage">
          <div className="showcase-stage-top">
            <span>SLIDE {current.number} / 08</span>
            <div className={`showcase-timer-state ${timerState.tone}`}>
              <i />
              {timerState.label}
            </div>
            <span>本节 {formatTime(sectionElapsed)} / {formatTime(current.duration)}</span>
          </div>
          <div className="showcase-slide-progress">
            <i style={{ width: `${sectionProgress}%` }} />
          </div>
          <div key={current.id} className="showcase-slide">
            {renderSlide()}
          </div>
          <footer className="showcase-stage-footer">
            <button
              className="showcase-nav-button"
              disabled={currentIndex === 0}
              onClick={() => jumpTo(Math.max(0, currentIndex - 1))}
            >
              <ChevronLeft size={16} />
              上一页
            </button>
            <div className="showcase-timer-controls">
              <button onClick={() => setRunning((value) => !value)}>
                {running ? <Pause size={16} /> : <Play size={16} />}
                {running ? "暂停计时" : "开始计时"}
              </button>
              <strong>{formatTime(elapsed)}</strong>
              <span>/ {formatTime(TOTAL_SECONDS)}</span>
              <button
                className="reset-timer"
                title="重置计时"
                onClick={() => {
                  setElapsed(0);
                  setRunning(false);
                }}
              >
                <RotateCcw size={15} />
              </button>
            </div>
            <button
              className="showcase-next-button"
              onClick={nextSlide}
            >
              {currentIndex === sections.length - 1 ? "完成展示" : "下一页"}
              <ArrowRight size={16} />
            </button>
          </footer>
        </section>

      </main>
    </div>
  );
}
