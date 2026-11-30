import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './Dashboard.css';

function Dashboard({ name, email, accessToken, onLogout }) {
  const [text, setText] = useState('');
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    let active = true;
    axios.get('/messages', { headers: { Authorization: `Bearer ${accessToken}` } })
      .then(response => { if (active) setMessages(response.data); })
      .catch(err => { if (active) setError(err.response?.data?.message || 'Could not load messages.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [accessToken]);

  async function postMessage(event) {
    event.preventDefault();
    if (!text.trim() || posting) return;
    setPosting(true);
    setError('');
    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const response = await axios.post('/messages', { name, text: text.trim() }, config);
      setMessages(previous => [response.data, ...previous].slice(0, 20));
      setText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not post message.');
    } finally {
      setPosting(false);
    }
  }
  return (
    <div className="dashboard">
      <h2>Welcome to Your Dashboard</h2>
      <div className="user-greeting">
        <h3>Hello, {name}! </h3>
        <p>You've successfully logged in with: {email}</p>
      </div>
      <div className="dashboard-content">
        <h3>Message Board</h3>
        <form onSubmit={postMessage}>
          <label htmlFor="board-message">Share a message</label>
          <input id="board-message" value={text} maxLength={500}
            onChange={event => setText(event.target.value)} required />
          <button type="submit" disabled={posting || !text.trim()}>{posting ? 'Posting...' : 'Post'}</button>
        </form>
        {error && <p role="alert">{error}</p>}
        {loading ? <p>Loading messages...</p> : messages.length === 0 ? <p>No messages yet.</p> : null}
        <ul className="message-list">
          {messages.map(message => <li key={message.id}>
            <strong>{message.name}</strong><p>{message.text}</p>
          </li>)}
        </ul>
      </div>
      <button className="logout-btn" onClick={onLogout}>
        Log Out
      </button>
    </div>
  );
}

export default Dashboard;
