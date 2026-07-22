from datetime import datetime, timezone
from typing import Optional

from bson import ObjectId
from fastapi import Request

from app.core.database import get_database
from app.core.mfa import generate_qr_base64, generate_totp_secret, get_totp_uri, verify_totp
from app.core.password_policy import validate_password
from app.core.security import (
    create_access_token,
    create_mfa_temp_token,
    create_refresh_token,
    decode_token,
    get_password_hash,
    verify_password,
)
from app.models.audit_log import AuditAction
from app.models.auth_extended import LoginResponse, MFASetupResponse
from app.models.user import TokenResponse, UserCreate, UserLogin, UserResponse, UserRole
from app.services.audit_service import AuditService


class AuthService:
    def __init__(self):
        self.audit = AuditService()

    def _client_ip(self, request: Optional[Request]) -> Optional[str]:
        if not request:
            return None
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
        return request.client.host if request.client else None

    def _user_response(self, user: dict, user_id: str, last_login=None) -> UserResponse:
        return UserResponse(
            id=user_id,
            email=user["email"],
            username=user["username"],
            role=user["role"],
            is_active=user["is_active"],
            created_at=user["created_at"],
            last_login=last_login or user.get("last_login"),
            mfa_enabled=user.get("mfa_enabled", False),
        )

    async def register(self, user_data: UserCreate, request: Optional[Request] = None) -> UserResponse:
        validate_password(user_data.password)
        db = get_database()
        existing = await db.users.find_one({"$or": [{"email": user_data.email}, {"username": user_data.username}]})
        if existing:
            raise ValueError("Email or username already registered")

        # Public registration always creates viewer role
        role = UserRole.VIEWER.value

        now = datetime.now(timezone.utc)
        doc = {
            "email": user_data.email,
            "username": user_data.username,
            "hashed_password": get_password_hash(user_data.password),
            "role": role,
            "is_active": True,
            "mfa_enabled": False,
            "mfa_secret": None,
            "created_at": now,
            "updated_at": now,
            "last_login": None,
        }
        result = await db.users.insert_one(doc)
        await self.audit.log(
            AuditAction.USER_CREATED,
            user_id=str(result.inserted_id),
            username=user_data.username,
            target=user_data.email,
            details={"role": role, "self_registration": True},
            ip_address=self._client_ip(request),
        )
        return UserResponse(
            id=str(result.inserted_id),
            email=doc["email"],
            username=doc["username"],
            role=UserRole.VIEWER,
            is_active=True,
            created_at=now,
            mfa_enabled=False,
        )

    async def login(self, credentials: UserLogin, request: Optional[Request] = None) -> LoginResponse:
        db = get_database()
        user = await db.users.find_one({"email": credentials.email})
        if not user or not verify_password(credentials.password, user["hashed_password"]):
            await self.audit.log(
                AuditAction.LOGIN_FAILED,
                username=credentials.email,
                target=credentials.email,
                ip_address=self._client_ip(request),
            )
            raise ValueError("Invalid email or password")

        if not user.get("is_active", True):
            raise ValueError("Account is deactivated")

        user_id = str(user["_id"])

        if user.get("mfa_enabled") and user.get("mfa_secret"):
            temp_token = create_mfa_temp_token(user_id)
            return LoginResponse(mfa_required=True, temp_token=temp_token)

        return LoginResponse(**(await self._issue_tokens(user, request)).model_dump())

    async def verify_mfa_login(self, temp_token: str, code: str, request: Optional[Request] = None) -> TokenResponse:
        payload = decode_token(temp_token)
        if payload.get("type") != "mfa_pending":
            raise ValueError("Invalid MFA session")

        user_id = payload.get("sub")
        db = get_database()
        user = await db.users.find_one({"_id": ObjectId(user_id), "is_active": True})
        if not user or not user.get("mfa_secret"):
            raise ValueError("User not found")

        if not verify_totp(user["mfa_secret"], code):
            await self.audit.log(
                AuditAction.LOGIN_FAILED,
                user_id=user_id,
                username=user["email"],
                target="mfa_verification",
                ip_address=self._client_ip(request),
            )
            raise ValueError("Invalid MFA code")

        await self.audit.log(
            AuditAction.MFA_VERIFIED,
            user_id=user_id,
            username=user["username"],
            ip_address=self._client_ip(request),
        )
        return await self._issue_tokens(user, request)

    async def _issue_tokens(self, user: dict, request: Optional[Request] = None) -> TokenResponse:
        db = get_database()
        now = datetime.now(timezone.utc)
        await db.users.update_one({"_id": user["_id"]}, {"$set": {"last_login": now}})

        user_id = str(user["_id"])
        access_token = create_access_token({"sub": user_id, "role": user["role"]})
        refresh_token = create_refresh_token({"sub": user_id})

        await self.audit.log(
            AuditAction.LOGIN,
            user_id=user_id,
            username=user["username"],
            ip_address=self._client_ip(request),
        )

        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            user=self._user_response(user, user_id, last_login=now),
        )

    async def refresh_token(self, token: str, request: Optional[Request] = None) -> TokenResponse:
        payload = decode_token(token)
        if payload.get("type") != "refresh":
            raise ValueError("Invalid refresh token")

        user_id = payload.get("sub")
        db = get_database()
        user = await db.users.find_one({"_id": ObjectId(user_id), "is_active": True})
        if not user:
            raise ValueError("User not found")

        access_token = create_access_token({"sub": user_id, "role": user["role"]})
        new_refresh = create_refresh_token({"sub": user_id})

        await self.audit.log(
            AuditAction.TOKEN_REFRESH,
            user_id=user_id,
            username=user["username"],
            ip_address=self._client_ip(request),
        )

        return TokenResponse(
            access_token=access_token,
            refresh_token=new_refresh,
            user=self._user_response(user, user_id),
        )

    async def logout(self, user_id: str, username: str, request: Optional[Request] = None) -> None:
        await self.audit.log(
            AuditAction.LOGOUT,
            user_id=user_id,
            username=username,
            ip_address=self._client_ip(request),
        )

    async def setup_mfa(self, user_id: str, email: str) -> MFASetupResponse:
        secret = generate_totp_secret()
        uri = get_totp_uri(secret, email)
        db = get_database()
        await db.users.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {"mfa_secret": secret, "mfa_enabled": False}},
        )
        return MFASetupResponse(
            secret=secret,
            qr_code_base64=generate_qr_base64(uri),
            provisioning_uri=uri,
        )

    async def enable_mfa(self, user_id: str, username: str, code: str) -> None:
        db = get_database()
        user = await db.users.find_one({"_id": ObjectId(user_id)})
        if not user or not user.get("mfa_secret"):
            raise ValueError("MFA not configured")

        if not verify_totp(user["mfa_secret"], code):
            raise ValueError("Invalid MFA code")

        await db.users.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {"mfa_enabled": True}},
        )
        await self.audit.log(AuditAction.MFA_ENABLED, user_id=user_id, username=username)
