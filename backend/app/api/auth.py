from typing import Annotated, Union

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.dependencies import get_current_user
from app.models.auth_extended import (
    LoginResponse,
    MFALoginRequest,
    MFASetupResponse,
    MFAVerifyRequest,
)
from app.models.user import (
    RefreshTokenRequest,
    TokenResponse,
    UserCreate,
    UserLogin,
    UserResponse,
)
from app.services.auth_service import AuthService

router = APIRouter()
auth_service = AuthService()


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserCreate, request: Request):
    try:
        return await auth_service.register(user_data, request)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/login", response_model=LoginResponse)
async def login(credentials: UserLogin, request: Request):
    try:
        return await auth_service.login(credentials, request)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))


@router.post("/login/mfa", response_model=TokenResponse)
async def login_mfa(body: MFALoginRequest, request: Request):
    try:
        return await auth_service.verify_mfa_login(body.temp_token, body.mfa_code, request)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))


@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(body: RefreshTokenRequest, request: Request):
    try:
        return await auth_service.refresh_token(body.refresh_token, request)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(request: Request, current_user: Annotated[dict, Depends(get_current_user)]):
    await auth_service.logout(current_user["id"], current_user["username"], request)


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: Annotated[dict, Depends(get_current_user)]):
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        username=current_user["username"],
        role=current_user["role"],
        is_active=current_user["is_active"],
        created_at=current_user["created_at"],
        last_login=current_user.get("last_login"),
        mfa_enabled=current_user.get("mfa_enabled", False),
    )


@router.post("/mfa/setup", response_model=MFASetupResponse)
async def setup_mfa(current_user: Annotated[dict, Depends(get_current_user)]):
    return await auth_service.setup_mfa(current_user["id"], current_user["email"])


@router.post("/mfa/enable", status_code=status.HTTP_204_NO_CONTENT)
async def enable_mfa(
    body: MFAVerifyRequest,
    current_user: Annotated[dict, Depends(get_current_user)],
):
    try:
        await auth_service.enable_mfa(current_user["id"], current_user["username"], body.code)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
