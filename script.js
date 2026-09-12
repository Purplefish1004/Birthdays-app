const API_KEY = "AQ.Ab8RN6I8REzTKfRsUwytq7y_lk6BW0x2vJL8U6DNuhrKfWBNrg";

document.getElementById('birthday-form').addEventListener('submit', async function(e) {
  e.preventDefault();

  const mbti = document.getElementById('mbti').value;
  const tmi = document.getElementById('tmi').value;
  const birthday = document.getElementById('birthday').value;
  const budget = document.getElementById('budget').value;

  document.getElementById('results').innerHTML = "<p>Thinking...</p>";

  const prompt = `My friend is an ${mbti} personality type. Some things about them: ${tmi}. Their birthday is ${birthday}. My budget is $${budget}.

Give me gift ideas and birthday celebration ideas. Respond ONLY with valid JSON in this exact format, no other text:
{
  "giftIdeas": [{"name": "...", "reason": "..."}],
  "celebrationIdeas": [{"name": "...", "reason": "..."}]
}`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const data = await response.json();
    const text = data.candidates[0].content.parts[0].text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(text);
    displayResults(parsed);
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