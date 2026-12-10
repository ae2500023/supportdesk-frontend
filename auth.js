// Shared code for every page after login. Load it after config.js.

// The theme cookie is not httpOnly on purpose, the sid cookie is, so it cannot be read here.
function applySavedTheme() {
  if (document.cookie.includes("theme=dark")) {
    document.body.classList.add("dark");
  }
}

// Run at once so the page does not flash light before turning dark
applySavedTheme();

// Ask the server who is logged in (the sid cookie is sent by the browser)
async function loadCurrentUser() {
  try {
    const res = await fetch(`${API}/auth/me`, { credentials: "include" });

    if (res.status === 401) {
      window.location.href = "login.html";
      return null;
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.user) {
      window.location.href = "login.html";
      return null;
    }

    return data.user;
  } catch (err) {
    console.error(err);
    window.location.href = "login.html";
    return null;
  }
}

// Small helper so each link is built with createElement (no innerHTML with user data)
function makeLink(text, href) {
  const a = document.createElement("a");
  a.textContent = text;
  a.href = href;
  return a;
}

// Fill <nav id="navbar"> with links that depend on the role
function renderNav(user) {
  const nav = document.getElementById("navbar");
  nav.innerHTML = "";

  const left = document.createElement("div");
  left.className = "nav-left";
  left.appendChild(makeLink("Dashboard", "dashboard.html"));

  if (user.role === "user") {
    left.appendChild(makeLink("New ticket", "new-ticket.html"));
  }

  if (user.role === "admin") {
    left.appendChild(makeLink("Admin", "admin.html"));
    left.appendChild(makeLink("Users", "admin-users.html"));
    left.appendChild(makeLink("Categories", "admin-categories.html"));
    left.appendChild(makeLink("Logs", "admin-logs.html"));
  }

  left.appendChild(makeLink("Profile", "profile.html"));

  const right = document.createElement("div");
  right.className = "nav-right";

  const name = document.createElement("span");
  name.textContent = user.username; // textContent, so the name cannot inject HTML
  right.appendChild(name);

  const logoutBtn = document.createElement("button");
  logoutBtn.textContent = "Logout";
  logoutBtn.addEventListener("click", logout);
  right.appendChild(logoutBtn);

  nav.appendChild(left);
  nav.appendChild(right);
}

// The server deletes the session row, then we go back to the login page
async function logout() {
  try {
    await fetch(`${API}/auth/logout`, {
      method: "POST",
      credentials: "include"
    });
  } catch (err) {
    console.error(err);
  }
  window.location.href = "login.html";
}

// Send users whose role is not allowed back to the dashboard
function requireRole(user, roles) {
  if (!roles.includes(user.role)) {
    window.location.href = "dashboard.html";
    return false;
  }
  return true;
}
