import React from 'react';
import { Home, MessageCircle, User, BookOpen } from 'lucide-react';

interface NavigationProps {
  currentView: string;
  setView: (view: string) => void;
}

const Navigation: React.FC<NavigationProps> = ({ currentView, setView }) => {
  const navItems = [
    { id: 'learn', icon: <Home size={24} />, label: 'سبق' }, // Lesson
    { id: 'chat', icon: <MessageCircle size={24} />, label: 'بات چیت' }, // Chat
    { id: 'profile', icon: <User size={24} />, label: 'پروفائل' }, // Profile
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 pb-safe pt-2 px-6 h-20 flex justify-between items-start z-50">
      {navItems.map((item) => (
        <button
          key={item.id}
          onClick={() => setView(item.id)}
          className={`flex flex-col items-center gap-1 transition-colors ${
            currentView === item.id ? 'text-green-500' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          {item.icon}
          <span className="text-xs font-bold font-sans">{item.label}</span>
        </button>
      ))}
    </div>
  );
};

export default Navigation;