import { useEffect, useState } from 'react';

// A console stays open overnight, so "Today" has to move on at midnight.
export function useNow() {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 60_000);

    return () => {
      clearInterval(timer);
    };
  }, []);

  return now;
}
