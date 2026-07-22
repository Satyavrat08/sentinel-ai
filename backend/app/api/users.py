from datetime import datetime, timezone
from typing import Annotated

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.dependencies import get_current_user, require_permission
from app.core.password_policy import validate_password
from app.core.security import UserRole, get_password_hash
from app.models.user import UserCreate, UserResponse, UserRole as ModelUserRole
from app.models.auth_extended import UserRoleUpdate, UserUpdate
from app.services.audit_service import AuditService
from app.models.audit_log import AuditAction
from app.core.database import get_database

router = APIRouter()
audit_service = AuditService()


def _to_response(doc: dict) -> UserResponse:
    return UserResponse(
        id=str(doc["_id"]),
        email=doc["email"],
        username=doc["username"],
        role=doc["role"],
        is_active=doc["is_active"],
        created_at=doc["created_at"],
        last_login=doc.get("last_login"),
    )


@router.get("", response_model=list[UserResponse])
async def list_users(
    current_user: Annotated[dict, Depends(require_permission("manage_users"))],
):
    db = get_database()
    users = await db.users.find().sort("created_at", -1).to_list(length=500)
    return [_to_response(u) for u in users]


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    user_data: UserCreate,
    current_user: Annotated[dict, Depends(require_permission("manage_users"))],
):
    validate_password(user_data.password)
    db = get_database()
    existing = await db.users.find_one({"$or": [{"email": user_data.email}, {"username": user_data.username}]})
    if existing:
        raise HTTPException(status_code=400, detail="Email or username already registered")

    now = datetime.now(timezone.utc)
    doc = {
        "email": user_data.email,
        "username": user_data.username,
        "hashed_password": get_password_hash(user_data.password),
        "role": user_data.role.value,
        "is_active": True,
        "mfa_enabled": False,
        "mfa_secret": None,
        "created_at": now,
        "updated_at": now,
        "last_login": None,
    }
    result = await db.users.insert_one(doc)
    await audit_service.log(
        AuditAction.USER_CREATED,
        user_id=current_user["id"],
        username=current_user["username"],
        target=user_data.email,
        details={"role": user_data.role.value},
    )
    return _to_response({**doc, "_id": result.inserted_id})


@router.patch("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: str,
    body: UserUpdate,
    current_user: Annotated[dict, Depends(require_permission("manage_users"))],
):
    db = get_database()
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    updates: dict = {"updated_at": datetime.now(timezone.utc)}
    if body.username is not None:
        updates["username"] = body.username
    if body.role is not None:
        updates["role"] = body.role.value
        await audit_service.log(
            AuditAction.USER_ROLE_CHANGED,
            user_id=current_user["id"],
            username=current_user["username"],
            target=user["email"],
            details={"new_role": body.role.value, "old_role": user["role"]},
        )
    if body.is_active is not None:
        updates["is_active"] = body.is_active
        if not body.is_active:
            await audit_service.log(
                AuditAction.USER_DEACTIVATED,
                user_id=current_user["id"],
                username=current_user["username"],
                target=user["email"],
            )

    await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": updates})
    updated = await db.users.find_one({"_id": ObjectId(user_id)})
    return _to_response(updated)


@router.patch("/{user_id}/role", response_model=UserResponse)
async def change_role(
    user_id: str,
    body: UserRoleUpdate,
    current_user: Annotated[dict, Depends(require_permission("manage_users"))],
):
    return await update_user(user_id, UserUpdate(role=body.role), current_user)
