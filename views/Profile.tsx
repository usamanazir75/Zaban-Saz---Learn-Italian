
import React from 'react';
import { User, Settings, Award, Clock, Flame, BookOpen, CheckCircle, Target } from 'lucide-react';
import { UserProgress } from '../types';
import { COURSE_UNITS } from '../data/courseData';

interface ProfileProps {
  progress: UserProgress;
}

const Profile: React.FC<ProfileProps> = ({ progress }) => {
  // Calculate Stats
  let totalLessons = 0;
  let totalCompleted = 0;

  COURSE_UNITS.forEach(unit => {
    totalLessons += unit.lessons.length;
    unit.lessons.forEach(lesson => {
      if (progress.completedLessons.includes(lesson.id)) {
        totalCompleted++;
      }
    });
  });

  const percentComplete = Math.round((totalCompleted / totalLessons) * 100);
  const remainingLessons = totalLessons - totalCompleted;

  return (
    <div className="flex flex-col bg-slate-50 min-h-full pb-24 font-sans">
      {/* Header Profile Section */}
      <div className="bg-white pb-6 pt-6 px-6 rounded-b-3xl shadow-sm border-b border-gray-100">
        <div className="flex justify-between items-start mb-6">
           <h1 className="text-2xl font-bold text-gray-800">میرا پروفائل</h1>
           <button className="text-gray-400 bg-gray-50 p-2 rounded-full hover:bg-gray-100 transition">
             <Settings size={20} />
           </button>
        </div>
        
        <div className="flex items-center gap-5">
            <div className="w-20 h-20 bg-green-100 rounded-full border-4 border-white shadow-lg flex items-center justify-center text-green-600">
                <User size={40} />
            </div>
            <div>
                <h2 className="text-2xl font-bold text-gray-900">طالب علم</h2>
                <div className="flex items-center gap-2 mt-1">
                     <span className="text-sm font-bold bg-green-100 text-green-700 px-3 py-1 rounded-full">Level {progress.level}</span>
                     <span className="text-sm text-gray-500">شامل ہوئے: 2024</span>
                </div>
            </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
          
        {/* Main Progress Card */}
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
                <Target className="text-blue-500" />
                مجموعی کارکردگی
            </h3>
            
            <div className="flex items-center gap-6">
                <div className="relative w-24 h-24 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                        <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-gray-100" />
                        <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-blue-500" 
                            strokeDasharray={251.2} 
                            strokeDashoffset={251.2 - (251.2 * percentComplete) / 100} 
                            strokeLinecap="round"
                        />
                    </svg>
                    <span className="absolute text-xl font-bold text-gray-800">{percentComplete}%</span>
                </div>
                
                <div className="flex-1 space-y-3">
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">کل اسباق</span>
                        <span className="font-bold text-gray-800">{totalLessons}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">مکمل شدہ</span>
                        <span className="font-bold text-green-600">{totalCompleted}</span>
                    </div>
                     <div className="flex justify-between text-sm">
                        <span className="text-gray-500">باقی</span>
                        <span className="font-bold text-orange-500">{remainingLessons}</span>
                    </div>
                </div>
            </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center text-center gap-1">
                <Flame size={24} className="text-orange-500 mb-1" />
                <span className="text-2xl font-bold text-gray-800">{progress.streak}</span>
                <span className="text-xs text-gray-500 font-bold">دنوں کا تسلسل</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center text-center gap-1">
                <Award size={24} className="text-yellow-500 mb-1" />
                <span className="text-2xl font-bold text-gray-800">{progress.xp}</span>
                <span className="text-xs text-gray-500 font-bold">کل پوائنٹس (XP)</span>
            </div>
        </div>

        {/* Detailed Course Progress */}
        <div>
            <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
                <BookOpen className="text-purple-500" />
                کورس کی تفصیل
            </h3>
            <div className="space-y-3">
                {COURSE_UNITS.map((unit) => {
                    const unitTotal = unit.lessons.length;
                    const unitCompleted = unit.lessons.filter(l => progress.completedLessons.includes(l.id)).length;
                    const unitPercent = Math.round((unitCompleted / unitTotal) * 100);
                    
                    return (
                        <div key={unit.level} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                            <div className="flex justify-between items-center mb-2">
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-lg ${unit.color} text-white flex items-center justify-center font-bold text-sm shadow-md`}>
                                        {unit.level}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-gray-800 text-sm">{unit.title}</h4>
                                        <p className="text-xs text-gray-400">{unitCompleted} / {unitTotal} مکمل</p>
                                    </div>
                                </div>
                                {unitPercent === 100 ? (
                                    <CheckCircle className="text-green-500" size={20} />
                                ) : (
                                    <span className="text-xs font-bold text-gray-400">{unitPercent}%</span>
                                )}
                            </div>
                            {/* Progress Bar */}
                            <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                                <div 
                                    className={`h-full rounded-full ${unit.color} opacity-80`} 
                                    style={{ width: `${unitPercent}%` }}
                                ></div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>

      </div>
    </div>
  );
};

export default Profile;
