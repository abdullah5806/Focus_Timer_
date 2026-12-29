import { prisma } from '../config/db.js';

export const GUEST_USER_ID = 'user-1';

export function getCurrentUserId(req) {
  return req.auth?.userId || GUEST_USER_ID;
}

export function getCurrentUser(req, options = {}) {
  return prisma.user.findUnique({
    where: { id: getCurrentUserId(req) },
    ...options
  });
}
