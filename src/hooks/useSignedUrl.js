import { useEffect, useState } from 'react';
import { getSignedPhotoUrl } from '../services/storageService.js';

/** Resolves a private meal-photos storage path to a temporary signed URL for display. */
export function useSignedUrl(path) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let active = true;
    if (!path) {
      setUrl(null);
      return undefined;
    }
    getSignedPhotoUrl(path)
      .then((signedUrl) => {
        if (active) setUrl(signedUrl);
      })
      .catch(() => {
        if (active) setUrl(null);
      });
    return () => {
      active = false;
    };
  }, [path]);

  return url;
}
