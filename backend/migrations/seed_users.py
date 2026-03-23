"""
Run this after first migration to create the two default users.
Usage: cd backend && python -m migrations.seed_users
"""
import asyncio
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.database import AsyncSessionLocal, init_db
from app.users.models import User, ClearanceLevel, UserStatus
from app.auth.service import hash_password


async def seed():
    await init_db()
    async with AsyncSessionLocal() as db:
        users = [
            User(
                login_id="TS-0001",
                name="Abhinav Kadam",
                email="admin@eye.io",
                hashed_password=hash_password("demo1234"),
                clearance=ClearanceLevel.A,
                department="SOC",
                status=UserStatus.active,
                mfa_enabled=False,
            ),
            User(
                login_id="TS-0006",
                name="Analyst Account",
                email="analyst@eye.local",
                hashed_password=hash_password("EYE@Analyst"),
                clearance=ClearanceLevel.C,
                department="SOC",
                status=UserStatus.active,
                mfa_enabled=False,
            ),
        ]
        for user in users:
            db.add(user)
        await db.commit()
        print("Seeded 2 users successfully")


if __name__ == "__main__":
    asyncio.run(seed())
