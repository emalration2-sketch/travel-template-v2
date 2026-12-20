"""스토어 등록 글 글자 수 검사.

listing-*.md에서 제목이 "(N자)" 또는 "(N chars)"로 끝나는 칸을 찾아, 바로 아래 ```text 블록의
글자 수(유니코드 문자 수)를 한도와 비교한다. 애플 키워드 칸은 UTF-8 바이트 수도 함께 보여 준다.

실행: python docs/store-listing/tools/check-lengths.py
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent.parent
FIELD = re.compile(r"^###\s+(?P<name>.+?)\s*\((?P<limit>\d+)\s*(?:자|chars)\)\s*$")


def fields(path):
    lines = path.read_text(encoding="utf-8").splitlines()
    i = 0
    while i < len(lines):
        m = FIELD.match(lines[i])
        if m:
            j = i + 1
            while j < len(lines) and not lines[j].startswith("```"):
                j += 1
            k = j + 1
            while k < len(lines) and not lines[k].startswith("```"):
                k += 1
            yield m["name"], int(m["limit"]), "\n".join(lines[j + 1 : k])
            i = k
        i += 1


def main():
    bad = 0
    for path in sorted(HERE.glob("listing-*.md")):
        print(f"\n[{path.name}]")
        for name, limit, text in fields(path):
            n = len(text)
            ok = n <= limit
            bad += not ok
            extra = ""
            if "키워드" in name or "Keywords" in name:
                extra = f"  (UTF-8 {len(text.encode('utf-8'))}바이트)"
            print(f"  {'OK ' if ok else '초과'} {n:>5}/{limit:<5} {name}{extra}")
    print("\n모두 한도 안" if not bad else f"\n한도 초과 {bad}칸")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
