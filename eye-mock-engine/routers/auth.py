from fastapi import APIRouter, HTTPException

router = APIRouter()

MOCK_CREDENTIALS = {
    "admin@eye.io": {
        "password": "demo1234",
        "token": "eye-jwt-level-A",
        "userId": "user-001",
    },
    "analyst@eye.local": {
        "password": "EYE@Analyst",
        "token": "eye-jwt-analyst-C",
        "userId": "user-006",
    },
}


@router.post("/login")
def login(body: dict):
    email = body.get("email", "")
    password = body.get("password", "")
    cred = MOCK_CREDENTIALS.get(email)
    if not cred or cred["password"] != password:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {
        "token": cred["token"],
        "mfaRequired": True,
        "mfaToken": f"mfa-temp-{cred['userId']}",
        "user": {"id": cred["userId"], "email": email},
    }


@router.post("/mfa/verify")
def verify_mfa(body: dict):
    code = body.get("code", "")
    if len(code) == 6 and code.isdigit():
        mfa_token = body.get("mfaToken", "")
        user_id = mfa_token.replace("mfa-temp-", "")
        token_map = {
            "user-001": "eye-jwt-level-A",
            "user-006": "eye-jwt-analyst-C",
        }
        return {
            "token": token_map.get(user_id, "eye-jwt-level-A"),
            "expiresAt": "2026-12-31T23:59:59Z",
        }
    raise HTTPException(status_code=401, detail="Invalid MFA code")


@router.post("/logout")
def logout():
    return {"ok": True}


@router.post("/refresh")
def refresh(body: dict):
    return {"token": "eye-jwt-level-A", "expiresAt": "2026-12-31T23:59:59Z"}


@router.get("/me")
def get_me():
    return {
        "id": "user-001",
        "name": "Abhinav Kadam",
        "email": "admin@eye.io",
        "role": "A",
        "department": "SOC",
        "mfaEnabled": True,
    }
