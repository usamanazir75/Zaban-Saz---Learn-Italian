import React, { useState, useRef, useEffect } from 'react';
import { Send, Mic, Volume2, VolumeX, StopCircle } from 'lucide-react';
import { ChatMessage, MessageRole } from '../types';
import { sendMessageToTutor, transcribeAudio } from '../services/geminiService';

const ChatTutor: React.FC = () => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAutoPlay, setIsAutoPlay] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: MessageRole.MODEL,
      text: '**Ciao!** میں آپ کا اطالوی استاد ہوں۔ آپ مجھ سے کچھ بھی پوچھ سکتے ہیں! (میں صرف اردو میں جواب دوں گا)',
      timestamp: Date.now()
    }
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-play TTS effect
  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (isAutoPlay && lastMsg?.role === MessageRole.MODEL && lastMsg.id !== 'welcome') {
        const timer = setTimeout(() => {
            playTTS(lastMsg.text);
        }, 500);
        return () => clearTimeout(timer);
    }
  }, [messages, isAutoPlay]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: MessageRole.USER,
      text: input,
      timestamp: Date.now()
    };

    // Optimistically update UI
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      // Pass the *previous* messages as history
      // Note: 'messages' state variable still holds the state from BEFORE the setMessages call above due to closure
      const history = messages.map(m => ({
        role: m.role === MessageRole.USER ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      const responseText = await sendMessageToTutor(history, userMsg.text);

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: MessageRole.MODEL,
        text: responseText || "معاف کیجئے، مجھے سمجھ نہیں آیا۔",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: MessageRole.MODEL,
        text: "کنکشن کا مسئلہ ہے یا API Key درست نہیں ہے۔ براہ کرم انٹرنیٹ چیک کریں اور دوبارہ کوشش کریں۔",
        timestamp: Date.now()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
            const base64data = reader.result as string;
            const content = base64data.split(',')[1];
            
            setIsLoading(true);
            const text = await transcribeAudio(content);
            setIsLoading(false);
            
            if (text) {
                // If text exists, append it.
                setInput(prev => prev ? `${prev} ${text.trim()}` : text.trim());
            } else {
                alert("آواز صاف نہیں تھی۔ دوبارہ کوشش کریں۔");
            }
        };
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (e) {
      console.error("Mic error", e);
      alert("مائکروفون کی اجازت نہیں ہے۔ براہ کرم سیٹنگز چیک کریں۔");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const playTTS = (text: string) => {
    window.speechSynthesis.cancel();
    
    // Clean text for TTS (remove bold markers)
    const cleanText = text.replace(/[*#]/g, '');
    
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'ur'; // Set language to Urdu
    utterance.rate = 0.9;
    
    // Attempt to select an Urdu voice if available
    const voices = window.speechSynthesis.getVoices();
    const urduVoice = voices.find(v => v.lang.includes('ur') || v.name.toLowerCase().includes('urdu'));
    if (urduVoice) utterance.voice = urduVoice;

    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative pb-20">
      {/* Header */}
      <div className="bg-white p-4 shadow-sm sticky top-0 z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-white text-xl shadow-lg">
                🤖
            </div>
            <div>
                <h2 className="font-bold text-lg text-gray-800">اطالوی استاد</h2>
                <p className="text-xs text-green-600 font-bold">آن لائن</p>
            </div>
        </div>
        <button 
            onClick={() => setIsAutoPlay(!isAutoPlay)}
            className={`p-2 rounded-full transition-colors ${isAutoPlay ? 'text-green-500 bg-green-50' : 'text-gray-400'}`}
        >
            {isAutoPlay ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex w-full ${msg.role === MessageRole.USER ? 'justify-start' : 'justify-end'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl p-4 shadow-sm relative ${
                msg.role === MessageRole.USER
                  ? 'bg-green-500 text-white rounded-tr-none'
                  : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
              }`}
            >
              <div 
                className="whitespace-pre-wrap leading-relaxed text-sm md:text-base font-normal font-sans"
                dir="auto"
                dangerouslySetInnerHTML={{ 
                    __html: msg.text.replace(/\*\*(.*?)\*\*/g, '<strong class="text-green-700 font-bold bg-green-50 px-1 rounded">$1</strong>')
                 }} 
              />
              
              {msg.role === MessageRole.MODEL && (
                  <button 
                    onClick={() => playTTS(msg.text)}
                    className="mt-3 text-green-600 hover:bg-green-50 p-2 rounded-full transition-colors absolute -bottom-3 -left-2 bg-white shadow-sm border border-gray-100"
                  >
                      <Volume2 size={16} />
                  </button>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex w-full justify-end">
             <div className="bg-white rounded-2xl p-4 rounded-tl-none border border-gray-100 shadow-sm">
                <div className="flex space-x-1 space-x-reverse">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></div>
                </div>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-100 flex items-center gap-2">
        <button 
            onClick={toggleRecording}
            className={`p-3 rounded-full transition-all flex-shrink-0 ${
                isRecording 
                ? 'bg-red-500 text-white shadow-lg scale-110 ring-4 ring-red-100 animate-pulse' 
                : 'text-gray-400 hover:bg-gray-100'
            }`}
        >
            {isRecording ? <StopCircle size={24} /> : <Mic size={24} />}
        </button>
        
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={isRecording ? "سن رہا ہوں... (Listening)" : "یہاں لکھیں..."}
          disabled={isRecording}
          className="flex-1 bg-gray-100 text-black placeholder-gray-500 rounded-full px-5 py-3 text-right focus:outline-none focus:ring-2 focus:ring-green-500 transition-all disabled:opacity-70 font-sans"
        />
        
        <button 
            onClick={handleSend}
            disabled={!input.trim() || isLoading || isRecording}
            className={`p-3 rounded-full transition-all flex-shrink-0 ${
                input.trim() && !isLoading ? 'bg-green-500 text-white shadow-lg hover:bg-green-600' : 'bg-gray-200 text-gray-400'
            }`}
        >
          <Send size={24} className={input.trim() && !isLoading ? '-ml-1' : ''} />
        </button>
      </div>
    </div>
  );
};

export default ChatTutor;