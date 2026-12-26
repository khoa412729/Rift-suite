"""Bỏ khỏi phông chữ những ký tự app không bao giờ dùng, để file dựng ra nhẹ hơn.

    pip install fonttools brotli
    python3 app/tools/trim-fonts.py

Giữ đủ chữ cái có dấu của tiếng Việt, chữ cái Latin có dấu hay gặp trong tên tướng, số và dấu câu.
Ký tự khác (ví dụ trong patch notes được dán vào) hiện bằng phông của máy. Chạy lại lần nữa không đổi gì.
"""
import os
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ASSETS = Path(__file__).resolve().parent.parent / "assets"
KEEP = {*range(0x20, 0x7F), 0xA0, 0xB7, 0xD7, *range(0xC0, 0x1B1), *range(0x300, 0x32A), *range(0x1EA0, 0x1EFA),
        0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x20AB, 0x2191, 0x2193, 0x2212}


def trim(path):
    font, options = TTFont(path), subset.Options()
    options.flavor, options.name_IDs, options.notdef_outline = "woff2", ["*"], True
    options.layout_features = ["kern", "mark", "mkmk", "ccmp", "locl", "liga"]
    # Chỉ dẫn bám điểm ảnh chỉ có tác dụng trên màn hình máy tính độ phân giải thấp, điện thoại không dùng.
    options.hinting = False
    tool = subset.Subsetter(options)
    tool.populate(unicodes=KEEP & set(font.getBestCmap()))
    tool.subset(font)
    before = os.path.getsize(path)
    subset.save_font(font, path, options)
    print(f"{path.name}: {before} -> {os.path.getsize(path)}")


if __name__ == "__main__":
    for file in sorted(ASSETS.glob("*.woff2")):
        trim(file)
