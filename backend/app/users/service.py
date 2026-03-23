from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.users.models import User
from typing import Optional


async def get_all_users(db: AsyncSession):
    result = await db.execute(select(User))
    return result.scalars().all()
