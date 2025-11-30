
import React from 'react';
import { Star, Trophy, Lock } from 'lucide-react';
import { UserProgress } from '../types';
import { COURSE_UNITS } from '../data/courseData';

interface CourseMapProps {
  progress: UserProgress;
  startLesson: (level: string, topic: string) => void;
}

const CourseMap: React.FC<CourseMapProps> = ({ progress, startLesson }) => {
  return (
    <div className="flex flex-col bg-slate-50 min-h-full pb-24">
      {/* Top Stats Bar */}
      <div className="sticky top-0 z-20 bg-white border-b border-gray-200 p-3 px-6 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-2 text-yellow-500 font-bold">
            <Trophy size={20} fill="currentColor" />
            <span>{progress.xp} XP</span>
        </div>
        <div className="flex items-center gap-2 text-red-500 font-bold">
            <span className="text-xl">🔥</span>
            <span>{progress.streak}</span>
        </div>
        <div className="flex items-center gap-2 text-rose-500 font-bold">
            <Star size={20} fill="currentColor" />
            <span>{progress.hearts}</span>
        </div>
      </div>

      {/* Map Content */}
      <div className="flex flex-col items-center py-8 space-y-8 w-full max-w-md mx-auto">
        {COURSE_UNITS.map((unit, unitIdx) => (
          <div key={unit.level} className="w-full flex flex-col items-center">
            
            {/* Unit Header */}
            <div className={`w-11/12 rounded-2xl p-4 mb-6 text-white shadow-lg ${unit.color} flex justify-between items-center transform transition-transform hover:scale-[1.02]`}>
                <div>
                    <h3 className="font-bold text-xl">{unit.title}</h3>
                    <p className="text-white/90 text-sm">{unit.description}</p>
                </div>
                <div className="bg-white/20 p-2 rounded-lg">
                    <span className="font-bold text-lg">{unit.level}</span>
                </div>
            </div>

            {/* Path */}
            <div className="flex flex-col items-center space-y-6 relative w-full px-10">
                {unit.lessons.map((lesson, lessonIdx) => {
                   // Create a subtle zigzag pattern
                   const offset = lessonIdx % 2 === 0 ? 'translate-x-0' : (lessonIdx % 4 === 1 ? 'translate-x-8' : '-translate-x-8');
                   
                   // Check if completed
                   const isCompleted = progress.completedLessons.includes(lesson.id);
                   
                   // Simplified locking logic: Unlock if previous unit is started OR simple logic for demo
                   // For this demo, let's unlock everything for ease of testing, or keep simple logic
                   const isLocked = false; 

                   return (
                       <div key={lesson.id} className={`relative z-10 ${offset} group`}>
                           <button
                             onClick={() => !isLocked && startLesson(unit.level, lesson.topic)}
                             className={`w-20 h-20 rounded-full border-b-8 active:border-b-0 active:translate-y-2 transition-all flex items-center justify-center text-3xl shadow-lg relative
                                ${isCompleted
                                    ? 'bg-yellow-400 border-yellow-500 text-white'
                                    : isLocked 
                                        ? 'bg-gray-200 border-gray-300 text-gray-400 cursor-not-allowed' 
                                        : 'bg-white border-gray-200 hover:bg-gray-50 text-gray-800'
                                }`}
                           >
                               {isCompleted ? <Star fill="currentColor" size={32} /> : (isLocked ? <Lock size={24} /> : lesson.icon)}
                           </button>
                           <p className="text-center mt-2 font-bold text-gray-600 text-sm">{lesson.label}</p>
                       </div>
                   );
                })}
            </div>
          </div>
        ))}
        
        <div className="text-center p-8 text-gray-400">
            <p>مزید اسباق جلد آرہے ہیں!</p>
        </div>
      </div>
    </div>
  );
};

export default CourseMap;
