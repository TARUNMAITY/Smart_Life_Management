"""LifeOS AI - Claude Sonnet 4.5 wrapper via emergentintegrations."""
import os
from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone

MODEL_PROVIDER = "anthropic"
MODEL_NAME = "claude-sonnet-4-5-20250929"


def _chat(session_id: str, system_message: str) -> LlmChat:
    return LlmChat(
        api_key=os.environ["EMERGENT_LLM_KEY"],
        session_id=session_id,
        system_message=system_message,
    ).with_model(MODEL_PROVIDER, MODEL_NAME)


async def generate_text(session_id: str, system_message: str, user_text: str) -> str:
    """Non-streaming generation (aggregate streamed chunks)."""
    chat = _chat(session_id, system_message)
    parts: list[str] = []
    async for ev in chat.stream_message(UserMessage(text=user_text)):
        if isinstance(ev, TextDelta):
            parts.append(ev.content)
        elif isinstance(ev, StreamDone):
            break
    return "".join(parts).strip()


async def stream_text(session_id: str, system_message: str, user_text: str):
    """Async generator yielding token chunks."""
    chat = _chat(session_id, system_message)
    async for ev in chat.stream_message(UserMessage(text=user_text)):
        if isinstance(ev, TextDelta):
            yield ev.content
        elif isinstance(ev, StreamDone):
            break
