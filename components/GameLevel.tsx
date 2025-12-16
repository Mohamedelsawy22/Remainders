import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LevelConfig, Theme } from '../types';
import { getSmartFeedback } from '../services/geminiService';
import { Loader2, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';

interface GameLevelProps {
  levelConfig: LevelConfig;
  theme: Theme;
  onLevelComplete: (scoreToAdd: number) => void;
  currentScore: number;
}

const GameLevel: React.FC<GameLevelProps> = ({ levelConfig, theme, onLevelComplete, currentScore }) => {
  const { dividend, divisor } = levelConfig;
  
  // Logic State
  const [itemsInPool, setItemsInPool] = useState(dividend);
  const [itemsInGroups, setItemsInGroups] = useState<number[]>(new Array(divisor).fill(0));
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackType, setFeedbackType] = useState<'success' | 'error' | 'info'>('info');
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [attempts, setAttempts] = useState(0);

  // Reset state when level changes
  useEffect(() => {
    setItemsInPool(dividend);
    setItemsInGroups(new Array(divisor).fill(0));
    setFeedback(null);
    setFeedbackType('info');
    setAttempts(0);
  }, [dividend, divisor]);

  // Actions
  const handleAddToGroup = (groupIndex: number) => {
    if (itemsInPool > 0) {
      setItemsInPool(prev => prev - 1);
      setItemsInGroups(prev => {
        const newGroups = [...prev];
        newGroups[groupIndex]++;
        return newGroups;
      });
      setFeedback(null); // Clear old feedback on move
    }
  };

  const handleReturnToPool = (groupIndex: number) => {
    if (itemsInGroups[groupIndex] > 0) {
      setItemsInGroups(prev => {
        const newGroups = [...prev];
        newGroups[groupIndex]--;
        return newGroups;
      });
      setItemsInPool(prev => prev + 1);
      setFeedback(null);
    }
  };

  const handleCheckAnswer = async () => {
    setLoadingFeedback(true);
    const isGroupsEqual = itemsInGroups.every(count => count === itemsInGroups[0]);
    const isRemainderValid = itemsInPool < divisor;
    
    // Quick local validation first to save API calls for obvious stuff
    if (itemsInPool === dividend) {
        setFeedback("Start by clicking the groups to share the items!");
        setFeedbackType('info');
        setLoadingFeedback(false);
        return;
    }

    // Default AI response (will be overridden on success)
    let aiMessage = "";
    
    if (isGroupsEqual && isRemainderValid) {
        // Success Logic
        const quotient = itemsInGroups[0];
        const remainder = itemsInPool;
        aiMessage = `Correct! ${quotient} with ${remainder} left over.`;
        
        setFeedback(aiMessage);
        setFeedbackType('success');
        setLoadingFeedback(false);
        
        // Calculate score based on attempts (max 100, -10 per retry)
        const points = Math.max(10, 100 - (attempts * 10));
        setTimeout(() => onLevelComplete(points), 2500); // Slight delay to read the result
        return; 
    }

    // For incorrect answers, ask AI for a hint
    const aiResponse = await getSmartFeedback(dividend, divisor, itemsInGroups, itemsInPool);
    setFeedback(aiResponse.message);
    setLoadingFeedback(false);
    setFeedbackType('error');
    setAttempts(prev => prev + 1);
  };

  const handleReset = () => {
    setItemsInPool(dividend);
    setItemsInGroups(new Array(divisor).fill(0));
    setFeedback(null);
  };

  return (
    <div className={`flex flex-col h-full max-w-5xl mx-auto p-4 ${theme.bgColor} rounded-3xl shadow-xl transition-colors duration-500`}>
      {/* Header */}
      <header className="flex justify-between items-center mb-6 bg-white/60 p-4 rounded-2xl backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <div className="text-3xl font-bold text-slate-700">
            {dividend} <span className="text-slate-400">÷</span> {divisor}
          </div>
          <div className="hidden sm:block text-slate-500 text-sm font-medium">
             = ?
          </div>
        </div>
        <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">Score</span>
            <span className="text-2xl font-black text-amber-500">{currentScore}</span>
        </div>
      </header>

      {/* Main Game Area */}
      <div className="flex-1 flex flex-col gap-6 overflow-hidden">
        
        {/* The Pool (Dividend) */}
        <div className="relative min-h-[140px] max-h-[30vh] overflow-y-auto bg-white/50 border-2 border-dashed border-slate-300 rounded-3xl p-6 flex flex-col items-center justify-start transition-all">
           <div className="sticky top-0 bg-transparent z-10 w-full flex justify-start mb-2">
             <span className="bg-slate-100 text-slate-500 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
               Leftovers / Remainder: {itemsInPool}
             </span>
           </div>
           <div className="flex flex-wrap gap-2 justify-center content-start">
             <AnimatePresence mode='popLayout'>
               {Array.from({ length: itemsInPool }).map((_, i) => (
                 <motion.button
                   key={`pool-${i}`}
                   layoutId={`item-${i}`}
                   initial={{ scale: 0, opacity: 0 }}
                   animate={{ scale: 1, opacity: 1 }}
                   exit={{ scale: 0, opacity: 0 }}
                   className="text-4xl hover:scale-125 transition-transform cursor-pointer filter drop-shadow-sm select-none"
                   onClick={() => setFeedback("Click a group below to move items there!")}
                 >
                   {theme.itemEmoji}
                 </motion.button>
               ))}
               {itemsInPool === 0 && (
                 <motion.div 
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }}
                    className="text-slate-400 italic font-medium my-auto"
                 >
                    All {theme.itemName} distributed!
                 </motion.div>
               )}
             </AnimatePresence>
           </div>
        </div>

        {/* The Groups (Divisors) */}
        {/* Changed grid to flex wrap to handle larger divisors like 9 nicely */}
        <div className="flex flex-wrap justify-center gap-4 flex-1 content-start overflow-y-auto pb-4">
          {itemsInGroups.map((count, idx) => (
            <motion.div
              key={`group-${idx}`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`relative flex flex-col items-center justify-start pt-12 pb-4 px-2
                bg-white rounded-2xl border-b-4 border-slate-200 shadow-sm cursor-pointer 
                hover:border-${theme.accentColor.split('-')[1]}-300 hover:bg-${theme.accentColor.split('-')[1]}-50 transition-all
                w-[140px] min-h-[180px]
              `}
              onClick={() => handleAddToGroup(idx)}
            >
                {/* Group Header Icon */}
                <div className="absolute top-2 left-2 text-2xl opacity-50">{theme.groupEmoji}</div>
                
                {/* Count Badge */}
                <div className="absolute top-2 right-2 bg-slate-100 text-slate-600 w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm">
                    {count}
                </div>

                {/* Items in Group */}
                <div className="flex flex-wrap gap-1 justify-center content-start w-full h-full">
                    {Array.from({ length: count }).map((_, itemIdx) => (
                        <motion.button
                            key={`group-item-${idx}-${itemIdx}`}
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="text-xl hover:text-red-500 transition-colors"
                            onClick={(e) => {
                                e.stopPropagation(); // Prevent adding when trying to remove
                                handleReturnToPool(idx);
                            }}
                            title="Click to return to pool"
                        >
                            {theme.itemEmoji}
                        </motion.button>
                    ))}
                </div>
            </motion.div>
          ))}
        </div>

      </div>

      {/* Control Bar & Feedback */}
      <div className="mt-4 flex flex-col items-center gap-4">
        
        {/* Feedback Display */}
        <AnimatePresence mode="wait">
            {feedback && (
                <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className={`flex items-center gap-3 px-6 py-3 rounded-xl border-l-4 shadow-sm max-w-2xl w-full
                        ${feedbackType === 'success' ? 'bg-green-50 border-green-500 text-green-700' : 
                          feedbackType === 'error' ? 'bg-red-50 border-red-500 text-red-700' : 
                          'bg-blue-50 border-blue-500 text-blue-700'}`}
                >
                    {feedbackType === 'success' ? <CheckCircle2 className="w-6 h-6 shrink-0"/> : 
                     feedbackType === 'error' ? <AlertCircle className="w-6 h-6 shrink-0"/> : 
                     <div className="w-6 h-6 shrink-0 text-xl">💡</div>}
                    <p className="font-medium text-lg">{feedback}</p>
                </motion.div>
            )}
        </AnimatePresence>

        <div className="flex gap-4 w-full max-w-md">
            <button 
                onClick={handleReset}
                className="flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-slate-200 text-slate-600 font-bold hover:bg-slate-300 transition-colors"
            >
                <RefreshCw className="w-5 h-5" />
                Reset
            </button>
            <button 
                onClick={handleCheckAnswer}
                disabled={loadingFeedback}
                className={`flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-bold text-white shadow-lg transition-all
                    ${loadingFeedback ? 'bg-slate-400 cursor-wait' : `bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-200 hover:-translate-y-1 active:translate-y-0`}`}
            >
                {loadingFeedback ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Check Answer'}
            </button>
        </div>
      </div>
    </div>
  );
};

export default GameLevel;