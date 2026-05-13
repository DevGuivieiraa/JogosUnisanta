const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json());

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const JWT_SECRET = process.env.JWT_SECRET;
const TOKEN_EXPIRY_MINUTES = 15;

function generateCode() {
  return String(Math.floor(10000 + Math.random() * 90000));
}

function codeExpiresAt() {
  return new Date(Date.now() + TOKEN_EXPIRY_MINUTES * 60 * 1000).toISOString();
}

function makeJWT(dbUser) {
  return jwt.sign(
    {
      sub: dbUser.id,
      email: dbUser.email,
      role: dbUser.role,
      name: dbUser.name,
      surname: dbUser.surname,
      preferredCourse: dbUser.preferredcourse,
      favoriteTeam: dbUser.favoriteteam,
      avatar: dbUser.avatar || null,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function sendConfirmationEmail(email, code) {
  try {
    await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: process.env.EMAILJS_SERVICE,
        template_id: process.env.EMAILJS_CONFIRM_TEMPLATE,
        user_id: process.env.EMAILJS_PUBLIC_KEY,
        accessToken: process.env.EMAILJS_PRIVATE_KEY,
        template_params: {
          email,
          passcode: code,
          time: `${TOKEN_EXPIRY_MINUTES} minutos`,
        },
      }),
    });
  } catch (err) {
    console.error('EmailJS error:', err);
  }
}

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'invalid' });
  }

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single();

  if (error || !data || !data.password) {
    return res.status(401).json({ error: 'invalid' });
  }

  const isValid = await bcrypt.compare(password, data.password);
  if (!isValid) {
    return res.status(401).json({ error: 'invalid' });
  }

  if (data.logintoken) {
    return res.status(403).json({ error: 'unconfirmed' });
  }

  res.json({ token: makeJWT(data) });
});

// GET /api/auth/me — verifica token e retorna token renovado com dados frescos
app.get('/api/auth/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token' });
  }

  let payload;
  try {
    payload = jwt.verify(authHeader.slice(7), JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', payload.email)
    .single();

  if (error || !data || data.logintoken) {
    return res.status(401).json({ error: 'User not found' });
  }

  res.json({ token: makeJWT(data) });
});

// POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
  const { email, name, surname, preferredCourse, favoriteTeam, password } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Dados inválidos' });
  }

  const hash = await bcrypt.hash(password, 10);
  const code = generateCode();

  const { error } = await supabase.from('users').insert([
    {
      email,
      name,
      surname,
      preferredcourse: preferredCourse,
      favoriteteam: favoriteTeam || '',
      password: hash,
      role: 'cliente',
      logintoken: code,
      logintoken_expires_at: codeExpiresAt(),
    },
  ]);

  if (error) {
    return res.status(400).json({ error: 'Email já cadastrado' });
  }

  await sendConfirmationEmail(email, code);
  res.json({ success: true, pendingEmail: email });
});

// POST /api/auth/confirm
app.post('/api/auth/confirm', async (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) {
    return res.status(400).json({ error: 'invalid' });
  }

  const { data, error } = await supabase
    .from('users')
    .select('logintoken, logintoken_expires_at')
    .eq('email', email)
    .single();

  if (error || !data) return res.status(400).json({ error: 'invalid' });
  if (data.logintoken !== code) return res.status(400).json({ error: 'invalid' });
  if (!data.logintoken_expires_at || new Date() > new Date(data.logintoken_expires_at)) {
    return res.status(400).json({ error: 'expired' });
  }

  const { error: updateError } = await supabase
    .from('users')
    .update({ logintoken: null })
    .eq('email', email);

  if (updateError) return res.status(500).json({ error: 'server error' });

  const { data: fullUser, error: fetchError } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single();

  if (fetchError || !fullUser) return res.status(500).json({ error: 'server error' });

  res.json({ token: makeJWT(fullUser) });
});

// POST /api/auth/resend
app.post('/api/auth/resend', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'invalid' });

  const { data, error } = await supabase
    .from('users')
    .select('logintoken')
    .eq('email', email)
    .single();

  if (error || !data || !data.logintoken) {
    return res.status(400).json({ error: 'invalid' });
  }

  const newCode = generateCode();

  const { error: updateError } = await supabase
    .from('users')
    .update({ logintoken: newCode, logintoken_expires_at: codeExpiresAt() })
    .eq('email', email);

  if (updateError) return res.status(500).json({ error: 'server error' });

  await sendConfirmationEmail(email, newCode);
  res.json({ success: true });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Backend rodando na porta ${PORT}`));
