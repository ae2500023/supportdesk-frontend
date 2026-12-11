let currentUser = null;

const logsMsg = document.getElementById("logsMsg");

function showMessage(text) {
  logsMsg.innerText = text;
}

function renderLogs(logs) {
  const box = document.getElementById("logList");

  if (logs.length === 0) {
    box.innerHTML = '<div class="card"><p>No log entries found.</p></div>';
    return;
  }

  let html = "<table><thead><tr><th>Time</th><th>User</th><th>Action</th>";
  html += "<th>Details</th><th>IP address</th></tr></thead><tbody>";

  logs.forEach((log) => {
    // USERNAME is null when the user was deleted or the login failed for an unknown email
    const username = log.USERNAME ? log.USERNAME : "Unknown";

    html += "<tr>";
    html += `<td>${esc(new Date(log.CREATED_AT).toLocaleString())}</td>`;
    html += `<td>${esc(username)}</td>`;
    html += `<td>${esc(log.ACTION)}</td>`;
    html += `<td>${esc(log.DETAILS || "")}</td>`;
    html += `<td>${esc(log.IP_ADDRESS || "")}</td>`;
    html += "</tr>";
  });

  html += "</tbody></table>";
  box.innerHTML = html;
}

async function loadLogs() {
  // Only send the action when one is chosen
  const params = new URLSearchParams();
  const action = document.getElementById("actionFilter").value;
  if (action) params.append("action", action);

  try {
    const res = await fetch(`${API}/logs?${params.toString()}`, {
      credentials: "include"
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 401) {
      window.location.href = "login.html";
      return;
    }
    if (!res.ok) {
      showMessage(data.message || "Could not load the logs");
      return;
    }

    showMessage("");
    renderLogs(data.data);
  } catch (err) {
    console.error(err);
    showMessage("Could not connect to server. Is the backend running?");
  }
}

async function startPage() {
  currentUser = await loadCurrentUser();
  if (!currentUser) return;

  // Only admins may see this page (the server checks the role too)
  if (!requireRole(currentUser, ["admin"])) return;

  renderNav(currentUser);
  startNotifications();

  document.getElementById("filterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    loadLogs();
  });
  document.getElementById("refreshBtn").addEventListener("click", loadLogs);

  loadLogs();
}

startPage();
