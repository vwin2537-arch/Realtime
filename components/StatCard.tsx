
import React from 'react';

interface StatCardProps {
  value: string | number;
  label: string;
  icon: React.ReactNode;
  borderColor: string;
  unit?: string;
  subValue?: string;
}

const StatCard: React.FC<StatCardProps> = ({ value, label, icon, borderColor, unit, subValue }) => {
  return (
    <div className={`bg-white rounded-xl shadow-sm border-t-4 ${borderColor} p-6 flex flex-col items-center justify-center transition-all hover:shadow-md`}>
      <div className="text-3xl font-bold text-gray-800 flex items-baseline gap-2">
        {value}
        {subValue && <span className="text-lg text-gray-400 font-normal">/{subValue}</span>}
        {unit && <span className="text-lg text-gray-500 font-normal ml-1">{unit}</span>}
      </div>
      <div className="mt-2 flex items-center gap-2 text-gray-600 font-medium">
        {icon}
        <span>{label}</span>
      </div>
    </div>
  );
};

export default StatCard;
