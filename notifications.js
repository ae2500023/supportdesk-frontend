// Notification bell for the navbar. Load it after auth.js on every logged-in page.

let notifTimer = null;
let bellCount = null;
let notifDropdown = null;

// Ask the server for the unread notifications and show how many there are
async function checkNotifications() {
  try {
    const res = await fetch(`${API}/notifications?unread=true`, { credentials: "include" });
    if (!res.ok) return;

    const data = await res.json().catch(() => ({}));
    const unread = Number(data.unread) || 0;

    bellCount.textContent = unread;
    // hide the count when there is nothing new
    bellCount.hidden = unread === 0;
  } catch (err) {
    console.error(err);
  }
}

// Fill the dropdown with the latest notifications
async function loadNotificationList() {
  try {
    const res = await fetch(`${API}/notifications`, { credentials: "include" });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      notifDropdown.innerHTML = `<p class="notif-empty">${esc(data.message || "Could not load notifications")}</p>`;
      return;
    }

    notifDropdown.innerHTML = "";

    const markAllBtn = document.createElement("button");
    markAllBtn.className = "btn notif-markall";
    markAllBtn.textContent = "Mark all as read";
    markAllBtn.addEventListener("click", markAllNotificationsRead);
    notifDropdown.appendChild(markAllBtn);

    if (data.data.length === 0) {
      const empty = document.createElement("p");
      empty.className = "notif-empty";
      empty.textContent = "No notifications yet";
      notifDropdown.appendChild(empty);
      return;
    }

    data.data.forEach((n) => {
      const item = document.createElement("div");
      item.className = "notif-item";
      // unread ones are shown in bold
      if (!n.IS_READ) {
        item.classList.add("notif-unread");
      }

      const text = document.createElement("div");
      text.textContent = n.MESSAGE; // textContent, so the message cannot inject HTML
      const time = document.createElement("small");
      time.textContent = new Date(n.CREATED_AT).toLocaleString();
      item.appendChild(text);
      item.appendChild(time);

      item.addEventListener("click", () => openNotification(n));
      notifDropdown.appendChild(item);
    });
  } catch (err) {
    console.error(err);
    notifDropdown.innerHTML = `<p class="notif-empty">Could not load notifications</p>`;
  }
}

// Mark one notification as read, then go to its ticket
async function openNotification(n) {
  try {
    await fetch(`${API}/notifications/${n.ID}/read`, {
      method: "PUT",
      credentials: "include"
    });
  } catch (err) {
    console.error(err);
  }
  window.location.href = `ticket.html?id=${n.TICKET_ID}`;
}

async function markAllNotificationsRead() {
  try {
    await fetch(`${API}/notifications/read-all`, {
      method: "PUT",
      credentials: "include"
    });
  } catch (err) {
    console.error(err);
  }
  loadNotificationList();
  checkNotifications();
}

// Add the bell to the navbar and start checking every 10 seconds
function startNotifications() {
  const right = document.querySelector("#navbar .nav-right");
  if (!right) return;

  // Stop an older timer if the navbar was drawn again (for example on the profile page)
  if (notifTimer) {
    clearInterval(notifTimer);
  }

  const wrap = document.createElement("div");
  wrap.className = "notif-wrap";

  const bell = document.createElement("button");
  bell.className = "bell";
  bell.textContent = "\u{1F514}";
  bell.title = "Notifications";

  bellCount = document.createElement("span");
  bellCount.className = "bell-count";
  bellCount.textContent = "0";
  bellCount.hidden = true;
  bell.appendChild(bellCount);

  notifDropdown = document.createElement("div");
  notifDropdown.className = "notif-dropdown";
  notifDropdown.hidden = true;

  // Click on the bell opens or closes the list
  bell.addEventListener("click", () => {
    notifDropdown.hidden = !notifDropdown.hidden;
    if (!notifDropdown.hidden) {
      loadNotificationList();
    }
  });

  wrap.appendChild(bell);
  wrap.appendChild(notifDropdown);
  right.insertBefore(wrap, right.firstChild);

  checkNotifications();
  // Polling: the browser asks the server again every 10 seconds
  notifTimer = setInterval(checkNotifications, 10000);
}
