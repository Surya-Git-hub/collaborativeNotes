import { VALIDATION_RULES } from './constants';
// frontend/src/utils/helpers.ts
export const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
    if (diffInSeconds < 60) {
      return 'Just now';
    }
  
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
    }
  
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    }
  
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) {
      return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    }
  
    return date.toLocaleDateString();
  };
  
  export const truncateText = (text: string, maxLength: number): string => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };
  
  // frontend/src/utils/helpers.ts

// The new, improved debounce utility
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
) => {
  let timeoutId: NodeJS.Timeout | undefined;
  let latestArgs: Parameters<T> | undefined;

  const debounced = (...args: Parameters<T>) => {
    latestArgs = args;
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      if (latestArgs) {
        func(...latestArgs);
        latestArgs = undefined;
      }
    }, delay);
  };

  // Add the flush method
  debounced.flush = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    if (latestArgs) {
      func(...latestArgs);
      latestArgs = undefined;
    }
  };
  
  // Add a cancel method for cleanup
  debounced.cancel = () => {
      clearTimeout(timeoutId);
      latestArgs = undefined;
  }

  return debounced;
};
  

export const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };
  
  export const validateUsername = (username: string): boolean => {
    return (
      username.length >= VALIDATION_RULES.USERNAME.MIN_LENGTH &&
      username.length <= VALIDATION_RULES.USERNAME.MAX_LENGTH &&
      VALIDATION_RULES.USERNAME.PATTERN.test(username)
    );
  };
  
  export const validatePassword = (password: string): boolean => {
    return (
      password.length >= VALIDATION_RULES.PASSWORD.MIN_LENGTH &&
      VALIDATION_RULES.PASSWORD.PATTERN.test(password)
    );
  };