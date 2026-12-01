#!/usr/bin/env python3
"""Recolhe resultados públicos do Google News RSS relacionados com Mouçós."""
import hashlib
import html
import json
import re
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "news.json"
CFG = json.loads((ROOT / "sources.json").read_text(encoding="utf-8"))
HEADERS = {"User-Agent": "RadarMoucos/1.1 (+public RSS feed reader)"}

LOCALITY_ALIASES = {
    "Mouçós": ("mouçós", "moucos"),
    "Abobeleira": ("abobeleira",),
    "Sanguinhedo": ("sanguinhedo",),
    "Lamares": ("lamares",),
    "Senhora da Pena": ("senhora da pena",),
    "Lage (associações)": (
        "grupo de bombos águias da lage",
        "águias da lage",
        "grupo de danças e cantares da lage",
    ),
    "Bouça (associação)": (
        "grupo desportivo e recreativo da bouça",
        "bouça de mouçós",
        "bouça mouçós",
    ),
    "Varge (associação)": (
        "grupo desportivo e recreativo de varge",
        "varge mouçós",
        "varge vila real",
    ),
    "Abobeleira (associação)": (
        "grupo de bombos os bartolomeus",
        "bartolomeus abobeleira",
    ),
}
EVENT_WORDS = (
    "festa", "romaria", "festival", "concerto", "caminhada",
    "torneio", "evento", "arraial", "convívio", "convivio",
    "espetáculo", "espectaculo", "feira", "inscrições", "inscricoes",
)
HERITAGE_WORDS = (
    "património", "patrimonio", "história", "historia",
    "tradição", "tradicao", "igreja", "capela", "andor",
)
ASSOCIATION_WORDS = (
    "associação", "associacao", "coletividade", "colectividade",
    "banda", "bombos", "coro", "grupo desportivo", "grupo cultural",
)

def clean(value):
    value = html.unescape(value or "")
    value = re.sub(r"<[^>]+>", " ", value)
    return re.sub(r"\s+", " ", value).strip()

def locality_matches(text):
    low = text.casefold()
    return [
        locality for locality, aliases in LOCALITY_ALIASES.items()
        if any(alias in low for alias in aliases)
    ]

def classify(text):
    low = text.casefold()
    if any(word in low for word in EVENT_WORDS):
        return "Evento"
    if any(word in low for word in HERITAGE_WORDS):
        return "Património"
    if any(word in low for word in ASSOCIATION_WORDS):
        return "Associação"
    return "Notícia"

def parse_date(value):
    try:
        dt = parsedate_to_datetime(value)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).isoformat()
    except Exception:
        return ""

def fetch(query):
    params = urllib.parse.urlencode({
        "q": query, "hl": "pt-PT", "gl": "PT", "ceid": "PT:pt-PT"
    })
    request = urllib.request.Request(
        "https://news.google.com/rss/search?" + params, headers=HEADERS
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        payload = response.read()
    root = ET.fromstring(payload)
    results = []
    for node in root.findall(".//item"):
        title = clean(node.findtext("title"))
        link = clean(node.findtext("link"))
        summary = clean(node.findtext("description"))
        if not title or not link:
            continue
        source_node = node.find("source")
        source_name = clean(
            source_node.text if source_node is not None else "Google News"
        )
        published = parse_date(node.findtext("pubDate"))
        searchable = title + " " + summary
        matches = locality_matches(searchable)
        if not matches:
            continue
        item_id = hashlib.sha256(
            (title + "|" + link).encode("utf-8")
        ).hexdigest()[:16]
        results.append({
            "id": item_id,
            "title": title,
            "summary": summary[:600],
            "url": link,
            "date": published,
            "source": source_name,
            "category": classify(searchable),
            "location": ", ".join(matches),
            "relevance": "Correspondência textual local",
            "query": query,
        })
    return results

def main():
    old_document = {}
    if OUT.exists():
        try:
            old_document = json.loads(OUT.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            old_document = {}

    # Manter separadamente registos antigos que não provem uma ligação local.
    # Assim não se apagam dados históricos: ficam fora do feed principal.
    by_id = {}
    excluded_by_id = {
        item.get("id"): item
        for item in old_document.get("excluded_items", [])
        if item.get("id")
    }

    for item in old_document.get("items", []):
        item_id = item.get("id")
        if not item_id:
            continue
        searchable = item.get("title", "") + " " + item.get("summary", "")
        matches = locality_matches(searchable)
        if matches:
            item["location"] = ", ".join(matches)
            item["category"] = item.get("category") or classify(searchable)
            item["relevance"] = "Correspondência textual local"
            by_id[item_id] = item
        else:
            item["review_reason"] = (
                "Registo antigo sem referência local explícita no título/resumo"
            )
            excluded_by_id[item_id] = item

    failures = []
    queries = CFG.get("queries", [])
    for query in queries:
        try:
            for item in fetch(query):
                by_id[item["id"]] = item
                excluded_by_id.pop(item["id"], None)
            print("Pesquisa concluída:", query)
        except Exception as exc:
            failures.append({"query": query, "error": str(exc)})
            print("Falha na pesquisa:", query, "-", exc)
        time.sleep(1)

    items = sorted(
        by_id.values(), key=lambda item: item.get("date") or "", reverse=True
    )[:500]
    excluded_items = list(excluded_by_id.values())[:1000]

    OUT.parent.mkdir(parents=True, exist_ok=True)
    document = {
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "items": items,
        "excluded_items": excluded_items,
        "stats": {
            "total": len(items),
            "archived_for_review": len(excluded_items),
            "queries": len(queries),
            "failed_queries": len(failures),
        },
        "failures": failures,
    }
    OUT.write_text(
        json.dumps(document, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print("Publicações locais guardadas:", len(items))
    print("Registos antigos arquivados para revisão:", len(excluded_items))
    print("Pesquisas com falha:", len(failures))

if __name__ == "__main__":
    main()
