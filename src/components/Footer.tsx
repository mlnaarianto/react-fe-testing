import React from "react";

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm border-t border-slate-200/60 dark:border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <p className="text-sm text-center text-slate-500 dark:text-slate-400">
          &copy; {new Date().getFullYear()} RentalCar. All rights reserved.
        </p>
      </div>
    </footer>
  );
};