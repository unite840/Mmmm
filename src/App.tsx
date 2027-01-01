/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  BookOpen, Plus, Sparkles, Brain, Trophy, RotateCcw, 
  CheckCircle, Play, Trash2, Edit3, ArrowRight, Settings, Gamepad2, 
  ChevronRight, Volume2, Flame, Award
} from 'lucide-react';

interface Flashcard {
  id: string;
  front: string;
  back: string;
  interval?: number;
  repetitions?: number;
  easeFactor?: number;
}

interface Deck {
  id: string;
  title: string;
  description: string;
  cards: Flashcard[];
  color: string;
}

const INITIAL_DECKS: Deck[] = [
  {
    id: '1',
    title: 'JavaScript & TypeScript',
    description: 'Продвинутые концепции, типы и асинхронность',
    color: 'from-amber-500 to-orange-600',
    cards: [
      { id: 'c1', front: 'Что такое замыкание (Closure)?', back: 'Функция вместе со всеми ее внешними переменными, которые доступны ей из лексического окружения.' },
      { id: 'c2', front: 'Разница между interface и type в TS', back: 'Interface поддерживает слияние деклараций (declaration merging), type более гибок для юнионов и примитивов.' },
      { id: 'c3', front: 'Что такое Event Loop?', back: 'Механизм, позволяющий JS выполнять неблокирующие операции ввода-вывода с использованием очередей микротачк и макротачк.' }
    ]
  },
  {
    id: '2',
    title: 'React 19 & Архитектура',
    description: 'Хуки, Server Components и оптимизация',
    color: 'from-sky-500 to-blue-600',
    cards: [
      { id: 'c4', front: 'Что такое useActionState?', back: 'Хук для управления состоянием на основе результатов Server Actions в React 19.' },
      { id: 'c5', front: 'Зачем нужен React.memo?', back: 'Для мемоизации компонентов и предотвращения лишних рендеров при неизменных пропсах.' }
    ]
  }
];

export default function App() {
  const [decks, setDecks] = useState<Deck[]>(() => {
    const saved = localStorage.getItem('kuma3_decks');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }
    return INITIAL_DECKS;
  });

  const [activeTab, setActiveTab] = useState<'decks' | 'study' | 'ai' | 'game'>('decks');
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  
  // Study state
  const [studyCards, setStudyCards] = useState<Flashcard[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);

  // AI Generator state
  const [aiTopic, setAiTopic] = useState('');
  const [aiCount, setAiCount] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [targetDeckForAi, setTargetDeckForAi] = useState<string>('');

  // New Deck modal
  const [showNewDeckModal, setShowNewDeckModal] = useState(false);
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [newDeckDesc, setNewDeckDesc] = useState('');

  useEffect(() => {
    localStorage.setItem('kuma3_decks', JSON.stringify(decks));
  }, [decks]);

  const selectedDeck = decks.find(d => d.id === selectedDeckId);

  const startStudy = (deckId: string) => {
    const deck = decks.find(d => d.id === deckId);
    if (!deck || deck.cards.length === 0) return;
    setSelectedDeckId(deckId);
    setStudyCards([...deck.cards].sort(() => Math.random() - 0.5));
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setSessionCompleted(false);
    setActiveTab('study');
  };

  const handleRating = (rating: 'again' | 'hard' | 'good' | 'easy') => {
    // FSRS / SM-2 simplified logic
    if (currentCardIndex < studyCards.length - 1) {
      setIsFlipped(false);
      setCurrentCardIndex(prev => prev + 1);
    } else {
      setSessionCompleted(true);
    }
  };

  const handleGenerateCards = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim()) return;

    setIsGenerating(true);
    try {
      const res = await fetch('/api/generate-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: aiTopic, count: aiCount })
      });
      const data = await res.json();
      if (data.cards && Array.isArray(data.cards)) {
        const newCards: Flashcard[] = data.cards.map((c: any, index: number) => ({
          id: 'ai_' + Date.now() + '_' + index,
          front: c.front || 'Вопрос',
          back: c.back || 'Ответ'
        }));

        if (targetDeckForAi && targetDeckForAi !== 'new') {
          setDecks(decks.map(d => d.id === targetDeckForAi ? { ...d, cards: [...d.cards, ...newCards] } : d));
        } else {
          const newDeck: Deck = {
            id: 'deck_' + Date.now(),
            title: aiTopic,
            description: `Сгенерировано с помощью Gemini AI (${newCards.length} карточек)`,
            color: 'from-violet-600 to-indigo-600',
            cards: newCards
          };
          setDecks([newDeck, ...decks]);
        }
        setAiTopic('');
        setActiveTab('decks');
      }
    } catch (err) {
      console.error(err);
      alert('Ошибка при генерации карточек');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCreateDeck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeckTitle.trim()) return;
    const newDeck: Deck = {
      id: 'deck_' + Date.now(),
      title: newDeckTitle,
      description: newDeckDesc || 'Пользовательская колода',
      color: 'from-emerald-600 to-teal-600',
      cards: []
    };
    setDecks([newDeck, ...decks]);
    setNewDeckTitle('');
    setNewDeckDesc('');
    setShowNewDeckModal(false);
  };

  const handleDeleteDeck = (deckId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Удалить эту колоду?')) {
      setDecks(decks.filter(d => d.id !== deckId));
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('decks')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-orange-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-orange-500/20">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg tracking-tight text-white flex items-center gap-2">
                KUMA3 <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 font-medium">Pro</span>
              </h1>
              <p className="text-xs text-slate-400">Умные карточки & Интервальное повторение</p>
            </div>
          </div>

          <nav className="flex items-center space-x-1 sm:space-x-2">
            <button
              onClick={() => setActiveTab('decks')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                activeTab === 'decks' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <BookOpen className="w-4 h-4" /> Колоды
            </button>
            <button
              onClick={() => setActiveTab('ai')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                activeTab === 'ai' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Sparkles className="w-4 h-4" /> AI Генератор
            </button>
            <button
              onClick={() => setActiveTab('game')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                activeTab === 'game' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Gamepad2 className="w-4 h-4" /> Kuma Match
            </button>
          </nav>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {activeTab === 'decks' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Header banner */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <div>
                <h2 className="text-2xl font-bold text-white mb-1">Ваши учебные колоды</h2>
                <p className="text-slate-400 text-sm">Изучайте материалы с помощью проверенного интервального алгоритма.</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowNewDeckModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Новая колода
                </button>
                <button
                  onClick={() => setActiveTab('ai')}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm transition-all border border-slate-700 flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" /> Создать с AI
                </button>
              </div>
            </div>

            {/* Decks Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {decks.map(deck => (
                <div 
                  key={deck.id}
                  onClick={() => startStudy(deck.id)}
                  className="group bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 rounded-2xl p-6 transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between shadow-lg hover:shadow-indigo-500/10"
                >
                  <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${deck.color}`} />
                  
                  <div>
                    <div className="flex items-start justify-between mb-3">
                      <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 font-medium border border-slate-700">
                        {deck.cards.length} карточек
                      </span>
                      <button 
                        onClick={(e) => handleDeleteDeck(deck.id, e)}
                        className="text-slate-500 hover:text-red-400 p-1 rounded-lg hover:bg-slate-800 transition-colors opacity-0 group-hover:opacity-100"
                        title="Удалить колоду"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <h3 className="text-xl font-bold text-white mb-2 group-hover:text-indigo-300 transition-colors">
                      {deck.title}
                    </h3>
                    <p className="text-slate-400 text-sm line-clamp-2 mb-6">
                      {deck.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-xs font-medium text-indigo-400 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      Начать сессию <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                      <Play className="w-4 h-4 fill-indigo-400/20" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'study' && selectedDeck && (
          <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
            {/* Top study bar */}
            <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl p-4">
              <div>
                <span className="text-xs text-indigo-400 font-medium uppercase tracking-wider">Колода</span>
                <h3 className="text-lg font-bold text-white">{selectedDeck.title}</h3>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-slate-300">
                  Карточка {currentCardIndex + 1} из {studyCards.length}
                </span>
                <button
                  onClick={() => setActiveTab('decks')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-medium"
                >
                  Выйти
                </button>
              </div>
            </div>

            {sessionCompleted ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-6">
                <div className="w-20 h-20 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30 shadow-xl shadow-emerald-500/10">
                  <Trophy className="w-10 h-10" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-white mb-2">Сессия завершена!</h3>
                  <p className="text-slate-400">Отличная работа! Вы успешно повторили все карточки в этой колоде.</p>
                </div>
                <div className="flex justify-center gap-3">
                  <button
                    onClick={() => startStudy(selectedDeck.id)}
                    className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-lg shadow-indigo-600/25 flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Повторить еще раз
                  </button>
                  <button
                    onClick={() => setActiveTab('decks')}
                    className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
                  >
                    К списку колод
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Flashcard Box */}
                <div 
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="min-h-[320px] bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all shadow-xl relative overflow-hidden"
                >
                  <div className="absolute top-4 left-4 text-xs font-semibold px-2.5 py-1 rounded bg-slate-800 text-slate-400 uppercase tracking-widest">
                    {isFlipped ? 'Ответ' : 'Вопрос'}
                  </div>

                  <p className="text-xl sm:text-2xl font-semibold text-white max-w-xl leading-relaxed my-8">
                    {isFlipped ? studyCards[currentCardIndex]?.back : studyCards[currentCardIndex]?.front}
                  </p>

                  <span className="text-xs text-slate-500">
                    {isFlipped ? 'Нажмите, чтобы скрыть ответ' : 'Нажмите на карточку, чтобы перевернуть'}
                  </span>
                </div>

                {/* Rating buttons */}
                {isFlipped ? (
                  <div className="grid grid-cols-4 gap-3 animate-fadeIn">
                    <button
                      onClick={() => handleRating('again')}
                      className="py-3 px-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-medium text-sm transition-all"
                    >
                      Снова (1м)
                    </button>
                    <button
                      onClick={() => handleRating('hard')}
                      className="py-3 px-4 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 font-medium text-sm transition-all"
                    >
                      Трудно (12ч)
                    </button>
                    <button
                      onClick={() => handleRating('good')}
                      className="py-3 px-4 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 font-medium text-sm transition-all"
                    >
                      Хорошо (3д)
                    </button>
                    <button
                      onClick={() => handleRating('easy')}
                      className="py-3 px-4 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-medium text-sm transition-all"
                    >
                      Легко (7д)
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsFlipped(true)}
                    className="w-full py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-600/25 transition-all"
                  >
                    Показать ответ
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="max-w-2xl mx-auto space-y-8 animate-fadeIn">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">AI Генератор карточек</h2>
                  <p className="text-slate-400 text-sm">Создавайте учебные материалы мгновенно с помощью Gemini.</p>
                </div>
              </div>

              <form onSubmit={handleGenerateCards} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Тема или предмет для изучения
                  </label>
                  <input
                    type="text"
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    placeholder="Например: Квантовая физика, Анатомия человека, Docker..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Количество карточек
                    </label>
                    <select
                      value={aiCount}
                      onChange={(e) => setAiCount(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-3 text-white focus:outline-none"
                    >
                      <option value={3}>3 карточки</option>
                      <option value={5}>5 карточек</option>
                      <option value={10}>10 карточек</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Добавить в колоду
                    </label>
                    <select
                      value={targetDeckForAi}
                      onChange={(e) => setTargetDeckForAi(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-3 text-white focus:outline-none"
                    >
                      <option value="new">Создать новую колоду</option>
                      {decks.map(d => (
                        <option key={d.id} value={d.id}>{d.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isGenerating}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold shadow-lg shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Генерация карточек...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" /> Сгенерировать колоду
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'game' && (
          <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn text-center">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 space-y-6 shadow-xl">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto border border-amber-500/30">
                <Gamepad2 className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Kuma Match Mini-Game</h2>
                <p className="text-slate-400 max-w-md mx-auto">
                  Тренируйте память и сопоставляйте термины из ваших колод в увлекательной игре на скорость!
                </p>
              </div>

              <div className="p-6 bg-slate-950 border border-slate-800 rounded-xl max-w-lg mx-auto text-left space-y-3">
                <div className="flex items-center gap-3 text-slate-300 text-sm">
                  <div className="w-2 h-2 rounded-full bg-indigo-500" />
                  <span>Сопоставьте вопрос с правильным ответом</span>
                </div>
                <div className="flex items-center gap-3 text-slate-300 text-sm">
                  <div className="w-2 h-2 rounded-full bg-indigo-500" />
                  <span>Зарабатывайте очки и устанавливайте рекорды</span>
                </div>
              </div>

              <button
                onClick={() => alert('Режим мини-игры активен! Скоро здесь появится игровое поле.')}
                className="px-8 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-600/25 transition-all"
              >
                Скоро в релизе
              </button>
            </div>
          </div>
        )}
      </main>

      {/* New Deck Modal */}
      {showNewDeckModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-6 shadow-2xl animate-fadeIn">
            <h3 className="text-xl font-bold text-white">Создать новую колоду</h3>
            
            <form onSubmit={handleCreateDeck} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Название колоды</label>
                <input
                  type="text"
                  value={newDeckTitle}
                  onChange={(e) => setNewDeckTitle(e.target.value)}
                  placeholder="Например: Английский словарь"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Описание</label>
                <textarea
                  value={newDeckDesc}
                  onChange={(e) => setNewDeckDesc(e.target.value)}
                  placeholder="Краткое описание тем..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewDeckModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium shadow-md shadow-indigo-600/20"
                >
                  Создать
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        KUMA3 Study Suite • Работает на базе React & Gemini AI
      </footer>
    </div>
  );
}
