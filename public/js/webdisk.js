(function () {
  "use strict";
  const C = window.Charlex = window.Charlex || {};
  const api = async (url, options = {}) => {
    const response = await fetch(url, {headers: {"Content-Type": "application/json"}, ...options});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  };
  let currentDir = "/", selected = null, history = ["/"], historyIndex = 0;
  const join = (base, name) => (base === "/" ? "" : base) + "/" + name;
  const parent = path => path === "/" ? "/" : path.split("/").slice(0, -1).join("/") || "/";
  const $ = id => document.getElementById(id);
  C.FS = {
    get currentDir() { return currentDir; },
    set currentDir(value) { currentDir = value || "/"; },
    async ls(path = currentDir) { return (await api(`/api/files?path=${encodeURIComponent(path)}`)).items.map(x => x.name); },
    async cd(path) {
      const next = path === ".." ? parent(currentDir) : path.startsWith("/") ? path : join(currentDir, path);
      await api(`/api/files?path=${encodeURIComponent(next)}`);
      currentDir = next; return true;
    },
    async mkdir(name) { await api("/api/folders", {method:"POST", body:JSON.stringify({path:currentDir,name})}); return true; },
    async touch(name, content = "") { await api("/api/files", {method:"POST",body:JSON.stringify({path:currentDir,name,content})}); return true; },
    async readFile(name) { return (await api(`/api/files/${encodeURIComponent(name)}?path=${encodeURIComponent(currentDir)}`)).content; },
    async writeFile(name, content) { await api("/api/files", {method:"POST",body:JSON.stringify({path:currentDir,name,content})}); return true; },
    async rm(name) { await api("/api/items", {method:"DELETE",body:JSON.stringify({path:currentDir,name})}); return true; },
    async rename(old, name) { await api("/api/items", {method:"PATCH",body:JSON.stringify({path:currentDir,old,new:name})}); return true; }
  };
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  async function render() {
    const list = $("webdiskList"); if (!list) return;
    $("webdiskLoading").hidden = false; $("webdiskEmpty").hidden = true;
    $("webdiskStatus").textContent = "Loading your files…";
    list.replaceChildren(); selected = null;
    try {
      const {items} = await api(`/api/files?path=${encodeURIComponent(currentDir)}`);
      for (const item of items) {
        const row = document.createElement("button");
        row.type = "button"; row.className = "webdisk-row";
        const date = new Date(item.modified).toLocaleString();
        const size = item.type === "dir" ? "—" : item.size < 1024 ? `${item.size} B` : `${(item.size/1024).toFixed(1)} KB`;
        row.innerHTML = `<span class="file-icon">${item.type === "dir" ? "📁" : "📄"}</span><span class="file-name">${escapeHTML(item.name)}</span><span>${item.type === "dir" ? "Folder" : "File"}</span><span>${size}</span><span>${escapeHTML(date)}</span>`;
        row.addEventListener("click", () => {
          list.querySelectorAll(".selected").forEach(el => el.classList.remove("selected"));
          row.classList.add("selected"); selected = item.name;
        });
        row.addEventListener("dblclick", () => item.type === "dir" ? navigate(item.name) : openFile(item.name));
        list.appendChild(row);
      }
      $("webdiskEmpty").hidden = items.length !== 0;
      $("webdiskStatus").textContent = `${items.length} ${items.length === 1 ? "item" : "items"}`;
      $("currentDir").textContent = currentDir;
      $("backBtn").disabled = historyIndex === 0;
      $("forwardBtn").disabled = historyIndex === history.length - 1;
    } catch (error) { $("webdiskStatus").textContent = error.message; }
    finally { $("webdiskLoading").hidden = true; }
  }
  async function navigate(name) {
    try {
      await C.FS.cd(name);
      history = history.slice(0, historyIndex + 1); history.push(currentDir); historyIndex++;
      await render();
    } catch (error) { alert(error.message); }
  }
  async function openFile(name) {
    try {
      $("noteFileName").value = name; $("noteContent").value = await C.FS.readFile(name);
      C.DOM.showWindow("noteWindow");
    } catch (error) { alert(error.message); }
  }
  document.addEventListener("DOMContentLoaded", () => {
    if (!$("webdiskContent")) return;
    $("backBtn").onclick = async () => { if (historyIndex > 0) { currentDir = history[--historyIndex]; await render(); } };
    $("forwardBtn").onclick = async () => { if (historyIndex < history.length - 1) { currentDir = history[++historyIndex]; await render(); } };
    $("newFileBtn").onclick = async () => { const name = prompt("File name:"); if (name) try { await C.FS.touch(name); await render(); } catch(e) { alert(e.message); } };
    $("newFolderBtn").onclick = async () => { const name = prompt("Folder name:"); if (name) try { await C.FS.mkdir(name); await render(); } catch(e) { alert(e.message); } };
    $("renameBtn").onclick = async () => { if (!selected) return alert("Select an item first."); const name = prompt("New name:", selected); if (name) try { await C.FS.rename(selected,name); await render(); } catch(e) { alert(e.message); } };
    $("deleteBtn").onclick = async () => { if (!selected) return alert("Select an item first."); if (confirm(`Delete “${selected}”?`)) try { await C.FS.rm(selected); await render(); } catch(e) { alert(e.message); } };
    document.querySelectorAll(".webdisk-location").forEach(button => button.onclick = async () => { currentDir = button.dataset.path || "/"; history = [currentDir]; historyIndex = 0; await render(); });
    C.WebDisk = {refresh:render}; render();
  });
})();