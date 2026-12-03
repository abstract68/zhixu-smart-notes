import { useState, type FormEvent } from "react";
import { Code2, Cpu, Database, Sparkles, X } from "lucide-react";

export interface NewCourseInput {
  name: string;
  color: string;
  icon: "Code2" | "Cpu" | "Database" | "Sparkles";
}

const colorOptions = [
  { color: "#6657d9", label: "星紫" },
  { color: "#e27350", label: "陶橙" },
  { color: "#238f83", label: "青绿" },
  { color: "#bf7c24", label: "琥珀" },
  { color: "#4d86b5", label: "雾蓝" },
  { color: "#a9587b", label: "莓红" },
];

const iconOptions = [
  { id: "Code2" as const, label: "编程", Icon: Code2 },
  { id: "Cpu" as const, label: "系统", Icon: Cpu },
  { id: "Database" as const, label: "数据", Icon: Database },
  { id: "Sparkles" as const, label: "拓展", Icon: Sparkles },
];

export default function CourseDialog({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (course: NewCourseInput) => void;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(colorOptions[0].color);
  const [icon, setIcon] = useState<NewCourseInput["icon"]>("Sparkles");

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate({ name: trimmed, color, icon });
  }

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <form
        className="course-dialog"
        onSubmit={submit}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">NEW COURSE</span>
            <h2>添加一门课程</h2>
            <p>课程将用于整理笔记、知识点和课程级知识图谱。</p>
          </div>
          <button className="plain-icon dialog-close" type="button" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <label className="dialog-field">
          <span>课程名称</span>
          <input
            autoFocus
            maxLength={24}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="例如：计算机网络"
          />
        </label>

        <div className="dialog-field">
          <span>课程主题色</span>
          <div className="color-option-list">
            {colorOptions.map((option) => (
              <button
                key={option.color}
                className={color === option.color ? "active" : ""}
                type="button"
                title={option.label}
                aria-label={option.label}
                onClick={() => setColor(option.color)}
                style={{ backgroundColor: option.color }}
              />
            ))}
          </div>
        </div>

        <div className="dialog-field">
          <span>课程图标</span>
          <div className="icon-option-list">
            {iconOptions.map(({ id, label, Icon }) => (
              <button
                key={id}
                className={icon === id ? "active" : ""}
                type="button"
                onClick={() => setIcon(id)}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="dialog-preview">
          <span className="sidebar-course-icon" style={{ color, backgroundColor: `${color}18` }}>
            {(() => {
              const Selected = iconOptions.find((option) => option.id === icon)!.Icon;
              return <Selected size={17} />;
            })()}
          </span>
          <div>
            <strong>{name.trim() || "课程名称预览"}</strong>
            <span>0 篇笔记 · 等待第一次记录</span>
          </div>
        </div>

        <div className="dialog-actions">
          <button className="secondary-button" type="button" onClick={onClose}>
            取消
          </button>
          <button className="primary-button" type="submit" disabled={!name.trim()}>
            创建课程
          </button>
        </div>
      </form>
    </div>
  );
}
