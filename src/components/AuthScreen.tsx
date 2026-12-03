import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Cloud,
  CloudOff,
  Eye,
  EyeOff,
  GraduationCap,
  LoaderCircle,
  LockKeyhole,
  Network,
  Presentation,
  Sparkles,
  UserRound,
} from "lucide-react";

export interface AuthSubmitData {
  mode: "login" | "register";
  username: string;
  password: string;
  displayName: string;
}

export default function AuthScreen({
  backendStatus,
  busy,
  error,
  onSubmit,
  onOffline,
  onShowcase,
}: {
  backendStatus: "checking" | "online" | "offline";
  busy: boolean;
  error: string;
  onSubmit: (data: AuthSubmitData) => void;
  onOffline: () => void;
  onShowcase: () => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!username.trim() || !password) return;
    onSubmit({
      mode,
      username: username.trim(),
      password,
      displayName: displayName.trim() || username.trim(),
    });
  }

  function useDemoAccount() {
    setMode("login");
    setUsername("demo");
    setPassword("zhixu123");
    onSubmit({
      mode: "login",
      username: "demo",
      password: "zhixu123",
      displayName: "",
    });
  }

  return (
    <main className="auth-page">
      <section className="auth-showcase">
        <div className="auth-brand">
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

        <div className="auth-showcase-copy">
          <span className="auth-kicker">
            <Sparkles size={14} />
            为大学课堂而设计
          </span>
          <h1>
            把散落的知识，
            <br />
            连成自己的图谱。
          </h1>
          <p>
            记录课堂、梳理概念、发现联系。让每一篇笔记都成为期末复习时可以重新探索的知识网络。
          </p>
          <div className="auth-feature-list">
            <span><Network size={15} /> 单篇、课程与全局知识图谱</span>
            <span><BrainCircuit size={15} /> 自动提取摘要、概念和语义关系</span>
            <span><GraduationCap size={15} /> 基于主动回忆的复习计划</span>
            <span><Cloud size={15} /> 每位用户拥有独立云端数据空间</span>
          </div>
        </div>

        <div className="auth-preview-card">
          <div className="preview-card-top">
            <span>本周知识增长</span>
            <i>+28%</i>
          </div>
          <strong>15 个知识点 · 13 条关系</strong>
          <div className="auth-preview-graph" aria-hidden="true">
            <span className="preview-line line-one" />
            <span className="preview-line line-two" />
            <span className="preview-line line-three" />
            <i className="preview-node node-a" />
            <i className="preview-node node-b" />
            <i className="preview-node node-c" />
            <i className="preview-node node-d" />
          </div>
        </div>
      </section>

      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand">
            <div className="brand-mark">
              <span />
              <span />
              <span />
            </div>
            <strong>知序</strong>
          </div>

          <button className="auth-showcase-entry" onClick={onShowcase}>
            <Presentation size={15} />
            查看 8 分钟项目验收展示
            <ArrowRight size={14} />
          </button>

          <div className="auth-form-heading">
            <span className="eyebrow">{mode === "login" ? "WELCOME BACK" : "CREATE ACCOUNT"}</span>
            <h2>{mode === "login" ? "继续你的学习旅程" : "创建个人学习空间"}</h2>
            <p>
              {mode === "login"
                ? "登录后，你的课程、笔记和复习进度会从独立云端空间加载。"
                : "注册后会自动获得一套演示数据，可以立即体验完整流程。"}
            </p>
          </div>

          <div className="auth-mode-tabs">
            <button
              className={mode === "login" ? "active" : ""}
              onClick={() => setMode("login")}
            >
              登录
            </button>
            <button
              className={mode === "register" ? "active" : ""}
              onClick={() => setMode("register")}
            >
              注册
            </button>
          </div>

          {backendStatus === "checking" && (
            <div className="auth-service-note checking">
              <LoaderCircle size={15} className="spin" />
              正在连接学习空间…
            </div>
          )}
          {backendStatus === "offline" && (
            <div className="auth-service-note offline">
              <CloudOff size={16} />
              <div>
                <strong>云端服务暂未连接</strong>
                <span>账号登录不可用，但仍可进入离线演示模式。</span>
              </div>
            </div>
          )}

          <form className="auth-form" onSubmit={submit}>
            {mode === "register" && (
              <label>
                <span>称呼</span>
                <div className="auth-input">
                  <UserRound size={17} />
                  <input
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    placeholder="例如：胥可"
                    maxLength={80}
                  />
                </div>
              </label>
            )}
            <label>
              <span>用户名</span>
              <div className="auth-input">
                <UserRound size={17} />
                <input
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="请输入用户名"
                  minLength={3}
                  maxLength={40}
                  required
                />
              </div>
            </label>
            <label>
              <span>密码</span>
              <div className="auth-input">
                <LockKeyhole size={17} />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={mode === "login" ? "请输入密码" : "至少 6 位字符"}
                  minLength={mode === "register" ? 6 : 1}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "隐藏密码" : "显示密码"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {error && <div className="auth-error">{error}</div>}

            <button
              className="auth-submit"
              type="submit"
              disabled={busy || backendStatus !== "online"}
            >
              {busy ? (
                <LoaderCircle size={17} className="spin" />
              ) : (
                <CheckCircle2 size={17} />
              )}
              {busy
                ? "请稍候…"
                : mode === "login"
                  ? "进入学习空间"
                  : "创建账号并开始"}
              {!busy && <ArrowRight size={16} />}
            </button>
          </form>

          <div className="auth-divider">
            <span>演示入口</span>
          </div>

          <button
            className="demo-account-button"
            disabled={busy || backendStatus !== "online"}
            onClick={useDemoAccount}
          >
            <span className="demo-avatar">胥</span>
            <div>
              <strong>使用演示账号</strong>
              <span>demo / zhixu123</span>
            </div>
            <ArrowRight size={15} />
          </button>

          {backendStatus === "offline" && (
            <button className="offline-entry-button" onClick={onOffline}>
              跳过登录，进入本地体验模式
            </button>
          )}

          <p className="auth-privacy-note">
            账号仅用于课程项目演示。不同账号的课程、笔记、分析结果和复习记录相互隔离。
          </p>
        </div>
      </section>
    </main>
  );
}
