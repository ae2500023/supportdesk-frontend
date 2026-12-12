# SupportDesk Frontend

This is the browser side of SupportDesk, a small help desk system I built for the KH5041CMD web development module. Customers open support tickets, agents answer them, and an admin looks after users and categories. The frontend is plain HTML, CSS and JavaScript files. There is no framework and no build step.

Author: Ali EL-Maghrabi

## Pages

| Page | Who can use it |
| --- | --- |
| index.html | Everyone (landing page) |
| signup.html, login.html | Visitors who are not logged in |
| dashboard.html | Any logged in user. Customers see their own tickets, agents see the tickets assigned to them, admins see all tickets |
| new-ticket.html | Customers (role user) |
| ticket.html | The customer who owns the ticket, the agent it is assigned to, and admins. Agents and admins can change the status and priority. Only admins can assign the ticket to an agent |
| profile.html | Any logged in user (username, email, password, dark mode) |
| admin.html | Admin only (ticket counts) |
| admin-users.html | Admin only (change roles, activate or deactivate users) |
| admin-categories.html | Admin only (add, rename and delete categories) |
| admin-logs.html | Admin only (activity log) |

The pages hide what a user should not use, but the backend checks the role on every request as well.

## How it talks to the backend

Every request uses `fetch` with `credentials: 'include'`, so the browser sends the `sid` session cookie. The cookie only holds a random session ID. The backend looks up the session in its database. Shared values like the API address and the `esc()` function that escapes text before it goes into `innerHTML` are in `config.js`.

I did not use WebSockets. The ticket page asks the server for new replies every 5 seconds, and the notification bell checks for updates every 10 seconds. This is simple polling with `setInterval`.

## Dark mode

The chosen theme is saved by the backend in the user's account and also in a `theme` cookie. When a page loads, `auth.js` reads that cookie and adds the `dark` class to the page, so the page starts in the right theme. The switch is on the profile page.

## Third-party plugins

None. Everything is plain HTML, CSS and JavaScript.

## How to run it

1. Start the backend first. The steps are in the backend repository: https://github.com/ae2500023/supportdesk-backend (it needs MySQL and a `.env` file). By default it runs on http://127.0.0.1:5000.
2. Open this folder in VS Code.
3. Start Live Server (right click `index.html` and choose Open with Live Server). It should serve the site on http://127.0.0.1:5500.
4. In the browser, always use `127.0.0.1` and not `localhost`. The backend allows this exact address and the session cookie is only sent when the frontend and the backend use the same host name. On a Mac, `localhost:5000` can also be taken by the AirPlay receiver.
