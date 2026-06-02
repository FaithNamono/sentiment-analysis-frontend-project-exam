import React, { useState, useEffect } from 'react';
import './App.css';

const API_URL = 'http://localhost:5000/api';

function App() {
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [stats, setStats] = useState({ total: 0, positive: 0, neutral: 0, negative: 0 });
  const [recentFeedback, setRecentFeedback] = useState([]);
  const [activeTab, setActiveTab] = useState('submit');
  const [error, setError] = useState(null);

  useEffect(() => {
    loadStats();
    loadRecentFeedback();
    const interval = setInterval(() => {
      loadStats();
      loadRecentFeedback();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    try {
      const response = await fetch(`${API_URL}/stats/summary`);
      const data = await response.json();
      if (data.success) {
        setStats(data);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadRecentFeedback = async () => {
    try {
      const response = await fetch(`${API_URL}/feedback/recent?limit=10`);
      const data = await response.json();
      if (data.success) {
        setRecentFeedback(data.feedback);
      }
    } catch (error) {
      console.error('Error loading feedback:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!feedback.trim()) {
      setError('Please enter your feedback');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setPrediction(null);

    try {
      const predictResponse = await fetch(`${API_URL}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback: feedback })
      });
      const prediction = await predictResponse.json();
      
      setPrediction(prediction);

      await fetch(`${API_URL}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedback: feedback })
      });

      setFeedback('');
      loadStats();
      loadRecentFeedback();

      setTimeout(() => {
        setPrediction(null);
      }, 5000);

    } catch (err) {
      console.error('Error:', err);
      setError('Failed to submit feedback. Please make sure the backend is running on port 5000');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  const getSentimentClass = (label) => {
    if (label === 'Positive') return 'positive';
    if (label === 'Neutral') return 'neutral';
    return 'negative';
  };

  const getSentimentEmoji = (label) => {
    if (label === 'Positive') return '😊';
    if (label === 'Neutral') return '😐';
    return '😞';
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>
            <span className="emoji">🎓</span>
            Student Feedback Sentiment Analysis System
          </h1>
          <p className="subtitle">
            Using Natural Language Processing to understand student opinions
          </p>
        </div>
      </header>

      <nav className="nav-tabs">
        <button 
          className={activeTab === 'submit' ? 'active' : ''} 
          onClick={() => setActiveTab('submit')}
        >
          📝 Submit Feedback
        </button>
        <button 
          className={activeTab === 'dashboard' ? 'active' : ''} 
          onClick={() => setActiveTab('dashboard')}
        >
          📊 Dashboard
        </button>
      </nav>

      <main className="main-content">
        {activeTab === 'submit' && (
          <div className="card">
            <h2>✍️ Submit Your Feedback</h2>
            <p className="instruction-text">
              Share your thoughts about the course, lecturer, facilities or learning experience.
            </p>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="feedback">Your Feedback:</label>
                <textarea
                  id="feedback"
                  rows="5"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Example: The lecturer explains concepts very clearly and the practical sessions are extremely helpful..."
                  disabled={isSubmitting}
                />
              </div>
              
              <button type="submit" className="btn-submit" disabled={isSubmitting}>
                {isSubmitting ? '🔍 Analyzing...' : '📤 Submit Feedback'}
              </button>
            </form>

            {error && (
              <div className="error-message">
                ❌ {error}
              </div>
            )}

            {prediction && (
              <div className={`prediction-result result-${prediction.sentiment_label?.toLowerCase()}`}>
                <div className="result-emoji">{prediction.sentiment_emoji}</div>
                <div className="result-text">
                  Sentiment: {prediction.sentiment_label}
                </div>
                <p className="result-message">
                  Your feedback has been recorded. Thank you!
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'dashboard' && (
          <>
            <div className="stats-grid">
              <div className="stat-card total">
                <h3>📊 Total Feedback</h3>
                <div className="stat-number">{stats.total || 0}</div>
              </div>
              <div className="stat-card positive">
                <h3>😊 Positive</h3>
                <div className="stat-number">{stats.positive || 0}</div>
                <small>{stats.positive_percentage || 0}%</small>
              </div>
              <div className="stat-card neutral">
                <h3>😐 Neutral</h3>
                <div className="stat-number">{stats.neutral || 0}</div>
                <small>{stats.neutral_percentage || 0}%</small>
              </div>
              <div className="stat-card negative">
                <h3>😞 Negative</h3>
                <div className="stat-number">{stats.negative || 0}</div>
                <small>{stats.negative_percentage || 0}%</small>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2>📋 Recent Student Feedback</h2>
                <button className="btn-refresh" onClick={() => { loadStats(); loadRecentFeedback(); }}>
                  🔄 Refresh
                </button>
              </div>

              {recentFeedback.length === 0 ? (
                <div className="empty-state">
                  <p>📭 No feedback submitted yet.</p>
                  <p>Be the first to share your thoughts!</p>
                </div>
              ) : (
                <div className="feedback-list">
                  {recentFeedback.map((feedback) => (
                    <div key={feedback.id} className="feedback-item">
                      <div className="feedback-header">
                        <span className="feedback-id">Feedback #{feedback.id}</span>
                        <span className={`sentiment-badge ${getSentimentClass(feedback.sentiment_label)}`}>
                          {getSentimentEmoji(feedback.sentiment_label)} {feedback.sentiment_label}
                        </span>
                      </div>
                      <div className="feedback-text">
                        "{feedback.feedback_text}"
                      </div>
                      <div className="feedback-timestamp">
                        Submitted: {formatDate(feedback.timestamp)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <footer className="app-footer">
        <p>
          Women's Institute of Technology and Innovation 
          <br />
          Nakatudde Harriet & Namono Faith | 2026
        </p>
      </footer>
    </div>
  );
}

export default App;