let currentUser = null;

// The ticket id comes from the address, for example ticket.html?id=5
const params = new URLSearchParams(window.location.search);
const ticketId = params.get("id");

const ticketMsg = document.getElementById("ticketMsg");
const replyErr = document.getElementById("replyErr");
const staffMsg = document.getElementById("staffMsg");

// Last values we drew, used by the refresh to see if anything changed
let lastSeen = "";

// The ticket as the server last sent it, used to fill the staff selects
let currentTicket = null;

// Fixed class names only, so no ticket value goes into the class attribute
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

function renderTicket(t) {
  const box = document.getElementById("ticketBox");

  let html = '<div class="card">';
  html += `<h1>#${esc(t.ID)} ${esc(t.TITLE)}</h1>`;
  html += `<p><span class="badge ${statusClass(t.STATUS)}">${esc(t.STATUS)}</span> `;
  html += `<span class="badge ${priorityClass(t.PRIORITY)}">${esc(t.PRIORITY)}</span></p>`;
  html += `<p>Category: ${esc(t.CATEGORY_NAME || "None")}</p>`;
  html += `<p>Customer: ${esc(t.CUSTOMER_NAME)}</p>`;
  html += `<p>Agent: ${esc(t.AGENT_NAME || "Unassigned")}</p>`;
  html += `<p>Created: ${esc(new Date(t.CREATED_AT).toLocaleString())}</p>`;
  html += "<h3>Description</h3>";
  // pre-wrap in style.css keeps the line breaks of the description
  html += `<p class="ticket-text">${esc(t.DESCRIPTION)}</p>`;
  // Customers have the role "user". The server checks again that the ticket is theirs and is Resolved
  if (currentUser.role === "user" && t.STATUS === "Resolved") {
    html += '<button type="button" id="closeBtn" class="btn">Close ticket</button> ';
    html += '<span class="error" id="closeErr"></span>';
  }
  html += "</div>";

  box.innerHTML = html;

  const closeBtn = document.getElementById("closeBtn");
  if (closeBtn) {
    closeBtn.addEventListener("click", closeTicket);
  }
}

async function closeTicket() {
  const closeErr = document.getElementById("closeErr");
  closeErr.textContent = "";

  try {
    const res = await fetch(`${API}/tickets/${encodeURIComponent(ticketId)}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status: "Closed" })
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      loadTicket();
    } else {
      closeErr.textContent = data.message || "Could not close ticket";
    }
  } catch (err) {
    console.error(err);
    closeErr.textContent = "Could not reach the server";
  }
}

// Agents and admins see the panel. The server checks the role again on every PUT.
function showStaffPanel() {
  const isStaff = currentUser.role === "agent" || currentUser.role === "admin";
  if (!isStaff) return;

  // Only admins may assign tickets
  if (currentUser.role === "admin") {
    document.getElementById("assignRow").hidden = false;
    loadAgents();
  }

  document.getElementById("saveStatusBtn").addEventListener("click", () => {
    const status = document.getElementById("statusSelect").value;
    saveStaffChange("status", { status });
  });

  document.getElementById("savePriorityBtn").addEventListener("click", () => {
    const priority = document.getElementById("prioritySelect").value;
    saveStaffChange("priority", { priority });
  });

  document.getElementById("saveAssignBtn").addEventListener("click", () => {
    const value = document.getElementById("agentSelect").value;
    // Empty value means Unassigned, which is sent as null
    let agentId = null;
    if (value !== "") {
      agentId = Number(value);
    }
    saveStaffChange("assign", { agentId });
  });
}

// Fills the agent select with active agents only
async function loadAgents() {
  try {
    const res = await fetch(`${API}/users?role=agent`, { credentials: "include" });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      staffMsg.textContent = data.message || "Could not load agents";
      return;
    }

    const select = document.getElementById("agentSelect");
    let html = '<option value="">Unassigned</option>';
    data.data.forEach((u) => {
      if (u.IS_ACTIVE) {
        html += `<option value="${esc(u.ID)}">${esc(u.USERNAME)}</option>`;
      }
    });
    select.innerHTML = html;

    // The ticket may have loaded before the list, so set the value again
    if (currentTicket) {
      select.value = currentTicket.ASSIGNED_TO ? String(currentTicket.ASSIGNED_TO) : "";
    }
  } catch (err) {
    console.error(err);
    staffMsg.textContent = "Could not reach the server";
  }
}

// Keeps the three selects in step with the ticket after a load or a refresh
function syncStaffPanel(t) {
  currentTicket = t;
  document.getElementById("statusSelect").value = t.STATUS;
  document.getElementById("prioritySelect").value = t.PRIORITY;
  document.getElementById("agentSelect").value = t.ASSIGNED_TO ? String(t.ASSIGNED_TO) : "";

  // Show the panel only once a ticket has really loaded
  if (currentUser.role === "agent" || currentUser.role === "admin") {
    document.getElementById("staffBox").hidden = false;
  }
}

// part is "status", "priority" or "assign"
async function saveStaffChange(part, body) {
  staffMsg.textContent = "";

  try {
    const res = await fetch(`${API}/tickets/${encodeURIComponent(ticketId)}/${part}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // Reload the ticket first, then show the message from the server
      await loadTicket();
      staffMsg.textContent = data.message || "Saved";
    } else {
      staffMsg.textContent = data.message || "Could not save the change";
    }
  } catch (err) {
    console.error(err);
    staffMsg.textContent = "Could not reach the server";
  }
}

function renderReplies(replies) {
  const list = document.getElementById("replyList");

  if (replies.length === 0) {
    list.innerHTML = "<p>No replies yet.</p>";
    return;
  }

  let html = "";
  replies.forEach((r) => {
    const isStaff = r.ROLE === "agent" || r.ROLE === "admin";

    html += '<div class="reply">';
    html += `<strong>${esc(r.USERNAME)}</strong> `;
    if (isStaff) {
      html += '<span class="badge badge-open">Support</span> ';
    }
    html += `<span class="hint">${esc(new Date(r.CREATED_AT).toLocaleString())}</span>`;
    html += `<p class="ticket-text">${esc(r.MESSAGE)}</p>`;
    html += "</div>";
  });

  list.innerHTML = html;
}

async function loadTicket(isRefresh) {
  if (!isRefresh) {
    ticketMsg.textContent = "";
  }

  if (!ticketId) {
    if (!isRefresh) {
      ticketMsg.textContent = "No ticket id in the address";
    }
    return;
  }

  try {
    const res = await fetch(`${API}/tickets/${encodeURIComponent(ticketId)}`, {
      credentials: "include"
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 401) {
      window.location.href = "login.html";
      return;
    }
    // 400, 403 and 404 show the message from the server
    if (!res.ok) {
      // A failed refresh keeps what is on the screen
      if (!isRefresh) {
        ticketMsg.textContent = data.message || "Could not load ticket";
      }
      return;
    }

    const t = data.data.ticket;
    const seen = `${data.data.replies.length}|${t.STATUS}|${t.PRIORITY}|${t.ASSIGNED_TO}|${t.UPDATED_AT}`;

    // Nothing new, so do not redraw
    if (isRefresh && seen === lastSeen) return;
    lastSeen = seen;

    renderTicket(data.data.ticket);
    renderReplies(data.data.replies);
    syncStaffPanel(data.data.ticket);
    document.getElementById("conversationBox").hidden = false;

    // No new replies on a closed ticket
    const closed = data.data.ticket.STATUS === "Closed";
    document.getElementById("replyForm").hidden = closed;
    document.getElementById("closedNote").hidden = !closed;
  } catch (err) {
    console.error(err);
    if (!isRefresh) {
      ticketMsg.textContent = "Could not reach the server";
    }
  }
}

document.getElementById("replyForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const input = document.getElementById("replyMessage");
  const message = input.value.trim();

  replyErr.textContent = "";

  // Same limits as the backend (the server checks again)
  if (message.length < 1 || message.length > 2000) {
    replyErr.textContent = "Reply must be 1 to 2000 characters";
    return;
  }

  try {
    const res = await fetch(`${API}/tickets/${encodeURIComponent(ticketId)}/replies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ message })
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 201) {
      input.value = "";
      loadTicket();
    } else {
      replyErr.textContent = data.message || "Could not send reply";
    }
  } catch (err) {
    console.error(err);
    replyErr.textContent = "Could not reach the server";
  }
});

async function startPage() {
  const user = await loadCurrentUser();
  if (!user) return;

  currentUser = user;
  renderNav(user);
  startNotifications();
  showStaffPanel();
  loadTicket();

  // Polling: the browser asks the server again every few seconds
  // instead of keeping a WebSocket open. The refresh only redraws when
  // something changed, so the reply box the user is typing in is not wiped.
  setInterval(() => {
    loadTicket(true);
  }, 5000);
}

startPage();
