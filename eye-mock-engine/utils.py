"""Shared utility helpers for EYE Mock Engine routers."""


def paginate(items: list, page: int, page_size: int) -> dict:
    """Return a paginated response envelope."""
    total = len(items)
    total_pages = max(1, -(-total // page_size))  # ceiling division
    start = (page - 1) * page_size
    return {
        "data": items[start : start + page_size],
        "pagination": {
            "page": page,
            "pageSize": page_size,
            "total": total,
            "totalPages": total_pages,
        },
    }
