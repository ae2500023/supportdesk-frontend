async function startPage() {
  const user = await loadCurrentUser();
  if (!user) return;

  renderNav(user);
  document.getElementById("welcome").textContent = `Welcome, ${user.username}`;
}

startPage();
