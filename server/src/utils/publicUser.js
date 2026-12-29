export function toPublicUser(user) {
  if (!user) return user;
  const { passwordHash, googleId, ...publicUser } = user;
  return publicUser;
}
