let currentUser = null;

const catMsg = document.getElementById("catMsg");

// Show a message under the form. Green for success, red (default) for errors
function showMessage(text, ok) {
  catMsg.style.color = ok ? "green" : "";
  catMsg.innerText = text;
}

function renderCategories(categories) {
  const box = document.getElementById("categoryList");

  if (categories.length === 0) {
    box.innerHTML = '<div class="card"><p>No categories yet.</p></div>';
    return;
  }

  let html = "<table><thead><tr><th>Name</th><th>Actions</th></tr></thead><tbody>";

  categories.forEach((c) => {
    // The name is kept in data-name so the rename prompt can show the old name
    html += "<tr>";
    html += `<td>${esc(c.NAME)}</td>`;
    html += "<td>";
    html += `<button class="btn rename-btn" data-id="${esc(c.ID)}" data-name="${esc(c.NAME)}">Rename</button> `;
    html += `<button class="btn btn-danger delete-btn" data-id="${esc(c.ID)}" data-name="${esc(c.NAME)}">Delete</button>`;
    html += "</td></tr>";
  });

  html += "</tbody></table>";
  box.innerHTML = html;

  document.querySelectorAll(".rename-btn").forEach((button) => {
    button.addEventListener("click", () => renameCategory(button));
  });
  document.querySelectorAll(".delete-btn").forEach((button) => {
    button.addEventListener("click", () => deleteCategory(button));
  });
}

async function loadCategories() {
  try {
    const res = await fetch(`${API}/categories`, { credentials: "include" });
    const data = await res.json().catch(() => ({}));

    if (res.status === 401) {
      window.location.href = "login.html";
      return;
    }
    if (!res.ok) {
      showMessage(data.message || "Could not load categories", false);
      return;
    }

    renderCategories(data.data);
  } catch (err) {
    console.error(err);
    showMessage("Could not connect to server. Is the backend running?", false);
  }
}

async function addCategory(e) {
  e.preventDefault();

  const input = document.getElementById("categoryName");
  const name = input.value.trim();

  if (!name) {
    showMessage("Please enter a category name", false);
    return;
  }

  try {
    const res = await fetch(`${API}/categories`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name })
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      showMessage(data.message || "Could not add the category", false);
      return;
    }

    input.value = "";
    showMessage(data.message || "Category added", true);
    loadCategories();
  } catch (err) {
    console.error(err);
    showMessage("Could not connect to server. Is the backend running?", false);
  }
}

async function renameCategory(button) {
  // prompt() returns null when the admin presses Cancel
  const newName = prompt("New name for this category:", button.dataset.name);
  if (newName === null) return;

  try {
    const res = await fetch(`${API}/categories/${encodeURIComponent(button.dataset.id)}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() })
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      showMessage(data.message || "Could not rename the category", false);
      return;
    }

    showMessage(data.message || "Category renamed", true);
    loadCategories();
  } catch (err) {
    console.error(err);
    showMessage("Could not connect to server. Is the backend running?", false);
  }
}

async function deleteCategory(button) {
  if (!confirm(`Delete the category "${button.dataset.name}"? Its tickets will have no category.`)) return;

  try {
    const res = await fetch(`${API}/categories/${encodeURIComponent(button.dataset.id)}`, {
      method: "DELETE",
      credentials: "include"
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      showMessage(data.message || "Could not delete the category", false);
      return;
    }

    showMessage(data.message || "Category deleted", true);
    loadCategories();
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

  document.getElementById("addForm").addEventListener("submit", addCategory);

  loadCategories();
}

startPage();
