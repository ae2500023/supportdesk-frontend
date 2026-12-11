let currentUser = null;

const statsMsg = document.getElementById("statsMsg");

// Ask the server for the ticket counts and show them in the cards
async function loadStats() {
  try {
    const res = await fetch(`${API}/dashboard/stats`, { credentials: "include" });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      statsMsg.innerText = data.message || "Could not load the numbers";
      return;
    }

    statsMsg.innerText = "";
    // textContent, because these are only numbers from the server
    document.getElementById("statOpen").textContent = data.data.counts["Open"];
    document.getElementById("statInProgress").textContent = data.data.counts["In Progress"];
    document.getElementById("statResolved").textContent = data.data.counts["Resolved"];
    document.getElementById("statClosed").textContent = data.data.counts["Closed"];
    document.getElementById("statTotal").textContent = data.data.total;
    document.getElementById("statUnassigned").textContent = data.data.unassigned;
  } catch (err) {
    console.error(err);
    statsMsg.innerText = "Could not connect to server. Is the backend running?";
  }
}

async function startPage() {
  currentUser = await loadCurrentUser();
  if (!currentUser) return;

  // Only admins may see this page (the server checks the role too)
  if (!requireRole(currentUser, ["admin"])) return;

  renderNav(currentUser);
  startNotifications();
  loadStats();
  // Polling: ask the server for fresh numbers every 30 seconds
  setInterval(loadStats, 30000);
}

startPage();
