// Each saved day has its own key. Only the open sheet is remembered per tab.
const PREFIX = "callsheet.day.";
const OPEN_TAB = "callsheet.open";
let currentKey = "";
let lastRead = "";
let saveError = "";

function newKey() {
  return PREFIX + crypto.randomUUID();
}

function hasContent(sheet) {
  return Boolean(sheet.date || sheet.location || sheet.callTime || sheet.scenes.length || sheet.cast.length);
}

function saveStatus() {
  if (saveError) return saveError;
  if (!currentKey) return "Your sheets will be saved in this browser.";
  return "Saved in this browser";
}

function canSwitch() {
  return !saveError || !hasContent(data) || confirm("This sheet has unsaved changes. Leave it anyway?");
}

function rememberTab() {
  try {
    if (currentKey) sessionStorage.setItem(OPEN_TAB, currentKey);
    else sessionStorage.removeItem(OPEN_TAB);
  } catch {
    // History still works if only session storage is blocked.
  }
}

function saveSheet(sheet) {
  try {
    // If another tab changed the same sheet, preserve both copies.
    if (currentKey && localStorage.getItem(currentKey) !== lastRead) currentKey = "";
    if (hasContent(sheet)) {
      const key = currentKey || newKey();
      sheet.savedAt = Date.now();
      const value = JSON.stringify(sheet);
      localStorage.setItem(key, value);
      currentKey = key;
      lastRead = value;
    } else {
      if (currentKey) localStorage.removeItem(currentKey);
      currentKey = "";
    }
    rememberTab();
    saveError = "";
  } catch {
    saveError = "Could not save in this browser. Print this sheet before leaving.";
  }
}

// Only accept a call sheet with the expected fields and valid times.
function validSheet(s) {
  const isText = value => typeof value === "string";
  const isTime = value => isText(value) && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  return s && isText(s.date) && (!s.date || /^\d{4,}-\d\d-\d\d$/.test(s.date))
    && isText(s.location) && (s.callTime === "" || isTime(s.callTime))
    && Array.isArray(s.scenes) && s.scenes.every(row => row && isText(row.number)
      && isText(row.description) && isTime(row.time))
    && Array.isArray(s.cast) && s.cast.every(row => row && isText(row.name)
      && isText(row.character) && isTime(row.callTime));
}

function readSheet(key) {
  const value = localStorage.getItem(key);
  if (!value) return null;
  try {
    const sheet = JSON.parse(value);
    if (validSheet(sheet) && hasContent(sheet)) return { key, value, sheet };
  } catch {
    // An unreadable entry should not hide the other days.
  }
  return null;
}

function allSheets() {
  // "callsheet" is the single sheet saved by the previous version.
  return Object.keys(localStorage)
    .filter(key => key === "callsheet" || key.startsWith(PREFIX))
    .map(readSheet)
    .filter(Boolean)
    .sort((a, b) => (b.sheet.savedAt || 0) - (a.sheet.savedAt || 0));
}

function selectSheet(entry) {
  data = entry ? entry.sheet : blankSheet();
  currentKey = entry ? entry.key : "";
  lastRead = entry ? entry.value : "";
  saveError = "";
  rememberTab();
  sortByTime(data.scenes, "time");
  sortByTime(data.cast, "callTime");
  render();
}

function showHistory(message = "") {
  const dialog = byId("history-dialog");
  const list = byId("history-list");
  list.replaceChildren();
  let entries = [];
  try {
    entries = allSheets();
  } catch {
    message = "Browser storage is unavailable.";
  }
  byId("history-message").textContent = message || (entries.length ? "" : "No sheets saved yet.");
  byId("export").disabled = !entries.length;

  entries.forEach(({ key, sheet }) => {
    const row = byId("history-row").content.cloneNode(true);
    const open = row.querySelector(".open-entry");
    const remove = row.querySelector(".delete-entry");
    const title = sheet.location || sheet.scenes[0]?.description || sheet.cast[0]?.name || "Untitled shoot";
    const day = sheet.date ? formatDate(sheet.date) : "No date";
    const details = [day];
    if (sheet.callTime) details.push(formatTime(sheet.callTime));
    if (key === currentKey) {
      open.setAttribute("aria-current", "true");
      details.push("Open");
    }
    open.querySelector("strong").textContent = title;
    open.querySelector("span").textContent = details.join(" · ");
    const count = sheet.scenes.length;
    open.querySelector("small").textContent = count + (count === 1 ? " scene" : " scenes") +
      " · " + sheet.cast.length + " cast";
    open.onclick = () => {
      if (!canSwitch()) return;
      const latest = readSheet(key);
      if (!latest) return showHistory("That sheet was removed in another tab.");
      selectSheet(latest);
      dialog.close();
    };
    remove.setAttribute("aria-label", "Delete sheet for " + title + " · " + day);
    remove.onclick = () => {
      if (!confirm("Delete “" + title + "” (" + day + ") from this browser?")) return;
      localStorage.removeItem(key);
      if (key === currentKey) selectSheet(null);
      showHistory("Sheet deleted.");
    };
    list.append(row);
  });
  if (!dialog.open) dialog.showModal();
}

function exportBackup() {
  const sheets = allSheets().map(entry => entry.sheet);
  const file = new Blob([JSON.stringify({ sheets }, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "call-sheet-backup.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function importBackup(file) {
  if (!file) return;
  let sheets;
  try {
    const contents = JSON.parse(await file.text());
    sheets = contents.sheets || [contents];
    if (!Array.isArray(sheets) || !sheets.every(validSheet)) throw new Error();
  } catch {
    return showHistory("Choose a valid Call Sheet JSON backup.");
  }

  let added = 0;
  try {
    const existing = new Set(allSheets().map(entry => JSON.stringify(entry.sheet)));
    for (const sheet of sheets) {
      const value = JSON.stringify(sheet);
      if (!hasContent(sheet) || existing.has(value)) continue;
      localStorage.setItem(newKey(), value);
      existing.add(value);
      added++;
    }
    showHistory(added ? "Imported " + added + (added === 1 ? " sheet." : " sheets.") : "No new sheets to import.");
  } catch {
    showHistory("Imported " + added + ". Check available browser storage before retrying.");
  }
}

function setupHistory() {
  byId("show-history").onclick = () => showHistory();
  byId("close-history").onclick = () => byId("history-dialog").close();
  byId("export").onclick = exportBackup;
  const input = byId("backup-file");
  byId("import").onclick = () => input.click();
  input.onchange = () => {
    importBackup(input.files[0]);
    input.value = "";
  };

  try {
    const key = sessionStorage.getItem(OPEN_TAB);
    if (key && (key === "callsheet" || key.startsWith(PREFIX))) selectSheet(readSheet(key));
    else Object.keys(localStorage);
  } catch {
    saveError = "Browser storage is unavailable. Print your sheet before leaving.";
  }
}
