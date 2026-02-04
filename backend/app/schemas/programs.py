from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class ProgramType(str, Enum):
    course = "course"
    internship = "internship"
    project = "project"


class ProgramBase(BaseModel):
    program_code: str = Field(..., min_length=3, max_length=64)
    name: str = Field(..., min_length=3, max_length=200)
    program_type: ProgramType
    description: Optional[str] = None
    duration_weeks: Optional[int] = Field(default=None, ge=1)
    delivery_mode: Optional[str] = None
    price_inr: Optional[int] = Field(default=0, ge=0, description="Program price in INR")
    is_active: bool = True


class ProgramCreate(ProgramBase):
    pass


class ProgramUpdate(BaseModel):
    program_code: Optional[str] = Field(default=None, min_length=3, max_length=64)
    name: Optional[str] = Field(default=None, min_length=3, max_length=200)
    program_type: Optional[ProgramType] = None
    description: Optional[str] = None
    duration_weeks: Optional[int] = Field(default=None, ge=1)
    delivery_mode: Optional[str] = None
    price_inr: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class ProgramOut(BaseModel):
    id: str
    program_code: str
    name: str
    program_type: ProgramType
    description: Optional[str] = None
    duration_weeks: Optional[int] = None
    delivery_mode: Optional[str] = None
    price_inr: int
    is_active: bool
