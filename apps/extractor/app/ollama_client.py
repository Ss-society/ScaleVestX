import json
from typing import Any, Dict, Optional

import requests

from .config import settings


class OllamaClient:
    def __init__(
        self,
        base_url: Optional[str] = None,
        model: Optional[str] = None,
    ) -> None:
        self.base_url = (base_url or settings.ollama_base_url).rstrip("/")
        self.model = model or settings.ollama_model

    def extract_json(self, prompt: str) -> Dict[str, Any]:
        """
        Sends a strict JSON extraction request to Ollama and returns parsed JSON.

        Robustness goals:
        - large context window
        - large output budget
        - clean truncation detection
        - recover first valid JSON object if wrapped/noisy
        - fail loudly if output is incomplete or invalid
        """
        url = f"{self.base_url}/api/generate"

        payload = {
            "model": self.model,
            "prompt": prompt,
            "stream": False,
            "format": "json",
            "options": {
                "temperature": 0,
                "top_p": 0.9,
                "num_ctx": 65536,
                "num_predict": 16384,
                "repeat_penalty": 1.05,
            },
        }

        print(f"OLLAMA URL => {url}")
        print(f"OLLAMA MODEL => {self.model}")
        print(f"PROMPT LEN => {len(prompt)}")

        resp = requests.post(url, json=payload, timeout=900)
        if not resp.ok:
            print(f"OLLAMA STATUS => {resp.status_code}")
            print(f"OLLAMA RESPONSE => {resp.text}")
            resp.raise_for_status()

        data = resp.json()
        print(f"OLLAMA RAW RESPONSE => {data}")

        content = (data.get("response") or "").strip()
        print(f"OLLAMA CONTENT RAW => {content!r}")

        if not content:
            raise ValueError(f"Ollama returned empty response: {data}")

        done_reason = data.get("done_reason")
        if done_reason == "length":
            raise ValueError(
                "Ollama output was truncated (done_reason=length). "
                f"Increase num_predict / reduce prompt size. content={content!r}"
            )

        # 1) Direct parse
        parsed = self._try_parse_json_object(content)
        if parsed is not None:
            return parsed

        # 2) Recover first balanced JSON object from noisy output
        recovered = self._extract_first_json_object(content)
        if recovered is not None:
            parsed = self._try_parse_json_object(recovered)
            if parsed is not None:
                return parsed

        raise ValueError(f"Ollama did not return valid JSON. content={content!r}")

    @staticmethod
    def _try_parse_json_object(content: str) -> Optional[Dict[str, Any]]:
        try:
            parsed = json.loads(content)
        except json.JSONDecodeError:
            return None

        if not isinstance(parsed, dict):
            raise ValueError(f"Ollama returned JSON but not an object: {type(parsed)}")

        return parsed

    @staticmethod
    def _extract_first_json_object(text: str) -> Optional[str]:
        """
        Extracts the first balanced top-level JSON object from text.
        Handles quoted strings and escaped quotes safely.
        """
        start = text.find("{")
        if start == -1:
            return None

        depth = 0
        in_string = False
        escape = False

        for i in range(start, len(text)):
            ch = text[i]

            if in_string:
                if escape:
                    escape = False
                elif ch == "\\":
                    escape = True
                elif ch == '"':
                    in_string = False
                continue

            if ch == '"':
                in_string = True
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    return text[start:i + 1]

        return None