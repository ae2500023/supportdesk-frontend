let currentUser = null;

const usersMsg = document.getElementById("usersMsg");

// Show a message under the filter. Green for success, red (default) for errors
function showMessage(text, ok) {
  usersMsg.style.color = ok ? "green" : "";
  usersMsg.innerText = text;
}

function renderUsers(users) {
  const box = document.getElementById("userList");

  if (users.length === 0) {
    box.innerHTML = '<div class="card"><p>No users found.</p></div>';
    return;
  }

  let html = "<table><thead><tr><th>Username</th><th>Email</th><th>Role</th>";
  html += "<th>Status</th><th>Joined</th><th>Actions</th></tr></thead><tbody>";

  users.forEach((u) => {
    // The admin cannot change their own role or status (the server blocks it too)
    const isMe = u.ID === currentUser.id;
    const disabled = isMe ? "disabled" : "";

    html += "<tr>";
    html += `<td>${esc(u.USERNAME)}</td>`;
    html += `<td>${esc(u.EMAIL)}</td>`;

    // The role select remembers the old role in data-old so we can put it back if the change is cancelled
    html += `<td><select class="role-select" data-id="${esc(u.ID)}" data-old="${esc(u.ROLE)}" ${disabled}>`;
    ["user", "agent", "admin"].forEach((role) => {
      const selected = u.ROLE === role ? "selected" : "";
      html += `<option value="${role}" ${selected}>${role}</option>`;
    });
    html += "</select></td>";

    html += `<td>${u.IS_ACTIVE ? "Active" : "Deactivated"}</td>`;
    html += `<td>${esc(new Date(u.CREATED_AT).toLocaleDateString())}</td>`;

    if (u.IS_ACTIVE) {
      html += `<td><button class="btn btn-danger status-btn" data-id="${esc(u.ID)}" data-active="false" ${disabled}>Deactivate</button></td>`;
    } else {
      html += `<td><button class="btn status-btn" data-id="${esc(u.ID)}" data-active="true" ${disabled}>Reactivate</button></td>`;
    }
    html += "</tr>";
  });

  html += "</tbody></table>";
  box.innerHTML = html;

  document.querySelectorAll(".role-select").forEach((select) => {
    select.addEventListener("change", () => changeRole(select));
  });
  document.querySelectorAll(".status-btn").forEach((button) => {
    button.addEventListener("click", () => changeStatus(button));
  });
}

async function loadUsers() {
  // URLSearchParams encodes the values, only filled fields are sent
  const params = new URLSearchParams();
  const search = document.getElementById("searchText").value.trim();
  const role = document.getElementById("roleFilter").value;

  if (search) params.append("search", search);
  if (role) params.append("role", role);

  try {
    const res = await fetch(`${API}/users?${params.toString()}`, {
      credentials: "include"
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 401) {
      window.location.href = "login.html";
      return;
    }
    if (!res.ok) {
      showMessage(data.message || "Could not load users", false);
      return;
    }

    renderUsers(data.data);
  } catch (err) {
    console.error(err);
    showMessage("Could not connect to server. Is the backend running?", false);
  }
}

async function changeRole(select) {
  const newRole = select.value;

  if (!confirm(`Change this user's role to ${newRole}?`)) {
    select.value = select.dataset.old;
    return;
  }

  try {
    const res = await fetch(`${API}/users/${encodeURIComponent(select.dataset.id)}/role`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole })
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      select.value = select.dataset.old;
      showMessage(data.message || "Could not change the role", false);
      return;
    }

    showMessage(data.message || "Role updated", true);
    loadUsers();
  } catch (err) {
    console.error(err);
    select.value = select.dataset.old;
    showMessage("Could not connect to server. Is the backend running?", false);
  }
}

async function changeStatus(button) {
  const isActive = button.dataset.active === "true";
  const question = isActive ? "Reactivate this account?" : "Deactivate this account? The user will be logged out.";

  if (!confirm(question)) return;

  try {
    const res = await fetch(`${API}/users/${encodeURIComponent(button.dataset.id)}/status`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive })
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      showMessage(data.message || "Could not change the status", false);
      return;
    }

    showMessage(data.message || "Status updated", true);
    loadUsers();
  } catch (err) {
    console.error(err);
    showMessage("Could not connect to server. Is the backend running?", false);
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
    loadUsers();
  });

  loadUsers();
}

startPage();
