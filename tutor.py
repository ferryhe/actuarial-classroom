"""HTTP entry point. Keep the evaluation API available to isolated course checks."""

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import ipaddress
import json
import os
from pathlib import Path
import sys
import threading
import time

# The service runs with python -I, which omits the script directory.
if sys.flags.isolated:
    sys.path.insert(0, str(Path(__file__).resolve().parent))

from backend import Problem, agent
from backend import subject
from backend.calculator import calculate, checked_math as checked_math, display as display, verified as verified
from backend.course import (
    FOCUS as FOCUS,
    PROMPT,
    bundled_cards,
    in_scope as in_scope,
    load_cards as load_cards,
    messages,
    outside as outside,
    reading_agent,
    reading_request,
    reading_query,
)
from backend.provider import complete
from backend.quota import reserve
from backend.review import (
    ANNUITY_TIMING as ANNUITY_TIMING,
    RELATIONS as RELATIONS,
    course_steps as course_steps,
    fixed_reasoning as fixed_reasoning,
    payment_change as payment_change,
    prose_feedback as prose_feedback,
    remaining_payments as remaining_payments,
    review_feedback as review_feedback,
    rule_feedback as rule_feedback,
)


ORIGIN = "https://classroom.aiactuary.cn"
READING = "/api/classroom/reading"
MAX_BODY = 24 * 1024


def tutor_reply(key, turns, calc, topic, card):
    return agent.tutor_reply(key, turns, calc, topic, card, complete=complete)


class Tutor(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # No access logs with student data or credentials.

    def reply(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        try:
            if self.path == READING:
                rows = reading_query("SELECT metadata FROM life_reading.documents WHERE active ORDER BY id")
                return self.reply(200, {"documents": [r[0] for r in rows], "enabled": bool(self.server.key)})
        except Problem as error:
            return self.reply(error.status, {"error": str(error)})
        if self.path != "/api/classroom/status":
            return self.reply(404, {"error": "接口不存在。"})
        self.reply(200, {"enabled": bool(self.server.key and self.server.cards)})

    def parse_ask(self):
        if self.path not in ("/api/classroom/ask", READING):
            raise Problem(404, "接口不存在。")
        if self.headers.get_all("Origin") != [ORIGIN]:
            raise Problem(403, "请在课堂页面提问。")
        if (
            len(self.headers.get_all("Content-Type", [])) != 1
            or self.headers.get_content_type() != "application/json"
            or "Content-Encoding" in self.headers
            or "Transfer-Encoding" in self.headers
        ):
            raise Problem(415, "请求格式不支持。")
        lengths = self.headers.get_all("Content-Length", [])
        if len(lengths) != 1 or not lengths[0].isdigit() or not 0 < int(lengths[0]) <= MAX_BODY:
            raise Problem(413, "请求过长，请清空对话后重试。")
        try:
            ip = ipaddress.ip_address(self.headers.get("X-Classroom-IP", ""))
            raw = self.rfile.read(int(lengths[0]))
            if len(raw) != int(lengths[0]):
                raise ValueError("Short body")
            data = json.loads(raw.decode("utf-8"))
            if self.path == READING:
                turns, scope = reading_request(data)
                return ip, None, turns, scope, None
            course = data.pop("course", "life") if isinstance(data, dict) else "life"
            if course == "life":
                cards, rules, prompt = self.server.cards, None, PROMPT
            elif isinstance(course, str) and course in self.server.subjects:
                cards, rules = self.server.subjects[course]
                prompt = subject.PROMPT
            else:
                raise Problem(400, "课程不存在，请返回课程目录。")
            turns = messages(data, cards, prompt)
            topic = data["topic"]
            return ip, topic, turns, cards[topic], rules
        except (ValueError, RecursionError):
            raise Problem(400, "请求内容有误，请刷新页面后重试。") from None

    def ask(self):
        if not self.server.key or not self.server.cards:
            raise Problem(503, "AI 助教暂未启用，请先使用本地知识卡。")
        ip, topic, turns, card, rules = self.parse_ask()
        try:
            question = turns[-1]["content"]
            calc = (
                None
                if self.path == READING
                else (
                    calculate(topic, question, card)
                    if rules is None
                    else subject.calculate(topic, question, card, rules)
                )
            )
        except ArithmeticError:
            raise Problem(422, "计算与验算不一致，未给出结果。请核对题目条件。") from None
        if not self.server.calls.acquire(blocking=False):
            raise Problem(503, "AI 助教繁忙，请稍后重试。")
        try:
            reserve(self.server.database, self.server.key, ip, int(time.time()))
            if self.path == READING:
                return reading_agent(self.server.key, turns, card, complete, time.monotonic() + 65)
            if rules is not None:
                return subject.tutor_reply(self.server.key, turns, calc, topic, card, rules=rules, complete=complete)
            return tutor_reply(self.server.key, turns, calc, topic, card)
        finally:
            self.server.calls.release()

    def do_POST(self):
        try:
            response = self.ask()
        except Problem as error:
            return self.reply(error.status, {"error": str(error)})
        except Exception:
            # Never reflect upstream bodies, credentials, database paths, or user input.
            return self.reply(502, {"error": "AI 助教暂时无法回答，请稍后重试或使用本地知识卡。"})
        self.reply(200, response)


class Server(ThreadingHTTPServer):
    calls = threading.BoundedSemaphore(4)
    workers = threading.BoundedSemaphore(12)

    def process_request(self, request, client_address):
        request.settimeout(10)
        if not self.workers.acquire(blocking=False):
            return self.shutdown_request(request)
        try:
            super().process_request(request, client_address)
        except Exception:
            self.workers.release()
            raise

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self.workers.release()


if __name__ == "__main__":
    with Server(("127.0.0.1", 18743), Tutor) as service:
        service.cards = bundled_cards()
        root = Path(__file__).resolve().parent
        service.subjects = subject.load_subjects(root / ("public" if (root / "public").is_dir() else "docs"))
        service.database = Path(os.environ["STATE_DIRECTORY"]) / "quota.sqlite"
        credentials = os.environ.get("CREDENTIALS_DIRECTORY")
        key_file = Path(credentials) / "deepseek" if credentials else None
        service.key = key_file.read_text(encoding="utf-8").strip() if key_file and key_file.is_file() else ""
        service.serve_forever()
