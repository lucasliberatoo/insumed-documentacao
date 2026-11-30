"""Ajustes editoriais controlados aplicados após a conversão integral do PDF.

Nenhum texto do PDF é excluído ou reescrito. Este arquivo apenas:
- corrige a interpretação estrutural de elementos posicionados no capítulo errado;
- recompõe quebras editoriais de URL e de "Acesso em" introduzidas pelo extrator;
- separa as referências bibliográficas em entradas ABNT independentes;
- padroniza o nome de identificação da fonte exibido na interface.
"""
import bisect
import json
import os
import re
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOC = os.path.join(ROOT, "src", "content", "documentation.json")

SOURCE_LABEL = "INSUMED - Documentação TCC.pdf"
DOCUMENT_TITLE = "Documentação Digital do TCC Insumed"

FOOTNOTE_TEXT = (
    "1 Hospitalar Distribuidora 2 Reservio | Software grátis de agendamento online "
    "3 MyChart | MyChart is Epic 4 Meu SUS Digital 5 Portal Médico | CREMERJ "
    "6 Hospital Albert Israelita"
)
FOOTNOTE_ITEMS = [
    "Hospitalar Distribuidora",
    "Reservio | Software grátis de agendamento online",
    "MyChart | MyChart is Epic",
    "Meu SUS Digital",
    "Portal Médico | CREMERJ",
    "Hospital Albert Israelita",
]
FOOTNOTE_LINKS = [
    "https://www.hospitalardistribuidora.com.br/",
    "https://www.reservio.com/pt-br/software-de-agendamento-de-compromissos",
    "https://www.epic.com/mychart",
    "https://meususdigital.saude.gov.br/",
    "https://portal.cremerj.org.br/",
    "https://www.einstein.br/",
]

# Quebras introduzidas quando o PDF parte uma URL no fim da linha.
URL_REPAIRS = {
    "idoso-reclama de-falta-de-materiais": "idoso-reclama-de-falta-de-materiais",
    "em-falta-hospital barao-de-lucena": "em-falta-hospital-barao-de-lucena",
    "no-sus-ha um-ano/": "no-sus-ha-um-ano/",
    "retira-bolsa-ostomia entenda-o-que": "retira-bolsa-ostomia-entenda-o-que",
}

REFERENCE_MARKERS = [
    "AGÊNCIA NACIONAL DE SAÚDE SUPLEMENTAR",
    "BRASIL.",
    "CÂMARA DOS DEPUTADOS.",
    "CAMPO GRANDE NEWS.",
    "CONSELHO NACIONAL DE SECRETÁRIOS DE SAÚDE",
    "HNT.",
    "JC ONLINE.",
    "MENDES,",
    "NOTIBRAS.",
    "ORGANIZAÇÃO PAN-AMERICANA",
    "SILVA,",
    "STARFIELD,",
    "UOL VIVA BEM",
    "LARMAN,",
    "HEUSER,",
    "BROWN,",
    "LIEDTKA,",
    "SCHWABER,",
    "ORACLE.",
    "EXPRESS.JS.",
]
REFERENCE_PATTERN = re.compile(
    "(?<![A-ZÀ-Ý])(?=" + "|".join(re.escape(m) for m in REFERENCE_MARKERS) + ")"
)
ANNEX_PATTERN = re.compile(
    r"(ANEXO 2 - script SQL\s+insumed_script_sql_google_docs)\s+(ANEXO 1 – Entrevista)\s*$"
)

with open(DOC, encoding="utf-8") as f:
    data = json.load(f)

data["source"] = SOURCE_LABEL
data["documentTitle"] = DOCUMENT_TITLE

# ---------------------------------------------------------------------------
# Capas externa e interna: apenas marcação visual; os textos permanecem intactos.
# ---------------------------------------------------------------------------
intro_blocks = data["chapters"]["introducao"]["sections"][0]["blocks"]
cover_roles = {
    0: "capa-externa-autores",
    1: "capa-externa-detalhes",
    2: "capa-interna-autores",
    3: "capa-interna-aprovacao",
    4: "capa-interna-assinaturas",
    5: "capa-interna-assinaturas",
    6: "folha-de-rosto",
}
for index, role in cover_roles.items():
    intro_blocks[index]["role"] = role

# ---------------------------------------------------------------------------
# Figuras 98 e 99 pertencem aos anexos, não às referências bibliográficas.
# ---------------------------------------------------------------------------
refs = data["chapters"]["referencias"]["sections"][0]
anexos = data["chapters"]["anexos"]["sections"][0]
moved = []
for block in list(refs["blocks"]):
    if (block.get("caption") or "").startswith(("Figura 98", "Figura 99")):
        refs["blocks"].remove(block)
        moved.append(block)
assert len(moved) == 2, "Esperadas as figuras 98 e 99 nas referências"
anexos["blocks"] = moved + anexos["blocks"]

# ---------------------------------------------------------------------------
# Referencias: reconstrói URLs e separa cada entrada, sem inventar dados.
# ---------------------------------------------------------------------------
chunks = []
for block in refs["blocks"]:
    if block["type"] == "paragraph" and block.get("text"):
        chunks.append((block["text"], block.get("sourcePage")))
    elif block["type"] == "list" and block.get("items"):
        # O extrator remove o hífen inicial de itens de lista; em URLs ele faz
        # parte do endereço e é recomosto abaixo por URL_REPAIRS.
        chunks.append(("".join(block["items"]), block.get("sourcePage")))
assert chunks, "Nenhum texto de referência encontrado"

full = ""
spans = []
for text, page in chunks:
    start = len(full)
    if full:
        full += " "
    full += text
    spans.append((start, len(full), page))

parts = [part.strip() for part in REFERENCE_PATTERN.split(full) if part.strip()]
assert len(parts) >= 25, f"Poucas referências reconstruídas: {len(parts)}"

annex_labels = []
last = parts[-1]
m = ANNEX_PATTERN.search(last)
if m:
    annex_labels = [m.group(1), m.group(2)]
    parts[-1] = last[:m.start()].strip()

reference_blocks = []
for part in parts:
    part = part.replace("Acessoem:", "Acesso em:")
    for wrong, right in URL_REPAIRS.items():
        part = part.replace(wrong, right)
    position = full.find(part)
    if position < 0:
        # Após as recomposições o texto pode diferir some caracteres; buscar
        # pelo início da entrada preserva a página de origem.
        position = full.find(part[:60])
    starts = [span[0] for span in spans]
    page = spans[bisect.bisect_right(starts, max(0, position)) - 1][2] if spans else None
    reference_blocks.append({
        "type": "paragraph",
        "text": part,
        "kind": "reference",
        "sourcePage": page,
    })

heading = next((b for b in refs["blocks"] if b["type"] == "heading"), None)
assert heading is not None, "Título das referências não encontrado"
refs["blocks"] = [heading] + reference_blocks

for label in annex_labels:
    anexos["blocks"].insert(0, {
        "type": "heading",
        "text": label,
        "level": 2,
        "kind": "annex",
        "sourcePage": 114,
    })

# ---------------------------------------------------------------------------
# Nota de rodapé da página 18: seis sites citados no Quadro 1.
# ---------------------------------------------------------------------------
alt = data["chapters"]["10"]["sections"][0]
footnote = None
footnote_index = None
for index, block in enumerate(alt["blocks"]):
    if block.get("text") == FOOTNOTE_TEXT:
        footnote = block
        footnote_index = index
        break
assert footnote is not None, "Lista de referências da página 18 não encontrada"
footnote["type"] = "footnote"
del footnote["text"]
footnote.update({
    "items": FOOTNOTE_ITEMS,
    "links": FOOTNOTE_LINKS,
    "footnoteNumber": 1,
    "footnoteReturn": "/9#bloco-9-0-1",
})

quadro = None
for block in data["chapters"]["9"]["sections"][0]["blocks"]:
    if block.get("type") == "table" and "Quadro 1" in (block.get("caption") or ""):
        quadro = block
        break
assert quadro is not None, "Quadro 1 não encontrado"
quadro["footnoteRef"] = 1
quadro["footnoteLink"] = f"/10#bloco-10-0-{footnote_index}"

# ---------------------------------------------------------------------------
# Inventário recalculado depois das mudanças estruturais.
# ---------------------------------------------------------------------------
inventory = []
for cid in data["chapterOrder"]:
    chapter = data["chapters"][cid]
    counts = Counter()
    for section in chapter["sections"]:
        for block in section["blocks"]:
            counts[block["type"]] += 1
            if block.get("kind") == "diagram":
                counts["diagram"] += 1
    inventory.append({
        "id": cid,
        "title": chapter["title"],
        "pages": [p["number"] for p in chapter["pages"]],
        "sections": len(chapter["sections"]),
        "paragraphs": counts["paragraph"],
        "headings": counts["heading"],
        "lists": counts["list"],
        "figures": counts["figure"],
        "diagrams": counts["diagram"],
        "tables": counts["table"],
        "codeBlocks": counts["code"],
        "captions": counts["caption"],
        "footnotes": counts["footnote"],
        "imagesEmbedded": counts["figure"],
    })
data["inventory"] = inventory

with open(DOC, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

print(
    f"pós-processamento: {len(reference_blocks)} referências ABNT, "
    f"{len(annex_labels)} rótulos de anexo, figuras 98/99 movidas, "
    "nota de rodapé corrigida e fonte renomeada"
)
