#!/usr/bin/env python3
"""Converte os PNG aprovados da pasta do Drive "ACADEMIA ARCANA - IMAGENS DO SITE"
para WebP em public/images/<categoria>/.

Uso (Pillow com suporte a WebP):
    python3 -I scripts/assets/convert-drive-assets.py <pasta-com-os-png> <raiz-do-repo>

Regras (AA-DOC-002):
- nomes em minúsculas, sem espaços, sem o prefixo numérico da categoria;
- versão principal com largura máxima de 1600 px e versão mobile com 800 px (`-800`);
- transparência preservada; qualidade WebP 82;
- a prancha de ícones (07) também é recortada em 9 ícones individuais de 256 px;
- a imagem Open Graph é gerada em JPG 1200x630 (formato aceito pelas redes sociais);
- o mockup (11) é só referência de layout e nunca é copiado para public/.
"""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

from PIL import Image

CATEGORIES = {
    "01": "identidade",
    "02": "arquitetura",
    "03": "ornamentos",
    "04": "objetos",
    "05": "fundos",
    "06": "grimorios",
    "07": "icones",
    "09": "biblioteca",
    "10": "biblioteca",
}
SKIP_PREFIXES = {"11"}  # mockup: referência, não vai para produção
FULL_MAX = 1600
MOBILE = 800
QUALITY = 82
ICON_NAMES = [
    "academia", "biblioteca", "livro-aberto",
    "grimorio", "cronograma", "busca",
    "perfil", "configuracoes", "ajuda",
]


def slug(name: str) -> tuple[str, str]:
    stem = Path(name).stem
    prefix, rest = stem.split("-", 1)
    head, _, tail = rest.partition("-")
    # Remove a palavra da categoria ("Arquitetura-", "Ornamentos-"...) só quando
    # ela é o nome da pasta; em 09/10 ("Hero-Biblioteca", "Banners-Biblioteca")
    # a primeira palavra faz parte do nome e precisa ficar.
    if head.lower() == CATEGORIES.get(prefix, ""):
        rest = tail
    return prefix, rest.lower().replace(" ", "-")


def save_webp(image: Image.Image, target: Path, width: int) -> dict:
    if image.width > width:
        height = round(image.height * width / image.width)
        image = image.resize((width, height), Image.Resampling.LANCZOS)
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, "WEBP", quality=QUALITY, method=6)
    return {"file": str(target), "width": image.width, "height": image.height,
            "bytes": target.stat().st_size}


def main(source_dir: Path, repo: Path) -> None:
    out_root = repo / "public" / "images"
    report = []
    for png in sorted(source_dir.glob("*.png")):
        prefix, base = slug(png.name)
        sha = hashlib.sha256(png.read_bytes()).hexdigest()
        entry = {"source": png.name, "sha256": sha, "outputs": []}
        if prefix in SKIP_PREFIXES:
            entry["skipped"] = "referência de layout"
            report.append(entry)
            continue
        category = CATEGORIES[prefix]
        image = Image.open(png)
        image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
        folder = out_root / category
        entry["outputs"].append(save_webp(image, folder / f"{base}.webp", FULL_MAX))
        if image.width > MOBILE:
            entry["outputs"].append(save_webp(image, folder / f"{base}-800.webp", MOBILE))

        if prefix == "07":
            cell = image.width // 3
            for index, name in enumerate(ICON_NAMES):
                col, row = index % 3, index // 3
                crop = image.crop((col * cell, row * cell, (col + 1) * cell, (row + 1) * cell))
                box = crop.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
                if box:
                    crop = crop.crop(box)
                side = max(crop.size)
                square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
                square.paste(crop, ((side - crop.width) // 2, (side - crop.height) // 2))
                square = square.resize((256, 256), Image.Resampling.LANCZOS)
                entry["outputs"].append(save_webp(square, folder / f"icone-{name}-v01.webp", 256))

        if prefix == "01" and "open-graph" in base:
            og = image.convert("RGB").resize((1200, 630), Image.Resampling.LANCZOS)
            target = folder / f"{base}.jpg"
            og.save(target, "JPEG", quality=85, optimize=True, progressive=True)
            entry["outputs"].append({"file": str(target), "width": 1200, "height": 630,
                                     "bytes": target.stat().st_size})
        report.append(entry)

    for entry in report:
        for output in entry["outputs"]:
            output["file"] = str(Path(output["file"]).relative_to(repo))
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
