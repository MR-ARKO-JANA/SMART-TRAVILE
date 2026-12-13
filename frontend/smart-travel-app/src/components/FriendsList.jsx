import React from 'react';
import { Users } from 'lucide-react';

const FriendsList = ({ travelers = [] }) => {
  return (
    <div className="bg-white rounded-3xl p-5 shadow-card w-full h-full flex flex-col">
      <h2 className="text-lg font-bold text-text-main mb-4 flex items-center gap-2">
        <Users className="w-4 h-4 text-primary" /> Community
      </h2>

      {travelers.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-center text-xs text-text-muted">
          No registered travelers yet.
        </div>
      ) : (
        <div className="flex flex-col gap-4 overflow-y-auto">
          {travelers.slice(0, 5).map((person) => (
            <div key={person.id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center shrink-0">
                  {person.name ? person.name.charAt(0).toUpperCase() : 'T'}
                </div>
                <div>
                  <h4 className="font-bold text-text-main text-sm leading-tight">{person.name}</h4>
                  <p className="text-xs text-text-muted font-medium">{person.location || 'India'}</p>
                </div>
              </div>
              <span className="text-[11px] text-text-muted font-medium">
                {person.created_at ? new Date(person.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : ''}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FriendsList;
