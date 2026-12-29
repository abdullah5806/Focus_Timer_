import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { prisma } from '../config/db.js';
import { createUserWorkspace } from '../services/userWorkspace.js';
import { toPublicUser } from '../utils/publicUser.js';

const scrypt = promisify(scryptCallback);
const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function validateProfile({ name, email, age, studyField }) {
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    return 'Name must be between 2 and 100 characters.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Please enter a valid email address.';
  }
  if (!Number.isInteger(age) || age < 13 || age > 120) {
    return 'Age must be a whole number between 13 and 120.';
  }
  if (typeof studyField !== 'string' || !studyField.trim() || studyField.trim().length > 100) {
    return 'Field of study must be between 1 and 100 characters.';
  }
  return null;
}

function validatePassword(password) {
  return typeof password === 'string' && password.length >= 8 && password.length <= 128
    ? null
    : 'Password must be between 8 and 128 characters.';
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = await scrypt(password, salt, 64);
  return `${salt}:${derivedKey.toString('hex')}`;
}

async function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string') return false;
  const [salt, hash] = storedHash.split(':');
  if (!salt || !/^[a-f0-9]{128}$/i.test(hash || '')) return false;

  const candidate = await scrypt(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return timingSafeEqual(candidate, expected);
}

function createRawToken() {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  return { token, tokenHash, expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS) };
}

async function createSession(user) {
  const tokenData = createRawToken();
  const session = await prisma.authSession.create({
    data: {
      tokenHash: tokenData.tokenHash,
      expiresAt: tokenData.expiresAt,
      userId: user.id
    }
  });

  return {
    token: tokenData.token,
    expiresAt: session.expiresAt,
    user: toPublicUser(user)
  };
}

async function createAccount(data) {
  const tokenData = createRawToken();
  const user = await prisma.$transaction(async (transaction) => {
    const createdUser = await transaction.user.create({ data });
    await createUserWorkspace(transaction, createdUser.id);
    await transaction.authSession.create({
      data: {
        tokenHash: tokenData.tokenHash,
        expiresAt: tokenData.expiresAt,
        userId: createdUser.id
      }
    });
    return createdUser;
  });

  return {
    token: tokenData.token,
    expiresAt: tokenData.expiresAt,
    user: toPublicUser(user)
  };
}

function handleUniqueConflict(error, res) {
  if (error?.code === 'P2002') {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  console.error('Authentication error:', error);
  return res.status(500).json({ error: 'Could not complete the authentication request.' });
}

export async function register(req, res) {
  const { name, email: rawEmail, age, studyField, password } = req.body || {};
  const email = normalizeEmail(rawEmail);
  const profileError = validateProfile({ name, email, age, studyField });
  if (profileError) return res.status(400).json({ error: profileError });

  const passwordError = validatePassword(password);
  if (passwordError) return res.status(400).json({ error: passwordError });

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

    const passwordHash = await hashPassword(password);
    const session = await createAccount({
      name: name.trim(),
      email,
      age,
      studyField: studyField.trim(),
      passwordHash,
      coins: 160,
      streak: 0,
      totalFocusMins: 0
    });
    return res.status(201).json(session);
  } catch (error) {
    return handleUniqueConflict(error, res);
  }
}

export async function login(req, res) {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;
  if (!email || typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }

    return res.json(await createSession(user));
  } catch (error) {
    console.error('login error:', error);
    return res.status(500).json({ error: 'Could not sign in right now.' });
  }
}

async function verifyGoogleCredential(credential) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return { error: 'Google sign-in is not configured on this server.', status: 503 };
  }

  let response;
  try {
    const url = new URL('https://oauth2.googleapis.com/tokeninfo');
    url.searchParams.set('id_token', credential);
    response = await fetch(url);
  } catch (error) {
    console.error('Google token verification request failed:', error);
    return { error: 'Google sign-in verification is temporarily unavailable.', status: 503 };
  }

  if (!response.ok) return { error: 'Google sign-in could not verify your account.', status: 401 };

  const identity = await response.json();
  const validIssuer = ['accounts.google.com', 'https://accounts.google.com'].includes(identity.iss);
  if (
    identity.aud !== clientId ||
    !validIssuer ||
    !Number.isFinite(Number(identity.exp)) ||
    Number(identity.exp) * 1000 <= Date.now() ||
    ![true, 'true'].includes(identity.email_verified) ||
    typeof identity.sub !== 'string' ||
    typeof identity.email !== 'string'
  ) {
    return { error: 'Google sign-in could not verify your account.', status: 401 };
  }

  return {
    identity: {
      googleId: identity.sub,
      email: normalizeEmail(identity.email),
      name: typeof identity.name === 'string' ? identity.name.trim().slice(0, 100) : ''
    }
  };
}

export async function googleLogin(req, res) {
  const { credential, age, studyField } = req.body || {};
  if (typeof credential !== 'string' || credential.length < 20 || credential.length > 10000) {
    return res.status(400).json({ error: 'A valid Google credential is required.' });
  }

  try {
    const verification = await verifyGoogleCredential(credential);
    if (verification.error) {
      return res.status(verification.status).json({ error: verification.error });
    }

    const { identity } = verification;
    let user = await prisma.user.findUnique({ where: { googleId: identity.googleId } });
    if (!user) {
      user = await prisma.user.findUnique({ where: { email: identity.email } });
      if (user) {
        if (user.googleId && user.googleId !== identity.googleId) {
          return res.status(409).json({ error: 'This email is connected to a different Google account.' });
        }
        user = await prisma.user.update({
          where: { id: user.id },
          data: { googleId: identity.googleId }
        });
      }
    }

    if (!user) {
      const profileError = validateProfile({
        name: identity.name || identity.email.split('@')[0],
        email: identity.email,
        age,
        studyField
      });
      if (profileError) {
        return res.status(400).json({
          error: 'Complete your age and field of study to create your account with Google.',
          details: profileError,
          requiresProfile: true
        });
      }

      const tokenData = createRawToken();
      user = await prisma.$transaction(async (transaction) => {
        const createdUser = await transaction.user.create({
          data: {
            name: identity.name || identity.email.split('@')[0],
            email: identity.email,
            age,
            studyField: studyField.trim(),
            googleId: identity.googleId,
            coins: 160,
            streak: 0,
            totalFocusMins: 0
          }
        });
        await createUserWorkspace(transaction, createdUser.id);
        await transaction.authSession.create({
          data: {
            tokenHash: tokenData.tokenHash,
            expiresAt: tokenData.expiresAt,
            userId: createdUser.id
          }
        });
        return createdUser;
      });

      return res.status(201).json({
        token: tokenData.token,
        expiresAt: tokenData.expiresAt,
        user: toPublicUser(user)
      });
    }

    return res.json(await createSession(user));
  } catch (error) {
    return handleUniqueConflict(error, res);
  }
}

export async function logout(req, res) {
  if (!req.auth?.sessionId) {
    return res.status(401).json({ error: 'You are not signed in.' });
  }

  try {
    await prisma.authSession.delete({ where: { id: req.auth.sessionId } });
    return res.json({ success: true });
  } catch (error) {
    console.error('logout error:', error);
    return res.status(500).json({ error: 'Could not sign out right now.' });
  }
}
