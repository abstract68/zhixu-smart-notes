from __future__ import annotations

import time
import uuid
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

from .analysis import analyze_text
from .auth import (
    bearer_token,
    create_session,
    get_current_user,
    hash_password,
    revoke_session,
    verify_password,
)
from .config import settings
from .database import SessionLocal, create_tables, get_db
from .models import AnalysisJobModel, CourseModel, NoteModel, ReviewRecordModel, UserModel
from .schemas import (
    AnalysisJobRequest,
    AnalysisJobSchema,
    AnalysisSchema,
    AppStateSchema,
    AuthResponse,
    CourseSchema,
    LoginRequest,
    NoteSchema,
    RegisterRequest,
    ReviewRecordSchema,
    UserSchema,
)
from .seed import (
    DEMO_PASSWORD,
    DEMO_USERNAME,
    ensure_all_users_have_unarchived_course,
    ensure_demo_user,
    seed_user_state,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    create_tables()
    db = SessionLocal()
    try:
        ensure_demo_user(db)
        ensure_all_users_have_unarchived_course(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.api_version,
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def to_user_schema(user: UserModel) -> UserSchema:
    return UserSchema(
        id=user.id,
        username=user.username,
        displayName=user.display_name,
    )


@app.get("/api/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "zhixu-api",
        "version": settings.api_version,
    }


@app.post("/api/auth/register", response_model=AuthResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    existing = db.scalar(select(UserModel).where(UserModel.username == payload.username))
    if existing:
        raise HTTPException(status_code=409, detail="用户名已存在")

    salt, password_hash, iterations = hash_password(payload.password)
    user = UserModel(
        id=f"usr_{uuid.uuid4().hex}",
        username=payload.username,
        display_name=payload.displayName,
        password_salt=salt,
        password_hash=password_hash,
        password_iterations=iterations,
    )
    db.add(user)
    db.commit()
    if payload.withDemoData:
        seed_user_state(db, user.id)
    token, _session = create_session(db, user.id)
    return AuthResponse(token=token, user=to_user_schema(user))


@app.post("/api/auth/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    user = db.scalar(select(UserModel).where(UserModel.username == payload.username))
    if not user or not verify_password(user, payload.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户名或密码错误",
        )
    token, _session = create_session(db, user.id)
    return AuthResponse(token=token, user=to_user_schema(user))


@app.get("/api/auth/me", response_model=UserSchema)
def current_user(user: UserModel = Depends(get_current_user)) -> UserSchema:
    return to_user_schema(user)


@app.post("/api/auth/logout")
def logout(
    authorization: Annotated[str | None, Header()] = None,
    _user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    revoke_session(db, bearer_token(authorization))


@app.get("/api/state", response_model=AppStateSchema)
def get_state(
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AppStateSchema:
    courses = db.scalars(
        select(CourseModel)
        .where(CourseModel.user_id == user.id)
        .order_by(CourseModel.position)
    ).all()
    notes = db.scalars(
        select(NoteModel)
        .where(NoteModel.user_id == user.id)
        .order_by(NoteModel.position)
    ).all()
    reviews = db.scalars(
        select(ReviewRecordModel).where(ReviewRecordModel.user_id == user.id)
    ).all()
    return AppStateSchema(
        courses=[
            CourseSchema(
                id=course.id,
                name=course.name,
                shortName=course.short_name,
                color=course.color,
                softColor=course.soft_color,
                icon=course.icon,
            )
            for course in courses
        ],
        notes=[
            NoteSchema.model_validate(
                {
                    "id": note.id,
                    "courseId": note.course_id,
                    "title": note.title,
                    "content": note.content,
                    "excerpt": note.excerpt,
                    "tags": note.tags,
                    "updatedAt": note.updated_at,
                    "createdAt": note.created_at,
                    "analysis": note.analysis,
                    "favorite": note.favorite,
                }
            )
            for note in notes
        ],
        reviewRecords={
            review.key: ReviewRecordSchema(
                status=review.status,
                confidence=review.confidence,
                reviewCount=review.review_count,
                lastReviewedAt=review.last_reviewed_at,
            )
            for review in reviews
        },
    )


@app.put("/api/state", response_model=AppStateSchema)
def replace_state(
    payload: AppStateSchema,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AppStateSchema:
    try:
        for review in db.scalars(
            select(ReviewRecordModel).where(ReviewRecordModel.user_id == user.id)
        ).all():
            db.delete(review)
        for note in db.scalars(
            select(NoteModel).where(NoteModel.user_id == user.id)
        ).all():
            db.delete(note)
        for course in db.scalars(
            select(CourseModel).where(CourseModel.user_id == user.id)
        ).all():
            db.delete(course)
        db.flush()

        for position, course in enumerate(payload.courses):
            db.add(
                CourseModel(
                    user_id=user.id,
                    id=course.id,
                    name=course.name,
                    short_name=course.shortName,
                    color=course.color,
                    soft_color=course.softColor,
                    icon=course.icon,
                    position=position,
                )
            )
        db.flush()

        for position, note in enumerate(payload.notes):
            db.add(
                NoteModel(
                    user_id=user.id,
                    id=note.id,
                    course_id=note.courseId,
                    title=note.title,
                    content=note.content,
                    excerpt=note.excerpt,
                    tags=note.tags,
                    updated_at=note.updatedAt,
                    created_at=note.createdAt,
                    analysis=(
                        note.analysis.model_dump(mode="json") if note.analysis else None
                    ),
                    favorite=note.favorite,
                    position=position,
                )
            )

        for key, record in payload.reviewRecords.items():
            db.add(
                ReviewRecordModel(
                    user_id=user.id,
                    key=key,
                    status=record.status,
                    confidence=record.confidence,
                    review_count=record.reviewCount,
                    last_reviewed_at=record.lastReviewedAt,
                )
            )
        db.commit()
    except Exception:
        db.rollback()
        raise
    return payload


def process_analysis_job(
    job_id: str,
    user_id: str,
    request: AnalysisJobRequest,
) -> None:
    db = SessionLocal()
    try:
        job = db.scalar(
            select(AnalysisJobModel).where(
                AnalysisJobModel.id == job_id,
                AnalysisJobModel.user_id == user_id,
            )
        )
        if not job:
            return
        job.status = "running"
        job.progress = 18
        job.stage = "读取并清洗笔记内容"
        db.commit()
        time.sleep(0.25)

        job.progress = 46
        job.stage = "提取关键词与核心概念"
        db.commit()
        time.sleep(0.3)

        job.progress = 74
        job.stage = "建立知识点语义关系"
        db.commit()
        time.sleep(0.25)

        job.result = analyze_text(
            request.noteId,
            request.title,
            request.content,
            request.tags,
        )
        job.progress = 100
        job.stage = "校验结果并生成图谱"
        job.status = "succeeded"
        db.commit()
    except Exception as error:
        db.rollback()
        job = db.get(AnalysisJobModel, job_id)
        if job and job.user_id == user_id:
            job.status = "failed"
            job.error = str(error)
            job.stage = "分析失败"
            db.commit()
    finally:
        db.close()


@app.post("/api/analysis/jobs", response_model=AnalysisJobSchema, status_code=202)
def create_analysis_job(
    request: AnalysisJobRequest,
    background_tasks: BackgroundTasks,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AnalysisJobSchema:
    note_exists = db.scalar(
        select(NoteModel.id).where(
            NoteModel.user_id == user.id,
            NoteModel.id == request.noteId,
        )
    )
    if not note_exists:
        raise HTTPException(status_code=404, detail="笔记不存在")

    job_id = uuid.uuid4().hex
    job = AnalysisJobModel(
        id=job_id,
        user_id=user.id,
        note_id=request.noteId,
        status="queued",
        progress=2,
        stage="任务已进入队列",
    )
    db.add(job)
    db.commit()
    background_tasks.add_task(process_analysis_job, job_id, user.id, request)
    return AnalysisJobSchema(
        id=job.id,
        noteId=job.note_id,
        status="queued",
        progress=job.progress,
        stage=job.stage,
    )


@app.get("/api/analysis/jobs/{job_id}", response_model=AnalysisJobSchema)
def get_analysis_job(
    job_id: str,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AnalysisJobSchema:
    job = db.scalar(
        select(AnalysisJobModel).where(
            AnalysisJobModel.id == job_id,
            AnalysisJobModel.user_id == user.id,
        )
    )
    if not job:
        raise HTTPException(status_code=404, detail="分析任务不存在")
    return AnalysisJobSchema(
        id=job.id,
        noteId=job.note_id,
        status=job.status,
        progress=job.progress,
        stage=job.stage,
        result=AnalysisSchema.model_validate(job.result) if job.result else None,
        error=job.error,
    )


@app.get("/api/auth/demo", include_in_schema=True)
def demo_credentials() -> dict[str, str]:
    return {"username": DEMO_USERNAME, "password": DEMO_PASSWORD}
