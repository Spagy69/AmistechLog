const tabs = [...document.querySelectorAll("[role='tab']")];
const list = document.querySelector("#updates");
const status = document.querySelector("#status");
const title = document.querySelector("#game-title");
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

function renderUpdates(updates) {
  list.replaceChildren();
  for (const update of updates) {
    const article = document.createElement("article");
    article.className = "update";

    const meta = document.createElement("div");
    meta.className = "update-meta";
    const date = document.createElement("time");
    date.dateTime = new Date(update.publishedAt * 1000).toISOString();
    date.textContent = formatDate(update.publishedAt);
    meta.append(date);

    const heading = document.createElement("h3");
    heading.textContent = update.title;
    const body = document.createElement("p");
    body.className = "update-body";
    body.textContent = update.body || "Open the original announcement for the full update notes.";

    const link = document.createElement("a");
    link.className = "source-link";
    link.href = update.sourceUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Read on Steam ↗";

    article.append(meta, heading, body, link);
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
  for (const tab of tabs) {
    const active = tab === nextTab;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  }
  list.setAttribute("aria-labelledby", nextTab.id);
  if (moveFocus) nextTab.focus();
  loadGame(game);
}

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
