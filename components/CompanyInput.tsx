"use client";

import React, { useState, KeyboardEvent } from "react";

export interface CompanyInputProps {
  /** Callback triggered when the query is validated and submitted */
  onSubmit: (query: string) => void;
  /** Controls the loading/processing state of the parent page */
  isLoading?: boolean;
  /** Disables the entire component interactions */
  disabled?: boolean;
  /** Custom placeholder for the search box input */
  placeholder?: string;
  /** Pre-filled default search value */
  initialValue?: string;
  /** Optional custom container CSS classes */
  className?: string;
}

const PRESET_SUGGESTIONS = [
  { name: "Apple", symbol: "AAPL" },
  { name: "Tesla", symbol: "TSLA" },
  { name: "NVIDIA", symbol: "NVDA" },
  { name: "Microsoft", symbol: "MSFT" },
];

export function CompanyInput({
  onSubmit,
  isLoading = false,
  disabled = false,
  placeholder = "Enter company name or ticker (e.g., Apple, AAPL)...",
  initialValue = "",
  className = "",
}: CompanyInputProps) {
  const [query, setQuery] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);

  // Synchronize state with initialValue if it changes from parent (render-time adjustment)
  const [prevInitialValue, setPrevInitialValue] = useState(initialValue);
  if (initialValue !== prevInitialValue) {
    setQuery(initialValue);
    setPrevInitialValue(initialValue);
  }

  const validateAndSubmit = () => {
    const trimmed = query.trim();

    if (!trimmed) {
      setError("Please enter a stock ticker or company name.");
      return;
    }

    if (trimmed.length < 2) {
      setError("Search query must be at least 2 characters.");
      return;
    }

    setError(null);
    onSubmit(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !isLoading && !disabled) {
      e.preventDefault();
      validateAndSubmit();
    }
  };

  const handleSuggestionClick = (symbol: string) => {
    if (isLoading || disabled) return;
    setQuery(symbol);
    setError(null);
    onSubmit(symbol);
  };

  const isFormDisabled = isLoading || disabled;

  return (
    <div className={`w-full max-w-2xl mx-auto ${className}`}>
      {/* Search Input Container */}
      <div className="relative group">
        {/* Glow effect on hover/focus */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-violet-600 rounded-2xl blur-md opacity-25 group-hover:opacity-40 transition duration-300"></div>

        {/* Input Wrapper */}
        <div className="relative flex items-center bg-zinc-900/90 border border-zinc-800 rounded-2xl p-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all duration-200">
          
          {/* Search Icon */}
          <div className="pl-3.5 pr-2 text-zinc-500">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>

          {/* Text Input */}
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleKeyDown}
            disabled={isFormDisabled}
            placeholder={placeholder}
            className="w-full bg-transparent py-2.5 text-zinc-100 placeholder-zinc-500 focus:outline-none text-base disabled:opacity-50 disabled:cursor-not-allowed"
          />

          {/* Clear Button */}
          {query && !isFormDisabled && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setError(null);
              }}
              className="p-1 text-zinc-500 hover:text-zinc-300 transition-colors rounded-full hover:bg-zinc-800"
              title="Clear search"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}

          {/* Analyze Trigger Button */}
          <button
            type="button"
            onClick={validateAndSubmit}
            disabled={isFormDisabled}
            className="ml-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-5 py-2.5 rounded-xl transition-all duration-150 flex items-center gap-2 shadow-lg shadow-indigo-600/20 disabled:opacity-65 disabled:cursor-not-allowed active:scale-98"
          >
            {isLoading ? (
              <>
                {/* Spinner Icon */}
                <svg
                  className="animate-spin h-5 h-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span>Analyzing...</span>
              </>
            ) : (
              <span>Analyze</span>
            )}
          </button>
        </div>
      </div>

      {/* Validation Feedback Message */}
      {error && (
        <div className="mt-2.5 ml-2.5 text-rose-500 text-sm flex items-center gap-1.5 animate-fadeIn">
          <svg
            className="w-4 h-4 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Suggestions and presets */}
      {!isLoading && (
        <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2.5 text-sm pl-2">
          <span className="text-zinc-500">Popular:</span>
          {PRESET_SUGGESTIONS.map((sug) => (
            <button
              key={sug.symbol}
              type="button"
              disabled={disabled}
              onClick={() => handleSuggestionClick(sug.symbol)}
              className="text-zinc-400 hover:text-indigo-400 bg-zinc-900/60 hover:bg-zinc-800 border border-zinc-800/80 hover:border-indigo-500/40 px-3 py-1 rounded-lg transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm font-medium"
            >
              {sug.name} ({sug.symbol})
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
