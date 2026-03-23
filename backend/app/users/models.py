from sqlalchemy import Column, String, Boolean, DateTime, Integer, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
import uuid
import enum
from app.database import Base


class ClearanceLevel(str, enum.Enum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"
    E = "E"


class UserStatus(str, enum.Enum):
    active = "active"
    locked = "locked"
    disabled = "disabled"
    terminated = "terminated"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    login_id = Column(String(20), unique=True, nullable=False)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    clearance = Column(SAEnum(ClearanceLevel), nullable=False, default=ClearanceLevel.E)
    department = Column(String(100))
    status = Column(SAEnum(UserStatus), default=UserStatus.active)

    mfa_enabled = Column(Boolean, default=False)
    mfa_secret_encrypted = Column(String(500))
    mfa_attempts = Column(Integer, default=0)
    mfa_locked_at = Column(DateTime(timezone=True))

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    last_login = Column(DateTime(timezone=True))
