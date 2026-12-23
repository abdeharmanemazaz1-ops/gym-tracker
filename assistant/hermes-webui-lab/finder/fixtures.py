"""Seed a synthetic HEC workspace without overwriting existing files."""
import base64
from pathlib import Path
import sys

root = Path(sys.argv[1])
for folder in ("À classer", "Documents", "Livrables", "Mémoire", "Méthodes", "Archives"):
    (root / folder).mkdir(parents=True, exist_ok=True)

def add(path, content):
    try:
        if isinstance(content, str):
            content = content.encode()
        with (root / path).open("xb") as file:
            file.write(content)
    except FileExistsError:
        pass

add("Mémoire/objectif.md", "# HEC — projet de démonstration\n\nDossier fictif pour tester le partage entre Hermes et le Finder.\n")
add("Méthodes/tri.md", "# Proposition de classement\n\nDéposer les nouveaux fichiers dans « À classer », puis ranger les documents par nature.\n")
add("Documents/image-demo.png", base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZ1sAAAAASUVORK5CYII="
))
text = b"BT /F1 20 Tf 55 700 Td (HEC - document fictif) Tj ET"
objects = [
    b"<< /Type /Catalog /Pages 2 0 R >>",
    b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    b"<< /Length " + str(len(text)).encode() + b" >>\nstream\n" + text + b"\nendstream",
]
pdf = bytearray(b"%PDF-1.4\n")
offsets = [0]
for number, obj in enumerate(objects, 1):
    offsets.append(len(pdf))
    pdf.extend(f"{number} 0 obj\n".encode() + obj + b"\nendobj\n")
xref = len(pdf)
pdf.extend(f"xref\n0 {len(offsets)}\n0000000000 65535 f \n".encode())
for offset in offsets[1:]:
    pdf.extend(f"{offset:010d} 00000 n \n".encode())
pdf.extend(f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
add("Documents/dossier-fictif.pdf", bytes(pdf))
