import {
  ArrowRight,
  Bell,
  Bold,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Cloud,
  CloudOff,
  Code2,
  Cpu,
  Database,
  Download,
  FileText,
  Flame,
  GraduationCap,
  Heading2,
  Highlighter,
  Inbox,
  Italic,
  LayoutDashboard,
  LibraryBig,
  Link2,
  List,
  ListOrdered,
  LoaderCircle,
  LogOut,
  Menu,
  Network,
  NotebookPen,
  PanelRightClose,
  PanelRightOpen,
  PencilLine,
  Plus,
  Presentation,
  Quote,
  Redo2,
  RotateCcw,
  Search,
  Settings2,
  Sparkles,
  Star,
  Trash2,
  Undo2,
  Upload,
  WandSparkles,
  X,
} from "lucide-react";
import {
  type ChangeEvent,
  type FormEvent,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import KnowledgeGraph from "./components/KnowledgeGraph";
import CourseDialog, { type NewCourseInput } from "./components/CourseDialog";
import AuthScreen, { type AuthSubmitData } from "./components/AuthScreen";
import ShowcasePage from "./components/ShowcasePage";
import { createNote, seedData, stripHtml, unarchivedCourse } from "./data";
import { analyzeNote } from "./lib/analyzer";
import {
  type AuthUser,
  BackendError,
  checkBackend,
  clearAuthSession,
  createAnalysisJob,
  fetchAnalysisJob,
  fetchBackendState,
  fetchCurrentUser,
  getStoredToken,
  getStoredAuthUser,
  login as loginBackend,
  logout as logoutBackend,
  register as registerBackend,
  saveBackendState,
} from "./lib/backend";
import { buildCourseGraph } from "./lib/courseGraph";
import type {
  Analysis,
  AppData,
  Concept,
  ConceptType,
  Course,
  Note,
  ReviewRecord,
  ReviewStatus,
  View,
} from "./types";

const GUEST_STORAGE_KEY = "zhixu-app-data-v1";
type GraphScope = "note" | "course" | "global";
type BackendStatus = "checking" | "online" | "offline";
type SyncState = "idle" | "saving" | "saved";
type RelationLabel =
  | "包含"
  | "属于"
  | "依赖"
  | "导致"
  | "对比"
  | "应用于"
  | "前置知识"
  | "相关";

const navItems: Array<{ id: View; label: string; icon: typeof LayoutDashboard }> = [
  { id: "dashboard", label: "学习首页", icon: LayoutDashboard },
  { id: "notes", label: "课堂笔记", icon: NotebookPen },
  { id: "graph", label: "知识图谱", icon: Network },
  { id: "review", label: "复习计划", icon: GraduationCap },
  { id: "library", label: "知识库", icon: LibraryBig },
  { id: "showcase", label: "验收展示", icon: Presentation },
];

const viewMeta: Record<View, { eyebrow: string; title: string }> = {
  dashboard: { eyebrow: "学习空间", title: "今天也要有所收获" },
  notes: { eyebrow: "我的课堂", title: "课堂笔记" },
  graph: { eyebrow: "知识连接", title: "知识图谱" },
  review: { eyebrow: "巩固记忆", title: "复习计划" },
  library: { eyebrow: "全部内容", title: "我的知识库" },
  showcase: { eyebrow: "PROJECT SHOWCASE", title: "项目验收展示" },
};

function requestedView(): View {
  const value = new URLSearchParams(window.location.search).get("view");
  return value === "notes" ||
    value === "graph" ||
    value === "review" ||
    value === "library" ||
    value === "showcase"
    ? value
    : "dashboard";
}

function requestedGraphScope(): GraphScope {
  const value = new URLSearchParams(window.location.search).get("graphScope");
  return value === "course" || value === "global" ? value : "note";
}

const courseIcons = {
  Code2,
  Cpu,
  Database,
  Sparkles,
  Inbox,
};

function dataStorageKey(userId?: string): string {
  return userId ? `zhixu-app-data-v2::${userId}` : GUEST_STORAGE_KEY;
}

function normalizeAppData(data: AppData): AppData {
  const courses = data.courses.some((course) => course.id === unarchivedCourse.id)
    ? data.courses
    : [unarchivedCourse, ...data.courses];
  return {
    ...data,
    courses,
    reviewRecords: data.reviewRecords ?? {},
  };
}

function loadStoredData(storageKey: string): AppData {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return seedData;
    const parsed = JSON.parse(saved) as AppData;
    return normalizeAppData(parsed);
  } catch {
    return seedData;
  }
}

function usePersistentData(storageKey: string) {
  const [data, setData] = useState<AppData>(() => {
    return loadStoredData(storageKey);
  });
  const loadedKeyRef = useRef(storageKey);

  useEffect(() => {
    if (loadedKeyRef.current === storageKey) return;
    setData(loadStoredData(storageKey));
    loadedKeyRef.current = storageKey;
  }, [storageKey]);

  useEffect(() => {
    if (loadedKeyRef.current !== storageKey) return;
    localStorage.setItem(storageKey, JSON.stringify(data));
  }, [data, storageKey]);

  return [data, setData] as const;
}

function CourseIcon({ course, size = 16 }: { course: Course; size?: number }) {
  const Icon = courseIcons[course.icon as keyof typeof courseIcons] ?? BookOpen;
  return <Icon size={size} />;
}

function courseOf(courses: Course[], note: Note): Course {
  return courses.find((course) => course.id === note.courseId) ?? courses[0];
}

function wordCount(content: string) {
  const text = stripHtml(content).replace(/\s/g, "");
  return text.length;
}

function reviewKey(noteId: string, conceptName: string): string {
  return `${noteId}::${conceptName.trim().toLowerCase()}`;
}

interface ReviewCardData {
  key: string;
  note: Note;
  course: Course;
  concept: Concept;
  record?: ReviewRecord;
}

type ReviewFilter = "due" | "all" | "mastered";

function NoteCard({
  note,
  course,
  onOpen,
  onFavorite,
}: {
  note: Note;
  course: Course;
  onOpen: () => void;
  onFavorite: () => void;
}) {
  return (
    <article className="note-card" onClick={onOpen}>
      <div className="note-card-top">
        <span
          className="course-pill"
          style={{ color: course.color, backgroundColor: course.softColor }}
        >
          <CourseIcon course={course} size={13} />
          {course.name}
        </span>
        <button
          className={`plain-icon favorite-button ${note.favorite ? "active" : ""}`}
          aria-label={note.favorite ? "取消收藏" : "收藏笔记"}
          onClick={(event) => {
            event.stopPropagation();
            onFavorite();
          }}
        >
          <Star size={16} fill={note.favorite ? "currentColor" : "none"} />
        </button>
      </div>
      <h3>{note.title}</h3>
      <p className="note-card-excerpt">{note.excerpt}</p>
      <div className="note-card-footer">
        <span>
          <Clock3 size={13} />
          {note.updatedAt}
        </span>
        <span className={`analysis-indicator ${note.analysis ? "ready" : ""}`}>
          {note.analysis ? (
            <>
              <CheckCircle2 size={13} /> 已生成图谱
            </>
          ) : (
            <>
              <Sparkles size={13} /> 待分析
            </>
          )}
        </span>
      </div>
    </article>
  );
}

function EmptyEditor({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="empty-editor">
      <div className="empty-editor-art">
        <FileText size={30} />
      </div>
      <h2>还没有打开的笔记</h2>
      <p>新建一篇课堂笔记，或从左侧列表选择已有内容。</p>
      <button className="primary-button" onClick={onCreate}>
        <Plus size={16} />
        新建笔记
      </button>
    </div>
  );
}

export default function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => getStoredAuthUser());
  const [authChecked, setAuthChecked] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [allowGuest, setAllowGuest] = useState(false);
  const storageKey = dataStorageKey(authUser?.id);
  const [data, setData] = usePersistentData(storageKey);
  const [view, setView] = useState<View>(requestedView);
  const [selectedCourseId, setSelectedCourseId] = useState("all");
  const [activeNoteId, setActiveNoteId] = useState(
    () => data.notes.find((note) => note.courseId === "web")?.id ?? data.notes[0]?.id ?? "",
  );
  const [globalSearch, setGlobalSearch] = useState("");
  const [noteFilter, setNoteFilter] = useState<"all" | "favorite">("all");
  const [noteListQuery, setNoteListQuery] = useState("");
  const [insightOpen, setInsightOpen] = useState(() => window.innerWidth > 820);
  const [analyzing, setAnalyzing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [toast, setToast] = useState("");
  const [graphNoteId, setGraphNoteId] = useState(
    () =>
      data.notes.find((note) => note.analysis?.relations.length)?.id ??
      data.notes.find((note) => note.analysis)?.id ??
      data.notes[0]?.id ??
      "",
  );
  const [selectedConcept, setSelectedConcept] = useState<Concept | null>(
    data.notes.find((note) => note.analysis)?.analysis?.concepts[0] ?? null,
  );
  const [graphScope, setGraphScope] = useState<GraphScope>(requestedGraphScope);
  const [graphCourseId, setGraphCourseId] = useState(
    () => data.notes.find((note) => note.analysis)?.courseId ?? data.courses[0]?.id ?? "",
  );
  const [courseDialogOpen, setCourseDialogOpen] = useState(false);
  const [analysisTask, setAnalysisTask] = useState<{
    title: string;
    label: string;
    progress: number;
  } | null>(null);
  const [editingConcept, setEditingConcept] = useState(false);
  const [editConceptName, setEditConceptName] = useState("");
  const [editConceptDefinition, setEditConceptDefinition] = useState("");
  const [editConceptType, setEditConceptType] = useState<ConceptType>("核心概念");
  const [relationEditorOpen, setRelationEditorOpen] = useState(false);
  const [newRelationTarget, setNewRelationTarget] = useState("");
  const [newRelationLabel, setNewRelationLabel] = useState<RelationLabel>("相关");
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("due");
  const [currentReviewKey, setCurrentReviewKey] = useState("");
  const [reviewRevealed, setReviewRevealed] = useState(false);
  const [tagEditorOpen, setTagEditorOpen] = useState(false);
  const [newTag, setNewTag] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [backendStatus, setBackendStatus] =
    useState<BackendStatus>("checking");
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const backendInitStartedRef = useRef(false);
  const backendReadyRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const backendSaveTimerRef = useRef<number | null>(null);

  const showApp = Boolean(authUser) || allowGuest;

  const activeNote = data.notes.find((note) => note.id === activeNoteId) ?? null;
  const activeCourse = activeNote ? courseOf(data.courses, activeNote) : null;
  const deferredSearch = useDeferredValue(globalSearch);
  const recentNotes = data.notes.slice(0, 4);
  const analyzedNotes = data.notes.filter((note) => note.analysis);
  const totalConcepts = analyzedNotes.reduce(
    (total, note) => total + (note.analysis?.concepts.length ?? 0),
    0,
  );
  const totalRelations = analyzedNotes.reduce(
    (total, note) => total + (note.analysis?.relations.length ?? 0),
    0,
  );
  const featuredNote =
    data.notes.find((note) => note.id === "note-web-01") ?? analyzedNotes[0] ?? data.notes[0];
  const graphNote = data.notes.find((note) => note.id === graphNoteId) ?? data.notes[0];
  const graphAnalysis = graphNote?.analysis ?? null;
  const graphCourse = data.courses.find((course) => course.id === graphCourseId);
  const courseGraphAnalysis = useMemo(
    () =>
      buildCourseGraph(
        data.notes.filter(
          (note) => note.courseId === graphCourseId && Boolean(note.analysis),
        ),
      ),
    [data.notes, graphCourseId],
  );
  const globalGraphAnalysis = useMemo(() => buildCourseGraph(data.notes), [data.notes]);
  const displayedAnalysis =
    graphScope === "course"
      ? courseGraphAnalysis
      : graphScope === "global"
        ? globalGraphAnalysis
        : graphAnalysis;
  const reviewCards = useMemo<ReviewCardData[]>(
    () =>
      data.notes.flatMap((note) => {
        if (!note.analysis) return [];
        const course = courseOf(data.courses, note);
        return note.analysis.concepts.map((concept) => {
          const key = reviewKey(note.id, concept.name);
          return {
            key,
            note,
            course,
            concept,
            record: data.reviewRecords[key],
          };
        });
      }),
    [data.courses, data.notes, data.reviewRecords],
  );
  const reviewQueue = useMemo(
    () =>
      reviewCards
        .filter((card) => {
          if (reviewFilter === "due") return card.record?.status !== "mastered";
          if (reviewFilter === "mastered") return card.record?.status === "mastered";
          return true;
        })
        .sort(
          (left, right) =>
            (left.record?.confidence ?? 0.5) - (right.record?.confidence ?? 0.5),
        ),
    [reviewCards, reviewFilter],
  );
  const currentReviewCard =
    reviewQueue.find((card) => card.key === currentReviewKey) ?? reviewQueue[0] ?? null;
  const masteredReviewCount = reviewCards.filter(
    (card) => card.record?.status === "mastered",
  ).length;
  const dueReviewCount = reviewCards.filter(
    (card) => card.record?.status !== "mastered",
  ).length;

  useLayoutEffect(() => {
    if (editorRef.current && activeNote) {
      if (editorRef.current.innerHTML !== activeNote.content) {
        editorRef.current.innerHTML = activeNote.content;
      }
    }
  }, [activeNote?.id]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (backendSaveTimerRef.current) {
        window.clearTimeout(backendSaveTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (backendInitStartedRef.current) return;
    backendInitStartedRef.current = true;

    async function connectBackend() {
      try {
        if (!(await checkBackend())) throw new Error("Backend unavailable");
        setBackendStatus("online");

        if (getStoredToken() && getStoredAuthUser()) {
          try {
            const user = await fetchCurrentUser();
            const serverState = await fetchBackendState();
            const normalized = normalizeAppData(serverState);
            setAuthUser(user);
            localStorage.setItem(
              dataStorageKey(user.id),
              JSON.stringify(normalized),
            );
            setData(normalized);
            setActiveNoteId(normalized.notes[0]?.id ?? "");
            setGraphNoteId(normalized.notes[0]?.id ?? "");
            setGraphCourseId(normalized.courses[0]?.id ?? "");
            backendReadyRef.current = true;
            setSyncState("saved");
          } catch {
            clearAuthSession();
            setAuthUser(null);
            backendReadyRef.current = false;
            setSyncState("idle");
          }
        }
      } catch {
        backendReadyRef.current = false;
        setBackendStatus("offline");
        setSyncState("idle");
      } finally {
        setAuthChecked(true);
      }
    }

    void connectBackend();
  }, []);

  useEffect(() => {
    if (
      backendStatus !== "online" ||
      !authUser ||
      allowGuest ||
      !backendReadyRef.current ||
      syncState === "saving"
    ) {
      return;
    }
    if (backendSaveTimerRef.current) {
      window.clearTimeout(backendSaveTimerRef.current);
    }
    setSyncState("saving");
    backendSaveTimerRef.current = window.setTimeout(() => {
      saveBackendState(data)
        .then(() => {
          setSyncState("saved");
        })
        .catch(() => {
          if (getStoredToken()) {
            setBackendStatus("offline");
          }
          setSyncState("idle");
        });
    }, 700);
  }, [allowGuest, authUser, backendStatus, data]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (view === "dashboard") {
      url.searchParams.delete("view");
    } else {
      url.searchParams.set("view", view);
    }
    window.history.replaceState({}, "", url);
  }, [view]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (graphScope === "note") {
      url.searchParams.delete("graphScope");
    } else {
      url.searchParams.set("graphScope", graphScope);
    }
    window.history.replaceState({}, "", url);
  }, [graphScope]);

  useEffect(() => {
    if (!displayedAnalysis) {
      setSelectedConcept(null);
      return;
    }
    setSelectedConcept(displayedAnalysis.concepts[0] ?? null);
  }, [graphScope, graphCourseId, graphNoteId, displayedAnalysis]);

  useEffect(() => {
    setEditingConcept(false);
    setRelationEditorOpen(false);
    setNewRelationTarget("");
  }, [selectedConcept?.id]);

  useEffect(() => {
    if (!reviewQueue.some((card) => card.key === currentReviewKey)) {
      setCurrentReviewKey(reviewQueue[0]?.key ?? "");
    }
  }, [currentReviewKey, reviewQueue]);

  useEffect(() => {
    setReviewRevealed(false);
  }, [currentReviewKey]);

  useEffect(() => {
    setTagEditorOpen(false);
    setNewTag("");
  }, [activeNoteId]);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  function showToast(message: string) {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 2600);
  }

  async function handleAuthSubmit(input: AuthSubmitData) {
    setAuthBusy(true);
    setAuthError("");
    try {
      const session =
        input.mode === "login"
          ? await loginBackend(input.username, input.password)
          : await registerBackend({
              username: input.username,
              password: input.password,
              displayName: input.displayName,
            });
      const serverState = await fetchBackendState();
      const normalized = normalizeAppData(serverState);
      setBackendStatus("online");
      setAuthUser(session.user);
      setAllowGuest(false);
      localStorage.setItem(
        dataStorageKey(session.user.id),
        JSON.stringify(normalized),
      );
      setData(normalized);
      setActiveNoteId(normalized.notes[0]?.id ?? "");
      setGraphNoteId(normalized.notes[0]?.id ?? "");
      setGraphCourseId(normalized.courses[0]?.id ?? "");
      backendReadyRef.current = true;
      setSyncState("saved");
      setAuthChecked(true);
    } catch (error) {
      if (error instanceof BackendError) {
        setAuthError(error.message);
      } else {
        setAuthError("无法连接学习空间，请稍后重试或进入离线模式");
        setBackendStatus("offline");
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    setAuthBusy(true);
    if (backendSaveTimerRef.current) {
      window.clearTimeout(backendSaveTimerRef.current);
      backendSaveTimerRef.current = null;
    }
    const backendWasOnline = backendStatus === "online";
    try {
      await logoutBackend();
    } catch {
      clearAuthSession();
    } finally {
      backendReadyRef.current = false;
      setAuthUser(null);
      setAllowGuest(false);
      setData(loadStoredData(GUEST_STORAGE_KEY));
      setAuthChecked(true);
      setAuthError("");
      setSyncState("idle");
      setBackendStatus(backendWasOnline ? "online" : "offline");
      setAuthBusy(false);
      setMobileNavOpen(false);
    }
  }

  function enterOfflineMode() {
    clearAuthSession();
    setAuthUser(null);
    setAllowGuest(true);
    setBackendStatus("offline");
    setAuthChecked(true);
  }

  function markSaving() {
    setSaveState("saving");
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => setSaveState("saved"), 550);
  }

  function updateNote(noteId: string, patch: Partial<Note>) {
    setData((current) => ({
      ...current,
      notes: current.notes.map((note) =>
        note.id === noteId ? { ...note, ...patch, updatedAt: "刚刚" } : note,
      ),
    }));
    markSaving();
  }

  function toggleFavorite(noteId: string) {
    const note = data.notes.find((item) => item.id === noteId);
    if (!note) return;
    updateNote(noteId, { favorite: !note.favorite });
  }

  function moveNoteToCourse(noteId: string, courseId: string) {
    const note = data.notes.find((item) => item.id === noteId);
    const course = data.courses.find((item) => item.id === courseId);
    if (!note || !course || note.courseId === courseId) return;
    updateNote(noteId, { courseId });
    showToast(`笔记已移动到“${course.name}”`);
  }

  function createNewNote() {
    const note = createNote(unarchivedCourse.id);
    setData((current) => ({ ...current, notes: [note, ...current.notes] }));
    setActiveNoteId(note.id);
    setView("notes");
    setMobileNavOpen(false);
    window.setTimeout(() => {
      const titleInput = document.querySelector<HTMLInputElement>(".note-title-input");
      titleInput?.focus();
      titleInput?.select();
    }, 50);
  }

  function deleteActiveNote() {
    if (!activeNote) return;
    if (!window.confirm(`确定删除《${activeNote.title}》吗？`)) return;
    const remaining = data.notes.filter((note) => note.id !== activeNote.id);
    setData((current) => ({ ...current, notes: remaining }));
    setActiveNoteId(remaining[0]?.id ?? "");
    showToast("笔记已删除");
  }

  function openNote(noteId: string) {
    setActiveNoteId(noteId);
    setView("notes");
    setMobileNavOpen(false);
  }

  function addCourse(input: NewCourseInput) {
    const course: Course = {
      id: `course-${Date.now()}`,
      name: input.name,
      shortName: input.name.replace(/\s/g, "").slice(0, 3).toUpperCase(),
      color: input.color,
      softColor: `${input.color}18`,
      icon: input.icon,
    };
    setData((current) => ({ ...current, courses: [...current.courses, course] }));
    setGraphCourseId(course.id);
    setSelectedCourseId(course.id);
    setCourseDialogOpen(false);
    setView("library");
    showToast(`已创建课程“${course.name}”`);
  }

  function markReviewCard(
    card: ReviewCardData,
    status: ReviewStatus,
    confidence: number,
  ) {
    const key = card.key;
    const timestamp = new Date().toLocaleString("zh-CN", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    setData((current) => ({
      ...current,
      reviewRecords: {
        ...current.reviewRecords,
        [key]: {
          status,
          confidence,
          reviewCount: (current.reviewRecords[key]?.reviewCount ?? 0) + 1,
          lastReviewedAt: timestamp,
        },
      },
    }));

    const currentIndex = reviewQueue.findIndex((item) => item.key === key);
    const nextCard =
      reviewQueue[currentIndex + 1] ??
      reviewQueue.find((item) => item.key !== key) ??
      card;
    setCurrentReviewKey(nextCard.key);
    setReviewRevealed(false);
    showToast(status === "mastered" ? "已标记为掌握" : "已加入后续复习");
  }

  function resetReviewProgress() {
    if (!window.confirm("确定清空全部复习记录吗？知识点本身不会受到影响。")) return;
    setData((current) => ({ ...current, reviewRecords: {} }));
    setCurrentReviewKey("");
    setReviewFilter("due");
    showToast("复习记录已重置");
  }

  function addNoteTag() {
    if (!activeNote) return;
    const tag = newTag.trim().replace(/^#/, "").slice(0, 16);
    if (!tag) return;
    if (activeNote.tags.includes(tag)) {
      showToast("这个标签已经存在");
      return;
    }
    updateNote(activeNote.id, { tags: [...activeNote.tags, tag] });
    setNewTag("");
    setTagEditorOpen(false);
  }

  function removeNoteTag(tag: string) {
    if (!activeNote) return;
    updateNote(activeNote.id, {
      tags: activeNote.tags.filter((item) => item !== tag),
    });
  }

  function exportDataBackup() {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `知序数据备份-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("数据备份已导出");
  }

  async function importDataBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<AppData>;
      if (!Array.isArray(parsed.courses) || !Array.isArray(parsed.notes)) {
        throw new Error("Invalid backup");
      }
      const restored = normalizeAppData({
        courses: parsed.courses,
        notes: parsed.notes,
        reviewRecords: parsed.reviewRecords ?? {},
      });
      setData(restored);
      setActiveNoteId(restored.notes[0]?.id ?? "");
      setGraphNoteId(restored.notes[0]?.id ?? "");
      setGraphCourseId(restored.courses[0]?.id ?? "");
      setSelectedCourseId("all");
      setCurrentReviewKey("");
      showToast("数据备份已恢复");
    } catch {
      showToast("备份文件格式不正确");
    }
  }

  function updateNoteAnalysis(
    noteId: string,
    transform: (analysis: Analysis) => Analysis,
  ) {
    setData((current) => ({
      ...current,
      notes: current.notes.map((note) =>
        note.id === noteId && note.analysis
          ? {
              ...note,
              analysis: transform(note.analysis),
              updatedAt: "刚刚",
            }
          : note,
      ),
    }));
  }

  function startEditingConcept(concept: Concept) {
    setEditConceptName(concept.name);
    setEditConceptDefinition(concept.definition);
    setEditConceptType(concept.type);
    setEditingConcept(true);
  }

  function saveConceptEdit() {
    if (!selectedConcept || !graphNote || graphScope !== "note") return;
    const name = editConceptName.trim();
    const definition = editConceptDefinition.trim();
    if (!name || !definition) {
      showToast("知识点名称和定义不能为空");
      return;
    }
    const updatedConcept = {
      ...selectedConcept,
      name,
      definition,
      type: editConceptType,
    };
    updateNoteAnalysis(graphNote.id, (analysis) => ({
      ...analysis,
      concepts: analysis.concepts.map((concept) =>
        concept.id === selectedConcept.id ? updatedConcept : concept,
      ),
      updatedAt: "刚刚",
    }));
    setSelectedConcept(updatedConcept);
    setEditingConcept(false);
    showToast("知识点已更新");
  }

  function deleteConcept() {
    if (!selectedConcept || !graphNote || graphScope !== "note") return;
    if (!window.confirm(`确定从图谱中移除“${selectedConcept.name}”吗？`)) return;
    updateNoteAnalysis(graphNote.id, (analysis) => ({
      ...analysis,
      concepts: analysis.concepts.filter((concept) => concept.id !== selectedConcept.id),
      relations: analysis.relations.filter(
        (relation) =>
          relation.source !== selectedConcept.id && relation.target !== selectedConcept.id,
      ),
      updatedAt: "刚刚",
    }));
    setSelectedConcept(null);
    showToast("知识点及相关关系已移除");
  }

  function deleteRelation(source: string, target: string, label: string) {
    if (!graphNote || graphScope !== "note") return;
    updateNoteAnalysis(graphNote.id, (analysis) => ({
      ...analysis,
      relations: analysis.relations.filter(
        (relation) =>
          !(
            relation.source === source &&
            relation.target === target &&
            relation.label === label
          ),
      ),
      updatedAt: "刚刚",
    }));
    showToast("关系已删除");
  }

  function addRelation() {
    if (!selectedConcept || !graphNote || graphScope !== "note" || !newRelationTarget) {
      showToast("请选择目标知识点");
      return;
    }
    const duplicate = graphAnalysis?.relations.some(
      (relation) =>
        relation.source === selectedConcept.id &&
        relation.target === newRelationTarget &&
        relation.label === newRelationLabel,
    );
    if (duplicate) {
      showToast("这条关系已经存在");
      return;
    }
    updateNoteAnalysis(graphNote.id, (analysis) => ({
      ...analysis,
      relations: [
        ...analysis.relations,
        {
          source: selectedConcept.id,
          target: newRelationTarget,
          label: newRelationLabel,
          confidence: 100,
        },
      ],
      updatedAt: "刚刚",
    }));
    setRelationEditorOpen(false);
    setNewRelationTarget("");
    showToast("已添加人工关系");
  }

  async function runAnalysis(note: Note, switchToGraph = false) {
    if (!stripHtml(note.content).trim()) {
      showToast("请先输入一些课堂内容");
      return;
    }
    setAnalyzing(true);
    let analysis: Analysis | null = null;
    let usedLocalFallback = backendStatus !== "online";
    const sleep = (milliseconds: number) =>
      new Promise((resolve) => window.setTimeout(resolve, milliseconds));

    try {
      if (backendStatus === "online") {
        try {
          setAnalysisTask({
            title: note.title,
            label: "同步笔记到云端",
            progress: 3,
          });
          await saveBackendState(data);
          setSyncState("saved");
          setAnalysisTask({
            title: note.title,
            label: "提交到异步分析队列",
            progress: 4,
          });
          let job = await createAnalysisJob(note);
          for (let attempt = 0; attempt < 50; attempt += 1) {
            await sleep(220);
            job = await fetchAnalysisJob(job.id);
            setAnalysisTask({
              title: note.title,
              label: job.stage,
              progress: Math.max(6, job.progress),
            });
            if (job.status === "succeeded") {
              if (!job.result) throw new Error("Missing analysis result");
              analysis = job.result;
              break;
            }
            if (job.status === "failed") {
              throw new Error(job.error ?? "Analysis job failed");
            }
          }
          if (!analysis) throw new Error("Analysis job timed out");
        } catch {
          usedLocalFallback = true;
          setBackendStatus("offline");
          setSyncState("idle");
        }
      }

      if (!analysis) {
        setAnalysisTask({
          title: note.title,
          label: "读取并清洗笔记内容",
          progress: 16,
        });
        await sleep(320);
        setAnalysisTask({
          title: note.title,
          label: "提取关键词与核心概念",
          progress: 43,
        });
        await sleep(380);
        setAnalysisTask({
          title: note.title,
          label: "建立知识点语义关系",
          progress: 72,
        });
        await sleep(330);
        analysis = analyzeNote(note);
        setAnalysisTask({
          title: note.title,
          label: "校验结果并生成图谱",
          progress: 92,
        });
        await sleep(250);
      }

      const completedAnalysis = analysis;
      setData((current) => ({
        ...current,
        notes: current.notes.map((item) =>
          item.id === note.id
            ? { ...item, analysis: completedAnalysis, updatedAt: "刚刚" }
            : item,
        ),
      }));
      showToast(
        usedLocalFallback
          ? "分析完成，当前使用本地分析模式"
          : "后端分析完成，数据已同步",
      );
      if (switchToGraph) {
        setGraphNoteId(note.id);
        setView("graph");
      }
    } finally {
      setAnalyzing(false);
      setAnalysisTask(null);
    }
  }

  async function handlePdfUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !activeNote) return;
    if (file.type !== "application/pdf") {
      showToast("请上传 PDF 文件");
      return;
    }

    setImporting(true);
    try {
      const { extractPdfText } = await import("./lib/pdf");
      const pdfContent = await extractPdfText(file);
      if (!pdfContent) {
        showToast("没有从 PDF 中提取到文本，可能是扫描版课件");
        return;
      }
      const merged = `${activeNote.content}<h2>课件资料 · ${file.name}</h2>${pdfContent}`;
      updateNote(activeNote.id, {
        content: merged,
        excerpt: "已导入课件，点击智能分析提取核心知识。",
      });
      if (editorRef.current) editorRef.current.innerHTML = merged;
      showToast("PDF 内容已导入笔记");
    } catch {
      showToast("PDF 解析失败，请更换文件后重试");
    } finally {
      setImporting(false);
    }
  }

  function executeEditorCommand(command: string, value?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (activeNote && editorRef.current) {
      updateNote(activeNote.id, {
        content: editorRef.current.innerHTML,
        excerpt: stripHtml(editorRef.current.innerHTML).slice(0, 88) || "开始记录学习内容……",
      });
    }
  }

  function searchFromHeader(event: FormEvent) {
    event.preventDefault();
    setView("library");
    setSelectedCourseId("all");
  }

  const filteredNotes = useMemo(() => {
    const query = noteListQuery.trim().toLowerCase();
    return data.notes.filter((note) => {
      if (selectedCourseId !== "all" && note.courseId !== selectedCourseId) return false;
      if (noteFilter === "favorite" && !note.favorite) return false;
      if (!query) return true;
      return `${note.title} ${note.excerpt} ${note.tags.join(" ")}`.toLowerCase().includes(query);
    });
  }, [data.notes, noteFilter, noteListQuery, selectedCourseId]);

  const libraryNotes = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase();
    return data.notes.filter((note) => {
      if (selectedCourseId !== "all" && note.courseId !== selectedCourseId) return false;
      if (!query) return true;
      return `${note.title} ${note.excerpt} ${note.tags.join(" ")}`
        .toLowerCase()
        .includes(query);
    });
  }, [data.notes, deferredSearch, selectedCourseId]);

  function renderDashboard() {
    const today = new Intl.DateTimeFormat("zh-CN", {
      month: "long",
      day: "numeric",
      weekday: "long",
    }).format(new Date());
    const greeting = new Date().getHours() < 12 ? "早上好" : new Date().getHours() < 18 ? "下午好" : "晚上好";

    return (
      <div className="dashboard-page page-enter">
        <section className="welcome-card">
          <div className="welcome-copy">
            <span className="welcome-date">
              <CalendarDays size={14} />
              {today}
            </span>
            <h1>
              {greeting}，{displayName}。
              <br />
              <span>把今天的知识连起来。</span>
            </h1>
            <p>你的课堂笔记正在形成一张个人知识网络。继续记录，也让理解更进一步。</p>
            <div className="welcome-actions">
              <button className="primary-button light" onClick={createNewNote}>
                <Plus size={17} />
                开始记录
              </button>
              <button className="text-button light-text" onClick={() => setView("graph")}>
                探索知识图谱
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
          <div className="welcome-orbit" aria-hidden="true">
            <span className="orbit orbit-one" />
            <span className="orbit orbit-two" />
            <div className="orbit-core">
              <BrainCircuit size={36} />
            </div>
            <span className="floating-node node-one">React</span>
            <span className="floating-node node-two">HTTP</span>
            <span className="floating-node node-three">进程调度</span>
          </div>
        </section>

        <section className="stats-row">
          <div className="stat-card">
            <span className="stat-icon violet">
              <NotebookPen size={19} />
            </span>
            <div>
              <strong>{data.notes.length}</strong>
              <span>篇课堂笔记</span>
            </div>
            <small>本周 +3</small>
          </div>
          <div className="stat-card">
            <span className="stat-icon mint">
              <Network size={19} />
            </span>
            <div>
              <strong>{totalConcepts}</strong>
              <span>个知识点</span>
            </div>
            <small>{totalRelations} 条关联</small>
          </div>
          <div className="stat-card">
            <span className="stat-icon coral">
              <Flame size={19} />
            </span>
            <div>
              <strong>7</strong>
              <span>天连续学习</span>
            </div>
            <small>保持节奏</small>
          </div>
          <div className="stat-card">
            <span className="stat-icon gold">
              <GraduationCap size={19} />
            </span>
            <div>
              <strong>{data.courses.length}</strong>
              <span>门进行中课程</span>
            </div>
            <small>学期 Week 11</small>
          </div>
        </section>

        <div className="dashboard-content-grid">
          <section className="panel recent-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">RECENT NOTES</span>
                <h2>最近笔记</h2>
              </div>
              <button className="text-button" onClick={() => setView("library")}>
                查看全部 <ArrowRight size={15} />
              </button>
            </div>
            <div className="recent-note-grid">
              {recentNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  course={courseOf(data.courses, note)}
                  onOpen={() => openNote(note.id)}
                  onFavorite={() => toggleFavorite(note.id)}
                />
              ))}
            </div>
          </section>

          <aside className="right-rail">
            <section className="panel graph-preview-panel">
              <div className="section-heading compact-heading">
                <div>
                  <span className="eyebrow">KNOWLEDGE MAP</span>
                  <h2>知识连接</h2>
                </div>
                <button
                  className="mini-round-button"
                  aria-label="打开知识图谱"
                  onClick={() => {
                    setGraphNoteId(featuredNote.id);
                    setView("graph");
                  }}
                >
                  <ArrowRight size={16} />
                </button>
              </div>
              {featuredNote.analysis ? (
                <>
                  <KnowledgeGraph
                    analysis={featuredNote.analysis}
                    compact
                    onSelectConcept={(concept) => {
                      setGraphNoteId(featuredNote.id);
                      setSelectedConcept(concept);
                      setView("graph");
                    }}
                  />
                  <div className="graph-preview-caption">
                    <span>
                      <i className="legend-dot violet" /> {featuredNote.analysis.concepts.length}{" "}
                      个知识点
                    </span>
                    <span>
                      <Link2 size={13} /> {featuredNote.analysis.relations.length} 条关系
                    </span>
                  </div>
                </>
              ) : (
                <div className="mini-empty">暂无可预览的图谱</div>
              )}
            </section>

            <section className="focus-card">
              <div className="focus-top">
                <span className="focus-icon">
                  <Sparkles size={18} />
                </span>
                <span>今日建议</span>
              </div>
              <h3>复习今日知识卡片</h3>
              <p>
                当前有 {dueReviewCount} 个知识点等待复习，试试先主动回忆，再查看答案。
              </p>
              <button
                className="focus-action"
                onClick={() => {
                  setReviewFilter("due");
                  setView("review");
                }}
              >
                开始复习 <ArrowRight size={15} />
              </button>
            </section>
          </aside>
        </div>
      </div>
    );
  }

  function renderNotes() {
    return (
      <div className={`notes-workspace page-enter ${insightOpen ? "" : "insight-closed"}`}>
        <aside className="note-list-panel">
          <div className="note-list-heading">
            <div>
              <span className="eyebrow">MY NOTES</span>
              <h2>课堂笔记</h2>
            </div>
            <button className="add-note-button" onClick={createNewNote} title="新建笔记">
              <Plus size={19} />
            </button>
          </div>
          <label className="compact-search">
            <Search size={15} />
            <input
              value={noteListQuery}
              onChange={(event) => setNoteListQuery(event.target.value)}
              placeholder="搜索当前笔记"
            />
            {noteListQuery && (
              <button className="plain-icon" onClick={() => setNoteListQuery("")}>
                <X size={14} />
              </button>
            )}
          </label>
          <div className="note-filter-tabs">
            <button
              className={noteFilter === "all" ? "active" : ""}
              onClick={() => setNoteFilter("all")}
            >
              全部
            </button>
            <button
              className={noteFilter === "favorite" ? "active" : ""}
              onClick={() => setNoteFilter("favorite")}
            >
              收藏
            </button>
          </div>
          <div className="note-list-scroll">
            {filteredNotes.map((note) => {
              const course = courseOf(data.courses, note);
              return (
                <button
                  key={note.id}
                  className={`note-list-item ${note.id === activeNoteId ? "active" : ""}`}
                  onClick={() => setActiveNoteId(note.id)}
                >
                  <span
                    className="note-list-accent"
                    style={{ backgroundColor: course.color }}
                  />
                  <div className="note-list-item-title">
                    <span>{note.title}</span>
                    {note.favorite && <Star size={12} fill="currentColor" />}
                  </div>
                  <p>{note.excerpt}</p>
                  <div className="note-list-meta">
                    <span>{course.shortName}</span>
                    <span>{note.updatedAt}</span>
                  </div>
                </button>
              );
            })}
            {filteredNotes.length === 0 && (
              <div className="note-list-empty">
                <FileText size={22} />
                <p>没有匹配的笔记</p>
              </div>
            )}
          </div>
        </aside>

        <main className="editor-panel">
          {activeNote && activeCourse ? (
            <>
              <div className="editor-topbar">
                <div className="editor-breadcrumb">
                  <span style={{ color: activeCourse.color }}>
                    <CourseIcon course={activeCourse} size={15} /> {activeCourse.name}
                  </span>
                  <span>/</span>
                  <span>{activeNote.updatedAt}</span>
                </div>
                <div className="editor-actions">
                  <input
                    ref={fileInputRef}
                    className="visually-hidden"
                    type="file"
                    accept="application/pdf"
                    onChange={handlePdfUpload}
                  />
                  <button
                    className="secondary-button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={importing}
                  >
                    {importing ? (
                      <LoaderCircle size={16} className="spin" />
                    ) : (
                      <Upload size={16} />
                    )}
                    {importing ? "解析中" : "导入 PDF"}
                  </button>
                  <button
                    className="analyze-button"
                    disabled={analyzing}
                    onClick={() => runAnalysis(activeNote)}
                  >
                    {analyzing ? (
                      <LoaderCircle size={16} className="spin" />
                    ) : (
                      <WandSparkles size={16} />
                    )}
                    {analyzing ? "正在理解笔记" : "智能分析"}
                  </button>
                  <button
                    className="plain-icon edge-icon"
                    title={insightOpen ? "收起智能解读" : "展开智能解读"}
                    onClick={() => setInsightOpen((open) => !open)}
                  >
                    {insightOpen ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
                  </button>
                  <button
                    className="plain-icon edge-icon danger-hover"
                    title="删除笔记"
                    onClick={deleteActiveNote}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>

              <div className="editor-scroll">
                <div className="editor-document">
                  <div className="document-title-row">
                    <input
                      className="note-title-input"
                      value={activeNote.title}
                      onChange={(event) =>
                        updateNote(activeNote.id, { title: event.target.value })
                      }
                      aria-label="笔记标题"
                    />
                    <button
                      className={`title-favorite ${activeNote.favorite ? "active" : ""}`}
                      onClick={() => toggleFavorite(activeNote.id)}
                      title="收藏"
                    >
                      <Star size={18} fill={activeNote.favorite ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <div className="document-tags">
                    <label
                      className="course-selector"
                      style={{
                        color: activeCourse.color,
                        backgroundColor: activeCourse.softColor,
                      }}
                      title="更改笔记所属课程"
                    >
                      <CourseIcon course={activeCourse} size={13} />
                      <select
                        value={activeNote.courseId}
                        onChange={(event) =>
                          moveNoteToCourse(activeNote.id, event.target.value)
                        }
                        aria-label="选择笔记所属课程"
                      >
                        {data.courses.map((course) => (
                          <option key={course.id} value={course.id}>
                            {course.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={11} />
                    </label>
                    {activeNote.tags.map((tag) => (
                      <span key={tag} className="tag editable-tag">
                        #{tag}
                        <button
                          title={`移除标签 ${tag}`}
                          onClick={() => removeNoteTag(tag)}
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                    {tagEditorOpen ? (
                      <form
                        className="tag-editor-form"
                        onSubmit={(event) => {
                          event.preventDefault();
                          addNoteTag();
                        }}
                      >
                        <input
                          autoFocus
                          value={newTag}
                          maxLength={16}
                          placeholder="输入标签"
                          onChange={(event) => setNewTag(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Escape") setTagEditorOpen(false);
                          }}
                        />
                        <button type="submit" title="添加标签">
                          <Check size={12} />
                        </button>
                      </form>
                    ) : (
                      <button
                        className="add-tag-button"
                        onClick={() => setTagEditorOpen(true)}
                      >
                        <Plus size={11} />
                        标签
                      </button>
                    )}
                  </div>

                  <div className="editor-toolbar">
                    <div className="toolbar-group">
                      <button
                        title="二级标题"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => executeEditorCommand("formatBlock", "<h2>")}
                      >
                        <Heading2 size={16} />
                      </button>
                      <button
                        title="粗体"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => executeEditorCommand("bold")}
                      >
                        <Bold size={16} />
                      </button>
                      <button
                        title="斜体"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => executeEditorCommand("italic")}
                      >
                        <Italic size={16} />
                      </button>
                      <button
                        title="高亮"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => executeEditorCommand("hiliteColor", "#fff0a8")}
                      >
                        <Highlighter size={16} />
                      </button>
                    </div>
                    <div className="toolbar-divider" />
                    <div className="toolbar-group">
                      <button
                        title="无序列表"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => executeEditorCommand("insertUnorderedList")}
                      >
                        <List size={16} />
                      </button>
                      <button
                        title="有序列表"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => executeEditorCommand("insertOrderedList")}
                      >
                        <ListOrdered size={16} />
                      </button>
                      <button
                        title="引用"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => executeEditorCommand("formatBlock", "<blockquote>")}
                      >
                        <Quote size={16} />
                      </button>
                    </div>
                    <div className="toolbar-divider" />
                    <div className="toolbar-group">
                      <button
                        title="撤销"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => executeEditorCommand("undo")}
                      >
                        <Undo2 size={16} />
                      </button>
                      <button
                        title="重做"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => executeEditorCommand("redo")}
                      >
                        <Redo2 size={16} />
                      </button>
                    </div>
                    <span className="toolbar-tip">
                      <Sparkles size={13} /> 选中文本可快速整理
                    </span>
                  </div>

                  <div
                    key={activeNote.id}
                    ref={editorRef}
                    className="rich-editor"
                    contentEditable
                    suppressContentEditableWarning
                    spellCheck={false}
                    onInput={(event) => {
                      const content = event.currentTarget.innerHTML;
                      updateNote(activeNote.id, {
                        content,
                        excerpt: stripHtml(content).slice(0, 88) || "开始记录学习内容……",
                      });
                    }}
                  />

                  <div className="editor-footer">
                    <span>{wordCount(activeNote.content)} 字</span>
                    <span className={saveState === "saving" ? "saving" : ""}>
                      {saveState === "saving" ? (
                        <>
                          <LoaderCircle size={13} className="spin" /> 保存中
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={13} /> 已保存到本地
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <EmptyEditor onCreate={createNewNote} />
          )}
        </main>

        {insightOpen && activeNote && (
          <aside className="insight-panel">
            <div className="insight-heading">
              <div>
                <span className="ai-badge">
                  <Sparkles size={13} /> AI INSIGHT
                </span>
                <h3>智能解读</h3>
              </div>
              <button
                className="plain-icon"
                onClick={() => setInsightOpen(false)}
                aria-label="关闭智能解读"
              >
                <X size={17} />
              </button>
            </div>
            {activeNote.analysis ? (
              <div className="insight-content">
                <section className="insight-section">
                  <span className="insight-label">本课摘要</span>
                  <p>{activeNote.analysis.summary}</p>
                </section>
                <section className="insight-section">
                  <span className="insight-label">关键词</span>
                  <div className="keyword-cloud">
                    {activeNote.analysis.keywords.slice(0, 7).map((keyword, index) => (
                      <span key={`${keyword}-${index}`} className={index < 3 ? "primary" : ""}>
                        {keyword}
                      </span>
                    ))}
                  </div>
                </section>
                <section className="insight-section">
                  <div className="insight-label-row">
                    <span className="insight-label">知识点</span>
                    <span>{activeNote.analysis.concepts.length} 个</span>
                  </div>
                  <div className="concept-list">
                    {activeNote.analysis.concepts.slice(0, 5).map((concept) => (
                      <button
                        key={concept.id}
                        className="concept-list-item"
                        onClick={() => {
                          setGraphNoteId(activeNote.id);
                          setSelectedConcept(concept);
                          setView("graph");
                        }}
                      >
                        <span
                          className="concept-type-dot"
                          data-type={concept.type}
                        />
                        <span>{concept.name}</span>
                        <small>{concept.type}</small>
                        <ArrowRight size={13} />
                      </button>
                    ))}
                  </div>
                </section>
                <section className="insight-section mini-graph-section">
                  <div className="insight-label-row">
                    <span className="insight-label">关系预览</span>
                    <button
                      className="text-button small"
                      onClick={() => {
                        setGraphNoteId(activeNote.id);
                        setView("graph");
                      }}
                    >
                      展开图谱
                    </button>
                  </div>
                  <KnowledgeGraph
                    analysis={activeNote.analysis}
                    compact
                    onSelectConcept={(concept) => {
                      setGraphNoteId(activeNote.id);
                      setSelectedConcept(concept);
                      setView("graph");
                    }}
                  />
                </section>
                <div className="analysis-meta">
                  更新于 {activeNote.analysis.updatedAt} · 本地规则分析
                </div>
              </div>
            ) : (
              <div className="insight-empty">
                <div className="insight-empty-icon">
                  <WandSparkles size={25} />
                </div>
                <h4>让 AI 帮你梳理重点</h4>
                <p>从当前笔记中提取摘要、关键词、知识点与关系，并生成可交互的知识图谱。</p>
                <button
                  className="primary-button wide"
                  disabled={analyzing}
                  onClick={() => runAnalysis(activeNote)}
                >
                  {analyzing ? (
                    <LoaderCircle size={16} className="spin" />
                  ) : (
                    <Sparkles size={16} />
                  )}
                  {analyzing ? "正在分析…" : "立即分析"}
                </button>
                <div className="analysis-steps">
                  <span><i>1</i>理解内容</span>
                  <span><i>2</i>提取概念</span>
                  <span><i>3</i>建立关系</span>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    );
  }

  function renderGraph() {
    const analysis = displayedAnalysis;
    const sourceNoteId = selectedConcept?.noteIds?.[0] ?? graphNote?.id;
    const sourceNote = data.notes.find((note) => note.id === sourceNoteId);

    return (
      <div className="graph-page page-enter">
        <div className="graph-page-header">
          <div>
            <span className="eyebrow">KNOWLEDGE CONNECTIONS</span>
            <h1>知识图谱</h1>
            <p>在单篇笔记或整个课程中探索概念联系，并手动校正知识结构。</p>
          </div>
          <div className="graph-controls">
            <div className="graph-scope-tabs">
              <button
                className={graphScope === "note" ? "active" : ""}
                onClick={() => setGraphScope("note")}
              >
                单篇笔记
              </button>
              <button
                className={graphScope === "course" ? "active" : ""}
                onClick={() => setGraphScope("course")}
              >
                课程图谱
              </button>
              <button
                className={graphScope === "global" ? "active" : ""}
                onClick={() => setGraphScope("global")}
              >
                全局图谱
              </button>
            </div>
            {graphScope === "note" ? (
              <select
                value={graphNote?.id ?? ""}
                onChange={(event) => setGraphNoteId(event.target.value)}
                aria-label="选择笔记"
              >
                {data.notes.map((note) => (
                  <option value={note.id} key={note.id}>
                    {note.title}
                  </option>
                ))}
              </select>
            ) : graphScope === "course" ? (
              <select
                value={graphCourseId}
                onChange={(event) => setGraphCourseId(event.target.value)}
                aria-label="选择课程"
              >
                {data.courses.map((course) => (
                  <option value={course.id} key={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>
            ) : null}
            {graphScope === "note" &&
              (graphAnalysis ? (
                <button
                  className="secondary-button"
                  onClick={() => graphNote && runAnalysis(graphNote)}
                  disabled={analyzing}
                >
                  <WandSparkles size={16} />
                  重新分析
                </button>
              ) : (
                <button
                  className="analyze-button"
                  onClick={() => graphNote && runAnalysis(graphNote)}
                  disabled={analyzing}
                >
                  <Sparkles size={16} />
                  生成图谱
                </button>
              ))}
            {graphScope !== "note" && analysis && (
              <span className="course-graph-status">
                <Link2 size={14} />
                已汇总 {analysis.concepts.length} 个概念
              </span>
            )}
          </div>
        </div>

        <div className="graph-stage">
          <section className="graph-main-card">
            <div className="graph-card-toolbar">
              <div className="legend-list">
                <span><i style={{ background: "#6b5ce7" }} />核心概念</span>
                <span><i style={{ background: "#e07656" }} />方法</span>
                <span><i style={{ background: "#258f83" }} />原理</span>
                <span><i style={{ background: "#c28a2c" }} />工具</span>
                <span><i style={{ background: "#4d86b5" }} />应用</span>
              </div>
              {analysis && (
                <span className="graph-count">
                  <Network size={14} />
                  {analysis.concepts.length} 节点 · {analysis.relations.length} 关系
                </span>
              )}
            </div>
            {analysis ? (
              <KnowledgeGraph
                analysis={analysis}
                onSelectConcept={setSelectedConcept}
              />
            ) : (
              <div className="graph-empty">
                <span className="graph-empty-icon">
                  <Network size={30} />
                </span>
                <h3>
                  {graphScope === "note"
                    ? "这篇笔记还没有知识图谱"
                    : graphScope === "course"
                      ? "这门课程还没有可汇总的图谱"
                      : "还没有可以汇总的全局图谱"}
                </h3>
                <p>
                  {graphScope === "note"
                    ? "完成智能分析后，我们将从笔记中提取概念并连接它们。"
                    : graphScope === "course"
                      ? "先分析该课程下的课堂笔记，课程图谱会自动合并相同知识点。"
                      : "先分析任意课堂笔记，系统会自动建立跨课程的概念连接。"}
                </p>
                {graphScope === "note" ? (
                  <button
                    className="analyze-button"
                    disabled={analyzing}
                    onClick={() => graphNote && runAnalysis(graphNote)}
                  >
                    {analyzing ? (
                      <LoaderCircle size={16} className="spin" />
                    ) : (
                      <Sparkles size={16} />
                    )}
                    {analyzing ? "正在生成…" : "开始智能分析"}
                  </button>
                ) : graphScope === "course" ? (
                  <button
                    className="secondary-button"
                    onClick={() => setGraphScope("note")}
                  >
                    选择笔记进行分析
                  </button>
                ) : (
                  <button
                    className="secondary-button"
                    onClick={() => {
                      setGraphScope("note");
                      setView("notes");
                    }}
                  >
                    去分析课堂笔记
                  </button>
                )}
              </div>
            )}
          </section>

          <aside className="concept-detail-panel">
            {selectedConcept && analysis ? (
              <>
                <div className="concept-detail-head">
                  <span
                    className="concept-type-badge"
                    data-type={selectedConcept.type}
                  >
                    {selectedConcept.type}
                  </span>
                  <div className="concept-head-actions">
                    <span className="concept-importance">
                      重要度 <strong>{selectedConcept.importance}</strong>
                    </span>
                    {graphScope === "note" && !editingConcept && (
                      <button
                        className="concept-edit-button"
                        title="编辑知识点"
                        onClick={() => startEditingConcept(selectedConcept)}
                      >
                        <PencilLine size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {editingConcept ? (
                  <div className="concept-edit-form">
                    <label>
                      <span>知识点名称</span>
                      <input
                        value={editConceptName}
                        onChange={(event) => setEditConceptName(event.target.value)}
                        maxLength={30}
                      />
                    </label>
                    <label>
                      <span>知识类型</span>
                      <select
                        value={editConceptType}
                        onChange={(event) =>
                          setEditConceptType(event.target.value as ConceptType)
                        }
                      >
                        <option value="核心概念">核心概念</option>
                        <option value="方法">方法</option>
                        <option value="原理">原理</option>
                        <option value="工具">工具</option>
                        <option value="应用">应用</option>
                      </select>
                    </label>
                    <label>
                      <span>概念定义</span>
                      <textarea
                        value={editConceptDefinition}
                        onChange={(event) => setEditConceptDefinition(event.target.value)}
                        rows={4}
                        maxLength={180}
                      />
                    </label>
                    <div className="concept-edit-actions">
                      <button
                        className="text-danger-button"
                        type="button"
                        onClick={deleteConcept}
                      >
                        <Trash2 size={14} />
                        移除节点
                      </button>
                      <div>
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={() => setEditingConcept(false)}
                        >
                          取消
                        </button>
                        <button
                          className="primary-button compact-primary"
                          type="button"
                          onClick={saveConceptEdit}
                        >
                          <Check size={15} />
                          保存
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <h2>{selectedConcept.name}</h2>
                    <p className="concept-definition">{selectedConcept.definition}</p>

                    <div className="detail-divider" />
                    <span className="insight-label">内容来源</span>
                    <div className="source-card">
                      <FileText size={17} />
                      <div>
                        <strong>{selectedConcept.source}</strong>
                        <p>
                          {graphScope !== "note"
                            ? `来自 ${selectedConcept.noteIds?.length ?? 1} 篇课程笔记`
                            : sourceNote?.title}
                        </p>
                      </div>
                    </div>
                    <button
                      className="source-link"
                      onClick={() => sourceNote && openNote(sourceNote.id)}
                    >
                      {graphScope !== "note" ? "查看来源笔记" : "回到笔记原文"}
                      <ArrowRight size={15} />
                    </button>

                    <div className="detail-divider" />
                    <div className="related-heading-row">
                      <span className="insight-label">关联知识点</span>
                      {graphScope === "note" && (
                        <button
                          className="add-relation-button"
                          onClick={() => {
                            const firstTarget = analysis.concepts.find(
                              (concept) => concept.id !== selectedConcept.id,
                            );
                            setNewRelationTarget(firstTarget?.id ?? "");
                            setRelationEditorOpen((open) => !open);
                          }}
                        >
                          <Plus size={13} />
                          添加关系
                        </button>
                      )}
                    </div>
                    <div className="related-concepts">
                      {analysis.relations
                        .filter(
                          (relation) =>
                            relation.source === selectedConcept.id ||
                            relation.target === selectedConcept.id,
                        )
                        .map((relation, index) => {
                          const relatedId =
                            relation.source === selectedConcept.id
                              ? relation.target
                              : relation.source;
                          const related = analysis.concepts.find(
                            (concept) => concept.id === relatedId,
                          );
                          if (!related) return null;
                          return (
                            <div
                              className="related-concept-row"
                              key={`${related.id}-${relation.label}-${index}`}
                            >
                              <button
                                className="related-concept-main"
                                onClick={() => setSelectedConcept(related)}
                              >
                                <span className="relation-label">{relation.label}</span>
                                <span>{related.name}</span>
                                <ArrowRight size={13} />
                              </button>
                              {graphScope === "note" && (
                                <button
                                  className="relation-delete-button"
                                  title="删除这条关系"
                                  onClick={() =>
                                    deleteRelation(
                                      relation.source,
                                      relation.target,
                                      relation.label,
                                    )
                                  }
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      {analysis.relations.length === 0 && <p>暂无关联</p>}
                    </div>

                    {relationEditorOpen && graphScope === "note" && (
                      <div className="relation-editor">
                        <label>
                          <span>关系</span>
                          <select
                            value={newRelationLabel}
                            onChange={(event) =>
                              setNewRelationLabel(event.target.value as RelationLabel)
                            }
                          >
                            <option value="相关">相关</option>
                            <option value="包含">包含</option>
                            <option value="属于">属于</option>
                            <option value="依赖">依赖</option>
                            <option value="导致">导致</option>
                            <option value="对比">对比</option>
                            <option value="应用于">应用于</option>
                            <option value="前置知识">前置知识</option>
                          </select>
                        </label>
                        <label>
                          <span>目标知识点</span>
                          <select
                            value={newRelationTarget}
                            onChange={(event) => setNewRelationTarget(event.target.value)}
                          >
                            {analysis.concepts
                              .filter((concept) => concept.id !== selectedConcept.id)
                              .map((concept) => (
                                <option key={concept.id} value={concept.id}>
                                  {concept.name}
                                </option>
                              ))}
                          </select>
                        </label>
                        <div className="relation-editor-actions">
                          <button
                            className="secondary-button"
                            onClick={() => setRelationEditorOpen(false)}
                          >
                            取消
                          </button>
                          <button
                            className="primary-button compact-primary"
                            onClick={addRelation}
                          >
                            <Check size={14} />
                            添加
                          </button>
                        </div>
                      </div>
                    )}

                    {graphScope !== "note" && (
                      <div className="aggregated-note">
                        <BrainCircuit size={15} />
                        {graphScope === "course"
                          ? "课程图谱由多篇笔记汇总，切换到单篇笔记可编辑节点与关系。"
                          : "全局图谱汇总所有课程，切换到单篇笔记可编辑节点与关系。"}
                      </div>
                    )}
                  </>
                )}
              </>
            ) : (
              <div className="concept-detail-empty">
                <BrainCircuit size={28} />
                <h3>选择一个知识节点</h3>
                <p>点击图谱中的节点，查看定义、来源和相关概念。</p>
              </div>
            )}
          </aside>
        </div>

        {analysis && (
          <div className="graph-bottom-strip">
            <div>
              <span className="strip-icon violet"><FileText size={16} /></span>
              <p>
                <strong>
                  {graphScope === "global"
                    ? "全局摘要"
                    : graphScope === "course"
                      ? "课程摘要"
                      : "本课摘要"}
                </strong>
                {analysis.summary}
              </p>
            </div>
            <div className="keyword-strip">
              {analysis.keywords.slice(0, 5).map((keyword) => (
                <span key={keyword}>#{keyword}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  function renderReview() {
    const progress =
      reviewCards.length === 0
        ? 0
        : Math.round((masteredReviewCount / reviewCards.length) * 100);
    const currentIndex = currentReviewCard
      ? reviewQueue.findIndex((card) => card.key === currentReviewCard.key)
      : -1;
    const queuePreview = reviewCards
      .slice()
      .sort((left, right) => {
        const leftMastered = left.record?.status === "mastered" ? 1 : 0;
        const rightMastered = right.record?.status === "mastered" ? 1 : 0;
        return leftMastered - rightMastered;
      })
      .slice(0, 7);

    function moveReview(direction: number) {
      if (reviewQueue.length === 0) return;
      const nextIndex =
        (currentIndex + direction + reviewQueue.length) % reviewQueue.length;
      setCurrentReviewKey(reviewQueue[nextIndex].key);
    }

    return (
      <div className="review-page page-enter">
        <section className="review-hero">
          <div>
            <span className="eyebrow">ACTIVE RECALL</span>
            <h1>复习计划</h1>
            <p>先用记忆回答，再查看概念定义。主动回忆比重复阅读更有效。</p>
          </div>
          <div className="review-progress-summary">
            <div
              className="review-progress-ring"
              style={{
                background: `conic-gradient(#6657d9 ${progress * 3.6}deg, #e8e5ef 0deg)`,
              }}
            >
              <span>
                <strong>{progress}%</strong>
                已掌握
              </span>
            </div>
            <div>
              <strong>{dueReviewCount}</strong>
              <span>张卡片待复习</span>
              <small>共 {reviewCards.length} 张知识卡片</small>
            </div>
          </div>
        </section>

        <div className="review-layout">
          <section className="review-stage-card">
            <div className="review-stage-toolbar">
              <div className="review-filter-tabs">
                <button
                  className={reviewFilter === "due" ? "active" : ""}
                  onClick={() => setReviewFilter("due")}
                >
                  待复习 <span>{dueReviewCount}</span>
                </button>
                <button
                  className={reviewFilter === "all" ? "active" : ""}
                  onClick={() => setReviewFilter("all")}
                >
                  全部
                </button>
                <button
                  className={reviewFilter === "mastered" ? "active" : ""}
                  onClick={() => setReviewFilter("mastered")}
                >
                  已掌握
                </button>
              </div>
              {currentReviewCard && (
                <span className="review-position">
                  {currentIndex + 1} / {reviewQueue.length}
                </span>
              )}
            </div>

            {currentReviewCard ? (
              <div className="review-card-content">
                <div className="review-card-meta">
                  <span
                    className="course-pill"
                    style={{
                      color: currentReviewCard.course.color,
                      backgroundColor: currentReviewCard.course.softColor,
                    }}
                  >
                    <CourseIcon course={currentReviewCard.course} size={13} />
                    {currentReviewCard.course.name}
                  </span>
                  <span
                    className={`review-card-status ${
                      currentReviewCard.record?.status === "mastered" ? "mastered" : ""
                    }`}
                  >
                    {currentReviewCard.record?.status === "mastered"
                      ? "已掌握"
                      : currentReviewCard.record
                        ? `复习 ${currentReviewCard.record.reviewCount} 次`
                        : "新卡片"}
                  </span>
                </div>
                <div className="review-question">
                  <span className="review-prompt">请回忆这个知识点</span>
                  <h2>{currentReviewCard.concept.name}</h2>
                  <span
                    className="concept-type-badge"
                    data-type={currentReviewCard.concept.type}
                  >
                    {currentReviewCard.concept.type}
                  </span>
                </div>

                {reviewRevealed ? (
                  <div className="review-answer">
                    <span className="insight-label">概念定义</span>
                    <p>{currentReviewCard.concept.definition}</p>
                    <div className="review-source">
                      <FileText size={14} />
                      <span>{currentReviewCard.concept.source}</span>
                      <i>·</i>
                      <button
                        onClick={() => openNote(currentReviewCard.note.id)}
                      >
                        {currentReviewCard.note.title}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="reveal-answer"
                    onClick={() => setReviewRevealed(true)}
                  >
                    <span><Sparkles size={20} /></span>
                    <strong>显示答案</strong>
                    <small>先在脑中尝试解释这个概念</small>
                  </button>
                )}

                <div className="review-rating-row">
                  <button
                    className="review-rating again"
                    onClick={() => markReviewCard(currentReviewCard, "learning", 0)}
                  >
                    <RotateCcw size={15} />
                    <span>还不熟</span>
                    <small>稍后再看</small>
                  </button>
                  <button
                    className="review-rating familiar"
                    onClick={() => markReviewCard(currentReviewCard, "learning", 1)}
                  >
                    <Check size={15} />
                    <span>有印象</span>
                    <small>继续巩固</small>
                  </button>
                  <button
                    className="review-rating mastered"
                    onClick={() => markReviewCard(currentReviewCard, "mastered", 2)}
                  >
                    <Sparkles size={15} />
                    <span>已掌握</span>
                    <small>移出待复习</small>
                  </button>
                </div>

                <div className="review-navigation">
                  <button
                    className="secondary-button"
                    onClick={() => moveReview(-1)}
                  >
                    上一张
                  </button>
                  <span>点击下方按钮记录本次复习结果</span>
                  <button
                    className="secondary-button"
                    onClick={() => moveReview(1)}
                  >
                    下一张
                  </button>
                </div>
              </div>
            ) : (
              <div className="review-empty">
                <span className="review-empty-icon">
                  {reviewFilter === "due" ? (
                    <CheckCircle2 size={31} />
                  ) : (
                    <BrainCircuit size={31} />
                  )}
                </span>
                <h2>
                  {reviewFilter === "due"
                    ? "今天的待复习内容已完成"
                    : "这里还没有知识卡片"}
                </h2>
                <p>
                  {reviewFilter === "due"
                    ? "可以回顾已掌握的知识点，或继续记录新的课堂笔记。"
                    : "完成笔记智能分析后，知识点会自动转换成复习卡片。"}
                </p>
                <div>
                  <button
                    className="secondary-button"
                    onClick={() => setReviewFilter("all")}
                  >
                    查看全部卡片
                  </button>
                  <button className="primary-button" onClick={() => setView("notes")}>
                    继续记笔记
                  </button>
                </div>
              </div>
            )}
          </section>

          <aside className="review-sidebar">
            <section className="review-stat-panel">
              <div className="section-heading compact-heading">
                <div>
                  <span className="eyebrow">REVIEW STATS</span>
                  <h2>复习概览</h2>
                </div>
              </div>
              <div className="review-mini-stats">
                <div>
                  <strong>{dueReviewCount}</strong>
                  <span>待复习</span>
                </div>
                <div>
                  <strong>{masteredReviewCount}</strong>
                  <span>已掌握</span>
                </div>
                <div>
                  <strong>{analyzedNotes.length}</strong>
                  <span>来源笔记</span>
                </div>
              </div>
            </section>

            <section className="review-queue-panel">
              <div className="review-sidebar-heading">
                <div>
                  <span className="eyebrow">UP NEXT</span>
                  <h3>学习队列</h3>
                </div>
                <Network size={16} />
              </div>
              <div className="review-queue-list">
                {queuePreview.map((card) => (
                  <button
                    key={card.key}
                    className={card.key === currentReviewCard?.key ? "active" : ""}
                    onClick={() => {
                      setReviewFilter("all");
                      setCurrentReviewKey(card.key);
                    }}
                  >
                    <span
                      className="queue-dot"
                      style={{ backgroundColor: card.course.color }}
                    />
                    <div>
                      <strong>{card.concept.name}</strong>
                      <span>{card.note.title}</span>
                    </div>
                    {card.record?.status === "mastered" ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      <ArrowRight size={13} />
                    )}
                  </button>
                ))}
                {queuePreview.length === 0 && <p>暂无复习内容</p>}
              </div>
            </section>

            <button className="reset-review-button" onClick={resetReviewProgress}>
              <RotateCcw size={13} />
              重置复习进度
            </button>
          </aside>
        </div>
      </div>
    );
  }

  function renderLibrary() {
    return (
      <div className="library-page page-enter">
        <div className="library-hero">
          <div>
            <span className="eyebrow">PERSONAL KNOWLEDGE BASE</span>
            <h1>我的知识库</h1>
            <p>所有课程笔记与智能分析结果，都在这里持续生长。</p>
          </div>
          <div className="library-hero-stat">
            <strong>{data.notes.length}</strong>
            <span>篇笔记</span>
            <i />
            <strong>{data.courses.length}</strong>
            <span>门课程</span>
          </div>
        </div>

        <div className="library-toolbar">
          <div className="library-search">
            <Search size={18} />
            <input
              value={globalSearch}
              onChange={(event) => setGlobalSearch(event.target.value)}
              placeholder="搜索笔记标题、内容或标签…"
            />
            {globalSearch && (
              <button className="plain-icon" onClick={() => setGlobalSearch("")}>
                <X size={16} />
              </button>
            )}
          </div>
          <div className="library-actions">
            <input
              ref={backupInputRef}
              className="visually-hidden"
              type="file"
              accept="application/json,.json"
              onChange={importDataBackup}
            />
            <button
              className="secondary-button"
              title="恢复 JSON 数据备份"
              onClick={() => backupInputRef.current?.click()}
            >
              <Upload size={15} />
              恢复
            </button>
            <button
              className="secondary-button"
              title="导出全部笔记与复习记录"
              onClick={exportDataBackup}
            >
              <Download size={15} />
              备份
            </button>
            <button className="primary-button" onClick={createNewNote}>
              <Plus size={16} />
              新建笔记
            </button>
          </div>
        </div>

        <div className="course-filter-row">
          <button
            className={selectedCourseId === "all" ? "active" : ""}
            onClick={() => setSelectedCourseId("all")}
          >
            全部课程 <span>{data.notes.length}</span>
          </button>
          {data.courses.map((course) => (
            <button
              key={course.id}
              className={selectedCourseId === course.id ? "active" : ""}
              onClick={() => setSelectedCourseId(course.id)}
              style={
                selectedCourseId === course.id
                  ? { borderColor: course.color, color: course.color }
                  : undefined
              }
            >
              <CourseIcon course={course} size={14} />
              {course.name}
              <span>{data.notes.filter((note) => note.courseId === course.id).length}</span>
            </button>
          ))}
          <button className="add-course-chip" onClick={() => setCourseDialogOpen(true)}>
            <Plus size={13} />
            添加课程
          </button>
        </div>

        <div className="library-result-heading">
          <div>
            <h2>{globalSearch ? `“${globalSearch}” 的搜索结果` : "全部笔记"}</h2>
            <span>共 {libraryNotes.length} 篇内容</span>
          </div>
          <span className="sort-label">最近更新</span>
        </div>

        {libraryNotes.length > 0 ? (
          <div className="library-note-grid">
            {libraryNotes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                course={courseOf(data.courses, note)}
                onOpen={() => openNote(note.id)}
                onFavorite={() => toggleFavorite(note.id)}
              />
            ))}
            <button className="new-note-card" onClick={createNewNote}>
              <span><Plus size={23} /></span>
              <strong>创建新的课堂笔记</strong>
              <p>从文字、课件开始积累知识</p>
            </button>
          </div>
        ) : (
          <div className="library-empty">
            <Search size={28} />
            <h3>没有找到相关笔记</h3>
            <p>换一个关键词，或清除当前课程筛选。</p>
            <button
              className="secondary-button"
              onClick={() => {
                setGlobalSearch("");
                setSelectedCourseId("all");
              }}
            >
              查看全部笔记
            </button>
          </div>
        )}
      </div>
    );
  }

  if (view === "showcase") {
    return (
      <ShowcasePage
        backendOnline={backendStatus === "online"}
        onExit={() => setView("dashboard")}
        onNavigate={(targetView) => setView(targetView)}
      />
    );
  }

  const displayName = authUser?.displayName ?? "本地体验用户";
  const avatarText = displayName.trim().slice(0, 1) || "知";

  if (!authChecked || !showApp) {
    return (
      <AuthScreen
        backendStatus={backendStatus}
        busy={authBusy}
        error={authError}
        onSubmit={handleAuthSubmit}
        onOffline={enterOfflineMode}
        onShowcase={() => setView("showcase")}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? "mobile-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <span />
            <span />
            <span />
          </div>
          <div>
            <strong>知序</strong>
            <small>ZHIXU NOTES</small>
          </div>
        </div>

        <nav className="primary-nav">
          <span className="nav-caption">学习空间</span>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={view === item.id ? "active" : ""}
                onClick={() => {
                  setView(item.id);
                  setSelectedCourseId("all");
                  setMobileNavOpen(false);
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.id === "notes" && <small>{data.notes.length}</small>}
                {item.id === "review" && dueReviewCount > 0 && (
                  <small>{dueReviewCount}</small>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-courses">
          <div className="sidebar-section-title">
            <span className="nav-caption">我的课程</span>
            <button
              className="sidebar-add-course"
              title="添加课程"
              onClick={() => setCourseDialogOpen(true)}
            >
              <Settings2 size={14} />
            </button>
          </div>
          {data.courses.map((course) => (
            <button
              key={course.id}
              className={selectedCourseId === course.id && view === "library" ? "active" : ""}
              onClick={() => {
                setSelectedCourseId(course.id);
                setView("library");
                setMobileNavOpen(false);
              }}
            >
              <span
                className="sidebar-course-icon"
                style={{ color: course.color, backgroundColor: `${course.color}1c` }}
              >
                <CourseIcon course={course} size={15} />
              </span>
              <span>{course.name}</span>
              <small>{data.notes.filter((note) => note.courseId === course.id).length}</small>
            </button>
          ))}
        </div>

        <div className="sidebar-spacer" />

        <div className="sidebar-tip">
          <span><Sparkles size={15} /></span>
          <strong>让知识产生连接</strong>
          <p>完成智能分析后，笔记会自动变为可探索的知识网络。</p>
        </div>

        <button
          className="profile-card"
          title={authUser ? "退出登录" : "返回登录"}
          onClick={() => {
            if (authUser) void handleLogout();
            else setAllowGuest(false);
          }}
        >
          <span className="avatar">{avatarText}</span>
          <div>
            <strong>{displayName}</strong>
            <small>
              {authUser ? `@${authUser.username} · 独立数据空间` : "离线演示模式"}
            </small>
          </div>
          {authUser ? <LogOut size={15} /> : <ArrowRight size={15} />}
        </button>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-title">
            <button
              className="mobile-menu-button"
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              <Menu size={20} />
            </button>
            <div>
              <span>{viewMeta[view].eyebrow}</span>
              <strong>{viewMeta[view].title}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <form className="top-search" onSubmit={searchFromHeader}>
              <Search size={16} />
              <input
                ref={searchInputRef}
                value={globalSearch}
                onChange={(event) => setGlobalSearch(event.target.value)}
                placeholder="搜索笔记和知识点"
              />
              <kbd>⌘ K</kbd>
            </form>
            <button
              className="backend-sync-status"
              data-state={
                backendStatus === "offline"
                  ? "offline"
                  : syncState === "saving"
                    ? "saving"
                    : backendStatus
              }
              title={
                backendStatus === "offline"
                  ? "后端服务未连接，当前数据保存在浏览器；点击重新连接"
                  : "课程、笔记和分析结果会同步到后端数据库"
              }
              onClick={() => {
                if (backendStatus === "offline") window.location.reload();
              }}
            >
              {backendStatus === "offline" ? (
                <CloudOff size={15} />
              ) : (
                <Cloud size={15} />
              )}
              <span>
                {backendStatus === "checking"
                  ? "连接中"
                  : backendStatus === "offline"
                    ? "本地模式"
                    : syncState === "saving"
                      ? "同步中"
                      : "云端已同步"}
              </span>
            </button>
            <button className="top-icon-button" aria-label="通知">
              <Bell size={18} />
              <i />
            </button>
            <span className="top-avatar" title={displayName}>
              {avatarText}
            </span>
          </div>
        </header>

        <div className={`main-content ${view === "notes" ? "notes-content" : ""}`}>
          {view === "dashboard" && renderDashboard()}
          {view === "notes" && renderNotes()}
          {view === "graph" && renderGraph()}
          {view === "review" && renderReview()}
          {view === "library" && renderLibrary()}
        </div>
      </div>

      {mobileNavOpen && (
        <button
          className="mobile-overlay"
          aria-label="关闭导航"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {courseDialogOpen && (
        <CourseDialog
          onClose={() => setCourseDialogOpen(false)}
          onCreate={addCourse}
        />
      )}

      {analysisTask && (
        <div className="analysis-task-card" role="status" aria-live="polite">
          <div className="analysis-task-head">
            <span className="analysis-task-icon">
              <Sparkles size={16} />
            </span>
            <div>
              <strong>正在分析笔记</strong>
              <span>{analysisTask.title}</span>
            </div>
            <b>{analysisTask.progress}%</b>
          </div>
          <div className="analysis-progress-track">
            <i style={{ width: `${analysisTask.progress}%` }} />
          </div>
          <div className="analysis-task-stage">
            <LoaderCircle size={13} className="spin" />
            {analysisTask.label}
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}
