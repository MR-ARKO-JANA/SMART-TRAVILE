import React from 'react';
import { Sun } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ExploreTripCard = ({ image, title, price, description, season }) => {
  const navigate = useNavigate();
  const planUrl = `/plan?destination=${encodeURIComponent(title || '')}`;

  return (
    <div className="bg-white rounded-3xl p-4 shadow-card w-full flex flex-col h-full">
      <div className="relative w-full h-[160px] rounded-2xl overflow-hidden mb-4 cursor-pointer bg-blue-50 flex items-center justify-center" onClick={() => navigate(planUrl)}>
        {image ? (
          <img
            src={image}
            alt={title}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <span className="text-xs font-bold text-primary/60">{title}</span>
        )}
      </div>

      <div className="flex-1 flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-bold text-text-main text-lg cursor-pointer hover:text-primary transition" onClick={() => navigate(planUrl)}>
              {title}
            </h3>
            <span className="font-bold text-text-main text-sm">{price}</span>
          </div>

          <p className="text-xs text-text-muted leading-relaxed font-medium mb-3 line-clamp-2">
            {description}
          </p>
        </div>

        <div>
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-text-muted">
              <Sun className="w-3.5 h-3.5 text-amber-500" />
              Best: {season || 'Year-round'}
            </div>
          </div>

          <button
            onClick={() => navigate(planUrl)}
            className="w-full py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-sm cursor-pointer"
          >
            Plan Trip Here
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExploreTripCard;
