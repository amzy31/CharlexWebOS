document.addEventListener("DOMContentLoaded", () => {
  const box = document.getElementById("shellContent"); if (!box) return;
  const print = value => { const line = document.createElement("div"); line.textContent = value; box.insertBefore(line, box.lastElementChild); box.lastElementChild?.scrollIntoView({block:"nearest"}); };
  async function run(raw) {
    const [cmd, ...args] = raw.trim().split(/\s+/); if (!cmd) return;
    const fs = window.Charlex.FS; let out = "";
    try {
      switch (cmd.toLowerCase()) {
        case "help": out = "help  ls  pwd  cd  cat  touch  mkdir  rm  echo  date  whoami  uname  clear  webdisk"; break;
        case "ls": out = (await fs.ls()).join("  ") || "(empty)"; break;
        case "pwd": out = fs.currentDir; break;
        case "cd": await fs.cd(args[0] || "/"); out = ""; break;
        case "cat": out = await fs.readFile(args[0]); break;
        case "touch": await fs.touch(args[0]); out = ""; break;
        case "mkdir": await fs.mkdir(args[0]); out = ""; break;
        case "rm": await fs.rm(args[0]); out = ""; break;
        case "echo": out = args.join(" "); break;
        case "date": out = new Date().toString(); break;
        case "whoami": out = "guest"; break;
        case "uname": out = "CharleX WebOS · Flask backend"; break;
        case "webdisk": Charlex.DOM.showWindow("webdiskWindow"); out = "Opening WebDisk…"; break;
        case "clear": box.querySelectorAll(":scope > div:not(.shell-prompt)").forEach(el => el.remove()); return;
        default: out = `${cmd}: command not found`;
      }
    } catch (error) { out = `${cmd}: ${error.message}`; }
    if (out) print(out);
    if (window.Charlex.WebDisk?.refresh) window.Charlex.WebDisk.refresh();
  }
  function bind() {
    const input = document.getElementById("shellInput");
    input?.addEventListener("keydown", async event => {
      if (event.key === "Enter") { const value = input.value; input.value = ""; print("$ " + value); await run(value); }
    });
    input?.focus();
  }
  bind();
  window.openShellWindow = () => { Charlex.DOM.showWindow("shellWindow"); document.getElementById("shellInput")?.focus(); };
});