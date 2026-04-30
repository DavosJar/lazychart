import { useState, useRef, useEffect } from 'react';
import type { Visibility } from '../../diagrams/class/types';

interface VisibilityOption {
  symbol: Visibility;
  label: string;
  color: string;
}

const VISIBILITY_OPTIONS: VisibilityOption[] = [
  { symbol: '+', label: 'Public', color: '#10b981' },
  { symbol: '-', label: 'Private', color: '#ef4444' },
  { symbol: '#', label: 'Protected', color: '#f59e0b' },
  { symbol: '~', label: 'Package', color: '#8b5cf6' },
];

interface VisibilityButtonProps {
  value: Visibility;
  onChange: (v: Visibility) => void;
}

export function VisibilityButton({ value, onChange }: VisibilityButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Get color for current visibility
  const currentOption = VISIBILITY_OPTIONS.find((opt) => opt.symbol === value) || VISIBILITY_OPTIONS[0];

  // Handle click outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Handle keyboard (Escape)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSelect = (symbol: Visibility) => {
    onChange(symbol);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative inline-block">
      {/* Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-6 h-6 flex items-center justify-center border border-gray-300 rounded bg-white hover:bg-gray-100 transition-colors"
        title={`Visibility: ${currentOption.label}`}
        aria-label="Toggle visibility options"
      >
        <span
          style={{ color: currentOption.color }}
          className="font-bold text-sm"
        >
          {value}
        </span>
      </button>

      {/* Popover */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-32 bg-white border border-gray-200 rounded shadow-lg z-50">
          {VISIBILITY_OPTIONS.map((option) => (
            <button
              key={option.symbol}
              onClick={() => handleSelect(option.symbol)}
              className={`w-full px-2 py-1.5 flex items-center gap-2 text-xs font-mono hover:bg-gray-100 transition-colors ${
                option.symbol === value ? 'bg-gray-50' : ''
              }`}
              title={option.label}
            >
              <span
                style={{ color: option.color }}
                className="font-bold text-sm w-4 text-center"
              >
                {option.symbol}
              </span>
              <span className="text-gray-700">{option.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
