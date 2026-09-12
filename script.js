const API_KEY = "AQ.Ab8RN6I8REzTKfRsUwytq7y_lk6BW0x2vJL8U6DNuhrKfWBNrg";

// ---------- Storage helpers ----------
function getFriends() {
  return JSON.parse(localStorage.getItem('friends') || '[]');
}
function saveFriends(friends) {
  localStorage.setItem('friends', JSON.stringify(friends));
}
function getAnnualBudget() {
  return parseFloat(localStorage.getItem('annualBudget') || '0');
}
function setAnnualBudget(val) {
  localStorage.setItem('annualBudget', val);
}

// ---------- Tabs ----------
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab + '-tab').classList.add('active');
    if (btn.dataset.tab === 'list') renderFriendsList();
    if (btn.dataset.tab === 'events') renderEvents();
    if (btn.dataset.tab === 'budget') renderBudget();
  });
});

// ---------- Add friend + AI call ----------
document.getElementById('birthday-form').addEventListener('submit', async function(e) {
  e.preventDefault();

  const photoFiles = Array.from(document.getElementById('photo').files).slice(0, 4);
const photoData = await Promise.all(photoFiles.map(file => {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target.result);
    reader.readAsDataURL(file);
  });
}));

  const name = document.getElementById('name').value;
  const category = document.getElementById('category').value;
  const mbti = document.getElementById('mbti').value;
  const tmi = document.getElementById('tmi').value;
  const birthday = document.getElementById('birthday').value;
  const budget = document.getElementById('budget').value;
  const phone = document.getElementById('phone').value;
  const email = document.getElementById('email').value;

  document.getElementById('results').innerHTML = "<p>Thinking...</p>";

  const prompt = `My friend ${name} is an ${mbti} personality type. Some things about them: ${tmi}. Their birthday is ${birthday}. My budget is $${budget}.

Give me gift ideas and birthday celebration ideas. Respond ONLY with valid JSON in this exact format, no other text:
{
  "giftIdeas": [{"name": "...", "reason": "..."}],
  "celebrationIdeas": [{"name": "...", "reason": "..."}]
}`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });

    const data = await response.json();
    const text = data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(text);

    displayResults(parsed);

    // Save or update this friend
    let friends = getFriends();
    const friendData = {
      id: editingId || Date.now(),
      name, category, phone, email, mbti, tmi, birthday, budget: parseFloat(budget),
      photos: photoData.length ? photoData : (editingId ? friends.find(f => f.id === editingId).photos : []),
      giftIdeas: parsed.giftIdeas,
      celebrationIdeas: parsed.celebrationIdeas
    };

    if (editingId) {
      friends = friends.map(f => f.id === editingId ? friendData : f);
      editingId = null;
      document.querySelector('#birthday-form button[type="submit"]').textContent = "Save Friend & Get Suggestions";
    } else {
      friends.push(friendData);
    }
    saveFriends(friends);

    document.getElementById('birthday-form').reset();
  } catch (err) {
    document.getElementById('results').innerHTML = "<p>Something went wrong. Check the console for details.</p>";
    console.error(err);
  }
});

function displayResults(data) {
  const resultsDiv = document.getElementById('results');
  resultsDiv.innerHTML = `
    <h2>Gift Ideas</h2>
    <ul>${data.giftIdeas.map(g => `<li><strong>${g.name}</strong>: ${g.reason}</li>`).join('')}</ul>
    <h2>Celebration Ideas</h2>
    <ul>${data.celebrationIdeas.map(c => `<li><strong>${c.name}</strong>: ${c.reason}</li>`).join('')}</ul>
  `;
}

// ---------- My Friends list ----------
function renderFriendsList() {
  const filter = document.getElementById('filter-category').value;
  const friends = getFriends().filter(f => filter === 'All' || f.category === filter);
  const listDiv = document.getElementById('friends-list');

  if (friends.length === 0) {
    listDiv.innerHTML = "<p>No friends saved yet.</p>";
    return;
  }

listDiv.innerHTML = friends.map(f => `
  <div class="friend-card">
    ${f.photos && f.photos.length ? `<div class="photo-grid">${f.photos.map(p => `<img src="${p}" class="friend-photo">`).join('')}</div>` : ''}
    <h3>${f.name} <span class="category-tag">${f.category}</span></h3>
    <p><strong>Birthday:</strong> ${f.birthday} | <strong>Budget:</strong> $${f.budget}</p>
    ${f.phone ? `<p><strong>Phone:</strong> ${f.phone}</p>` : ''}
    ${f.email ? `<p><strong>Email:</strong> ${f.email}</p>` : ''}
    <p><strong>MBTI:</strong> ${f.mbti} | <strong>TMI:</strong> ${f.tmi}</p>
    <button onclick="generateCard(${f.id})">🎨 Generate Birthday Card</button>
    <button onclick="editFriend(${f.id})">✏️ Edit</button>
    <button onclick="deleteFriend(${f.id})">Delete</button>
  </div>
`).join('');

}

document.getElementById('filter-category').addEventListener('change', renderFriendsList);

function deleteFriend(id) {
  const friends = getFriends().filter(f => f.id !== id);
  saveFriends(friends);
  renderFriendsList();
}

async function generateCard(id) {
  const friend = getFriends().find(f => f.id === id);
  if (!friend) return;

  const modal = document.getElementById('card-modal');
  const cardDiv = document.getElementById('birthday-card');
  modal.style.display = 'flex';
  cardDiv.innerHTML = "<p>Designing your card...</p>";

  const prompt = `Create a short, warm, personalized birthday card message (2-3 sentences) for my friend named ${friend.name}, who is an ${friend.mbti} personality type. Some things about them: ${friend.tmi}.

Also suggest a color theme that fits their personality — pick two hex colors for a gradient background, and one emoji that represents them.

Respond ONLY with valid JSON in this exact format, no other text:
{
  "message": "...",
  "colorStart": "#hex",
  "colorEnd": "#hex",
  "emoji": "..."
}`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
    });

    const data = await response.json();
    const text = data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim();
    const card = JSON.parse(text);

    cardDiv.innerHTML = `
      <div class="generated-card" style="background: linear-gradient(135deg, ${card.colorStart}, ${card.colorEnd});">
        ${friend.photos && friend.photos.length ? `<img src="${friend.photos[0]}" class="card-photo">` : ''}
        <div class="card-emoji">${card.emoji}</div>
        <h2>Happy Birthday, ${friend.name}!</h2>
        <p>${card.message}</p>
      </div>
    `;
  } catch (err) {
    cardDiv.innerHTML = "<p>Something went wrong generating the card.</p>";
    console.error(err);
  }
}

document.getElementById('close-card').addEventListener('click', () => {
  document.getElementById('card-modal').style.display = 'none';
});

document.getElementById('download-card').addEventListener('click', () => {
  const card = document.querySelector('.generated-card');
  if (!card) return;
  html2canvas(card).then(canvas => {
    const link = document.createElement('a');
    link.download = 'birthday-card.png';
    link.href = canvas.toDataURL();
    link.click();
  });
});

// ---------- Upcoming Events ----------
function renderEvents() {
  const friends = getFriends();
  const today = new Date();

  const withNextBirthday = friends.map(f => {
    const [year, month, day] = f.birthday.split('-').map(Number);
    const bday = new Date(year, month - 1, day); // month is 0-indexed
    let next = new Date(today.getFullYear(), bday.getMonth(), bday.getDate());
    if (next < today) next.setFullYear(today.getFullYear() + 1);
    const daysAway = Math.ceil((next - today) / (1000 * 60 * 60 * 24));
    return { ...f, next, daysAway };
  }).sort((a, b) => a.next - b.next);

  const listDiv = document.getElementById('events-list');
  if (withNextBirthday.length === 0) {
    listDiv.innerHTML = "<p>No upcoming birthdays saved yet.</p>";
    return;
  }

  listDiv.innerHTML = withNextBirthday.map(f => `
    <div class="event-card">
      <h3>${f.name}'s Birthday 🎉</h3>
      <p>${f.next.toDateString()} — in ${f.daysAway} day${f.daysAway === 1 ? '' : 's'}</p>
      <p><span class="category-tag">${f.category}</span></p>
    </div>
  `).join('');
}

// ---------- Budget ----------
document.getElementById('save-annual-budget').addEventListener('click', () => {
  const val = document.getElementById('annual-budget').value;
  setAnnualBudget(val);
  renderBudget();
});

function renderBudget() {
  const annual = getAnnualBudget();
  document.getElementById('annual-budget').value = annual || '';

  const friends = getFriends();
  const spent = friends.reduce((sum, f) => sum + (f.budget || 0), 0);
  const remaining = annual - spent;

  document.getElementById('budget-summary').innerHTML = `
    <div class="budget-card">
      <p><strong>Annual Budget:</strong> $${annual.toFixed(2)}</p>
      <p><strong>Allocated to Friends:</strong> $${spent.toFixed(2)}</p>
      <p><strong>Remaining:</strong> $${remaining.toFixed(2)} ${remaining < 0 ? '⚠️ over budget' : ''}</p>
    </div>
  `;
}

document.getElementById('photo').addEventListener('change', function(e) {
  const files = Array.from(e.target.files).slice(0, 4);
  const container = document.getElementById('photo-preview-container');
  container.innerHTML = '';
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = function(event) {
      const img = document.createElement('img');
      img.src = event.target.result;
      img.className = 'photo-preview-thumb';
      container.appendChild(img);
    };
    reader.readAsDataURL(file);
  });
});

let editingId = null; // tracks whether we're editing vs creating

function editFriend(id) {
  const friend = getFriends().find(f => f.id === id);
  if (!friend) return;

  editingId = id;

  document.getElementById('name').value = friend.name;
  document.getElementById('category').value = friend.category;
  document.getElementById('mbti').value = friend.mbti;
  document.getElementById('tmi').value = friend.tmi;
  document.getElementById('birthday').value = friend.birthday;
  document.getElementById('budget').value = friend.budget;
  document.getElementById('phone').value = friend.phone || '';
  document.getElementById('email').value = friend.email || '';

  document.querySelector('.tab-btn[data-tab="add"]').click(); // switch to Add tab
  document.querySelector('#birthday-form button[type="submit"]').textContent = "Update Friend";
}
