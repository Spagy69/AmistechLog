const tabs = [...document.querySelectorAll("[role='tab']")];
const list = document.querySelector("#updates");
const status = document.querySelector("#status");
const title = document.querySelector("#game-title");
const themeToggle = document.querySelector("#theme-toggle");
const games = {
  msc: { name: "My Summer Car", endpoint: "/api/msc" },
  mwc: { name: "My Winter Car", endpoint: "/api/mwc" },
};

function formatDate(timestamp) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(timestamp * 1000));
}

function setStatus(message, visible = true) {
  status.textContent = message;
  status.hidden = !visible;
}

function renderBody(bodyText) {
  const content = document.createDocumentFragment();
  const normalized = bodyText.replace(/\s+-(?=[A-Z])/g, "\n-");
  let bullets = null;

  for (const rawLine of normalized.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith("-")) {
      if (!bullets) {
        bullets = document.createElement("ul");
        bullets.className = "update-notes";
        content.append(bullets);
      }
      const item = document.createElement("li");
      item.textContent = line.slice(1).trim();
      bullets.append(item);
      continue;
    }

    bullets = null;
    const paragraph = document.createElement("p");
    paragraph.textContent = line;
    content.append(paragraph);
  }
  return content;
}

function renderUpdates(updates) {
  list.replaceChildren();
  for (const update of updates) {
    const article = document.createElement("article");
    article.className = "update";

    const meta = document.createElement("div");
    meta.className = "update-date";
    const date = document.createElement("time");
    date.dateTime = new Date(update.publishedAt * 1000).toISOString();
    date.textContent = formatDate(update.publishedAt);
    meta.append(date);

    const track = document.createElement("div");
    track.className = "update-track";
    track.setAttribute("aria-hidden", "true");

    const content = document.createElement("div");
    content.className = "update-content";

    const heading = document.createElement("h3");
    heading.textContent = update.title;
    const body = document.createElement("div");
    body.className = "update-body";
    if (update.body) body.append(renderBody(update.body));
    else body.textContent = "Open the original announcement for the update notes.";

    const link = document.createElement("a");
    link.className = "source-link";
    link.href = update.sourceUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Read on Steam";

    content.append(heading, body, link);
    article.append(meta, track, content);
    list.append(article);
  }
}

async function loadGame(game) {
  const config = games[game];
  title.textContent = `${config.name} changelog`;
  list.replaceChildren();
  setStatus("Loading updates…");

  try {
    const response = await fetch(config.endpoint);
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    const data = await response.json();
    renderUpdates(data.updates);
    setStatus(data.updates.length ? "" : "No updates have been synced yet.", !data.updates.length);
  } catch {
    setStatus("Updates are temporarily unavailable. Please try again later.");
  }
}

function activateTab(nextTab, moveFocus = false) {
  const game = nextTab.dataset.game;
  document.body.dataset.game = game;
  for (const tab of tabs) {
    const active = tab === nextTab;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  }
  list.setAttribute("aria-labelledby", nextTab.id);
  if (moveFocus) nextTab.focus();
  loadGame(game);
}

function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  themeToggle.setAttribute("aria-pressed", String(dark));
  themeToggle.setAttribute("aria-label", dark ? "Enable light mode" : "Enable dark mode");
  themeToggle.querySelector("span").textContent = dark ? "Light mode" : "Dark mode";
  localStorage.setItem("amistech-log-theme", dark ? "dark" : "light");
}

setTheme(localStorage.getItem("amistech-log-theme") === "dark");
themeToggle.addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme !== "dark");
});

for (const tab of tabs) {
  tab.addEventListener("click", () => activateTab(tab));
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = tabs.indexOf(tab);
    const nextIndex = event.key === "Home" ? 0
      : event.key === "End" ? tabs.length - 1
        : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    activateTab(tabs[nextIndex], true);
  });
}

loadGame("msc");
