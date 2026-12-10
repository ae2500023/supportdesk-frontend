document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value; // never trim passwords
  const rememberMe = document.getElementById("rememberMe");

  const emailErr = document.getElementById("loginEmailErr");
  const passErr = document.getElementById("loginPassErr");
  let valid = true;

  if (!email.includes("@")) {
    emailErr.innerText = "Invalid email format";
    valid = false;
  } else emailErr.innerText = "";

  if (!password) {
    passErr.innerText = "Password is required";
    valid = false;
  } else passErr.innerText = "";

  if (!valid) return;

  try {
    const res = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      // rememberMe decides if the session lasts 30 days or 1 day
      body: JSON.stringify({ email, password, rememberMe: rememberMe.checked })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      window.location.href = "dashboard.html";
    } else {
      // also covers 429 (too many tries): show the server message
      passErr.innerText = data.message || "Login failed";
    }
  } catch (err) {
    console.error(err);
    passErr.innerText = "Could not connect to server. Is the backend running?";
  }
});
