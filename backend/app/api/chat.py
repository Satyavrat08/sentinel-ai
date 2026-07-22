from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.dependencies import get_current_user
from app.ai.chatbot import SecurityChatbot
import logging

logger = logging.getLogger("sentinel.chatbot")

router = APIRouter()
chatbot = SecurityChatbot()


class ChatMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    session_id: str | None = None


class ChatMessageResponse(BaseModel):
    response: str
    session_id: str


@router.post("/message", response_model=ChatMessageResponse)
async def send_message(
    body: ChatMessageRequest,
    current_user: Annotated[dict, Depends(get_current_user)],
):
    try:
        return await chatbot.process_message(body.message, body.session_id, current_user["id"])
    except Exception as e:
        logger.exception("Chat message processing failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Chat service error: {str(e)}",
        ) from e


@router.get("/history")
async def get_chat_history(
    session_id: str,
    current_user: Annotated[dict, Depends(get_current_user)],
):
    return await chatbot.get_history(session_id, current_user["id"])
