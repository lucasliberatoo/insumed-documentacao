"""Conversão integral do PDF da documentação INSUMED para conteúdo digital.

Preserva: texto integral, títulos e numeração, imagens, tabelas (HTML + recorte
fidelíssimo do PDF), códigos, legendas, fontes e páginas-fac-símile para auditoria.
"""
import fitz
import io
import json
import os
import re
import unicodedata
from collections import Counter
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOWNLOADS = os.path.join(os.path.expanduser("~"), "Downloads")
PDF = os.environ.get("INSUMED_PDF")
if not PDF:
    candidates = [
        os.path.join(DOWNLOADS, name)
        for name in os.listdir(DOWNLOADS)
        if name.lower().endswith(".pdf")
        and name.lower().startswith("cópia de")
        and "insumed" in name.lower()
        and "documentação tcc" in name.lower()
        and "(1)" in name
    ]
    if len(candidates) != 1:
        raise SystemExit(
            "Defina INSUMED_PDF com o caminho do PDF original da documentação."
        )
    PDF = candidates[0]
PUBLIC = os.path.join(ROOT, "public")
IMG_DIR = os.path.join(PUBLIC, "imagens")
PAGES_DIR = os.path.join(IMG_DIR, "paginas")
TABELAS_DIR = os.path.join(IMG_DIR, "tabelas")
FIGURAS_DIR = os.path.join(IMG_DIR, "figuras")
OUT = os.path.join(ROOT, "src", "content")
for d in (PAGES_DIR, TABELAS_DIR, FIGURAS_DIR, OUT):
    os.makedirs(d, exist_ok=True)

ZERO = "\u200b\ufeff\u200c\u200d"
HEADER = "CURSO TÉCNICO DE INFORMÁTICA PARA INTERNET"


def clean(s):
    """Remove apenas artefatos de formatação; não altera palavras nem números."""
    for z in ZERO:
        s = s.replace(z, "")
    s = s.replace("\u00a0", " ")
    s = re.sub(r"[ \t]+", " ", s)
    return s.strip()


def slug(s):
    s = clean(s).lower()
    s = "".join(c if c.isalnum() or c in "- " else "" for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))
    return re.sub(r"[\s]+", "-", s.strip())[:80] or "secao"


def join_lines(lines):
    """Junta linhas de um parágrafo preservando a redação original."""
    if not lines:
        return ""
    out = lines[0]["text"]
    url_mode = bool(re.search(r"https?://|www\.", out, re.I))
    for prev, cur in zip(lines, lines[1:]):
        sep = " "
        tokens = prev["text"].split()
        last_token = tokens[-1] if tokens else ""
        # URLs quebradas no meio de uma palavra não devem virar espaço.
        looks_like_url = ("/" in last_token or "http" in last_token or
                          "www." in last_token or url_mode)
        continues_word = cur["text"][:1].islower() or cur["text"].startswith("-")
        unfinished = not re.search(r"[.!?:;,]$", last_token)
        if looks_like_url and continues_word and unfinished:
            sep = ""
        out += sep + cur["text"]
        if re.search(r"https?://|www\.", cur["text"], re.I):
            url_mode = True
        if re.search(r"[.!?][ ]*$", cur["text"]):
            url_mode = False
    return out


CAPTION_RE = re.compile(r"^(Figura|Gráfico|Grafico|Quadro|Tabela|Exemplo)\s*[\d:–\-]")
SOURCE_RE = re.compile(r"^Fonte\s*:", re.I)
LIST_RE = re.compile(r"^\s*(?:[●•▪]|-)\s*")
TREE_RE = re.compile(r"(├──|└──|│|\.env|package(-lock)?\.json|vercel\.json|knexfile\.js|README\.md|gitignore|node_modules/|backend-insumed)", re.I)
NUM_RE = re.compile(r"^\s*(?:[●•]\s*)?(\d+(?:\.\d+)*)[.\s:)]")
SPECIAL_HEADINGS = {
    "resumo", "abstract", "sumário", "sumario", "referências bibliográficas",
    "referencias bibliograficas", "palavras-chave", "keywords",
}


def heading_info(text, size, bold):
    t = clean(text).rstrip(":.")
    if not bold or size < 11.4:
        return None
    if t.lower().strip(":") in SPECIAL_HEADINGS:
        return {"number": None, "title": t, "level": 1, "kind": "special"}
    m = NUM_RE.match(text)
    if not m:
        return None
    number = m.group(1).rstrip(".")
    if "." not in number and int(number) > 15:
        return None  # códigos HTTP e outros números de tabela não são capítulos
    rest = clean(text[m.end():]).strip(" .:")
    if not rest or re.match(r"^\d+\s*$", rest):
        return None
    level = number.count(".") + 1
    return {"number": number, "title": rest, "level": level, "kind": "numbered"}


def extracted_image(doc, xref, index):
    """Extrai a imagem e resolve a máscara de transparência sobre fundo branco.

    Algumas figuras do PDF (Padrão de Design, tipografia, gradientes e banners)
    usam SMask. Gravar apenas o canal RGB transforma as áreas transparentes em
    preto; compor sobre branco preserva o conteúdo e atende à identidade visual.
    """
    info = doc.extract_image(xref)
    ext = info.get("ext", "png")
    smask = info.get("smask")
    name = f"img-{index:04d}-x{xref}.{ext}"
    path = os.path.join(FIGURAS_DIR, name)
    if smask:
        base = Image.open(io.BytesIO(info["image"])).convert("RGBA")
        mask_info = doc.extract_image(smask)
        mask = Image.open(io.BytesIO(mask_info["image"])).convert("L")
        if mask.size != base.size:
            mask = mask.resize(base.size)
        base.putalpha(mask)
        white = Image.new("RGBA", base.size, (255, 255, 255, 255))
        composed = Image.alpha_composite(white, base).convert("RGB")
        ext = "png"
        name = f"img-{index:04d}-x{xref}.{ext}"
        path = os.path.join(FIGURAS_DIR, name)
        composed.save(path, "PNG")
    else:
        if ext == "jpg":
            ext = "jpeg"
            name = f"img-{index:04d}-x{xref}.{ext}"
            path = os.path.join(FIGURAS_DIR, name)
        with open(path, "wb") as f:
            f.write(info["image"])
    return "/imagens/figuras/" + name


def line_segments(page):
    hs, vs = [], []
    for d in page.get_drawings():
        if d["type"] != "s":
            continue
        col = d.get("color")
        if col and sum(col) > 0.55:  # ignora sublinhados coloridos/decorativos
            continue
        for it in d["items"]:
            if it[0] != "l":
                continue
            p1, p2 = it[1], it[2]
            x1, y1 = float(p1.x), float(p1.y)
            x2, y2 = float(p2.x), float(p2.y)
            if not (80 < y1 < 752 and 80 < y2 < 752 and 40 < x1 < 565 and 40 < x2 < 565):
                continue
            if abs(y1 - y2) < 1.2 and abs(x2 - x1) > 12:
                hs.append(round((y1 + y2) / 2, 1))
            elif abs(x1 - x2) < 1.2 and abs(y2 - y1) > 8:
                vs.append(round((x1 + x2) / 2, 1))
    return sorted(set(hs)), sorted(set(vs))


def cluster(vals, tol=2.2):
    if not vals:
        return []
    out = [[vals[0]]]
    for v in vals[1:]:
        if v - out[-1][-1] <= tol:
            out[-1].append(v)
        else:
            out.append([v])
    return [round(sum(g) / len(g), 1) for g in out]


def make_table(page, page_no, hs, vs, lines):
    """Reconstrói a tabela a partir das linhas vetoriais e das palavras do PDF."""
    ys, xs = cluster(hs), cluster(vs)
    if len(ys) < 3 or len(xs) < 2:
        return None
    rect = fitz.Rect(min(xs) - 1, min(ys) - 1, max(xs) + 1, max(ys) + 1)
    if rect.width < 100 or rect.height < 35:
        return None
    cells = [[[] for _ in range(len(xs) - 1)] for _ in range(len(ys) - 1)]
    for w in page.get_text("words"):
        x0, y0, x1, y1, word = w[0], w[1], w[2], w[3], clean(w[4])
        if not word:
            continue
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        if not (rect.x0 <= cx <= rect.x1 and rect.y0 <= cy <= rect.y1):
            continue
        ci = max(0, min(len(xs) - 2, next((i for i in range(len(xs) - 1) if cx <= xs[i + 1]), len(xs) - 2)))
        ri = max(0, min(len(ys) - 2, next((i for i in range(len(ys) - 1) if cy <= ys[i + 1]), len(ys) - 2)))
        cells[ri][ci].append((y0, x0, word))
    rows = []
    occupied = []
    for ri, row in enumerate(cells):
        rows.append([" ".join(w for _, _, w in sorted(cell)) for cell in row])
        if any(cell for cell in row):
            occupied.append(ri)
    # remove linhas/colunas totalmente vazias nas bordas
    while rows and all(not c for c in rows[0]):
        rows.pop(0)
    while rows and all(not c for c in rows[-1]):
        rows.pop()
    if not rows:
        return None
    ncol = max(len(r) for r in rows)
    rows = [r + [""] * (ncol - len(r)) for r in rows]
    caption = ""
    for l in lines:
        t = clean(l["text"])
        if re.match(r"^(Tabela|Quadro)\s*\d", t) and l["bbox"][1] > rect.y0 - 45 and l["bbox"][1] < rect.y1 + 25:
            caption = t
            break
    # recorte exato da tabela, em alta resolução
    pix = page.get_pixmap(matrix=fitz.Matrix(2.4, 2.4), clip=rect, alpha=False)
    img = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
    fname = f"tabela-p{page_no:03d}.webp"
    img.save(os.path.join(TABELAS_DIR, fname), "WEBP", quality=88, method=5)
    return {
        "type": "table",
        "caption": caption,
        "rows": rows,
        "image": "/imagens/tabelas/" + fname,
        "sourcePage": page_no,
        "bounds": [rect.x0, rect.y0, rect.x1, rect.y1],
        "bands": [[ys[i], ys[i + 1]] for i in occupied if i + 1 < len(ys)],
    }


def page_facsimile(page, page_no):
    pix = page.get_pixmap(matrix=fitz.Matrix(1.7, 1.7), alpha=False)
    img = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
    fname = f"pagina-{page_no:03d}.webp"
    img.save(os.path.join(PAGES_DIR, fname), "WEBP", quality=80, method=5)
    return "/imagens/paginas/" + fname


doc = fitz.open(PDF)
chapters = {}
chapter_order = []
current_chapter = "introducao"
image_index = 0
image_cache = {}
all_text_raw = []
audit = {"pages": [], "images": 0, "tables": 0, "figures": 0, "unmatchedImages": []}


def ensure_chapter(cid, title):
    if cid not in chapters:
        chapters[cid] = {"id": cid, "title": title, "sections": [], "pages": []}
        chapter_order.append(cid)
    return chapters[cid]


def ensure_section(chapter, title, number, level):
    if chapter["sections"] and chapter["sections"][-1]["title"] == title and chapter["sections"][-1]["number"] == number:
        return chapter["sections"][-1]
    sec = {"id": slug((number or "") + "-" + title), "title": title, "number": number, "level": level, "blocks": []}
    chapter["sections"].append(sec)
    return sec


ensure_chapter("introducao", "Capa, resumo e sumário")
ensure_section(chapters["introducao"], "Apresentação do documento", None, 1)

for page_no, page in enumerate(doc, 1):
    raw_text = page.get_text("text", sort=True)
    all_text_raw.append(raw_text)
    d = page.get_text("dict", sort=True)
    raw_lines = []
    for b in d["blocks"]:
        if b["type"] != 0:
            continue
        for l in b["lines"]:
            spans = l["spans"]
            text = clean("".join(s["text"] for s in spans))
            if not text:
                continue
            bold = any((s["flags"] & 16) or "Bold" in s["font"] for s in spans)
            italic = any((s["flags"] & 2) or "Italic" in s["font"] for s in spans)
            size = max(s["size"] for s in spans)
            mono = any("Mono" in s["font"] for s in spans)
            raw_lines.append({"text": text, "bbox": list(l["bbox"]), "size": size,
                              "bold": bold, "italic": italic, "mono": mono,
                              "blockNo": b["number"]})
    # O Google Docs separa "1." e "Apresentação" em linhas distintas dentro do
    # mesmo bloco e na mesma altura: reúne esses fragmentos antes de classificar.
    groups = {}
    for l in raw_lines:
        key = (l["blockNo"], round(l["bbox"][1]))
        groups.setdefault(key, []).append(l)
    lines = []
    for g in groups.values():
        g.sort(key=lambda x: x["bbox"][0])
        first = g[0]
        merged = dict(first)
        merged["text"] = clean(" ".join(x["text"] for x in g))
        merged["bbox"] = [min(x["bbox"][0] for x in g), min(x["bbox"][1] for x in g),
                          max(x["bbox"][2] for x in g), max(x["bbox"][3] for x in g)]
        merged["bold"] = any(x["bold"] for x in g)
        merged["italic"] = any(x["italic"] for x in g)
        merged["size"] = max(x["size"] for x in g)
        merged["mono"] = any(x["mono"] for x in g)
        lines.append(merged)
    lines.sort(key=lambda l: (round(l["bbox"][1], 1), l["bbox"][0]))

    body_lines = [l for l in lines if clean(l["text"]) not in ("", HEADER) and not re.match(r"^pág\.\s*\d+$", clean(l["text"]))]
    facsimile = page_facsimile(page, page_no)
    chapter = chapters[current_chapter]
    page_meta = {"number": page_no, "image": facsimile,
                 "header": HEADER if any(clean(l["text"]) == HEADER for l in lines) else "",
                 "printedPage": next((clean(l["text"]) for l in lines if re.match(r"^pág\.\s*\d+$", clean(l["text"]))), "")}
    if facsimile not in [p["image"] for p in chapter["pages"]]:
        chapter["pages"].append(page_meta)

    hs, vs = line_segments(page)
    table = None
    if len(hs) >= 3 and len(vs) >= 2:
        table = make_table(page, page_no, hs, vs, lines)
        if table:
            audit["tables"] += 1

    # imagens com posição e legenda associada
    figure_candidates = []
    for img in page.get_images(full=True):
        xref = img[0]
        w, h = img[2], img[3]
        if w * h < 400:
            continue
        for r in page.get_image_rects(xref):
            if r.width < 30 or r.height < 20:
                continue
            if xref not in image_cache:
                image_index += 1
                image_cache[xref] = extracted_image(doc, xref, image_index)
            figure_candidates.append({"image": image_cache[xref], "bbox": list(r), "xref": xref, "w": w, "h": h})

    # classificação sequencial das linhas de texto
    para = []
    list_items = []
    code_lines = []

    def flush_para():
        global para
        if para:
            txt = join_lines(para)
            if txt:
                sec["blocks"].append({"type": "paragraph", "text": txt, "sourcePage": page_no})
            para = []

    def flush_list():
        global list_items
        if list_items:
            sec["blocks"].append({"type": "list", "items": list_items, "sourcePage": page_no})
            list_items = []

    def flush_code():
        global code_lines
        if code_lines:
            sec["blocks"].append({"type": "code", "code": "\n".join(code_lines), "language": "text", "sourcePage": page_no})
            code_lines = []

    sec = chapter["sections"][-1]
    pending_labels = []
    table_emitted = False
    figure_emitted = set()

    for idx, l in enumerate(body_lines):
        text = l["text"]
        x0, y0 = l["bbox"][0], l["bbox"][1]

        if page_no == 111 and text.lower().startswith("referências bibliográficas"):
            flush_para(); flush_list(); flush_code()
            current_chapter = "referencias"
            ensure_chapter(current_chapter, "Referências Bibliográficas")
            chapter = chapters[current_chapter]
            chapter["pages"].append(page_meta)
            sec = ensure_section(chapter, "Referências Bibliográficas", None, 1)
            sec["blocks"].append({"type": "heading", "level": 1, "number": None, "text": text, "sourcePage": page_no})
            continue
        if page_no == 115 and current_chapter == "referencias":
            flush_para(); flush_list(); flush_code()
            current_chapter = "anexos"
            ensure_chapter(current_chapter, "Anexos — Questionários")
            chapter = chapters[current_chapter]
            sec = ensure_section(chapter, "Anexos — Questionários", None, 1)

        b = table.get("bounds") if table else None
        in_table = bool(b and b[0] <= (l["bbox"][0] + l["bbox"][2]) / 2 <= b[2]
                        and any(band[0] - 2 <= l["bbox"][1] <= band[1] + 2 for band in table.get("bands", [])))
        if page_no in (5, 6) and clean(text).upper() in ("SUMÁRIO", "SUMARIO"):
            flush_para(); flush_list(); flush_code()
            sec = ensure_section(chapter, "Sumário", None, 1)
            sec["blocks"].append({"type": "heading", "level": 1, "number": None, "text": text, "sourcePage": page_no})
            continue
        # Sumário e células de tabela não definem capítulos.
        hin = None if page_no in (5, 6) else heading_info(text, l["size"], l["bold"])
        if hin and in_table:
            looks_like_chapter = (hin["number"] and "." not in hin["number"]
                                  and int(hin["number"]) <= 15 and len(hin["title"]) < 70
                                  and l["bbox"][0] < 230)
            if not looks_like_chapter:
                hin = None
        if hin:
            flush_para(); flush_list(); flush_code()
            if hin["kind"] == "numbered" and hin["level"] == 1 and not hin["number"].startswith("0"):
                cid = hin["number"].rstrip(".")
                ensure_chapter(cid, hin["title"])
                current_chapter = cid
                chapter = chapters[cid]
                chapter["pages"].append(page_meta)
            sec = ensure_section(chapter, hin["title"], hin["number"], hin["level"])
            sec["blocks"].append({"type": "heading", "level": hin["level"], "number": hin["number"], "text": hin["title"], "sourcePage": page_no})
            continue

        if l["mono"] or TREE_RE.search(text):
            flush_para(); flush_list()
            if not in_table:
                code_lines.append(text.rstrip())
            continue

        if LIST_RE.match(text):
            flush_para(); flush_code()
            if not in_table:
                list_items.append(LIST_RE.sub("", text).rstrip())
            continue

        if SOURCE_RE.match(text):
            flush_para(); flush_list(); flush_code()
            if pending_labels:
                label = pending_labels.pop(0)
                if label["kind"] == "figure" and label["block"] in sec["blocks"]:
                    label["block"]["source"] = text
                elif label["kind"] == "table" and "source" not in label["block"]:
                    label["block"]["source"] = text
            else:
                sec["blocks"].append({"type": "source", "text": text, "sourcePage": page_no})
            continue

        is_caption = bool(CAPTION_RE.match(text))
        if is_caption:
            flush_para(); flush_list(); flush_code()
            checks = []
            if table and not table_emitted and re.match(r"^(Tabela|Quadro)\s*\d", text):
                table["caption"] = text
                sec["blocks"].append(table)
                table_emitted = True
                pending_labels.append({"kind": "table", "block": table})
                checks.append(("table", table))
            # associa a legenda à imagem mais próxima acima
            if figure_candidates:
                best = min(figure_candidates, key=lambda f: abs(f["bbox"][3] - y0))
                if abs(best["bbox"][3] - y0) < 60 and id(best) not in figure_emitted:
                    block = {"type": "figure", "image": best["image"], "caption": text, "source": "", "sourcePage": page_no, "width": best["w"], "height": best["h"]}
                    sec["blocks"].append(block)
                    pending_labels.append({"kind": "figure", "block": block})
                    figure_emitted.add(id(best))
                    audit["figures"] += 1
                    if re.search(r"Diagrama|MER|UML|Fluxograma", text, re.I):
                        block["kind"] = "diagram"
                    checks.append(("figure", block))
            if not checks:
                sec["blocks"].append({"type": "caption", "text": text, "sourcePage": page_no})
            continue

        # O conteúdo das células já está preservado na tabela HTML e no recorte
        # exato do PDF; evita duplicá-lo também como parágrafos.
        if in_table:
            flush_para(); flush_list(); flush_code()
            continue

        flush_list(); flush_code()
        if para and x0 > 110 and para[-1]["bbox"][0] < 110:
            flush_para()
        para.append(l)

    flush_para(); flush_list(); flush_code()

    # figuras cuja legenda não foi encontrada: ainda devem ser preservadas
    for f in figure_candidates:
        if id(f) in figure_emitted:
            continue
        if page_no in (46, 47) and f["w"] <= 20:
            continue  # marcadores 12x12 da tabela de acompanhamento (presentes no recorte)
        block = {"type": "figure", "image": f["image"], "caption": "", "source": "", "sourcePage": page_no, "width": f["w"], "height": f["h"]}
        sec["blocks"].append(block)
        audit["figures"] += 1
        audit["unmatchedImages"].append({"page": page_no, "xref": f["xref"], "size": [f["w"], f["h"]]})

    # tabela detectada sem legenda reconhecida
    if table and not table_emitted:
        sec["blocks"].append(table)
        audit["tables"] += 0  # já contabilizada

    audit["pages"].append({"page": page_no, "lines": len(body_lines), "images": len(figure_candidates), "tableRows": len(table["rows"]) if table else 0})
    audit["images"] += len(figure_candidates)

# corrige dupla contagem de tabelas
audit["tables"] = sum(1 for c in chapters.values() for s in c["sections"] for b in s["blocks"] if b["type"] == "table")

# inventário por capítulo
inventory = []
for cid in chapter_order:
    c = chapters[cid]
    counts = Counter()
    for s in c["sections"]:
        for b in s["blocks"]:
            counts[b["type"]] += 1
            if b.get("kind") == "diagram":
                counts["diagram"] += 1
    inventory.append({
        "id": c["id"], "title": c["title"], "pages": [p["number"] for p in c["pages"]],
        "sections": len(c["sections"]),
        "paragraphs": counts["paragraph"], "headings": counts["heading"],
        "lists": counts["list"], "figures": counts["figure"], "diagrams": counts["diagram"],
        "tables": counts["table"], "codeBlocks": counts["code"], "captions": counts["caption"],
        "imagesEmbedded": sum(1 for s in c["sections"] for b in s["blocks"] if b["type"] == "figure"),
    })

manifest = {
    "source": os.path.basename(PDF),
    "pageCount": len(doc),
    "chapterOrder": chapter_order,
    "chapters": chapters,
    "inventory": inventory,
    "audit": audit,
}
with open(os.path.join(OUT, "documentation.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)

with open(os.path.join(OUT, "pdf_text_raw.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(f"\n===== PDF {i+1} =====\n{t}" for i, t in enumerate(all_text_raw)))

print("capítulos:", len(chapter_order), "| blocos:", sum(len(s["blocks"]) for c in chapters.values() for s in c["sections"]))
print("figuras:", audit["figures"], "| tabelas:", audit["tables"], "| imagens:", audit["images"])
for inv in inventory:
    print(f"  {inv['id']:>12} {inv['title'][:42]:42} p={len(inv['pages']):3} sec={inv['sections']:2} par={inv['paragraphs']:3} fig={inv['figures']:3} tab={inv['tables']:2} cod={inv['codeBlocks']:2}")
