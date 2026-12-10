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

async function startPage() {
  currentUser = await loadCurrentUser();
  if (!currentUser) return;

  renderNav(currentUser);
  loadProfile();
}

startPage();
