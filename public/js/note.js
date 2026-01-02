document.addEventListener("DOMContentLoaded", () => {
  const name = document.getElementById("noteFileName"), body = document.getElementById("noteContent");
  const save = document.getElementById("saveDownloadBtn"), download = document.getElementById("downloadNoteBtn");
  const load = document.getElementById("loadBtn"), file = document.getElementById("loadEncryptedFile");
  const status = document.getElementById("noteStatus");
  if (!name || !body) return;
  const set = message => { if (status) status.textContent = message; };
  let cryptoReady;
  const loadCrypto = () => {
    if (window.CryptoJS) return Promise.resolve();
    if (!cryptoReady) cryptoReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/js/crypto.js?v=20261130";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Could not load encryption library."));
      document.head.appendChild(script);
    });
    return cryptoReady;
  };
  const filename = () => { const value = (name.value || "Untitled").trim() || "Untitled"; return value.toLowerCase().endsWith(".txt") ? value : value + ".txt"; };
  save.onclick = async () => {
    if (!body.value.trim()) return set("Write something before saving.");
    const password = prompt("Enter encryption password:"); if (!password) return;
    try {
      set("Loading encryption…"); await loadCrypto();
      const fileName = filename(), encrypted = CryptoJS.AES.encrypt(body.value, password).toString();
      await Charlex.FS.writeFile(fileName, encrypted);
      localStorage.setItem("charlex:lastNote", fileName); set(`Encrypted and saved to WebDisk: ${fileName}`);
      window.Charlex.WebDisk?.refresh();
    } catch (error) { set(error.message || "Could not save note."); }
  };
  download.onclick = () => {
    const blob = new Blob([body.value], {type:"text/plain"}), url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename(); anchor.click();
    set(`Downloaded ${filename()}`); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  load.onclick = async () => {
    const selected = file.files?.[0]; if (!selected) return set("Choose an encrypted .txt file first.");
    const password = prompt("Enter decryption password:"); if (!password) return;
    try {
      set("Loading encryption…"); await loadCrypto();
      const encrypted = await selected.text();
      const decrypted = CryptoJS.AES.decrypt(encrypted, password).toString(CryptoJS.enc.Utf8);
      if (!decrypted) throw new Error("Decryption failed — check the password or file.");
      name.value = selected.name; body.value = decrypted; set(`Loaded ${selected.name}`);
    } catch (error) { set(error.message || "Could not decrypt this file."); }
  };
  name.value = localStorage.getItem("charlex:lastNote") || "";
});