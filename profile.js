let currentUser = null;

const nameInput = document.getElementById("profileName");
const emailInput = document.getElementById("profileEmail");
const nameErr = document.getElementById("profileNameErr");
const emailErr = document.getElementById("profileEmailErr");
const profileMsg = document.getElementById("profileMsg");

// Fill the form with the data the server has for this user
async function loadProfile() {
  try {
    const res = await fetch(`${API}/profile`, { credentials: "include" });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      profileMsg.innerText = data.message || "Could not load profile";
      return;
    }

    nameInput.value = data.data.USERNAME;
    emailInput.value = data.data.EMAIL;
    document.getElementById("profileRole").value = data.data.ROLE;
    // value is set with .value, so no HTML is ever built from this text
    document.getElementById("profileSince").value = new Date(data.data.CREATED_AT).toLocaleDateString();
  } catch (err) {
    console.error(err);
    profileMsg.innerText = "Could not connect to server. Is the backend running?";
  }
}

document.getElementById("profileForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const username = nameInput.value.trim();
  const email = emailInput.value.trim();
  let valid = true;

  profileMsg.innerText = "";

  if (username.length < 2) {
    nameErr.innerText = "Username too short";
    valid = false;
  } else nameErr.innerText = "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailErr.innerText = "Invalid email";
    valid = false;
  } else emailErr.innerText = "";

  if (!valid) return;

  try {
    const res = await fetch(`${API}/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, email })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      profileMsg.style.color = "green";
      profileMsg.innerText = data.message || "Profile updated";
      // show the new name in the navbar without reloading
      currentUser.username = data.data.username;
      renderNav(currentUser);
      startNotifications();
    } else {
      profileMsg.style.color = "";
      profileMsg.innerText = data.message || "Could not update profile";
    }
  } catch (err) {
    console.error(err);
    profileMsg.style.color = "";
    profileMsg.innerText = "Could not connect to server. Is the backend running?";
  }
});

const passwordMsg = document.getElementById("passwordMsg");

document.getElementById("passwordForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const currentPassword = document.getElementById("currentPassword").value; // never trim passwords
  const newPassword = document.getElementById("newPassword").value;
  const confirm = document.getElementById("confirmPassword").value;

  const currentErr = document.getElementById("currentPassErr");
  const newErr = document.getElementById("newPassErr");
  const confirmErr = document.getElementById("confirmPassErr");
  let valid = true;

  passwordMsg.innerText = "";

  if (currentPassword === "") {
    currentErr.innerText = "Enter your current password";
    valid = false;
  } else currentErr.innerText = "";

  // Same rule as sign up and the backend: 8+ chars, upper, lower, number, special
  const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
  if (!strong.test(newPassword)) {
    newErr.innerText = "8+ chars with upper, lower, number and special character";
    valid = false;
  } else newErr.innerText = "";

  if (newPassword !== confirm) {
    confirmErr.innerText = "Passwords do not match";
    valid = false;
  } else confirmErr.innerText = "";

  if (!valid) return;

  try {
    const res = await fetch(`${API}/profile/password`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ currentPassword, newPassword })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // clear the fields so the passwords do not stay in the page
      document.getElementById("passwordForm").reset();
      passwordMsg.style.color = "green";
      passwordMsg.innerText = "Password changed. Other devices have been logged out.";
    } else {
      passwordMsg.style.color = "";
      passwordMsg.innerText = data.message || "Could not change password";
    }
  } catch (err) {
    console.error(err);
    passwordMsg.style.color = "";
    passwordMsg.innerText = "Could not connect to server. Is the backend running?";
  }
});

const themeMsg = document.getElementById("themeMsg");
const themeLight = document.getElementById("themeLight");
const themeDark = document.getElementById("themeDark");

// Tick the radio button that matches the saved theme
function showTheme(theme) {
  themeLight.checked = theme !== "dark";
  themeDark.checked = theme === "dark";
}

// Switch the page colours at once, then save the choice on the server.
// The server also sets the theme cookie, so every page starts in the right theme.
async function changeTheme(theme) {
  const oldTheme = currentUser.theme === "dark" ? "dark" : "light";
  themeMsg.innerText = "";

  document.body.classList.toggle("dark", theme === "dark");

  try {
    const res = await fetch(`${API}/profile/theme`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ theme })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      currentUser.theme = theme;
    } else {
      // saving failed, so go back to the old theme
      document.body.classList.toggle("dark", oldTheme === "dark");
      showTheme(oldTheme);
      themeMsg.innerText = data.message || "Could not save theme";
    }
  } catch (err) {
    console.error(err);
    document.body.classList.toggle("dark", oldTheme === "dark");
    showTheme(oldTheme);
    themeMsg.innerText = "Could not connect to server. Is the backend running?";
  }
}

themeLight.addEventListener("change", () => changeTheme("light"));
themeDark.addEventListener("change", () => changeTheme("dark"));

async function startPage() {
  currentUser = await loadCurrentUser();
  if (!currentUser) return;

  renderNav(currentUser);
  startNotifications();
  showTheme(currentUser.theme);
  loadProfile();
}

startPage();
