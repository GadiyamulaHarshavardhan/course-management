from typing import Optional
from pydantic import BaseModel, Field


class CertificateIssue(BaseModel):
    student_id: str
    program_id: str
    issued_at: Optional[str] = Field(default=None, description="YYYY-MM-DD")


class CertificateRevoke(BaseModel):
    revoked_reason: Optional[str] = None


class CertificateOut(BaseModel):
    id: str
    certificate_id: str
    student_id: str
    program_id: str
    student_name: str
    program_name: str
    issued_at: str
    status: str
    revoked_at: Optional[str] = None
    revoked_reason: Optional[str] = None
