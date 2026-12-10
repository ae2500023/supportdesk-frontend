document.getElementById("signupForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const username = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value; // never trim passwords
  const confirm = document.getElementById("signupConfirm").value;

  const nameErr = document.getElementById("nameErr");
  const emailErr = document.getElementById("signupEmailErr");
  const passErr = document.getElementById("signupPassErr");
  const confirmErr = document.getElementById("signupConfirmErr");
  let valid = true;

  if (username.length < 2) {
    nameErr.innerText = "Username too short";
    valid = false;
  } else nameErr.innerText = "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailErr.innerText = "Invalid email";
    valid = false;
  } else emailErr.innerText = "";

  // Same rule as the backend: 8+ chars, upper, lower, number, special
  const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
  if (!strong.test(password)) {
    passErr.innerText = "8+ chars with upper, lower, number and special character";
    valid = false;
  } else passErr.innerText = "";

  if (password !== confirm) {
    confirmErr.innerText = "Passwords do not match";
    valid = false;
  } else confirmErr.innerText = "";

  if (!valid) return;

  try {
    const res = await fetch(`${API}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, email, password })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // the backend already set the sid cookie
      window.location.href = "dashboard.html";
    } else {
      confirmErr.innerText = data.message || "Signup failed";
    }
  } catch (err) {
    console.error(err);
    confirmErr.innerText = "Could not connect to server. Is the backend running?";
  }
});
