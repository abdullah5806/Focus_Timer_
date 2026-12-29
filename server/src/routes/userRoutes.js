import { Router } from 'express';
import { getUserProfile } from '../controllers/userController.js';
import {
  googleLogin,
  login,
  logout,
  register
} from '../controllers/authController.js';
import { optionalAuth } from '../middleware/optionalAuth.js';

const router = Router();

/**
 * @openapi
 * /api/users/auth/register:
 *   post:
 *     summary: Register an account with email and password
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, age, studyField, password]
 *             properties:
 *               name: { type: string, example: "Alex Student" }
 *               email: { type: string, format: email, example: "alex@example.com" }
 *               age: { type: integer, minimum: 13, maximum: 120, example: 20 }
 *               studyField: { type: string, example: "Computer Science" }
 *               password: { type: string, format: password, minLength: 8 }
 *     responses:
 *       201:
 *         description: Account created and signed in.
 *       400:
 *         description: Invalid registration details.
 *       409:
 *         description: Email is already registered.
 */
router.post('/auth/register', register);

/**
 * @openapi
 * /api/users/auth/login:
 *   post:
 *     summary: Sign in with email and password
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *     responses:
 *       200:
 *         description: Signed in successfully.
 *       401:
 *         description: Email or password is incorrect.
 */
router.post('/auth/login', login);

/**
 * @openapi
 * /api/users/auth/google:
 *   post:
 *     summary: Register or sign in with a Google ID token
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [credential]
 *             properties:
 *               credential: { type: string, description: Google Identity Services ID token }
 *               age: { type: integer, minimum: 13, maximum: 120 }
 *               studyField: { type: string }
 *     responses:
 *       200:
 *         description: Signed in successfully.
 *       201:
 *         description: Google account registered and signed in.
 *       400:
 *         description: Invalid token or missing profile details for a new account.
 */
router.post('/auth/google', googleLogin);

/**
 * @openapi
 * /api/users/auth/logout:
 *   post:
 *     summary: Sign out and revoke the current session
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Signed out successfully.
 *       401:
 *         description: No valid signed-in session.
 */
router.post('/auth/logout', optionalAuth, logout);

/**
 * @openapi
 * /api/users/profile:
 *   get:
 *     summary: Retrieve user profile
 *     description: Fetches current user stats including coins, streaks, and focus time.
 *     tags:
 *       - Users
 *     responses:
 *       200:
 *         description: User profile retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   example: "user-1"
 *                 coins:
 *                   type: integer
 *                   example: 120
 *                 streak:
 *                   type: integer
 *                   example: 4
 *                 totalFocusMins:
 *                   type: integer
 *                   example: 350
 *       500:
 *         description: Internal server error.
 */
router.get('/profile', optionalAuth, getUserProfile);

export default router;