
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { LESSONS, SUB_LESSONS, VOCABULARY_DATA, GIAO_TIEP_URLS } from './constants';
import type { Lesson, VocabularyWord } from './types';

// Make TypeScript aware of the HanziWriter library loaded from the CDN
declare const HanziWriter: any;

// --- Authentication Data ---
const USERS = [
  { username: 'admin', password: '9916', expiration: '2099-01-01' },
  { username: '3t01snnm', password: 'bachai', expiration: '2026-01-01' },
  { username: '3t02aydf', password: 'bachai', expiration: '2026-02-01' },
  { username: '3t03mdnd', password: 'bachai', expiration: '2026-03-01' },
  { username: '3t04msan', password: 'bachai', expiration: '2026-04-01' },
  { username: '3t05azdm', password: 'bachai', expiration: '2026-05-01' },
  { username: '3t06dsem', password: 'bachai', expiration: '2026-06-01' },
  { username: '3t07dspv', password: 'bachai', expiration: '2026-07-01' },
  { username: '3t08rmcg', password: 'bachai', expiration: '2026-08-01' },
  { username: '3t09pxfr', password: 'bachai', expiration: '2026-09-01' },
  { username: '3t10ksbe', password: 'bachai', expiration: '2026-10-01' },
  { username: '3t11snem', password: 'bachai', expiration: '2026-11-01' },
  { username: '3t12xsfk', password: 'bachai', expiration: '2026-12-01' },
];

// --- UI Components ---

interface LessonButtonProps {
  lesson: Lesson;
  onClick: (id: number) => void;
  isActive: boolean;
}

const LessonButton: React.FC<LessonButtonProps> = ({ lesson, onClick, isActive }) => {
  const activeClasses = isActive 
    ? 'bg-orange-600 ring-4 ring-offset-4 ring-orange-400 ring-offset-gray-100 scale-110' 
    : 'bg-orange-500 hover:bg-orange-600 transform hover:scale-105';

  return (
    <button
      onClick={() => onClick(lesson.id)}
      className={`
        flex-shrink-0 h-10 sm:h-12 px-4 rounded-full flex items-center justify-center 
        font-bold text-xs sm:text-base text-white shadow-lg transition-all duration-300 ease-in-out
        focus:outline-none focus:ring-4 focus:ring-orange-400 focus:ring-opacity-75 whitespace-nowrap
        ${activeClasses}
      `}
      aria-pressed={isActive}
    >
      {lesson.name.replace('B', 'Bài ')}
    </button>
  );
};

interface SubLessonButtonProps {
  label: string;
  onClick: (label: string) => void;
  isActive: boolean;
}

const SubLessonButton: React.FC<SubLessonButtonProps> = ({ label, onClick, isActive }) => {
    const activeClasses = isActive
    ? 'bg-green-600 ring-2 ring-offset-2 ring-green-400 ring-offset-gray-100'
    : 'bg-green-500 hover:bg-green-600';

  return (
    <button
      onClick={() => onClick(label)}
      className={`
        flex-shrink-0 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg font-semibold text-white shadow-md transition-all 
        text-sm sm:text-base
        duration-300 ease-in-out transform hover:-translate-y-1
        focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-opacity-75
        ${activeClasses}
      `}
      aria-pressed={isActive}
    >
      {label}
    </button>
  );
};

interface HanziWriterModalProps {
  char: string | null;
  onClose: () => void;
}

const HanziWriterModal: React.FC<HanziWriterModalProps> = ({ char, onClose }) => {
  const writerRef = useRef<any>(null);
  const targetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (char && targetRef.current) {
      targetRef.current.innerHTML = ''; 
      writerRef.current = HanziWriter.create(targetRef.current, char, {
        width: 250,
        height: 250,
        padding: 5,
        showOutline: true,
        strokeAnimationSpeed: 1.2,
        delayBetweenStrokes: 150,
        strokeColor: '#f97316',
        radicalColor: '#38bdf8',
      });
      writerRef.current.animateCharacter();
    }
  }, [char]);

  if (!char) return null;

  const handleAnimate = () => writerRef.current?.animateCharacter();
  const handleQuiz = () => writerRef.current?.quiz();

  return (
    <div 
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-fade-in-fast"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div 
        className="bg-white rounded-2xl p-6 sm:p-8 shadow-2xl flex flex-col items-center gap-6 border-2 border-orange-400 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div ref={targetRef} className="bg-white rounded-lg"></div>
        <div className="flex gap-4">
           <button onClick={handleAnimate} className="px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg transition-colors">Tập viết lại</button>
           <button onClick={handleQuiz} className="px-6 py-2 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-lg transition-colors">Luyện tập</button>
        </div>
        <button 
          onClick={onClose} 
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-800 transition-colors"
          aria-label="Đóng"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>
    </div>
  );
};


interface VocabularyListProps {
  words: VocabularyWord[];
  onCharClick: (char: string) => void;
}

const VocabularyList: React.FC<VocabularyListProps> = ({ words, onCharClick }) => {
  const [isPracticeMode, setIsPracticeMode] = useState(false);
  const [revealedWordId, setRevealedWordId] = useState<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);

  const handlePlaySound = useCallback((text: string) => {
    if (!window.speechSynthesis) {
      alert('Trình duyệt của bạn không hỗ trợ phát âm thanh.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }, []);

  const isHanzi = (char: string) => /[\u4e00-\u9fff]/.test(char);
  
  const handleRevealWord = useCallback((word: VocabularyWord) => {
    if (!isPracticeMode) return;

    if (revealTimerRef.current) {
        clearTimeout(revealTimerRef.current);
    }

    setRevealedWordId(word.id);
    handlePlaySound(word.char);

    revealTimerRef.current = window.setTimeout(() => {
        setRevealedWordId(null);
    }, 5000);
  }, [isPracticeMode, handlePlaySound]);

  useEffect(() => {
    // Reset practice mode when words change
    setIsPracticeMode(false);
    setRevealedWordId(null);
    if (revealTimerRef.current) {
      clearTimeout(revealTimerRef.current);
    }
    return () => {
      if (revealTimerRef.current) {
        clearTimeout(revealTimerRef.current);
      }
    };
  }, [words]);


  return (
     <div className="w-full text-left flex flex-col flex-grow relative pt-0 overflow-hidden">
      <div className="absolute top-0 right-0 z-20">
        <button
          onClick={() => setIsPracticeMode(prev => !prev)}
          className="px-4 py-1 bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold rounded-bl-xl shadow-md transition-transform transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-opacity-75"
          aria-live="polite"
        >
          {isPracticeMode ? 'Hiện' : 'Ẩn'}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-x-4 px-4 py-2 font-bold text-orange-500 border-b-2 border-orange-300 flex-shrink-0 mt-8">
        <span className={`${isPracticeMode ? 'opacity-0' : 'opacity-100'} transition-opacity`}>Chữ Hán</span>
        <span className={`${isPracticeMode ? 'opacity-0' : 'opacity-100'} transition-opacity`}>Pinyin</span>
        <span>Nghĩa</span>
      </div>
      <div className="flex-grow overflow-y-auto custom-scrollbar pr-2 -mr-2">
        {words.map((word) => {
          const isRevealed = revealedWordId === word.id;
          const isHidden = isPracticeMode && !isRevealed;

          return (
            <div
              key={word.id}
              onClick={() => !isPracticeMode && handlePlaySound(word.char)}
              className="grid grid-cols-3 gap-x-4 items-center px-4 py-3 border-b border-gray-200 hover:bg-orange-50 transition-colors duration-200 rounded-md"
              role={!isPracticeMode ? "button" : undefined}
              tabIndex={!isPracticeMode ? 0 : -1}
              aria-label={!isPracticeMode ? `Phát âm và xem chi tiết từ ${word.char}` : undefined}
            >
              <div className={`flex flex-wrap transition-opacity duration-300 ${isHidden ? 'opacity-0' : 'opacity-100'}`}>
                {word.char.split('').map((char, index) => {
                  const canAnimate = isHanzi(char);
                  return (
                    <span
                      key={index}
                      onClick={(e) => {
                        if (canAnimate) {
                          e.stopPropagation();
                          onCharClick(char);
                        }
                      }}
                      className={`font-semibold text-lg text-gray-800 ${canAnimate ? 'cursor-pointer hover:text-orange-500 transition-colors' : 'cursor-default'}`}
                      role={canAnimate ? "button" : undefined}
                      tabIndex={canAnimate ? 0 : -1}
                      aria-label={canAnimate ? `Tập viết chữ ${char}` : undefined}
                    >
                      {char}
                    </span>
                  );
                })}
              </div>
              <span className={`text-gray-500 transition-opacity duration-300 ${isHidden ? 'opacity-0' : 'opacity-100'}`}>{word.pinyin}</span>
              <span 
                className={`text-gray-700 ${isPracticeMode ? 'cursor-pointer' : ''}`}
                onClick={() => handleRevealWord(word)}
                role={isPracticeMode ? "button" : undefined}
                tabIndex={isPracticeMode ? 0 : -1}
                aria-label={isPracticeMode ? `Hiển thị chữ Hán và pinyin cho "${word.vi}"` : undefined}
              >
                {word.vi}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface TypingExerciseProps {
  words: VocabularyWord[];
  type: 'Gõ từ mới' | 'Gõ bài khóa';
}

const TypingExercise: React.FC<TypingExerciseProps> = ({ words, type }) => {
  const [shuffledWords, setShuffledWords] = useState<VocabularyWord[]>([]);
  const [userInputs, setUserInputs] = useState<Record<number, string>>({});
  const [score, setScore] = useState(0);

  const shuffleAndReset = useCallback(() => {
    let list = [...words];
    // Don't shuffle for 'Gõ bài khóa' to preserve sentence order
    if (type !== 'Gõ bài khóa') {
      list.sort(() => Math.random() - 0.5);
    }
    setShuffledWords(list);
    setUserInputs({});
    setScore(0);
  }, [words, type]);

  useEffect(() => {
    shuffleAndReset();
  }, [shuffleAndReset]);

  useEffect(() => {
    let currentScore = 0;
    shuffledWords.forEach(word => {
      const input = userInputs[word.id];
      if (input === undefined || input === '') {
        // Untouched, 0 points
      } else if (input === word.char) {
        currentScore += 1; // Correct, +1
      } else if (!word.char.startsWith(input)) {
        currentScore -= 1; // Incorrect typo, -1
      }
      // Partial match but correct prefix -> 0 points (neutral)
    });
    setScore(currentScore);
  }, [userInputs, shuffledWords]);

  const handleInputChange = (wordId: number, value: string) => {
    setUserInputs(prev => ({ ...prev, [wordId]: value.trim() }));
  };

  const getInputClassName = (word: VocabularyWord, inputValue: string | undefined) => {
    if (!inputValue || inputValue === '') {
      return 'border-gray-300 focus:border-orange-500 focus:ring-orange-500';
    }
    if (inputValue === word.char) {
      return 'border-green-500 bg-green-50 text-green-700 ring-2 ring-green-500';
    }
    if (!word.char.startsWith(inputValue)) {
       return 'border-red-500 bg-red-50 text-red-700 ring-2 ring-red-500';
    }
    return 'border-gray-300 focus:border-orange-500 focus:ring-orange-500';
  };

  const isHanziPrompt = type === 'Gõ bài khóa';

  return (
    <div className="w-full text-left flex flex-col flex-grow overflow-hidden">
      <div className="text-center mb-4 flex-shrink-0">
        <p className="text-lg font-bold text-gray-700">
          Điểm: <span className={`transition-colors duration-300 ${score > 0 ? 'text-green-600' : score < 0 ? 'text-red-600' : 'text-sky-600'}`}>{score}</span>
        </p>
      </div>

      <div className="flex-grow overflow-y-auto space-y-6 custom-scrollbar pr-3 -mr-3">
        {shuffledWords.map((word) => (
          <div key={word.id} className="grid grid-cols-1 gap-2">
            <label 
              htmlFor={`word-${word.id}`} 
              className={`
                ${isHanziPrompt 
                  ? 'text-left text-lg font-semibold text-sky-700' 
                  : 'text-left text-lg text-gray-600'}
              `}
            >
              {isHanziPrompt ? word.char : word.vi}
            </label>
            <input
              id={`word-${word.id}`}
              type="text"
              value={userInputs[word.id] || ''}
              onChange={(e) => handleInputChange(word.id, e.target.value)}
              className={`
                w-full p-3 bg-white border-2 rounded-lg text-gray-800 text-xl
                transition-all duration-300 focus:outline-none focus:ring-2
                ${isHanziPrompt ? 'text-left' : ''}
                ${getInputClassName(word, userInputs[word.id])}
              `}
              autoComplete="off"
              aria-label={`Nhập chữ Hán cho "${isHanziPrompt ? word.char : word.vi}"`}
            />
          </div>
        ))}
      </div>
      <div className="mt-6 text-center flex-shrink-0">
        <button
          onClick={shuffleAndReset}
          className="px-4 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-lg shadow transition-transform transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-opacity-75"
        >
          Làm lại
        </button>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginMsg, setLoginMsg] = useState('');

  const [selectedLessonId, setSelectedLessonId] = useState<number>(1);
  const [selectedSubLesson, setSelectedSubLesson] = useState<string>('Từ mới');
  const [writingChar, setWritingChar] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = USERS.find(u => u.username === username && u.password === password);
    if (!user) {
      setLoginMsg('Sai thông tin đăng nhập');
      return;
    }
    const now = new Date();
    const exp = new Date(user.expiration);
    if (now > exp) {
      setLoginMsg('Tài khoản đã hết hạn');
      return;
    }
    setIsAuthenticated(true);
    setLoginMsg('');
  };

  if (!isAuthenticated) {
     return (
       <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
         <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-xl space-y-6">
           <h2 className="text-3xl font-bold text-center text-orange-600">Đăng Nhập</h2>
           {loginMsg && <div className="text-red-500 text-center bg-red-50 p-2 rounded">{loginMsg}</div>}
           <form onSubmit={handleLogin} className="space-y-4">
             <div>
               <label className="block text-gray-700 font-medium mb-1">Tài khoản</label>
               <input type="text" value={username} onChange={e=>setUsername(e.target.value)} className="w-full border border-gray-300 px-4 py-2 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
             </div>
             <div>
               <label className="block text-gray-700 font-medium mb-1">Mật khẩu</label>
               <input type="password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full border border-gray-300 px-4 py-2 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none" />
             </div>
             <button type="submit" className="w-full bg-orange-600 text-white font-bold py-3 rounded-lg hover:bg-orange-700 transition-colors">Vào Học</button>
           </form>
         </div>
       </div>
     )
  }

  const lessonData = VOCABULARY_DATA[`B${selectedLessonId}`];
  const words = lessonData ? lessonData[selectedSubLesson] : [];
  const giaoTiepUrl = GIAO_TIEP_URLS[selectedLessonId];

  return (
    <div className="flex flex-col h-screen bg-gray-50 text-gray-900 font-sans overflow-hidden">
       {/* Header */}
       <header className="bg-white shadow-sm z-10 flex-shrink-0">
         <div className="flex justify-between items-center px-4 py-2 border-b border-gray-100">
            <h1 className="font-bold text-lg text-orange-600">Tiếng Trung Bắc Hải</h1>
            <button onClick={() => setIsAuthenticated(false)} className="text-sm text-gray-500 hover:text-orange-600">Thoát</button>
         </div>
         <div className="overflow-x-auto no-scrollbar py-2 px-4 flex gap-2">
            {LESSONS.map(l => (
              <LessonButton key={l.id} lesson={l} isActive={l.id === selectedLessonId} onClick={setSelectedLessonId} />
            ))}
         </div>
       </header>

       <main className="flex-grow flex flex-col p-2 sm:p-4 overflow-hidden max-w-4xl mx-auto w-full">
         <div className="flex flex-wrap gap-2 mb-4 justify-center">
            {SUB_LESSONS.map(sub => (
              <SubLessonButton key={sub} label={sub} isActive={sub === selectedSubLesson} onClick={setSelectedSubLesson} />
            ))}
         </div>

         <div className={`flex-grow bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden flex flex-col relative ${selectedSubLesson === 'Giao tiếp' ? 'p-0' : 'p-4'}`}>
             {selectedSubLesson === 'Từ mới' && <VocabularyList words={words} onCharClick={setWritingChar} />}
             {(selectedSubLesson === 'Gõ từ mới' || selectedSubLesson === 'Gõ bài khóa') && <TypingExercise words={words} type={selectedSubLesson as any} />}
             {selectedSubLesson === 'Giao tiếp' && (
               giaoTiepUrl ? (
                 <iframe 
                   src={giaoTiepUrl} 
                   className="w-full h-full border-0" 
                   title="Bài giảng giao tiếp"
                   allowFullScreen
                 />
               ) : (
                 <div className="flex items-center justify-center h-full text-gray-500 p-4">
                    Nội dung đang cập nhật...
                 </div>
               )
             )}
         </div>
       </main>

       <HanziWriterModal char={writingChar} onClose={() => setWritingChar(null)} />
    </div>
  )
};

export default App;
