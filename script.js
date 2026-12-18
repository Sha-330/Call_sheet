const byId = id => document.getElementById(id);
const editor = byId("editor");
let data = blankSheet();

function blankSheet() {
  return { date: "", location: "", callTime: "", scenes: [], cast: [] };
}

function saveData() {
  saveSheet(data);
  render();
}

function formatDate(date) {
  if (!date) return "Not set";
  const day = new Date(date + "T00:00:00");
  return day.toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric"
  });
}

function formatTime(time) {
  if (!time) return "Not set";
  const [hours, minutes] = time.split(":");
  const period = Number(hours) >= 12 ? "PM" : "AM";
  const hour = String(Number(hours) % 12 || 12).padStart(2, "0");
  return hour + ":" + minutes + " " + period;
}

// Times from the inputs use 24-hour HH:MM, so they sort as strings.
function sortByTime(list, key) {
  list.sort((a, b) => a[key].localeCompare(b[key]));
}

function makeRow(time, title, description, edit, label) {
  const row = byId("row").content.cloneNode(true);
  row.querySelector(".time").textContent = formatTime(time);
  row.querySelector(".info").textContent = title;
  row.querySelector(".description").textContent = description;
  const button = row.querySelector("button");
  button.setAttribute("aria-label", label);
  button.title = label;
  button.onclick = edit;
  return row;
}

function showEmpty(list, message) {
  const cell = list.insertRow().insertCell();
  cell.colSpan = 4;
  cell.className = "empty";
  cell.textContent = message;
}

function render() {
  byId("sheet-date").textContent = formatDate(data.date);
  byId("sheet-location").textContent = data.location || "Not set";
  byId("sheet-calltime").textContent = formatTime(data.callTime);

  const scenes = byId("scene-list");
  scenes.replaceChildren();
  byId("scene-count").textContent = "(" + data.scenes.length + ")";
  if (!data.scenes.length) showEmpty(scenes, "No scenes yet");
  data.scenes.forEach((scene, index) => {
    scenes.append(makeRow(scene.time, scene.number, scene.description,
      () => openScene(index), "Edit scene " + scene.number));
  });

  const cast = byId("cast-list");
  cast.replaceChildren();
  byId("cast-count").textContent = "(" + data.cast.length + ")";
  if (!data.cast.length) showEmpty(cast, "No cast yet");
  data.cast.forEach((person, index) => {
    cast.append(makeRow(person.callTime, person.name, person.character,
      () => openCast(index), "Edit " + person.name));
  });

  document.querySelectorAll(".day p").forEach(field => {
    field.classList.toggle("unset", field.textContent === "Not set");
  });
  byId("status").textContent = saveStatus();
  byId("status").classList.toggle("warning", Boolean(saveError));
}

// The three forms share one dialog and one set of buttons.
function openForm(formId, title, saveLabel, onSave) {
  const form = byId(formId);
  editor.querySelectorAll("form").forEach(item => item.hidden = item !== form);
  byId("editor-title").textContent = title;
  byId("save").textContent = saveLabel;
  byId("save").setAttribute("form", formId);
  byId("remove").hidden = true;

  form.onsubmit = event => {
    event.preventDefault();
    if (onSave() === false) return;
    editor.close();
    saveData();
  };
  editor.showModal();
  form.querySelector("input").focus();
}

function openDay(newSheet) {
  const day = newSheet ? blankSheet() : data;
  byId("day-date").value = day.date;
  byId("day-location").value = day.location;
  byId("day-calltime").value = day.callTime;
  openForm("day-form", newSheet ? "New sheet" : "Edit shoot day",
    newSheet ? "Create sheet" : "Save day", () => {
      if (newSheet) {
        if (!canSwitch()) return false;
        currentKey = "";
        data = blankSheet();
      }
      data.date = byId("day-date").value;
      data.location = byId("day-location").value.trim();
      data.callTime = byId("day-calltime").value;
    });
}

function allowDelete(list, index, label) {
  const remove = byId("remove");
  remove.hidden = false;
  remove.onclick = () => {
    if (!confirm("Delete " + label + "?")) return;
    list.splice(index, 1);
    editor.close();
    saveData();
  };
}

function openScene(index = -1) {
  const scene = data.scenes[index];
  byId("scene-number").value = scene ? scene.number : "";
  byId("scene-description").value = scene ? scene.description : "";
  byId("scene-time").value = scene ? scene.time : "";

  openForm("scene-form", scene ? "Edit scene" : "Add scene", scene ? "Save changes" : "Add scene", () => {
    const entry = {
      number: byId("scene-number").value.trim(),
      description: byId("scene-description").value.trim(),
      time: byId("scene-time").value
    };
    if (scene) data.scenes[index] = entry;
    else data.scenes.push(entry);
    sortByTime(data.scenes, "time");
  });
  if (scene) allowDelete(data.scenes, index, "scene " + scene.number);
}

function openCast(index = -1) {
  const person = data.cast[index];
  byId("cast-name").value = person ? person.name : "";
  byId("cast-character").value = person ? person.character : "";
  byId("cast-time").value = person ? person.callTime : "";

  openForm("cast-form", person ? "Edit cast" : "Add cast", person ? "Save changes" : "Add cast", () => {
    const entry = {
      name: byId("cast-name").value.trim(),
      character: byId("cast-character").value.trim(),
      callTime: byId("cast-time").value
    };
    if (person) data.cast[index] = entry;
    else data.cast.push(entry);
    sortByTime(data.cast, "callTime");
  });
  if (person) allowDelete(data.cast, index, person.name);
}

byId("new-sheet").onclick = () => openDay(true);
byId("edit-day").onclick = () => openDay(false);
byId("add-scene").onclick = () => openScene();
byId("add-cast").onclick = () => openCast();
byId("close-editor").onclick = () => editor.close();
byId("cancel").onclick = () => editor.close();
byId("print-sheet").onclick = () => window.print();
// A required text field should not accept only spaces.
editor.querySelectorAll("input:not([type]), textarea").forEach(field => {
  field.oninput = () => field.setCustomValidity(field.value.trim() ? "" : "Enter a value.");
});
editor.onclose = () => {
  editor.querySelectorAll("input, textarea").forEach(field => field.setCustomValidity(""));
};

setupHistory();
render();
