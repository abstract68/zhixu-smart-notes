from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from .analysis import analyze_text
from .auth import hash_password
from .models import CourseModel, NoteModel, ReviewRecordModel, UserModel

DEMO_USERNAME = "demo"
DEMO_PASSWORD = "zhixu123"
UNARCHIVED_COURSE_ID = "inbox"


def ensure_unarchived_course(db: Session, user_id: str) -> None:
    existing = db.scalar(
        select(CourseModel).where(
            CourseModel.user_id == user_id,
            CourseModel.id == UNARCHIVED_COURSE_ID,
        )
    )
    if existing:
        return
    db.add(
        CourseModel(
            user_id=user_id,
            id=UNARCHIVED_COURSE_ID,
            name="未归档笔记",
            short_name="INBOX",
            color="#7a776e",
            soft_color="#f0eee8",
            icon="Inbox",
            position=-1,
        )
    )
    db.commit()


def seed_user_state(db: Session, user_id: str) -> None:
    existing = db.scalar(
        select(CourseModel).where(CourseModel.user_id == user_id).limit(1)
    )
    if existing:
        ensure_unarchived_course(db, user_id)
        return

    courses = [
        CourseModel(
            user_id=user_id,
            id=UNARCHIVED_COURSE_ID,
            name="未归档笔记",
            short_name="INBOX",
            color="#7a776e",
            soft_color="#f0eee8",
            icon="Inbox",
            position=0,
        ),
        CourseModel(
            user_id=user_id,
            id="web",
            name="Web 应用开发",
            short_name="WEB",
            color="#6657d9",
            soft_color="#eeebff",
            icon="Code2",
            position=1,
        ),
        CourseModel(
            user_id=user_id,
            id="os",
            name="操作系统",
            short_name="OS",
            color="#e27350",
            soft_color="#fff0ea",
            icon="Cpu",
            position=2,
        ),
        CourseModel(
            user_id=user_id,
            id="ai",
            name="人工智能导论",
            short_name="AI",
            color="#bf7c24",
            soft_color="#fff5df",
            icon="Sparkles",
            position=3,
        ),
    ]
    db.add_all(courses)
    db.flush()

    web_content = (
        "<h2>React 组件与状态</h2>"
        "<p>React 使用组件构建界面，属性 Props 从父组件向子组件传递只读数据。</p>"
        "<p>状态 State 变化后会触发虚拟 DOM 计算，并通过 Diff 算法更新真实 DOM。</p>"
        "<p>多个组件共享状态时可以提升到公共父组件，从而形成单向数据流。</p>"
    )
    os_content = (
        "<h2>进程调度与死锁</h2>"
        "<p>进程是资源分配的基本单位，线程是 CPU 调度的基本单位。</p>"
        "<p>时间片轮转是一种常见的进程调度算法，适合交互式系统。</p>"
        "<p>死锁需要同时满足互斥、请求并保持、不可剥夺和循环等待四个条件。</p>"
    )
    notes = [
        NoteModel(
            user_id=user_id,
            id="demo-web-react",
            course_id="web",
            title="React 组件与状态管理",
            content=web_content,
            excerpt="React 使用组件构建界面，状态变化会驱动视图更新。",
            tags=["React", "组件化", "状态管理"],
            updated_at="今天 10:20",
            created_at="2026-11-16",
            analysis=analyze_text(
                "demo-web-react",
                "React 组件与状态管理",
                web_content,
                ["React", "组件化", "状态管理"],
            ),
            favorite=True,
            position=0,
        ),
        NoteModel(
            user_id=user_id,
            id="demo-os-scheduling",
            course_id="os",
            title="进程调度与死锁",
            content=os_content,
            excerpt="进程调度决定哪个就绪进程获得 CPU，死锁需要满足四个条件。",
            tags=["进程", "调度", "死锁"],
            updated_at="昨天 16:40",
            created_at="2026-11-15",
            analysis=analyze_text(
                "demo-os-scheduling",
                "进程调度与死锁",
                os_content,
                ["进程", "调度", "死锁"],
            ),
            favorite=False,
            position=1,
        ),
    ]
    db.add_all(notes)
    db.flush()

    review_key = "demo-web-react::组件"
    db.add(
        ReviewRecordModel(
            user_id=user_id,
            key=review_key,
            status="learning",
            confidence=1,
            review_count=1,
            last_reviewed_at="今天",
        )
    )
    db.commit()


def ensure_demo_user(db: Session) -> None:
    demo = db.scalar(select(UserModel).where(UserModel.username == DEMO_USERNAME))
    if demo:
        seed_user_state(db, demo.id)
        return

    salt, password_hash, iterations = hash_password(DEMO_PASSWORD)
    demo = UserModel(
        id="usr_demo",
        username=DEMO_USERNAME,
        display_name="胥可",
        password_salt=salt,
        password_hash=password_hash,
        password_iterations=iterations,
    )
    db.add(demo)
    db.commit()
    seed_user_state(db, demo.id)


def ensure_all_users_have_unarchived_course(db: Session) -> None:
    for user in db.scalars(select(UserModel)).all():
        ensure_unarchived_course(db, user.id)
