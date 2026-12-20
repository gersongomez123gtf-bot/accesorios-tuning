"""Servidor local de la demo «Accesorios Tuning».

- Sirve el sitio estático (HTML, CSS, JS, fuentes e imágenes) de forma segura.
- Expone una API JSON de solo lectura respaldada por SQLite (data/catalogo.db).
- No tiene autenticación, carrito, pagos ni escritura de datos.

Uso:
    python server.py                 # http://127.0.0.1:4173
    python server.py --port 8080 --verbose
"""
from __future__ import annotations

import argparse
import json
import mimetypes
import os
import re
import sys
import threading
import urllib.parse
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ASSETS_DIR = (ROOT / "assets").resolve()
DATA_DIR = (ROOT / "data").resolve()
DB_PATH = DATA_DIR / "catalogo.db"
CATALOG_JSON_PATH = DATA_DIR / "catalog.json"
INDEX_PATH = ROOT / "index.html"

if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.build_db import read_catalog  # noqa: E402

ALLOWED_DATA_FILES = {"/data/catalog.json": CATALOG_JSON_PATH}
SAFE_ASSET_PATH = re.compile(r"^/assets/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_.-]+\.(?:css|js|svg|jpg|jpeg|png|webp|woff2)$")
MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml; charset=utf-8",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
}

SECURITY_HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; "
        "font-src 'self'; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; "
        "form-action 'none'; frame-ancestors 'none'; media-src 'none'; worker-src 'none'; manifest-src 'self'"
    ),
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Permissions-Policy": (
        "accelerometer=(), autoplay=(), camera=(), display-capture=(), encrypted-media=(), "
        "geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), "
        "picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), usb=(), "
        "xr-spatial-tracking=()"
    ),
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
}

_catalog_lock = threading.Lock()
_catalog_cache: dict = {"mtime_ns": None, "catalog": None}


class CatalogUnavailable(RuntimeError):
    pass


def load_catalog() -> dict:
    """Carga el catálogo desde SQLite en modo solo lectura, con caché por mtime."""
    try:
        mtime_ns = DB_PATH.stat().st_mtime_ns
    except FileNotFoundError as exc:
        raise CatalogUnavailable("Base de datos ausente. Ejecuta: python scripts/build_db.py") from exc
    with _catalog_lock:
        if _catalog_cache["mtime_ns"] != mtime_ns or _catalog_cache["catalog"] is None:
            _catalog_cache["catalog"] = read_catalog(DB_PATH)
            _catalog_cache["mtime_ns"] = mtime_ns
        return _catalog_cache["catalog"]


class DemoHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "AccesoriosTuningDemo/1.0"
    sys_version = ""
    verbose = False

    # ---------- Utilidades de respuesta ----------
    def _security_headers(self) -> None:
        for key, value in SECURITY_HEADERS.items():
            self.send_header(key, value)
        if os.environ.get("BEHIND_HTTPS_PROXY") == "1":
            self.send_header("Strict-Transport-Security", "max-age=31536000; includeSubDomains")

    def send_error(self, code, message=None, explain=None) -> None:
        """Errores del parser o de métodos no implementados: JSON, sin HTML y con cabeceras de seguridad."""
        try:
            short = HTTPStatus(code).phrase
        except ValueError:
            short = "Error"
        payload = json.dumps(
            {"error": message or short, "status": int(code)}, ensure_ascii=False
        ).encode("utf-8")
        try:
            self.send_response(code, message)
            self.send_header("Connection", "close")
            if int(code) == HTTPStatus.NOT_IMPLEMENTED:
                self.send_header("Allow", "GET, HEAD, OPTIONS")
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self._security_headers()
            self.end_headers()
            if self.command != "HEAD" and code >= 200 and code not in (204, 205):
                self.wfile.write(payload)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _send_bytes(
        self,
        status: int,
        body: bytes,
        content_type: str,
        *,
        cache_control: str = "no-store",
        extra_headers: dict[str, str] | None = None,
        send_body: bool = True,
    ) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache_control)
        if extra_headers:
            for key, value in extra_headers.items():
                self.send_header(key, value)
        self._security_headers()
        self.end_headers()
        if send_body and self.command != "HEAD":
            try:
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError):
                pass

    def _send_json(self, status: int, payload: dict, *, send_body: bool = True, extra_headers: dict[str, str] | None = None) -> None:
        body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self._send_bytes(
            status,
            body,
            "application/json; charset=utf-8",
            extra_headers=extra_headers,
            send_body=send_body,
        )

    def _send_error_json(self, status: int, message: str, *, send_body: bool = True, extra_headers: dict[str, str] | None = None) -> None:
        self._send_json(status, {"error": message, "status": status}, send_body=send_body, extra_headers=extra_headers)

    def _method_not_allowed(self, allowed: str) -> None:
        self._send_error_json(
            HTTPStatus.METHOD_NOT_ALLOWED,
            "Método no permitido.",
            send_body=self.command != "HEAD",
            extra_headers={"Allow": allowed},
        )

    # ---------- Enrutado ----------
    def do_GET(self) -> None:  # noqa: N802
        self._handle(send_body=True)

    def do_HEAD(self) -> None:  # noqa: N802
        self._handle(send_body=False)

    def do_OPTIONS(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlsplit(self.path)
        allowed = "GET, HEAD, OPTIONS" if parsed.path.startswith("/api/") else "GET, HEAD"
        self.send_response(HTTPStatus.NO_CONTENT)
        self.send_header("Allow", allowed)
        self.send_header("Content-Length", "0")
        self._security_headers()
        self.end_headers()

    def do_POST(self) -> None:  # noqa: N802
        self._method_not_allowed("GET, HEAD, OPTIONS")

    def do_PUT(self) -> None:  # noqa: N802
        self._method_not_allowed("GET, HEAD, OPTIONS")

    def do_PATCH(self) -> None:  # noqa: N802
        self._method_not_allowed("GET, HEAD, OPTIONS")

    def do_DELETE(self) -> None:  # noqa: N802
        self._method_not_allowed("GET, HEAD, OPTIONS")

    def _handle(self, *, send_body: bool) -> None:
        parsed = urllib.parse.urlsplit(self.path)
        raw_path = parsed.path
        if raw_path.startswith("/api/"):
            self._handle_api(raw_path, send_body=send_body)
            return
        self._handle_static(raw_path, send_body=send_body)

    def _handle_api(self, path: str, *, send_body: bool) -> None:
        try:
            if path == "/api/health":
                catalog = load_catalog()
                self._send_json(
                    HTTPStatus.OK,
                    {
                        "status": "ok",
                        "demo": True,
                        "database": "sqlite",
                        "products": len(catalog["products"]),
                        "version": catalog["meta"].get("version", "demo"),
                    },
                    send_body=send_body,
                )
                return

            if path == "/api/catalogo":
                self._send_json(HTTPStatus.OK, load_catalog(), send_body=send_body)
                return

            if path.startswith("/api/productos/"):
                slug = urllib.parse.unquote(path.removeprefix("/api/productos/"))
                if not re.fullmatch(r"[a-z0-9-]{1,80}", slug):
                    self._send_error_json(HTTPStatus.BAD_REQUEST, "Slug inválido.", send_body=send_body)
                    return
                catalog = load_catalog()
                product = next((p for p in catalog["products"] if p["slug"] == slug), None)
                if product is None:
                    self._send_error_json(HTTPStatus.NOT_FOUND, "Producto no encontrado.", send_body=send_body)
                    return
                self._send_json(HTTPStatus.OK, {"product": product}, send_body=send_body)
                return

            if path.startswith("/api/categorias/"):
                slug = urllib.parse.unquote(path.removeprefix("/api/categorias/"))
                if not re.fullmatch(r"[a-z0-9-]{1,80}", slug):
                    self._send_error_json(HTTPStatus.BAD_REQUEST, "Slug inválido.", send_body=send_body)
                    return
                catalog = load_catalog()
                category = next((c for c in catalog["categories"] if c["slug"] == slug), None)
                if category is None:
                    self._send_error_json(HTTPStatus.NOT_FOUND, "Categoría no encontrada.", send_body=send_body)
                    return
                subcategories = [s for s in catalog["subcategories"] if s["categorySlug"] == slug]
                products = [p for p in catalog["products"] if p["categorySlug"] == slug]
                self._send_json(
                    HTTPStatus.OK,
                    {"category": category, "subcategories": subcategories, "products": products},
                    send_body=send_body,
                )
                return

            self._send_error_json(HTTPStatus.NOT_FOUND, "Recurso no encontrado.", send_body=send_body)
        except CatalogUnavailable as exc:
            self._send_error_json(HTTPStatus.SERVICE_UNAVAILABLE, str(exc), send_body=send_body)
        except Exception:  # noqa: BLE001
            sys.stderr.write("Error interno atendiendo una ruta de API.\n")
            self._send_error_json(HTTPStatus.INTERNAL_SERVER_ERROR, "Error interno del servidor demo.", send_body=send_body)

    def _handle_static(self, raw_path: str, *, send_body: bool) -> None:
        decoded = urllib.parse.unquote(raw_path)
        if "\x00" in decoded or "\\" in decoded or ".." in decoded.split("/"):
            self._send_error_json(HTTPStatus.BAD_REQUEST, "Ruta inválida.", send_body=send_body)
            return

        if decoded in ("/", "/index.html"):
            self._serve_file(INDEX_PATH, send_body=send_body)
            return

        if decoded == "/robots.txt":
            body = b"User-agent: *\nDisallow: /\n"
            self._send_bytes(HTTPStatus.OK, body, "text/plain; charset=utf-8", send_body=send_body)
            return

        if decoded in ALLOWED_DATA_FILES:
            self._serve_file(ALLOWED_DATA_FILES[decoded], send_body=send_body, cache_control="no-cache")
            return

        if SAFE_ASSET_PATH.fullmatch(decoded):
            candidate = (ROOT / decoded.lstrip("/")).resolve()
            if candidate.is_relative_to(ASSETS_DIR) and candidate.is_file():
                self._serve_file(candidate, send_body=send_body, cache_control="public, max-age=3600")
                return

        # No se revela si un archivo interno existe: todo lo demás es 404.
        self._send_error_json(HTTPStatus.NOT_FOUND, "Recurso no encontrado.", send_body=send_body)

    def _serve_file(self, path: Path, *, send_body: bool, cache_control: str = "no-store") -> None:
        if not path.is_file():
            self._send_error_json(HTTPStatus.NOT_FOUND, "Recurso no encontrado.", send_body=send_body)
            return
        content_type = MIME_TYPES.get(path.suffix.lower()) or mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        try:
            body = path.read_bytes()
        except OSError:
            self._send_error_json(HTTPStatus.INTERNAL_SERVER_ERROR, "No se pudo leer el recurso.", send_body=send_body)
            return
        self._send_bytes(HTTPStatus.OK, body, content_type, cache_control=cache_control, send_body=send_body)

    # ---------- Logging ----------
    def log_message(self, fmt: str, *args) -> None:  # noqa: A003
        if self.verbose:
            sys.stderr.write("[%s] %s\n" % (self.log_date_time_string(), fmt % args))


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Servidor local de Accesorios Tuning (demo).")
    parser.add_argument("--host", default="127.0.0.1", help="Interfaz de escucha (por defecto 127.0.0.1).")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "4173")), help="Puerto (por defecto 4173).")
    parser.add_argument("--verbose", action="store_true", help="Registrar cada petición en stderr.")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    DemoHandler.verbose = bool(args.verbose)
    if not DB_PATH.is_file():
        print("Aviso: falta data/catalogo.db. Ejecuta primero: python scripts/build_db.py", file=sys.stderr)
    try:
        server = ThreadingHTTPServer((args.host, args.port), DemoHandler)
    except OSError as exc:
        print(f"No se pudo iniciar el servidor en {args.host}:{args.port}: {exc}", file=sys.stderr)
        return 1
    server.daemon_threads = True
    print(f"Accesorios Tuning (demo) en http://{args.host}:{args.port}/ — Ctrl+C para detener.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
