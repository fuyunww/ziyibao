import sys
import json

def generate(words, mode):
    wset = set(words)
    base = "春天的早晨，温暖的阳光像金子一样铺在地上。"
    part1 = "小朋友们在公园里跑着、笑着。" if ("跑" in wset or "跑步" in wset) else "小朋友们在公园里散步、聊天。"
    part2 = "花朵开得很美。" if ("花" in wset) else "树叶在风中摇摆。"
    part3 = "大家说春天真香。" if ("春" in wset) else "大家说今天真开心。"
    text = base + part1 + part2 + part3
    return {"text": text, "mode": mode}

def main():
    raw = sys.stdin.read()
    try:
        data = json.loads(raw)
        words = data.get("words", [])
        mode = data.get("mode", "课外")
    except Exception:
        words = []
        mode = "课外"
    out = generate(words, mode)
    sys.stdout.write(json.dumps(out, ensure_ascii=False))

if __name__ == "__main__":
    main()
