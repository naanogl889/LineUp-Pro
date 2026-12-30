import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="pitch-gradient text-white py-6 px-4 shadow-lg">
      <div className="container mx-auto max-w-4xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/lineup-mark.svg" alt="LineUp Pro" className="h-11 w-11 rounded-xl shadow-lg ring-1 ring-white/15" />
          <div>
            <h1 className="text-xl font-bold tracking-tight">LineUp Pro</h1>
            <p className="text-xs text-emerald-100/70">Equipos equilibrados. Partido listo.</p>
          </div>
        </div>
      </div>
    </header>
  );
};
