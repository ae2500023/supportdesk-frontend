const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const titleErr = document.getElementById("titleErr");
const descriptionErr = document.getElementById("descriptionErr");
const ticketMsg = document.getElementById("ticketMsg");

// Fill the category select from the API
async function loadCategories() {
  try {
    const res = await fetch(`${API}/categories`, { credentials: "include" });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      ticketMsg.innerText = data.message || "Could not load categories";
      return;
    }

    const select = document.getElementById("category");
    data.data.forEach((c) => {
      const option = document.createElement("option");
      option.value = c.ID;
      option.textContent = c.NAME; // textContent, so the name cannot inject HTML
      select.appendChild(option);
    });
  } catch (err) {
    console.error(err);
    ticketMsg.innerText = "Could not connect to server. Is the backend running?";
  }
}

document.getElementById("ticketForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const categoryId = document.getElementById("category").value;
  const priority = document.getElementById("priority").value;
  let valid = true;

  ticketMsg.innerText = "";

  // Same limits as the backend (the server checks again)
  if (title.length < 3 || title.length > 150) {
    titleErr.innerText = "Title must be 3 to 150 characters";
    valid = false;
  } else titleErr.innerText = "";

  if (description === "") {
    descriptionErr.innerText = "Description is required";
    valid = false;
  } else descriptionErr.innerText = "";

  if (!valid) return;

  try {
    const res = await fetch(`${API}/tickets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ title, description, priority, categoryId })
    });

    const data = await res.json().catch(() => ({}));

    if (res.status === 201) {
      window.location.href = `ticket.html?id=${data.data.id}`;
    } else {
      ticketMsg.innerText = data.message || "Could not create ticket";
    }
  } catch (err) {
    console.error(err);
    ticketMsg.innerText = "Could not connect to server. Is the backend running?";
  }
});

async function startPage() {
  const user = await loadCurrentUser();
  if (!user) return;

  // Only customers open tickets, everyone else goes back to the dashboard
  if (!requireRole(user, ["user"])) return;

  renderNav(user);
  startNotifications();
  loadCategories();
}

startPage();
