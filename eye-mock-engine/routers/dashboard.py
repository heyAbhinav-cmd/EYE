from fastapi import APIRouter
from data.dashboard import DASHBOARD

router = APIRouter()


@router.get("/summary")
def get_summary():
    return DASHBOARD
