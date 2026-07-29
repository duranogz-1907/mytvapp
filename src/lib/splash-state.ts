let _splashCompleted = false;

export function isSplashCompleted() {
  return _splashCompleted;
}

export function markSplashCompleted() {
  _splashCompleted = true;
}
