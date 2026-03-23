from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from enum import Enum


class ClearanceLevel(str, Enum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"
    E = "E"


class UserResponse(BaseModel):
    id: str
    loginId: str
    name: str
    email: str
    role: ClearanceLevel
    department: Optional[str]
    status: str
    mfaEnabled: bool
    lastLogin: Optional[datetime]

    class Config:
        from_attributes = True
