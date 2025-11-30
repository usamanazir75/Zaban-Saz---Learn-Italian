import React, { useState, useEffect, useRef } from 'react';
import { X, Mic, Volume2, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { LessonData, LessonContent, PronunciationResult } from '../types';
import { generateLesson, analyzePronunciation, getItalianPronunciation } from '../services/geminiService';

interface LessonViewProps {
  level: string;
  topic: string;
  onExit: () => void;
  onComplete: (xp: number) => void;
}

// --- Audio Helper Functions ---

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): AudioBuffer {
  // Create Int16Array view carefully
  const dataInt16 = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const LessonView: React.FC<LessonViewProps> = ({ level, topic, onExit, onComplete }) => {
  const [lessonData, setLessonData] = useState<LessonData | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  
  // Audio Playback State
  const [isPlayingAudio, setIsPlayingAudio] = useState<string | null>(null);
  const audioCache = useRef<Map<string, AudioBuffer>>(new Map());
  const audioContextRef = useRef<AudioContext | null>(null);

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [pronunciationResult, setPronunciationResult] = useState<PronunciationResult | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    // Pre-load browser voices as fallback
    const loadVoices = () => {
        window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    const load = async () => {
      try {
        setLoading(true);
        const data = await generateLesson(level, topic);
        setLessonData(data);
      } catch (e) {
        alert("سبق لوڈ کرنے میں مسئلہ پیش آیا۔");
        onExit();
      } finally {
        setLoading(false);
      }
    };
    load();
    
    return () => {
        window.speechSynthesis.cancel(); // Cleanup audio on unmount
        if (audioContextRef.current) {
            audioContextRef.current.close();
        }
    }
  }, [level, topic, onExit]);

  const currentItem: LessonContent | undefined = lessonData?.contents[currentIndex];

  const getAudioContext = () => {
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
      }
      return audioContextRef.current;
  };

  const playBrowserTTS = (text: string) => {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT';
    u.rate = 0.8;
    const voices = window.speechSynthesis.getVoices();
    const italianVoice = voices.find(v => v.lang.includes('it') || v.name.toLowerCase().includes('italian'));
    if (italianVoice) u.voice = italianVoice;
    
    u.onend = () => setIsPlayingAudio(null);
    u.onerror = (e) => {
      console.error("TTS Error", e);
      setIsPlayingAudio(null);
    };
    
    window.speechSynthesis.speak(u);
  };

  const playAudio = async (text: string) => {
    if (!text || isPlayingAudio) return;
    
    setIsPlayingAudio(text);

    try {
        const ctx = getAudioContext();
        if (ctx.state === 'suspended') {
            await ctx.resume();
        }

        let buffer = audioCache.current.get(text);

        if (!buffer) {
            // Fetch from Gemini TTS
            const base64 = await getItalianPronunciation(text);
            
            if (!base64) {
                // Fallback if Gemini fails
                console.warn("Gemini TTS returned no data, using fallback.");
                playBrowserTTS(text);
                return;
            }

            const bytes = decode(base64);
            buffer = decodeAudioData(bytes, ctx);
            audioCache.current.set(text, buffer);
        }

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.onended = () => setIsPlayingAudio(null);
        source.start(0);

    } catch (e) {
        console.error("Audio Playback Error:", e);
        // Ensure state is cleared or fallback is triggered
        playBrowserTTS(text); 
    }
  };

  const handleCheck = () => {
    if (!currentItem) return;

    if (currentItem.type === 'quiz') {
      if (selectedOption === currentItem.targetText) {
        setFeedback('correct');
        playAudio(currentItem.targetText);
      } else {
        setFeedback('incorrect');
      }
    } else if (currentItem.type === 'vocabulary') {
        setFeedback('correct'); // Just proceed
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/wav' }); // or webm
        // Convert blob to base64
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
            const base64data = reader.result as string;
            const content = base64data.split(',')[1];
            
            // Analyze
            const result = await analyzePronunciation(currentItem!.targetText, content);
            setPronunciationResult(result);
            if (result.accuracyScore > 60) {
                setFeedback('correct');
            } else {
                setFeedback('incorrect');
            }
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (e) {
      console.error("Mic error", e);
      alert("مائکروفون تک رسائی نہیں ہے۔");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleNext = () => {
    setFeedback(null);
    setSelectedOption(null);
    setPronunciationResult(null);
    
    if (lessonData && currentIndex < lessonData.contents.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      onComplete(50); // Finish lesson
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col h-full items-center justify-center bg-white space-y-4">
        <div className="w-16 h-16 border-4 border-green-200 border-t-green-500 rounded-full animate-spin"></div>
        <p className="text-xl font-bold text-gray-600">سبق تیار ہو رہا ہے...</p>
        <p className="text-gray-400 text-sm">AI آپ کے لیے مواد بنا رہا ہے</p>
      </div>
    );
  }

  if (!currentItem) return null;

  const progress = ((currentIndex) / (lessonData?.contents.length || 1)) * 100;

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Header */}
      <div className="p-4 flex items-center gap-4">
        <button onClick={onExit} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
        </button>
        <div className="flex-1 bg-gray-200 h-3 rounded-full overflow-hidden">
            <div 
                className="bg-green-500 h-full transition-all duration-500 ease-out" 
                style={{ width: `${progress}%` }}
            ></div>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-8 max-w-lg mx-auto w-full">
        
        <h2 className="text-2xl font-bold text-gray-800 text-center">{currentItem.question}</h2>

        {/* Dynamic Content based on Type */}
        
        {currentItem.type === 'vocabulary' && (
            <div className="flex flex-col items-center gap-6">
                <div className="p-8 border-2 border-dashed border-gray-300 rounded-3xl w-full flex flex-col items-center gap-4 bg-gray-50">
                    <span className="text-4xl">🇮🇹</span>
                    <h3 className="text-3xl font-bold text-gray-800">{currentItem.targetText}</h3>
                    <button 
                        onClick={() => playAudio(currentItem.targetText)}
                        disabled={!!isPlayingAudio}
                        className="bg-blue-100 p-3 rounded-full text-blue-500 hover:bg-blue-200 transition active:scale-95 disabled:opacity-70 disabled:active:scale-100"
                    >
                        {isPlayingAudio === currentItem.targetText ? (
                            <Loader2 size={32} className="animate-spin text-blue-500" />
                        ) : (
                            <Volume2 size={32} />
                        )}
                    </button>
                </div>
                <div className="bg-green-50 p-4 rounded-xl border border-green-100 text-center w-full">
                    <p className="text-green-800 font-bold">{currentItem.explanation}</p>
                </div>
            </div>
        )}

        {currentItem.type === 'quiz' && (
            <div className="grid grid-cols-1 gap-4 w-full">
                {currentItem.options?.map((opt, idx) => (
                    <button
                        key={idx}
                        onClick={() => !feedback && setSelectedOption(opt)}
                        className={`p-4 rounded-xl border-2 text-lg font-bold transition-all text-center
                            ${selectedOption === opt 
                                ? 'border-blue-500 bg-blue-50 text-blue-700' 
                                : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700'}
                        `}
                    >
                        {opt}
                    </button>
                ))}
            </div>
        )}

        {currentItem.type === 'speaking' && (
             <div className="flex flex-col items-center gap-6 w-full">
                <div className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-lg">
                    {isPlayingAudio === currentItem.targetText ? (
                        <Loader2 size={20} className="animate-spin text-gray-500" />
                    ) : (
                        <Volume2 size={20} className="text-gray-500" />
                    )}
                    <span className="font-bold text-gray-700">{currentItem.targetText}</span>
                    <button 
                        onClick={() => playAudio(currentItem.targetText)} 
                        disabled={!!isPlayingAudio}
                        className="ml-2 text-blue-500 font-bold text-xs hover:text-blue-700"
                    >
                        سنیں
                    </button>
                </div>

                <div className="w-full flex justify-center py-8">
                    <button
                        onMouseDown={startRecording}
                        onMouseUp={stopRecording}
                        onTouchStart={startRecording}
                        onTouchEnd={stopRecording}
                        className={`w-24 h-24 rounded-full flex items-center justify-center transition-all shadow-xl
                            ${isRecording ? 'bg-red-500 scale-110 ring-4 ring-red-200' : 'bg-green-500 hover:bg-green-600'}
                        `}
                    >
                        <Mic size={40} className="text-white" />
                    </button>
                </div>
                <p className="text-gray-400 text-sm">بولنے کے لیے بٹن دبائے رکھیں</p>
                
                {pronunciationResult && (
                    <div className="bg-white border rounded-xl p-4 w-full shadow-sm text-sm">
                        <div className="flex justify-between mb-2">
                            <span className="font-bold">Score:</span>
                            <span className={`${pronunciationResult.accuracyScore > 80 ? 'text-green-600' : 'text-orange-500'} font-bold`}>
                                {Math.round(pronunciationResult.accuracyScore)}%
                            </span>
                        </div>
                        <p className="text-gray-700 mb-1">{pronunciationResult.urduSuggestions}</p>
                    </div>
                )}
             </div>
        )}

      </div>

      {/* Footer / Feedback Action */}
      <div className={`p-4 border-t ${
          feedback === 'correct' ? 'bg-green-100 border-green-200' : 
          feedback === 'incorrect' ? 'bg-red-100 border-red-200' : 'bg-white border-gray-200'
      }`}>
          {feedback ? (
              <div className="flex justify-between items-center max-w-lg mx-auto">
                  <div className="flex items-center gap-3">
                      {feedback === 'correct' ? (
                          <div className="bg-white p-2 rounded-full text-green-500"><CheckCircle size={32} /></div>
                      ) : (
                          <div className="bg-white p-2 rounded-full text-red-500"><AlertCircle size={32} /></div>
                      )}
                      <div>
                          <h3 className={`font-bold text-xl ${feedback === 'correct' ? 'text-green-700' : 'text-red-700'}`}>
                              {feedback === 'correct' ? 'زبردست!' : 'غلط جواب'}
                          </h3>
                          {feedback === 'incorrect' && currentItem.type === 'quiz' && (
                              <p className="text-red-600 text-sm">صحیح جواب: {currentItem.targetText}</p>
                          )}
                      </div>
                  </div>
                  <button 
                    onClick={handleNext}
                    className={`px-8 py-3 rounded-xl font-bold text-white shadow-md transition-transform active:scale-95
                        ${feedback === 'correct' ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'}
                    `}
                  >
                      اگلا
                  </button>
              </div>
          ) : (
            <button 
                onClick={handleCheck}
                disabled={currentItem.type === 'quiz' && !selectedOption}
                className="w-full max-w-lg mx-auto block bg-green-500 text-white font-bold py-4 rounded-xl shadow-lg disabled:opacity-50 disabled:shadow-none hover:bg-green-600 transition-all active:translate-y-1"
            >
                {currentItem.type === 'vocabulary' ? 'سمجھ گیا' : 'چیک کریں'}
            </button>
          )}
      </div>
    </div>
  );
};

export default LessonView;