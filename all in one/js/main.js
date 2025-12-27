// Sidebar toggle functionality
const logo = document.querySelector('.logo');
const sidebar = document.querySelector('.sidebar');
if (logo && sidebar) {
  logo.style.cursor = 'pointer';
  logo.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
    document.querySelector('.main-content').classList.toggle('expanded');
  });
}

// Navigation highlighting (ensure only one .active)
const navLinks = document.querySelectorAll('.sidebar a');
navLinks.forEach(link => {
  link.addEventListener('click', function() {
    navLinks.forEach(l => l.classList.remove('active'));
    this.classList.add('active');
  });
});

// Sample dynamic task list for tasks.html
if (window.location.pathname.includes('tasks.html')) {
  const main = document.querySelector('.main-content');
  if (main) {
    main.innerHTML = `
      <h1>Tasks</h1>
      <form id="task-form">
        <input type="text" id="task-input" placeholder="Add a new task" required />
        <button type="submit">Add Task</button>
      </form>
      <ul id="task-list"></ul>
    `;
    const taskForm = document.getElementById('task-form');
    const taskInput = document.getElementById('task-input');
    const taskList = document.getElementById('task-list');

    // Load tasks from localStorage
    let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
    function renderTasks() {
      taskList.innerHTML = '';
      tasks.forEach((task, idx) => {
        const li = document.createElement('li');
        li.textContent = task;
        const delBtn = document.createElement('button');
        delBtn.textContent = 'Delete';
        delBtn.onclick = () => {
          tasks.splice(idx, 1);
          localStorage.setItem('tasks', JSON.stringify(tasks));
          renderTasks();
        };
        li.appendChild(delBtn);
        taskList.appendChild(li);
      });
    }
    renderTasks();

    // Add new task
    taskForm.onsubmit = e => {
      e.preventDefault();
      if (taskInput.value.trim()) {
        tasks.push(taskInput.value.trim());
        localStorage.setItem('tasks', JSON.stringify(tasks));
        taskInput.value = '';
        renderTasks();
      }
    };
  }
}

// Dynamic meetings page functionality
if (window.location.pathname.includes('meetings.html')) {
  const main = document.querySelector('.main-content');
  if (main) {
    main.innerHTML = `
      <h1>Meetings</h1>
      <button id="add-meeting-btn">Add Meeting</button>
      <ul id="meeting-list"></ul>
      <div id="meeting-modal" style="display:none;position:fixed;top:0;left:0;width:100vw;height:100vh;background:#0008;z-index:1000;align-items:center;justify-content:center;">
        <div style="background:#fff;padding:2rem;border-radius:8px;min-width:300px;max-width:90vw;">
          <h2 id="modal-title">Add Meeting</h2>
          <form id="meeting-form">
            <input type="hidden" id="meeting-id" />
            <div style="margin-bottom:1rem;">
              <input type="text" id="meeting-title" placeholder="Title" required style="width:100%;padding:0.5rem;" />
            </div>
            <div style="margin-bottom:1rem;">
              <input type="text" id="meeting-time" placeholder="Time (e.g. 10:00 AM)" required style="width:100%;padding:0.5rem;" />
            </div>
            <button type="submit">Save</button>
            <button type="button" id="cancel-meeting-btn">Cancel</button>
          </form>
        </div>
      </div>
    `;
    const meetingList = document.getElementById('meeting-list');
    const addBtn = document.getElementById('add-meeting-btn');
    const modal = document.getElementById('meeting-modal');
    const form = document.getElementById('meeting-form');
    const cancelBtn = document.getElementById('cancel-meeting-btn');
    const modalTitle = document.getElementById('modal-title');
    const meetingIdInput = document.getElementById('meeting-id');
    const meetingTitleInput = document.getElementById('meeting-title');
    const meetingTimeInput = document.getElementById('meeting-time');

    let meetings = JSON.parse(localStorage.getItem('meetings') || '[]');

    function renderMeetings() {
      meetingList.innerHTML = '';
      meetings.forEach((meeting, idx) => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${meeting.title}</strong> <span style='color:#888;'>${meeting.time}</span> `;
        const editBtn = document.createElement('button');
        editBtn.textContent = 'Edit';
        editBtn.onclick = () => openModal(idx);
        const delBtn = document.createElement('button');
        delBtn.textContent = 'Delete';
        delBtn.onclick = () => {
          if (confirm('Delete this meeting?')) {
            meetings.splice(idx, 1);
            localStorage.setItem('meetings', JSON.stringify(meetings));
            renderMeetings();
          }
        };
        li.appendChild(editBtn);
        li.appendChild(delBtn);
        meetingList.appendChild(li);
      });
    }

    function openModal(idx) {
      modal.style.display = 'flex';
      if (typeof idx === 'number') {
        modalTitle.textContent = 'Edit Meeting';
        meetingIdInput.value = idx;
        meetingTitleInput.value = meetings[idx].title;
        meetingTimeInput.value = meetings[idx].time;
      } else {
        modalTitle.textContent = 'Add Meeting';
        meetingIdInput.value = '';
        meetingTitleInput.value = '';
        meetingTimeInput.value = '';
      }
    }

    addBtn.onclick = () => openModal();
    cancelBtn.onclick = () => { modal.style.display = 'none'; };
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

    form.onsubmit = e => {
      e.preventDefault();
      const idx = meetingIdInput.value;
      const title = meetingTitleInput.value.trim();
      const time = meetingTimeInput.value.trim();
      if (!title || !time) return;
      if (idx === '') {
        meetings.push({ title, time });
      } else {
        meetings[idx] = { title, time };
      }
      localStorage.setItem('meetings', JSON.stringify(meetings));
      renderMeetings();
      modal.style.display = 'none';
    };

    renderMeetings();
  }
}

// Dynamic notifications page functionality
if (window.location.pathname.includes('notifications.html')) {
  const main = document.querySelector('.main-content');
  if (main) {
    main.innerHTML = `
      <h1>Notifications</h1>
      <form id="notif-form" style="margin-bottom:1rem;">
        <input type="text" id="notif-input" placeholder="Add a notification" required style="padding:0.5rem;" />
        <button type="submit">Add</button>
      </form>
      <button id="clear-notifs-btn" style="margin-bottom:1rem;">Clear All</button>
      <ul id="notif-list"></ul>
    `;
    const notifList = document.getElementById('notif-list');
    const notifForm = document.getElementById('notif-form');
    const notifInput = document.getElementById('notif-input');
    const clearBtn = document.getElementById('clear-notifs-btn');

    let notifications = JSON.parse(localStorage.getItem('notifications') || '[]');

    function renderNotifs() {
      notifList.innerHTML = '';
      if (notifications.length === 0) {
        notifList.innerHTML = '<li>No notifications.</li>';
        return;
      }
      notifications.forEach((notif, idx) => {
        const li = document.createElement('li');
        li.textContent = notif;
        notifList.appendChild(li);
      });
    }

    notifForm.onsubmit = e => {
      e.preventDefault();
      if (notifInput.value.trim()) {
        notifications.unshift(notifInput.value.trim());
        localStorage.setItem('notifications', JSON.stringify(notifications));
        notifInput.value = '';
        renderNotifs();
      }
    };

    clearBtn.onclick = () => {
      if (confirm('Clear all notifications?')) {
        notifications = [];
        localStorage.setItem('notifications', JSON.stringify(notifications));
        renderNotifs();
      }
    };

    renderNotifs();
  }
}

// Dynamic profile page functionality
if (window.location.pathname.includes('profile.html')) {
  const main = document.querySelector('.main-content');
  if (main) {
    let profile = JSON.parse(localStorage.getItem('profile') || '{"name":"User Name","email":"user@email.com","role":"Member"}');
    main.innerHTML = `
      <h1>Profile</h1>
      <form id="profile-form" style="max-width:400px;">
        <div style="margin-bottom:1rem;">
          <label>Name:</label><br>
          <input type="text" id="profile-name" value="${profile.name}" required style="width:100%;padding:0.5rem;" />
        </div>
        <div style="margin-bottom:1rem;">
          <label>Email:</label><br>
          <input type="email" id="profile-email" value="${profile.email}" required style="width:100%;padding:0.5rem;" />
        </div>
        <div style="margin-bottom:1rem;">
          <label>Role:</label><br>
          <input type="text" id="profile-role" value="${profile.role}" required style="width:100%;padding:0.5rem;" />
        </div>
        <button type="submit">Save</button>
      </form>
      <div id="profile-msg" style="margin-top:1rem;color:green;"></div>
    `;
    const form = document.getElementById('profile-form');
    const msg = document.getElementById('profile-msg');
    form.onsubmit = e => {
      e.preventDefault();
      profile = {
        name: document.getElementById('profile-name').value.trim(),
        email: document.getElementById('profile-email').value.trim(),
        role: document.getElementById('profile-role').value.trim()
      };
      localStorage.setItem('profile', JSON.stringify(profile));
      msg.textContent = 'Profile saved!';
      setTimeout(() => { msg.textContent = ''; }, 2000);
    };
  }
}

// Dynamic standups page functionality
if (window.location.pathname.includes('standups.html')) {
  const main = document.querySelector('.main-content');
  if (main) {
    main.innerHTML = `
      <h1>Standups</h1>
      <form id="standup-form" style="margin-bottom:1rem;max-width:500px;">
        <textarea id="standup-input" placeholder="What did you do today? Any blockers?" required style="width:100%;height:80px;padding:0.5rem;"></textarea><br>
        <button type="submit">Submit Update</button>
      </form>
      <h2>Previous Updates</h2>
      <ul id="standup-list"></ul>
    `;
    const standupList = document.getElementById('standup-list');
    const standupForm = document.getElementById('standup-form');
    const standupInput = document.getElementById('standup-input');

    let standups = JSON.parse(localStorage.getItem('standups') || '[]');

    function renderStandups() {
      standupList.innerHTML = '';
      if (standups.length === 0) {
        standupList.innerHTML = '<li>No updates yet.</li>';
        return;
      }
      standups.forEach((item) => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${item.date}</strong>: ${item.text}`;
        standupList.appendChild(li);
      });
    }

    standupForm.onsubmit = e => {
      e.preventDefault();
      if (standupInput.value.trim()) {
        const date = new Date().toLocaleDateString();
        standups.unshift({ date, text: standupInput.value.trim() });
        localStorage.setItem('standups', JSON.stringify(standups));
        standupInput.value = '';
        renderStandups();
      }
    };

    renderStandups();
  }
}

// Dynamic admin page functionality
if (window.location.pathname.includes('admin.html')) {
  const main = document.querySelector('.main-content');
  if (main) {
    main.innerHTML = `
      <h1>Admin Panel</h1>
      <form id="admin-user-form" style="margin-bottom:1rem;max-width:400px;">
        <input type="text" id="admin-user-name" placeholder="User Name" required style="padding:0.5rem;width:45%;margin-right:1rem;" />
        <input type="text" id="admin-user-role" placeholder="Role" required style="padding:0.5rem;width:35%;margin-right:1rem;" />
        <button type="submit">Add User</button>
      </form>
      <h2>Users</h2>
      <ul id="admin-user-list"></ul>
    `;
    const userList = document.getElementById('admin-user-list');
    const userForm = document.getElementById('admin-user-form');
    const userNameInput = document.getElementById('admin-user-name');
    const userRoleInput = document.getElementById('admin-user-role');

    let users = JSON.parse(localStorage.getItem('adminUsers') || '[]');

    function renderUsers() {
      userList.innerHTML = '';
      if (users.length === 0) {
        userList.innerHTML = '<li>No users.</li>';
        return;
      }
      users.forEach((user, idx) => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${user.name}</strong> <span style='color:#888;'>(${user.role})</span> `;
        const delBtn = document.createElement('button');
        delBtn.textContent = 'Remove';
        delBtn.onclick = () => {
          if (confirm('Remove this user?')) {
            users.splice(idx, 1);
            localStorage.setItem('adminUsers', JSON.stringify(users));
            renderUsers();
          }
        };
        li.appendChild(delBtn);
        userList.appendChild(li);
      });
    }

    userForm.onsubmit = e => {
      e.preventDefault();
      if (userNameInput.value.trim() && userRoleInput.value.trim()) {
        users.push({ name: userNameInput.value.trim(), role: userRoleInput.value.trim() });
        localStorage.setItem('adminUsers', JSON.stringify(users));
        userNameInput.value = '';
        userRoleInput.value = '';
        renderUsers();
      }
    };

    renderUsers();
  }
} 