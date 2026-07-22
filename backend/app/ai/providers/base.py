from abc import ABC, abstractmethod
from typing import Any


class LLMProvider(ABC):
    @abstractmethod
    async def complete(self, system_prompt: str, user_prompt: str, json_mode: bool = False) -> str:
        pass

    @abstractmethod
    async def stream(self, system_prompt: str, user_prompt: str):
        pass
