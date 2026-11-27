'use client';

import React, { useEffect, useState } from 'react';
import flagsmith from '@flagsmith/flagsmith';
import { FlagsmithProvider } from '@flagsmith/flagsmith/react';

export function Providers({ children }: { children: React.ReactNode }) {
  const [identity, setIdentity] = useState<string | null>(null);

  useEffect(() => {
    // Generate or restore a unique developer identity so Flagsmith joins exposures + conversions
    let storedId = localStorage.getItem('dev_experiment_uid');
    if (!storedId) {
      storedId = `dev_${Math.random().toString(36).substring(2, 10)}`;
      localStorage.setItem('dev_experiment_uid', storedId);
    }
    setIdentity(storedId);
  }, []);

  if (!identity) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        Initializing Flagsmith Experiment...
      </div>
    );
  }

  return (
    <FlagsmithProvider
      flagsmith={flagsmith}
      options={{
        environmentID:
          process.env.NEXT_PUBLIC_FLAGSMITH_ENV_ID || 'fvzn42omu9NtpvhgpdzTWT',
        identity,
        enableEvents: true,
      }}
    >
      {children}
    </FlagsmithProvider>
  );
}