const authErrorKeys = {
  INVALID_CREDENTIALS: 'auth.invalidCredentials',
  INVALID_REGISTRATION: 'auth.invalidRegistration',
  EMAIL_IN_USE: 'auth.emailInUse',
  PHONE_IN_USE: 'auth.phoneInUse',
  INVALID_ROLE: 'roleSwitcher.error',
};

export function getAuthErrorKey(error, fallbackKey) {
  return authErrorKeys[error?.code] || fallbackKey;
}
