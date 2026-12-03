from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator


class UserSchema(BaseModel):
    id: str
    username: str
    displayName: str


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=40)
    password: str = Field(min_length=6, max_length=128)
    displayName: str = Field(min_length=1, max_length=80)
    withDemoData: bool = True

    @field_validator("username")
    @classmethod
    def normalize_username(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not normalized.replace("_", "").isalnum():
            raise ValueError("用户名只能包含字母、数字和下划线")
        return normalized


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=40)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("username")
    @classmethod
    def normalize_username(cls, value: str) -> str:
        return value.strip().lower()


class AuthResponse(BaseModel):
    token: str
    user: UserSchema


class CourseSchema(BaseModel):
    id: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=120)
    shortName: str = Field(min_length=1, max_length=20)
    color: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    softColor: str = Field(min_length=4, max_length=30)
    icon: str = Field(min_length=1, max_length=40)


class ConceptSchema(BaseModel):
    id: str
    name: str
    type: Literal["核心概念", "方法", "原理", "工具", "应用"]
    definition: str
    importance: float
    source: str
    noteIds: list[str] | None = None


class RelationSchema(BaseModel):
    source: str
    target: str
    label: str
    confidence: float


class AnalysisSchema(BaseModel):
    summary: str
    keywords: list[str]
    concepts: list[ConceptSchema]
    relations: list[RelationSchema]
    updatedAt: str


class NoteSchema(BaseModel):
    id: str = Field(min_length=1, max_length=100)
    courseId: str
    title: str = Field(max_length=240)
    content: str
    excerpt: str
    tags: list[str]
    updatedAt: str
    createdAt: str
    analysis: AnalysisSchema | None = None
    favorite: bool = False


class ReviewRecordSchema(BaseModel):
    status: Literal["learning", "mastered"]
    confidence: float | None = Field(default=None, ge=0, le=2)
    reviewCount: int = Field(default=1, ge=0)
    lastReviewedAt: str


class AppStateSchema(BaseModel):
    courses: list[CourseSchema]
    notes: list[NoteSchema]
    reviewRecords: dict[str, ReviewRecordSchema] = Field(default_factory=dict)

    @field_validator("notes")
    @classmethod
    def validate_course_references(cls, notes: list[NoteSchema], info):
        courses = info.data.get("courses", [])
        course_ids = {course.id for course in courses}
        unknown = {note.courseId for note in notes if note.courseId not in course_ids}
        if unknown:
            raise ValueError(f"笔记引用了不存在的课程: {', '.join(sorted(unknown))}")
        return notes


class AnalysisJobRequest(BaseModel):
    noteId: str = Field(min_length=1, max_length=100)
    title: str = Field(max_length=240)
    content: str
    tags: list[str] = Field(default_factory=list)


class AnalysisJobSchema(BaseModel):
    id: str
    noteId: str
    status: Literal["queued", "running", "succeeded", "failed"]
    progress: int
    stage: str
    result: AnalysisSchema | None = None
    error: str | None = None
