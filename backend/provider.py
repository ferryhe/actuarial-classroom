"""DeepSeek transport and token accounting."""

from contextlib import closing
from http.client import HTTPSConnection
import json
import time


def complete(key, turns, stage, calls, deadline):
    params = {
        "model": "deepseek-flash",
        "thinking": {"type": "enabled"},
        "reasoning_effort": "high",
        "messages": turns,
        "max_tokens": 4096,
        "stream": False,
    }
    if stage == "reading_plan":
        params.update(thinking={"type": "disabled"}, max_tokens=384)
        del params["reasoning_effort"]
    if stage in ("review", "confirm", "recheck", "reading_plan"):
        params["response_format"] = {"type": "json_object"}
    body = json.dumps(params, ensure_ascii=False).encode()
    start = time.monotonic()
    if start >= deadline:
        raise TimeoutError
    call = {"stage": stage}
    calls.append(call)
    # Fixed TLS destination, no proxy or redirect following and no caller-controlled options.
    with closing(HTTPSConnection("api.deepseek.com", timeout=min(35, deadline - start))) as conn:
        conn.request(
            "POST", "/chat/completions", body, {"Content-Type": "application/json", "Authorization": "Bearer " + key}
        )
        response = conn.getresponse()
        if response.status != 200:
            raise ValueError("Upstream request failed")
        raw = response.read(131073)
        if len(raw) > 131072:
            raise ValueError("Response too large")
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ValueError("Invalid response")
        call["ms"] = round((time.monotonic() - start) * 1000)
        usage = data.get("usage")
        if isinstance(usage, dict):
            details = usage.get("completion_tokens_details")
            if isinstance(details, dict):
                usage["reasoning_tokens"] = details.get("reasoning_tokens")
            for name in (
                "prompt_tokens",
                "prompt_cache_hit_tokens",
                "prompt_cache_miss_tokens",
                "completion_tokens",
                "reasoning_tokens",
            ):
                if type(usage.get(name)) is int and usage[name] >= 0:
                    call[name] = usage[name]
        choice = data["choices"][0]
        if time.monotonic() >= deadline or choice["finish_reason"] != "stop":
            raise ValueError("Incomplete answer")
        answer = choice["message"]["content"]
        if not isinstance(answer, str) or not answer.strip() or len(answer) > 3000 or key in answer:
            raise ValueError("Invalid upstream content")
        answer.encode("utf-8")
        return answer.strip()
