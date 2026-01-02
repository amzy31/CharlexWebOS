"""CharleX WebOS — a tiny Flask app."""
from pathlib import Path
import os
import shutil

from flask import Flask, jsonify, render_template, request

app = Flask(__name__, static_folder="public", static_url_path="")

# Vercel's filesystem is temporary. Locally, files live in ./data.
DATA = Path("/tmp/charlex-webos") if os.getenv("VERCEL") else Path("data")
DATA.mkdir(parents=True, exist_ok=True)


def folder(path="/"):
    """Return a safe directory inside WebDisk."""
    target = (DATA / str(path).lstrip("/")).resolve()
    if target != DATA.resolve() and DATA.resolve() not in target.parents:
        raise ValueError("Invalid path")
    return target


def filename(name):
    name = str(name or "").strip()
    if not name or name in {".", ".."} or "/" in name or "\\" in name:
        raise ValueError("Invalid name")
    return name


@app.get("/")
def home():
    return render_template("index.html")


@app.get("/api")
@app.get("/api/health")
def health():
    return jsonify(ok=True, name="CharleX WebOS")


@app.get("/api/files")
def list_files():
    try:
        directory = folder(request.args.get("path", "/"))
        directory.mkdir(parents=True, exist_ok=True)
        items = []
        for item in sorted(directory.iterdir(), key=lambda p: (not p.is_dir(), p.name.lower())):
            if item.is_symlink():
                continue
            stat = item.stat()
            items.append({
                "name": item.name,
                "type": "dir" if item.is_dir() else "file",
                "size": stat.st_size,
                "modified": __import__("datetime").datetime.fromtimestamp(stat.st_mtime).astimezone().isoformat(),
            })
        return jsonify(path=request.args.get("path", "/"), items=items)
    except (ValueError, OSError) as error:
        return jsonify(error=str(error)), 400


@app.post("/api/files")
def save_file():
    data = request.get_json(silent=True) or {}
    try:
        directory = folder(data.get("path", "/"))
        directory.mkdir(parents=True, exist_ok=True)
        name = filename(data.get("name"))
        target = directory / name
        if target.is_symlink() or (target.exists() and not target.is_file()):
            raise ValueError("Invalid file")
        target.write_text(str(data.get("content", "")), encoding="utf-8")
        return jsonify(ok=True, name=name)
    except (ValueError, OSError) as error:
        return jsonify(error=str(error)), 400


@app.get("/api/files/<path:name>")
def read_file(name):
    try:
        target = folder(request.args.get("path", "/")) / filename(name)
        if target.is_symlink() or not target.is_file():
            raise ValueError("File not found")
        return jsonify(content=target.read_text(encoding="utf-8"))
    except (ValueError, OSError) as error:
        return jsonify(error=str(error)), 404


@app.post("/api/folders")
def create_folder():
    data = request.get_json(silent=True) or {}
    try:
        target = folder(data.get("path", "/")) / filename(data.get("name"))
        target.mkdir(parents=False, exist_ok=False)
        return jsonify(ok=True, name=target.name), 201
    except (ValueError, OSError) as error:
        return jsonify(error=str(error)), 400


@app.route("/api/items", methods=["PATCH", "DELETE"])
def edit_item():
    data = request.get_json(silent=True) or {}
    try:
        directory = folder(data.get("path", "/"))
        name = filename(data.get("name") if request.method == "DELETE" else data.get("old"))
        source = directory / name
        if source.is_symlink() or not source.exists():
            raise ValueError("Item not found")
        if request.method == "DELETE":
            shutil.rmtree(source) if source.is_dir() else source.unlink()
            return jsonify(ok=True)
        new = directory / filename(data.get("new"))
        if new.exists():
            raise ValueError("Name already exists")
        source.rename(new)
        return jsonify(ok=True, name=new.name)
    except (ValueError, OSError) as error:
        return jsonify(error=str(error)), 400


if __name__ == "__main__":
    app.run(debug=True)
