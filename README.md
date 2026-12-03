# 知序 · 智能课堂笔记

面向大学生课堂记录、知识整理与期末复习的全栈 Web 应用。

## 已实现

- 学习首页：课程、笔记、知识点与关系统计。
- 课堂笔记：新建、编辑、收藏、搜索和本地自动保存。
- 富文本工具栏：标题、加粗、斜体、高亮、列表、引用、撤销和重做。
- PDF 导入：在浏览器中提取 PDF 文本并合并到当前笔记。
- 智能分析：从笔记中提取摘要、关键词、知识点和关系。
- 知识图谱：ECharts 力导向图，支持缩放、拖拽、节点详情、原文跳转和图片导出。
- 课程图谱：聚合同一课程下多篇笔记的知识点与关系，并合并同名概念。
- 全局图谱：跨课程汇总全部已分析笔记，查看不同学科之间的知识连接。
- 人工校正：编辑知识点名称、类型和定义，删除节点或关系，添加带方向的知识关系。
- 课程管理：通过弹窗创建课程，自定义课程主题色和图标。
- 异步分析任务：后端创建任务，前端轮询进度；不可用时自动切换本地分析。
- 复习计划：将知识点自动转换为主动回忆卡片，记录待复习、已掌握和复习次数。
- 笔记标签：在富文本笔记中新增和移除标签，并参与知识库搜索。
- 数据备份：导出包含课程、笔记、分析结果和复习进度的 JSON 文件，并支持恢复。
- 快捷搜索：使用 `Ctrl/Cmd + K` 聚焦全局搜索框。
- 知识库：按课程筛选、全文搜索和笔记管理。
- 响应式布局：适配桌面、平板和手机尺寸。
- 云端同步：FastAPI + SQLAlchemy 持久化课程、笔记、分析结果和复习记录。
- 离线模式：后端不可用时仍可使用浏览器 `localStorage` 完成完整演示。
- 账号系统：注册、登录、退出登录和 7 天会话。
- 多用户隔离：不同账号拥有独立课程、笔记、任务和复习数据。
- 验收展示模式：8 分钟分段时间轴、自动计时、讲解重点和真实功能一键跳转。

智能分析目前使用可解释的概念词典、摘要规则和关系模板。后端结果结构已经与前端一致，后续接入大模型时不需要修改知识图谱页面。

## 快速启动

```bash
npm install
pip install -r backend/requirements.txt
npm run dev:full
```

- 前端：`http://127.0.0.1:5173`
- 后端 API：`http://127.0.0.1:8000`
- API 文档：`http://127.0.0.1:8000/docs`
- 项目验收展示：`http://127.0.0.1:5173/?view=showcase`
- 8 分钟演讲稿：`验收演讲稿-2024214202.md`

也可以分别启动：

```bash
npm run dev
npm run dev:api
```

首次启动会自动创建演示账号和演示数据。登录后，左上角会显示“云端已同步”；后端不可用时可进入“本地模式”。

演示账号：

```text
用户名：demo
密码：zhixu123
```

新注册账号会自动获得一套独立演示数据，同一浏览器中不同账号的本地缓存也会使用不同的存储键。

## Docker 部署

```bash
docker compose up --build
```

Compose 包含前端 Nginx、FastAPI 和 PostgreSQL。数据保存在 `zhixu_postgres` 命名卷中。

## 数据存储

本地后端默认使用 SQLite：

```text
DATABASE_URL=sqlite:///./zhixu.db
```

Docker Compose 默认使用 PostgreSQL：

```text
postgresql+psycopg://zhixu:zhixu_dev_password@db:5432/zhixu
```

数据库业务表：

- `app_users`：账号、显示名称和 PBKDF2 密码哈希。
- `auth_sessions`：哈希化会话令牌及过期时间。
- `account_courses`：每个账号的课程。
- `account_notes`：每个账号的富文本笔记和结构化分析结果。
- `account_review_records`：每个账号的复习次数和掌握状态。
- `account_analysis_jobs`：每个账号的异步分析任务和进度。

## 主要 API

```text
GET  /api/health
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
POST /api/auth/logout
GET  /api/state
PUT  /api/state
POST /api/analysis/jobs
GET  /api/analysis/jobs/{job_id}
```

除健康检查、注册和登录外，所有API都要求 `Authorization: Bearer <token>`。后端始终从会话中解析当前用户，并按照 `user_id` 查询和写入数据，不能通过请求参数访问其他账号的数据。

`PUT /api/state` 使用事务替换当前登录用户的完整数据快照，适合课程大作业和单账号多设备演示。

## 验证

```bash
npm run check
```

该命令会执行 TypeScript 检查、前端生产构建和后端接口测试。

## 技术栈

- React 19
- TypeScript
- Vite
- ECharts
- PDF.js
- Lucide React
- FastAPI
- SQLAlchemy
- SQLite / PostgreSQL
- Pytest
- Docker Compose
