"""Index one local Markdown domain. No model, network, or host session access."""
import argparse
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
import re
import tempfile
from urllib.parse import unquote


RESERVED = {"AGENTS.md", "index.md", "log.md"}
LINK = re.compile(r"\[[^\]]*\]\(([^)\n]+)\)")


def digest(text):
    return sha256(text.encode()).hexdigest()[:16]


def redirected(path):
    # Include Windows junctions on Python versions without Path.is_junction.
    return path.is_symlink() or bool(getattr(path.lstat(), "st_file_attributes", 0) & 0x400)


def load_pages(root):
    pages = {}

    def visit(folder):
        for path in folder.iterdir():
            if redirected(path):
                raise ValueError(f"Redirected path: {path.relative_to(root)}")
            if path.name.startswith("."):
                continue
            if path.is_dir():
                visit(path)
            elif path.suffix == ".md" and path.name not in RESERVED:
                if not path.is_file():
                    raise ValueError("Expected a regular Markdown file")
                pages[path] = path.read_text(encoding="utf-8-sig")

    visit(root)
    return {path.relative_to(root).as_posix(): pages[path] for path in sorted(pages)}


def check_links(root, slug, content):
    for link in LINK.findall(content):
        if link.startswith(("https://", "http://", "#")):
            continue
        relative = Path(unquote(link.split("#")[0]))
        if not relative.anchor:
            target = ((root / slug).parent / relative).resolve()
            if target.is_relative_to(root) and target.is_file():
                continue
        yield f"{slug} missing or external link: {link}"


def write(path, content):
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, encoding="utf-8",
                                     newline="\n", delete=False) as out:
        out.write(content)
    Path(out.name).replace(path)


def maintain(root, note=None, *, validate=None, tz=None):
    """Check a domain, or sync with a nonblank note after all validators pass."""
    if note is not None and not note.strip():
        raise ValueError("A change note is required")
    root = Path(root)
    if not root.is_dir() or redirected(root):
        raise ValueError("Expected a local domain directory")
    root = root.resolve()
    if not (root / "AGENTS.md").is_file():
        raise ValueError("Missing domain AGENTS.md")
    pages = load_pages(root)
    entries, issues, hashes = [], [], []
    for slug, content in pages.items():
        hashes.append(slug + "=" + digest(content))
        lines = content.strip().splitlines()
        if not lines or not lines[0].startswith("# ") or not lines[0][2:].strip():
            issues.append(slug + " missing title")
            continue
        summary = next((line for line in lines[1:] if line.strip()), "")
        href = re.sub(r"[% #()]", lambda m: f"%{ord(m[0]):02X}", slug)
        entries.append(f"- [{lines[0][2:]}]({href})　{summary[:110]}")
        issues.extend(check_links(root, slug, content))
    if validate is not None:
        issues.extend(validate(pages))

    revision = digest("\n".join(hashes))
    header = f"# {root.name} · 知识目录\n\n[维护记录](log.md)\n\n"
    index = header + "\n".join(entries) + "\n"
    index_file = root / "index.md"
    log = root / "log.md"
    old = index_file.read_text(encoding="utf-8") if index_file.exists() else ""
    history = log.read_text(encoding="utf-8") if log.exists() else "# 维护记录\n"
    if old and not old.startswith(header):
        issues.append("Unrecognized index.md")
    if not history.startswith("# 维护记录\n"):
        issues.append("Unrecognized log.md")
    marker = f"<!-- {revision} -->"
    stale = not history.rstrip().endswith(marker)
    if note is not None and not issues:
        if stale:
            timestamp = datetime.now(tz).astimezone(tz).isoformat(timespec="seconds")
            write(log, history.rstrip() + f"\n\n- {timestamp}　{' '.join(note.split())} {marker}\n")
        if old != index:
            write(index_file, index)
    elif stale or old != index:
        issues.append("index or log out of date")
    return {"revision": revision, "pages": len(pages), "issues": issues}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("action", choices=("init", "sync", "check"))
    cli.add_argument("domain", type=Path)
    cli.add_argument("--note")
    args = cli.parse_args()
    if (args.action == "sync") != (args.note is not None):
        cli.error("Only sync takes --note and requires it")
    root = args.domain
    try:
        skill = Path(__file__).resolve().parents[1]
        if args.action != "check" and root.resolve().is_relative_to(skill):
            cli.error("Keep private domains outside the skill directory")
        if args.action == "init":
            template = skill / "templates" / "domain.md"
            rules = template.read_text(encoding="utf-8")
            root.mkdir(mode=0o700)
            with (root / "AGENTS.md").open("x", encoding="utf-8") as out:
                out.write(rules)
            args.note = "建立领域目录"
        report = maintain(root, args.note)
    except (OSError, ValueError) as exc:
        cli.error(str(exc))
    print(json.dumps(report, ensure_ascii=False))
    return int(bool(report["issues"]))


if __name__ == "__main__":
    raise SystemExit(main())
