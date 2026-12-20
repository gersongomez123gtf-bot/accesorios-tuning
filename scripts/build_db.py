"""Construye la base SQLite demo y el catálogo JSON de respaldo.

Uso:
    python scripts/build_db.py

Fuente de verdad: data/seed.json
Salidas:
    data/catalogo.db    Base SQLite de solo lectura para el servidor local.
    data/catalog.json   Respaldo estático para hosting sin Python.
"""
from __future__ import annotations

import json
import os
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEED_PATH = ROOT / "data" / "seed.json"
DB_PATH = ROOT / "data" / "catalogo.db"
CATALOG_JSON_PATH = ROOT / "data" / "catalog.json"

SCHEMA = """
PRAGMA foreign_keys = ON;

CREATE TABLE meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE categories (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    accent TEXT NOT NULL,
    icon TEXT NOT NULL,
    sort INTEGER NOT NULL
);

CREATE TABLE subcategories (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL REFERENCES categories(id),
    slug TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    sort INTEGER NOT NULL,
    UNIQUE (category_id, slug)
);

CREATE TABLE products (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories(id),
    subcategory_id TEXT NOT NULL REFERENCES subcategories(id),
    hook TEXT NOT NULL,
    short TEXT NOT NULL,
    description TEXT NOT NULL,
    price_cents INTEGER NOT NULL CHECK (price_cents > 0),
    price_note TEXT NOT NULL,
    badge TEXT,
    featured INTEGER NOT NULL CHECK (featured IN (0, 1)),
    low_price INTEGER NOT NULL CHECK (low_price IN (0, 1)),
    confidence TEXT NOT NULL CHECK (confidence IN ('identificado', 'tentativo')),
    tentative_reason TEXT,
    image TEXT NOT NULL,
    image_alt TEXT NOT NULL,
    image_credit TEXT NOT NULL,
    sort INTEGER NOT NULL
);

CREATE TABLE product_variants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    swatch TEXT NOT NULL,
    swatch2 TEXT,
    note TEXT,
    sort INTEGER NOT NULL
);

CREATE TABLE product_includes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    item TEXT NOT NULL,
    sort INTEGER NOT NULL
);

CREATE TABLE product_specs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    value TEXT NOT NULL,
    sort INTEGER NOT NULL
);

CREATE TABLE product_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    note TEXT NOT NULL,
    sort INTEGER NOT NULL
);

CREATE TABLE product_gallery (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image TEXT NOT NULL,
    alt TEXT NOT NULL,
    credit TEXT NOT NULL,
    source_url TEXT,
    sort INTEGER NOT NULL
);

CREATE TABLE price_sources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    benchmark TEXT NOT NULL,
    url TEXT,
    sort INTEGER NOT NULL
);

CREATE TABLE image_credits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file TEXT NOT NULL,
    use_note TEXT NOT NULL,
    kind TEXT NOT NULL,
    source TEXT NOT NULL,
    url TEXT,
    sort INTEGER NOT NULL
);

CREATE TABLE pending_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL,
    sort INTEGER NOT NULL
);

CREATE TABLE layers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    level TEXT NOT NULL,
    title TEXT NOT NULL,
    route TEXT NOT NULL,
    description TEXT NOT NULL,
    sort INTEGER NOT NULL
);
"""


def validate_seed(seed: dict) -> None:
    """Valida integridad referencial y recursos antes de escribir."""
    errors: list[str] = []
    cat_slugs: set[str] = set()
    sub_keys: set[tuple[str, str]] = set()
    product_slugs: set[str] = set()
    product_ids: set[str] = set()

    for cat in seed.get("categories", []):
        if cat["slug"] in cat_slugs:
            errors.append(f"Categoría duplicada: {cat['slug']}")
        cat_slugs.add(cat["slug"])

    for sub in seed.get("subcategories", []):
        key = (sub["category"], sub["slug"])
        if key in sub_keys:
            errors.append(f"Subcategoría duplicada: {key}")
        sub_keys.add(key)
        if sub["category"] not in cat_slugs:
            errors.append(f"Subcategoría con categoría inexistente: {sub['id']}")

    for product in seed.get("products", []):
        slug = product["slug"]
        if slug in product_slugs:
            errors.append(f"Producto duplicado: {slug}")
        product_slugs.add(slug)
        if product["id"] in product_ids:
            errors.append(f"ID de producto duplicado: {product['id']}")
        product_ids.add(product["id"])
        if (product["category"], product["subcategory"]) not in sub_keys:
            errors.append(f"Producto con subcategoría inválida: {slug}")
        if not isinstance(product["price"], (int, float)) or product["price"] <= 0:
            errors.append(f"Precio inválido: {slug}")
        if product["confidence"] not in {"identificado", "tentativo"}:
            errors.append(f"Confianza inválida: {slug}")
        for image_key in ("image",):
            image_path = ROOT / product[image_key]
            if not image_path.is_file():
                errors.append(f"Imagen inexistente ({slug}): {product[image_key]}")
        for item in product.get("gallery", []):
            if not (ROOT / item["image"]).is_file():
                errors.append(f"Imagen de galería inexistente ({slug}): {item['image']}")
        for variant in product.get("variants", []):
            if not variant["name"] or not variant["swatch"]:
                errors.append(f"Variante incompleta en {slug}")

    for credit in seed.get("image_credits", []):
        if not (ROOT / credit["file"]).is_file():
            errors.append(f"Crédito con imagen inexistente: {credit['file']}")

    if errors:
        raise ValueError("Seed inválido:\n - " + "\n - ".join(errors))


def build_database(seed_path: Path = SEED_PATH, db_path: Path = DB_PATH) -> dict:
    seed = json.loads(seed_path.read_text(encoding="utf-8"))
    validate_seed(seed)
    db_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = db_path.with_suffix(".db.tmp")
    if tmp_path.exists():
        tmp_path.unlink()

    conn = sqlite3.connect(tmp_path)
    try:
        conn.executescript(SCHEMA)
        conn.execute("PRAGMA foreign_keys = ON")

        for key, value in seed["meta"].items():
            conn.execute(
                "INSERT INTO meta (key, value) VALUES (?, ?)",
                (key, value if isinstance(value, str) else json.dumps(value, ensure_ascii=False)),
            )

        conn.executemany(
            "INSERT INTO categories (id, slug, name, tagline, description, accent, icon, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (c["id"], c["slug"], c["name"], c["tagline"], c["description"], c["accent"], c["icon"], c["sort"])
                for c in seed["categories"]
            ],
        )
        conn.executemany(
            "INSERT INTO subcategories (id, category_id, slug, name, description, sort) VALUES (?, ?, ?, ?, ?, ?)",
            [
                (s["id"], s["category"], s["slug"], s["name"], s["description"], s["sort"])
                for s in seed["subcategories"]
            ],
        )

        for sort_index, p in enumerate(seed["products"], start=1):
            conn.execute(
                """INSERT INTO products (
                    id, slug, name, category_id, subcategory_id, hook, short, description,
                    price_cents, price_note, badge, featured, low_price, confidence,
                    tentative_reason, image, image_alt, image_credit, sort
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    p["id"], p["slug"], p["name"], p["category"], p["subcategory"], p["hook"], p["short"],
                    p["description"], round(p["price"] * 100), p["priceNote"], p.get("badge"),
                    int(bool(p["featured"])), int(bool(p["lowPrice"])), p["confidence"],
                    p.get("tentativeReason"), p["image"], p["imageAlt"], p["imageCredit"], sort_index,
                ),
            )
            conn.executemany(
                "INSERT INTO product_variants (product_id, name, swatch, swatch2, note, sort) VALUES (?, ?, ?, ?, ?, ?)",
                [
                    (p["id"], v["name"], v["swatch"], v.get("swatch2"), v.get("note"), i)
                    for i, v in enumerate(p.get("variants", []), start=1)
                ],
            )
            conn.executemany(
                "INSERT INTO product_includes (product_id, item, sort) VALUES (?, ?, ?)",
                [(p["id"], item, i) for i, item in enumerate(p.get("includes", []), start=1)],
            )
            conn.executemany(
                "INSERT INTO product_specs (product_id, label, value, sort) VALUES (?, ?, ?, ?)",
                [(p["id"], s["label"], s["value"], i) for i, s in enumerate(p.get("specs", []), start=1)],
            )
            conn.executemany(
                "INSERT INTO product_notes (product_id, kind, note, sort) VALUES (?, ?, ?, ?)",
                [(p["id"], n["kind"], n["text"], i) for i, n in enumerate(p.get("notes", []), start=1)],
            )
            conn.executemany(
                "INSERT INTO product_gallery (product_id, image, alt, credit, source_url, sort) VALUES (?, ?, ?, ?, ?, ?)",
                [(p["id"], g["image"], g["alt"], g["credit"], g.get("sourceUrl"), i) for i, g in enumerate(p.get("gallery", []), start=1)],
            )
            conn.executemany(
                "INSERT INTO price_sources (product_id, label, benchmark, url, sort) VALUES (?, ?, ?, ?, ?)",
                [(p["id"], s["label"], s["benchmark"], s.get("url"), i) for i, s in enumerate(p.get("sources", []), start=1)],
            )

        conn.executemany(
            "INSERT INTO image_credits (file, use_note, kind, source, url, sort) VALUES (?, ?, ?, ?, ?, ?)",
            [
                (c["file"], c["use"], c["kind"], c["source"], c.get("url"), i)
                for i, c in enumerate(seed.get("image_credits", []), start=1)
            ],
        )
        conn.executemany(
            "INSERT INTO pending_items (title, description, status, sort) VALUES (?, ?, ?, ?)",
            [(p["title"], p["description"], p["status"], i) for i, p in enumerate(seed.get("pending", []), start=1)],
        )
        conn.executemany(
            "INSERT INTO layers (level, title, route, description, sort) VALUES (?, ?, ?, ?, ?)",
            [(l["level"], l["title"], l["route"], l["description"], i) for i, l in enumerate(seed.get("layers", []), start=1)],
        )
        conn.commit()
    finally:
        conn.close()

    os.replace(tmp_path, db_path)
    return seed


def _connect_readonly(db_path: Path) -> sqlite3.Connection:
    uri = db_path.resolve().as_uri() + "?mode=ro"
    conn = sqlite3.connect(uri, uri=True)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def _rows(conn: sqlite3.Connection, sql: str, params: tuple = ()) -> list[dict]:
    return [dict(row) for row in conn.execute(sql, params).fetchall()]


def read_catalog(db_path: Path = DB_PATH) -> dict:
    """Lee la base en modo solo lectura y devuelve el catálogo agregado."""
    conn = _connect_readonly(db_path)
    try:
        meta_rows = _rows(conn, "SELECT key, value FROM meta")
        meta = {row["key"]: row["value"] for row in meta_rows}
        if "demo" in meta:
            meta["demo"] = str(meta["demo"]).lower() == "true"

        categories = _rows(
            conn,
            """
            SELECT c.id, c.slug, c.name, c.tagline, c.description, c.accent, c.icon, c.sort,
                   COUNT(p.id) AS product_count,
                   COALESCE(MIN(p.price_cents), 0) AS from_cents
            FROM categories c
            LEFT JOIN products p ON p.category_id = c.id
            GROUP BY c.id
            ORDER BY c.sort
            """,
        )
        for c in categories:
            c["productCount"] = c.pop("product_count")
            c["fromPrice"] = c.pop("from_cents") / 100

        subcategories = _rows(
            conn,
            """
            SELECT s.id, s.category_id, c.slug AS category_slug, s.slug, s.name, s.description, s.sort,
                   COUNT(p.id) AS product_count,
                   COALESCE(MIN(p.price_cents), 0) AS from_cents
            FROM subcategories s
            JOIN categories c ON c.id = s.category_id
            LEFT JOIN products p ON p.subcategory_id = s.id
            GROUP BY s.id
            ORDER BY c.sort, s.sort
            """,
        )
        for s in subcategories:
            s["categoryId"] = s.pop("category_id")
            s["categorySlug"] = s.pop("category_slug")
            s["productCount"] = s.pop("product_count")
            s["fromPrice"] = s.pop("from_cents") / 100

        product_rows = _rows(
            conn,
            """
            SELECT p.*, c.slug AS category_slug, c.name AS category_name, c.accent AS category_accent,
                   c.icon AS category_icon, s.slug AS subcategory_slug, s.name AS subcategory_name
            FROM products p
            JOIN categories c ON c.id = p.category_id
            JOIN subcategories s ON s.id = p.subcategory_id
            ORDER BY p.sort
            """,
        )
        products: list[dict] = []
        for row in product_rows:
            pid = row["id"]
            variants = _rows(conn, "SELECT name, swatch, swatch2, note FROM product_variants WHERE product_id = ? ORDER BY sort", (pid,))
            includes = [r["item"] for r in _rows(conn, "SELECT item FROM product_includes WHERE product_id = ? ORDER BY sort", (pid,))]
            specs = _rows(conn, "SELECT label, value FROM product_specs WHERE product_id = ? ORDER BY sort", (pid,))
            notes = _rows(conn, "SELECT kind, note AS text FROM product_notes WHERE product_id = ? ORDER BY sort", (pid,))
            gallery = _rows(
                conn,
                "SELECT image, alt, credit, source_url AS sourceUrl FROM product_gallery WHERE product_id = ? ORDER BY sort",
                (pid,),
            )
            sources = _rows(
                conn,
                "SELECT label, benchmark, url FROM price_sources WHERE product_id = ? ORDER BY sort",
                (pid,),
            )
            price_cents = row["price_cents"]
            products.append(
                {
                    "id": pid,
                    "slug": row["slug"],
                    "name": row["name"],
                    "category": row["category_id"],
                    "categorySlug": row["category_slug"],
                    "categoryName": row["category_name"],
                    "categoryAccent": row["category_accent"],
                    "categoryIcon": row["category_icon"],
                    "subcategory": row["subcategory_id"],
                    "subcategorySlug": row["subcategory_slug"],
                    "subcategoryName": row["subcategory_name"],
                    "hook": row["hook"],
                    "short": row["short"],
                    "description": row["description"],
                    "price": price_cents / 100,
                    "priceCents": price_cents,
                    "priceNote": row["price_note"],
                    "badge": row["badge"],
                    "featured": bool(row["featured"]),
                    "lowPrice": bool(row["low_price"]),
                    "confidence": row["confidence"],
                    "tentativeReason": row["tentative_reason"],
                    "image": row["image"],
                    "imageAlt": row["image_alt"],
                    "imageCredit": row["image_credit"],
                    "variants": variants,
                    "gallery": gallery,
                    "includes": includes,
                    "specs": specs,
                    "notes": notes,
                    "sources": sources,
                }
            )

        image_credits = _rows(
            conn,
            "SELECT file, use_note AS use, kind, source, url FROM image_credits ORDER BY sort",
        )
        pending = _rows(conn, "SELECT title, description, status FROM pending_items ORDER BY sort")
        layers = _rows(conn, "SELECT level, title, route, description FROM layers ORDER BY sort")
    finally:
        conn.close()

    catalog = {
        "meta": meta,
        "categories": categories,
        "subcategories": subcategories,
        "products": products,
        "imageCredits": image_credits,
        "pending": pending,
        "layers": layers,
    }
    return catalog


def write_catalog_json(catalog: dict, target: Path = CATALOG_JSON_PATH) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp, target)


def main() -> int:
    try:
        build_database()
        catalog = read_catalog()
        write_catalog_json(catalog)
    except Exception as exc:  # noqa: BLE001
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    print(
        "OK: data/catalogo.db y data/catalog.json actualizados "
        f"({len(catalog['products'])} productos, {len(catalog['categories'])} categorías, "
        f"{len(catalog['subcategories'])} subcategorías)."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
