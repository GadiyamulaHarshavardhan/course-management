from typing import Optional
from pydantic import BaseModel


class EnrollmentCreate(BaseModel):
    program_id: str


class EnrollmentProgram(BaseModel):
    id: str
    program_code: str
    name: str
    program_type: str
    duration_weeks: Optional[int] = None
    delivery_mode: Optional[str] = None


class EnrollmentOut(BaseModel):
    id: str
    status: str
    enrolled_at: str
    program_id: str
    program: Optional[EnrollmentProgram] = None
