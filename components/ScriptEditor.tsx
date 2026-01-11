import React, { useState } from 'react';
import { SystemFile } from '../types';

interface ScriptEditorProps {
  initialContent: string;
  filename: string;
  onSave: (name: string, content: string) => void;
  onClose: () => void;
}

export const ScriptEditor = ({ initialContent, filename, onSave, onClose }: ScriptEditorProps) => {
  const [content, setContent] = useState(initialContent);

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e] text-gray-300 font-mono">
      <div className="flex items-center justify-between p-2 bg-[#252526] border-b border-black">
        <div className="flex items-center">
          <span className="text-yellow-400 text-xs mr-2">JS</span>
          <span className="font-bold">{filename}</span>
        </div>
        <div className="space-x-2">
          <button 
            onClick={() => onSave(filename, content)}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded transition-colors"
          >
            Save
          </button>
          <button 
            onClick={onClose}
            className="px-3 py-1 bg-gray-600 hover:bg-gray-700 text-white text-xs rounded transition-colors"
          >
            Close
          </button>
        </div>
      </div>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="flex-1 bg-[#1e1e1e] p-4 outline-none resize-none font-mono text-sm leading-relaxed"
        spellCheck={false}
      />
      <div className="p-2 bg-[#007acc] text-white text-xs flex justify-between">
        <span>NORMAL</span>
        <span>TypeScript (Simulated)</span>
      </div>
    </div>
  );
};