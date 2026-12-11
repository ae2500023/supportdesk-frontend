let currentUser = null;

// The ticket id comes from the address, for example ticket.html?id=5
const params = new URLSearchParams(window.location.search);
const ticketId = params.get("id");

const ticketMsg = document.getElementById("ticketMsg");
const replyErr = document.getElementById("replyErr");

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
  html += "</div>";

  box.innerHTML = html;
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

async function loadTicket() {
  ticketMsg.textContent = "";

  if (!ticketId) {
    ticketMsg.textContent = "No ticket id in the address";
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
      ticketMsg.textContent = data.message || "Could not load ticket";
      return;
    }

    renderTicket(data.data.ticket);
    renderReplies(data.data.replies);
    document.getElementById("conversationBox").hidden = false;

    // No new replies on a closed ticket
    const closed = data.data.ticket.STATUS === "Closed";
    document.getElementById("replyForm").hidden = closed;
    document.getElementById("closedNote").hidden = !closed;
  } catch (err) {
    console.error(err);
    ticketMsg.textContent = "Could not reach the server";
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
  loadTicket();
}

startPage();
