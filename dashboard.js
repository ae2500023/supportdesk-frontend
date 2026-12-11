let currentUser = null;

// Badge class names for the colours in style.css. Fixed names only, so no ticket value goes into the class attribute
function statusClass(status) {
  if (status === "Open") return "badge-open";
  if (status === "In Progress") return "badge-progress";
  if (status === "Resolved") return "badge-resolved";
  return "badge-closed";
}

function priorityClass(priority) {
  if (priority === "Low") return "badge-low";
  if (priority === "High") return "badge-high";
  if (priority === "Urgent") return "badge-urgent";
  return "badge-medium";
}

function setHeading(user) {
  const title = document.getElementById("pageTitle");
  if (user.role === "user") {
    title.textContent = "My tickets";
  } else if (user.role === "agent") {
    title.textContent = "Assigned to me";
  } else {
    title.textContent = "All tickets";
  }
}

// Fill the category select from the API
async function loadCategories() {
  try {
    const res = await fetch(`${API}/categories`, { credentials: "include" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return;

    const select = document.getElementById("categoryFilter");
    data.data.forEach((cat) => {
      const option = document.createElement("option");
      option.value = cat.ID;
      option.textContent = cat.NAME; // textContent, so the name cannot inject HTML
      select.appendChild(option);
    });
  } catch (err) {
    console.error(err);
  }
}

function renderTickets(tickets) {
  const box = document.getElementById("ticketList");

  if (tickets.length === 0) {
    box.innerHTML = '<div class="card"><p>No tickets found.</p></div>';
    return;
  }

  const isStaff = currentUser.role === "agent" || currentUser.role === "admin";

  let html = "<table><thead><tr><th>#</th><th>Title</th><th>Category</th>";
  html += "<th>Priority</th><th>Status</th>";
  if (isStaff) {
    html += "<th>Customer</th><th>Agent</th>";
  }
  html += "<th>Last update</th></tr></thead><tbody>";

  tickets.forEach((t) => {
    html += "<tr>";
    html += `<td>${esc(t.ID)}</td>`;
    html += `<td><a href="ticket.html?id=${encodeURIComponent(t.ID)}">${esc(t.TITLE)}</a></td>`;
    html += `<td>${esc(t.CATEGORY_NAME || "None")}</td>`;
    html += `<td><span class="badge ${priorityClass(t.PRIORITY)}">${esc(t.PRIORITY)}</span></td>`;
    html += `<td><span class="badge ${statusClass(t.STATUS)}">${esc(t.STATUS)}</span></td>`;
    if (isStaff) {
      html += `<td>${esc(t.CUSTOMER_NAME)}</td>`;
      html += `<td>${esc(t.AGENT_NAME || "Unassigned")}</td>`;
    }
    html += `<td>${esc(new Date(t.UPDATED_AT).toLocaleString())}</td>`;
    html += "</tr>";
  });

  html += "</tbody></table>";
  box.innerHTML = html;
}

async function loadTickets() {
  const msg = document.getElementById("listMsg");
  msg.textContent = "";

  // URLSearchParams encodes the values, only filled fields are sent
  const params = new URLSearchParams();
  const search = document.getElementById("searchText").value.trim();
  const status = document.getElementById("statusFilter").value;
  const priority = document.getElementById("priorityFilter").value;
  const category = document.getElementById("categoryFilter").value;

  if (search) params.append("search", search);
  if (status) params.append("status", status);
  if (priority) params.append("priority", priority);
  if (category) params.append("category", category);

  try {
    const res = await fetch(`${API}/tickets?${params.toString()}`, {
      credentials: "include"
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 401) {
      window.location.href = "login.html";
      return;
    }
    if (!res.ok) {
      msg.textContent = data.message || "Could not load tickets";
      return;
    }

    renderTickets(data.data);
  } catch (err) {
    console.error(err);
    msg.textContent = "Could not reach the server";
  }
}

async function startPage() {
  const user = await loadCurrentUser();
  if (!user) return;

  currentUser = user;
  renderNav(user);
  startNotifications();
  setHeading(user);

  document.getElementById("filterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    loadTickets();
  });

  await loadCategories();
  loadTickets();
}

startPage();
