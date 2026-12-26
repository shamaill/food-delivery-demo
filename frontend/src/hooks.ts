import { useEffect, useState } from 'react';
import { errorMessage } from './api';

/** Returns the part of the address after "#", such as "/cart". */
export function useHashPath(): string {
  const [path, setPath] = useState(readHashPath);

  useEffect(() => {
    const update = () => {
      setPath(readHashPath());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', update);
    return () => {
      window.removeEventListener('hashchange', update);
    };
  }, []);

  return path;
}

function readHashPath(): string {
  return window.location.hash.slice(1) || '/';
}

/** Loads data once, when the page opens. */
export function useLoad<T>(load: () => Promise<T>): { data: T | null; error: string | null } {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    load().then(setData, (reason: unknown) => {
      setError(errorMessage(reason));
    });
  }, []);

  return { data, error };
}

/** Runs one action at a time and keeps its error message for the page. */
export function useAction() {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = (action: () => Promise<void>) => {
    setIsBusy(true);
    setError(null);
    action()
      .catch((reason: unknown) => {
        setError(errorMessage(reason));
      })
      .finally(() => {
        setIsBusy(false);
      });
  };

  return { isBusy, error, run };
}
