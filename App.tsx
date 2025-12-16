import React, { useState, useEffect } from 'react';
import GameLevel from './components/GameLevel';
import { LevelConfig, Theme } from './types';
import { fetchNewTheme } from './services/geminiService';
import { Sparkles, Trophy, Play, Star, ChevronLeft, ChevronRight, Settings, Save } from 'lucide-react';
import { motion } from 'framer-motion';

// Specific levels from user request
const LEVELS: LevelConfig[] = [
  { dividend: 18, divisor: 4, difficulty: 'medium' },
  { dividend: 22, divisor: 6, difficulty: 'medium' },
  { dividend: 31, divisor: 8, difficulty: 'hard' },
  { dividend: 32, divisor: 9, difficulty: 'hard' },
];

export default function App() {
  const [currentLevelIdx, setCurrentLevelIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState<'intro' | 'playing' | 'completed'>('intro');
  const [theme, setTheme] = useState<Theme | null>(null);
  
  // Edit Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [customLevel, setCustomLevel] = useState<LevelConfig | null>(null);
  const [editDividend, setEditDividend] = useState(12);
  const [editDivisor, setEditDivisor] = useState(3);

  // Initial Theme Load
  useEffect(() => {
    const loadTheme = async () => {
      const newTheme = await fetchNewTheme();
      setTheme(newTheme);
    };
    loadTheme();
  }, []);

  const activeLevel = customLevel || LEVELS[currentLevelIdx];

  const handleLevelComplete = async (points: number) => {
    setScore(prev => prev + points);
    
    if (!customLevel && currentLevelIdx + 1 < LEVELS.length) {
      // Normal progression
      if ((currentLevelIdx + 1) % 2 === 0) {
        const t = await fetchNewTheme();
        setTheme(t);
      }
      setCurrentLevelIdx(prev => prev + 1);
    } else if (customLevel) {
       // Just stay on custom level or maybe celebrate? 
       // For now, let's just let them enjoy the win state in GameLevel 
       // then they can use controls to move or edit.
    } else {
      setGameState('completed');
    }
  };

  const startGame = () => {
    setGameState('playing');
    setScore(0);
    setCurrentLevelIdx(0);
    setCustomLevel(null);
  };

  const handlePrevLevel = () => {
    if (currentLevelIdx > 0) {
        setCustomLevel(null);
        setCurrentLevelIdx(prev => prev - 1);
    }
  };

  const handleNextLevel = () => {
    if (currentLevelIdx < LEVELS.length - 1) {
        setCustomLevel(null);
        setCurrentLevelIdx(prev => prev + 1);
    }
  };

  const applyCustomLevel = () => {
      setCustomLevel({
          dividend: Number(editDividend),
          divisor: Number(editDivisor),
          difficulty: 'medium'
      });
      setIsEditing(false);
  };

  if (!theme) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-indigo-50">
            <div className="flex flex-col items-center gap-4 animate-pulse">
                <Sparkles className="w-12 h-12 text-indigo-400" />
                <p className="text-indigo-800 font-bold text-lg">Loading Game Assets...</p>
            </div>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-indigo-100 flex flex-col">
        
        {/* Intro Screen */}
        {gameState === 'intro' && (
            <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="max-w-lg w-full bg-white/10 backdrop-blur-md p-8 rounded-3xl border border-white/20 shadow-2xl text-center"
                >
                    <div className="mb-6 flex justify-center">
                        <div className="p-4 bg-white rounded-full shadow-lg">
                            <span className="text-6xl">🍕</span>
                        </div>
                    </div>
                    <h1 className="text-5xl font-black mb-4 tracking-tight drop-shadow-md">Remainder Rangers</h1>
                    <p className="text-xl mb-8 text-indigo-100 leading-relaxed">
                        Join the mission to divide items fairly! <br/>
                        Learn what happens when things don't fit perfectly.
                    </p>
                    
                    <button 
                        onClick={startGame}
                        className="group relative w-full bg-yellow-400 hover:bg-yellow-300 text-yellow-900 text-2xl font-black py-5 px-8 rounded-2xl transition-all hover:scale-105 shadow-xl hover:shadow-yellow-400/50"
                    >
                        <span className="flex items-center justify-center gap-3">
                            Start Adventure <Play className="w-8 h-8 fill-current" />
                        </span>
                    </button>
                    
                    <div className="mt-8 grid grid-cols-3 gap-4 text-sm font-medium text-indigo-200">
                        <div className="flex flex-col items-center gap-1">
                            <div className="bg-white/20 p-2 rounded-lg"><Star className="w-5 h-5" /></div>
                            <span>Earn Points</span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <div className="bg-white/20 p-2 rounded-lg"><Sparkles className="w-5 h-5" /></div>
                            <span>Fun Themes</span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <div className="bg-white/20 p-2 rounded-lg"><Trophy className="w-5 h-5" /></div>
                            <span>Master Math</span>
                        </div>
                    </div>
                </motion.div>
            </div>
        )}

        {/* Game Loop */}
        {gameState === 'playing' && (
            <>
                <div className="flex-1 p-4 md:p-8 flex flex-col overflow-hidden">
                    <div className="flex-1 min-h-0">
                        <GameLevel 
                            levelConfig={activeLevel} 
                            theme={theme}
                            onLevelComplete={handleLevelComplete}
                            currentScore={score}
                        />
                    </div>
                </div>

                {/* Control Panel */}
                <div className="bg-white border-t border-slate-200 p-4 shadow-lg z-10">
                    <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
                        
                        {/* Level Navigation */}
                        <div className="flex items-center gap-2">
                             <button 
                                onClick={handlePrevLevel}
                                disabled={currentLevelIdx === 0 || !!customLevel}
                                className="p-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
                             >
                                <ChevronLeft className="w-6 h-6" />
                             </button>
                             <div className="text-sm font-bold text-slate-500 px-2 min-w-[100px] text-center">
                                 {customLevel ? 'Custom' : `Level ${currentLevelIdx + 1} / ${LEVELS.length}`}
                             </div>
                             <button 
                                onClick={handleNextLevel}
                                disabled={currentLevelIdx === LEVELS.length - 1 || !!customLevel}
                                className="p-2 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
                             >
                                <ChevronRight className="w-6 h-6" />
                             </button>
                        </div>

                        {/* Edit Toggle */}
                        <div className="flex items-center gap-2">
                            {isEditing ? (
                                <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
                                    <input 
                                        type="number" 
                                        value={editDividend}
                                        onChange={(e) => setEditDividend(Math.max(1, parseInt(e.target.value) || 0))}
                                        className="w-16 px-2 py-1 rounded border border-slate-300 text-center"
                                        placeholder="18"
                                    />
                                    <span className="font-bold text-slate-400">÷</span>
                                    <input 
                                        type="number" 
                                        value={editDivisor}
                                        onChange={(e) => setEditDivisor(Math.max(1, parseInt(e.target.value) || 0))}
                                        className="w-16 px-2 py-1 rounded border border-slate-300 text-center"
                                        placeholder="4"
                                    />
                                    <button 
                                        onClick={applyCustomLevel}
                                        className="bg-indigo-600 text-white p-1.5 rounded hover:bg-indigo-700"
                                    >
                                        <Save className="w-4 h-4" />
                                    </button>
                                    <button 
                                        onClick={() => setIsEditing(false)}
                                        className="text-slate-400 p-1.5 hover:text-slate-600"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            ) : (
                                <button 
                                    onClick={() => {
                                        setEditDividend(activeLevel.dividend);
                                        setEditDivisor(activeLevel.divisor);
                                        setIsEditing(true);
                                    }}
                                    className="flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-indigo-600 px-3 py-2 rounded-lg hover:bg-indigo-50 transition-colors"
                                >
                                    <Settings className="w-4 h-4" />
                                    Edit Question
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </>
        )}

        {/* Completion Screen */}
        {gameState === 'completed' && (
            <div className="flex-1 flex items-center justify-center p-6 bg-gradient-to-b from-teal-400 to-emerald-600 text-white">
                <motion.div 
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="max-w-md w-full bg-white text-slate-800 p-8 rounded-3xl shadow-2xl text-center"
                >
                    <Trophy className="w-24 h-24 text-yellow-500 mx-auto mb-6 drop-shadow-md" />
                    <h2 className="text-4xl font-black mb-2 text-slate-800">Mission Complete!</h2>
                    <p className="text-slate-500 mb-8 text-lg">You've mastered the art of remainders.</p>
                    
                    <div className="bg-slate-100 rounded-2xl p-6 mb-8">
                        <div className="text-sm text-slate-500 font-bold uppercase tracking-wider mb-1">Final Score</div>
                        <div className="text-6xl font-black text-indigo-600">{score}</div>
                    </div>

                    <button 
                        onClick={startGame}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl transition-all hover:scale-105"
                    >
                        Play Again
                    </button>
                </motion.div>
            </div>
        )}
    </div>
  );
}