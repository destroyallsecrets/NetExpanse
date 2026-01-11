import React, { useState, useEffect, useRef } from 'react';
import { Player, Server, LogEntry } from '../types';

interface TerminalProps {
  player: Player;
  server: Server;
  logs: LogEntry[];
  history: string[];
  onCommand: (cmd: string) => void;
  onHistoryUpdate: (history: string[]) => void;
  isReadOnly?: boolean;
}

export const Terminal = ({ player, server, logs, history, onCommand, onHistoryUpdate, isReadOnly = false }: TerminalProps) => {
  const [input, setInput] = useState('');
  const [historyIndex, setHistoryIndex] = useState(-1);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      (scrollRef.current as any).scrollTop = (scrollRef.current as any).scrollHeight;
    }
  }, [logs]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (isReadOnly) return;
    
    if (e.key === 'Enter') {
      if (!input.trim()) return;
      onCommand(input);
      onHistoryUpdate([...history, input]);
      setHistoryIndex(-1);
      setInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIndex < history.length - 1) {
        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        setInput(history[history.length - 1 - newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setInput(history[history.length - 1 - newIndex]);
      } else {
        setHistoryIndex(-1);
        setInput('');
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      // Simple tab completion could go here
    }
  };

  const focusInput = () => {
    if (!isReadOnly && inputRef.current) (inputRef.current as any).focus();
  };

  return (
    <div 
      className="h-full flex flex-col bg-black/80 font-mono text-sm p-4 overflow-hidden" 
      onClick={focusInput}
    >
      <div className="flex-1 overflow-y-auto mb-2 space-y-1" ref={scrollRef}>
        <div className="text-green-500 mb-4">
          Welcome to NetExpanse v2.0.0<br/>
          {isReadOnly ? (
             <span className="text-yellow-500">>>> READ ONLY STREAM ESTABLISHED <<<</span>
          ) : (
             <div className="inline">
               Connected to {server.hostname} ({server.ip})<br/>Type 'help' for available commands.
             </div>
          )}
        </div>
        
        {logs.map((log, i) => (
          <div key={i} className={`
            ${log.type === 'error' ? 'text-red-500' : ''}
            ${log.type === 'success' ? 'text-green-400' : ''}
            ${log.type === 'warning' ? 'text-yellow-500' : ''}
            ${log.type === 'network' ? 'text-blue-400 italic' : ''}
            ${log.type === 'info' ? 'text-gray-300' : ''}
          `}>
            <span className="opacity-50 text-xs mr-2">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
            {log.source && <span className="font-bold mr-2">{log.source}:</span>}
            {log.message}
          </div>
        ))}
      </div>

      <div className="flex items-center text-green-500 pt-2 border-t border-gray-800">
        <span className="mr-2 font-bold">{player.username}@{server.hostname}:~$</span>
        {isReadOnly ? (
          <span className="text-gray-500 italic flex-1 cursor-not-allowed">
            Stream Only - Input Disabled
          </span>
        ) : (
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent border-none outline-none text-gray-100 placeholder-gray-600"
            autoFocus
            spellCheck={false}
          />
        )}
      </div>
    </div>
  );
};