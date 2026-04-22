const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const CLIENT_ID = 'cf3b6a801f3f49d1a4d68b31c8026a7b';
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI || 'https://tuneshare-backend.onrender.com/callback';

// Step 1 — redirect user to Spotify login
app.get('/login', (req, res) => {
  const scope = 'user-read-currently-playing user-read-playback-state';
  const authUrl = `https://accounts.spotify.com/authorize?client_id=${CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=${encodeURIComponent(scope)}`;
  res.redirect(authUrl);
});

// Step 2 — Spotify redirects back here with a code
app.get('/callback', async (req, res) => {
  const code = req.query.code;

  try {
    const response = await axios.post(
      'https://accounts.spotify.com/api/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64')}`,
        },
      }
    );

    const { access_token, refresh_token } = response.data;
    res.redirect(`tuneshare://callback?access_token=${access_token}&refresh_token=${refresh_token}`);
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).send('Authentication failed');
  }
});

// Step 3 — refresh token endpoint
app.post('/refresh', async (req, res) => {
  const { refresh_token } = req.body;

  try {
    const response = await axios.post(
      'https://accounts.spotify.com/api/token',
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64')}`,
        },
      }
    );

    res.json({ access_token: response.data.access_token });
  } catch (err) {
    res.status(500).json({ error: 'Refresh failed' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`TuneShare backend running on port ${PORT}`));
