import React, { useState } from 'react';
import { ParrotState } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { MessageCircle, Plus, X } from 'lucide-react';

interface ParrotTrainerModalProps {
  parrot: ParrotState;
  onTeachPhrase: (phrase: string) => void;
  onTriggerSpeak: (phrase: string) => void;
  onClose: () => void;
}

const SUGGESTED_PHRASES = [
  'Watch for stinging nettles!',
  'I smell berries nearby!',
  'Who whispers in the cave?',
  'Keep your blade ready!',
  'Shiny gold belongs to us!',
];

export const ParrotTrainerModal: React.FC<ParrotTrainerModalProps> = ({
  parrot,
  onTeachPhrase,
  onTriggerSpeak,
  onClose,
}) => {
  const [customInput, setCustomInput] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customInput.trim();
    if (!cleaned) return;
    soundEngine.playParrot();
    onTeachPhrase(cleaned);
    onTriggerSpeak(cleaned);
    setCustomInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-[#111C18] border border-[#2F443A] rounded-xl p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-[#25362E]">
          <div>
            <p className="text-xs font-medium text-[#38BDF8]">Forest Companion</p>
            <h3 className="text-xl font-bold text-[#F5EFE2]">Teach Your Parrot</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-[#1A2A23] hover:bg-[#24382F] text-[#C8D3CC] cursor-pointer"
            aria-label="Close parrot trainer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-4 text-sm text-[#B8C4BC]">
          Your parrot squawks guidance as you explore the Dark Forest and beyond. Pick or type phrases to teach it:
        </p>

        <div className="mt-4 space-y-2">
          <div className="text-xs font-semibold text-[#C8D3CC]">Learned Phrases (click to make it speak now)</div>
          <div className="flex flex-wrap gap-2">
            {parrot.phrases.map((phrase, idx) => (
              <button
                key={`${phrase}-${idx}`}
                onClick={() => {
                  soundEngine.playParrot();
                  onTriggerSpeak(phrase);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1B2D25] hover:bg-[#263F34] border border-[#344E41] text-xs text-[#F2ECE1] transition-colors cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#FACC15]" />
                <span>{phrase}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <div className="text-xs font-semibold text-[#C8D3CC]">Quick Teach Options</div>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_PHRASES.filter((p) => !parrot.phrases.includes(p)).map((phrase) => (
              <button
                key={phrase}
                onClick={() => {
                  soundEngine.playParrot();
                  onTeachPhrase(phrase);
                  onTriggerSpeak(phrase);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0D1613] hover:bg-[#192822] border border-[#2C3E35] text-xs text-[#A3B8AD] cursor-pointer"
              >
                <Plus className="w-3 h-3 text-[#10B981]" />
                <span>{phrase}</span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAdd} className="mt-5 flex gap-2">
          <input
            type="text"
            maxLength={48}
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Type a custom phrase for your parrot..."
            className="flex-1 px-3 py-2 rounded-lg bg-[#09100D] border border-[#2F443A] text-sm text-[#F5EFE2] placeholder:text-[#64786D] focus:outline-none focus:border-[#D99B26]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            Teach
          </button>
        </form>
      </div>
    </div>
  );
};
