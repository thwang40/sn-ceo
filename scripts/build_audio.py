#!/usr/bin/env python3
"""把 audio/sentences.json 裡的句子編成 MP3。

文字有改時：
  1. 啟動網站後執行 node scripts/collect_sentences.mjs
  2. python3 scripts/build_audio.py

語音是 zh-TW-HsiaoChenNeural。zh-TW-YunJheNeural 在目前的 edge-tts
連線會回傳沒有音檔，所以用曉臻。播放速度由網頁的 playbackRate 控制。
"""
from __future__ import annotations

import asyncio
import hashlib
import json
import os
import re
import sys

import edge_tts

VOICE = "zh-TW-HsiaoChenNeural"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SENTENCES = os.path.join(ROOT, "audio", "sentences.json")
CLIP_DIR = os.path.join(ROOT, "audio", "clips")
MANIFEST = os.path.join(ROOT, "audio", "manifest.json")
DIGITS = "零一二三四五六七八九"

REPLACEMENTS = [
    ("Yen Teik Lee", ""),
    ("（JPMorgan Chase）", ""),
    ("（Delta Air Lines）", ""),
    ("JPMorgan Chase & Co.", "摩根大通"),
    ("JPMorgan Chase", "摩根大通"),
    ("Delta Air Lines, Inc.", "達美航空"),
    ("Delta Air Lines", "達美航空"),
    ("Costco Wholesale Corporation", "好市多"),
    ("NVIDIA Corporation", "輝達"),
    ("Walmart Inc.", "沃爾瑪"),
    ("Apple Inc.", "蘋果"),
    ("Costco（好市多）", "好市多"),
    ("Walmart（沃爾瑪）", "沃爾瑪"),
    ("Apple（蘋果）", "蘋果"),
    ("NVIDIA（輝達）", "輝達"),
    ("Costco", "好市多"),
    ("Walmart", "沃爾瑪"),
    ("Apple", "蘋果"),
    ("NVIDIA", "輝達"),
    ("iPhone", "手機"),
    ("Safari", "瀏覽器"),
    ("Wholesale", ""),
    ("Corporation", ""),
    ("Inc.", ""),
    ("& Co.", ""),
    ("localStorage", "本地儲存"),
    ("snceo-diagnosis-v1", "診斷資料"),
    ("Form 10-K", "十Ｋ年報"),
    ("10-K", "十Ｋ年報"),
    ("XBRL", "財報電子標籤"),
    ("EMBA", "高階管理課程"),
    ("IFRS 16", "國際財務報導準則第十六號"),
    ("IFRS", "國際財務報導準則"),
    ("CIK", "公司編號"),
    ("SEC", "美國證管會"),
    ("CEO", "執行長"),
    ("v1.1.0", "一點一點零版"),
    ("v1.0.0", "一點零點零版"),
]


def clip_id(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:20]


def format_group(group: int) -> str:
    units = ["", "十", "百", "千"]
    chunk = ""
    need_zero = False
    for pos in range(4):
        digit = (group // (10 ** pos)) % 10
        if digit == 0:
            if chunk:
                need_zero = True
            continue
        if need_zero:
            chunk = "零" + chunk
            need_zero = False
        chunk = DIGITS[digit] + units[pos] + chunk
    return chunk


def zh_int(number: int) -> str:
    if number == 0:
        return "零"
    if number < 0:
        return "負" + zh_int(-number)
    groups = []
    value = number
    while value:
        groups.append(value % 10000)
        value //= 10000
    big = ["", "萬", "億", "兆"]
    spoken = ""
    for index in range(len(groups) - 1, -1, -1):
        group = groups[index]
        if group == 0:
            continue
        if spoken and group < 1000:
            spoken += "零"
        spoken += format_group(group) + big[index]
    if spoken.startswith("一十"):
        spoken = spoken[1:]
    return spoken


def zh_decimal(token: str) -> str:
    if "." not in token:
        return zh_int(int(token))
    whole, frac = token.split(".", 1)
    frac = frac.rstrip("0")
    spoken = zh_int(int(whole or "0"))
    if not frac:
        return spoken
    return spoken + "點" + "".join(DIGITS[int(ch)] for ch in frac)


def year_digits(token: str) -> str:
    return "".join(DIGITS[int(ch)] for ch in token)


def speakable(text: str) -> str:
    spoken = text
    spoken = spoken.replace("·", "，").replace("—", "，").replace("–", "到").replace("～", "到")
    spoken = spoken.replace("×", "乘").replace("÷", "除以").replace("＝", "等於").replace("／", "除以")
    for src, dst in REPLACEMENTS:
        spoken = spoken.replace(src, dst)
    spoken = re.sub(r"\s+", "", spoken)

    def date_full(match: re.Match) -> str:
        year, month, day = match.group(1), match.group(2), match.group(3)
        return year_digits(year) + "年" + zh_int(int(month)) + "月" + zh_int(int(day)) + "日"

    def date_slash(match: re.Match) -> str:
        year, month, day, tail = match.group(1), match.group(2), match.group(3), match.group(4)
        base = year_digits(year) + "年" + zh_int(int(month)) + "月" + zh_int(int(day)) + "日"
        if tail:
            return base + "到" + zh_int(int(tail)) + "日"
        return base

    spoken = re.sub(r"(\d{4})-(\d{1,2})-(\d{1,2})", date_full, spoken)
    spoken = re.sub(r"(\d{4})/(\d{1,2})/(\d{1,2})(?:到(\d{1,2}))?", date_slash, spoken)
    spoken = re.sub(r"民國(\d+)", lambda m: "民國" + zh_int(int(m.group(1))), spoken)
    spoken = re.sub(r"第(\d+)", lambda m: "第" + zh_int(int(m.group(1))), spoken)
    spoken = re.sub(
        r"(\d+(?:\.\d+)?)%",
        lambda m: "百分之" + zh_decimal(m.group(1)),
        spoken,
    )
    spoken = re.sub(
        r"\d{1,3}(?:,\d{3})+|\d+\.\d+|\d+",
        lambda m: zh_decimal(m.group(0).replace(",", "")),
        spoken,
    )
    spoken = spoken.replace("（）", "").replace("()", "")
    return spoken


async def synthesize(text: str, path: str) -> None:
    last = None
    for _ in range(4):
        try:
            await edge_tts.Communicate(speakable(text), VOICE).save(path)
            if os.path.getsize(path) > 500:
                return
        except Exception as exc:  # noqa: BLE001
            last = exc
        await asyncio.sleep(0.4)
    raise RuntimeError(f"無法產生語音：{text[:40]} ({last})")


async def main() -> None:
    with open(SENTENCES, encoding="utf-8") as handle:
        sentences = json.load(handle)["sentences"]
    os.makedirs(CLIP_DIR, exist_ok=True)
    wanted = {}
    for sentence in sentences:
        wanted[clip_id(sentence)] = sentence
    sem = asyncio.Semaphore(3)

    async def one(item):
        file_id, sentence = item
        path = os.path.join(CLIP_DIR, file_id + ".mp3")
        if os.path.exists(path) and os.path.getsize(path) > 500:
            return
        async with sem:
            await synthesize(sentence, path)
            print(".", end="", flush=True)

    await asyncio.gather(*(one(item) for item in wanted.items()))
    print()
    for name in os.listdir(CLIP_DIR):
        if name.endswith(".mp3") and name[:-4] not in wanted:
            os.remove(os.path.join(CLIP_DIR, name))
    files = sorted(file_id + ".mp3" for file_id in wanted)
    with open(MANIFEST, "w", encoding="utf-8") as handle:
        json.dump({"version": "1.4.2", "voice": VOICE, "files": files}, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    total = sum(os.path.getsize(os.path.join(CLIP_DIR, name)) for name in files)
    print(f"{len(files)} clips, {total / 1048576:.2f} MiB, voice {VOICE}")


if __name__ == "__main__":
    if "--preview" in sys.argv:
        sample = sys.argv[sys.argv.index("--preview") + 1]
        print(speakable(sample))
    else:
        asyncio.run(main())
