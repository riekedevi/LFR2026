import React from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Pilcrow,
  Underline,
} from 'lucide-react';
import { sanitizeRichTextForSave } from '../lib/richText';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write your personal letter here...',
}: RichTextEditorProps) {
  const editorRef = React.useRef<HTMLDivElement>(null);
  const lastExternalValue = React.useRef<string>('');

  React.useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value !== lastExternalValue.current && el.innerHTML !== value) {
      el.innerHTML = value;
      lastExternalValue.current = value;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const raw = el.innerHTML;
    lastExternalValue.current = raw;
    onChange(raw);
  };

  const exec = (cmd: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false);
    emitChange();
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
    emitChange();
  };

  const handleBlur = () => {
    const el = editorRef.current;
    if (!el) return;
    const sanitized = sanitizeRichTextForSave(el.innerHTML);
    lastExternalValue.current = sanitized;
    onChange(sanitized);
  };

  const tools = [
    { label: 'Bold', icon: Bold, action: () => exec('bold') },
    { label: 'Italic', icon: Italic, action: () => exec('italic') },
    { label: 'Underline', icon: Underline, action: () => exec('underline') },
    { label: 'Align left', icon: AlignLeft, action: () => exec('justifyLeft') },
    { label: 'Align center', icon: AlignCenter, action: () => exec('justifyCenter') },
    { label: 'Align right', icon: AlignRight, action: () => exec('justifyRight') },
    { label: 'Justify', icon: AlignJustify, action: () => exec('justifyFull') },
    { label: 'New paragraph', icon: Pilcrow, action: () => exec('insertParagraph') },
  ];

  const isEmpty =
    !value || value === '<br>' || value === '<p><br /></p>' || value === '<p></p>';

  return (
    <div className="border border-[#FF8FB8] rounded-sm bg-[#FFFFFF] focus-within:border-[#F51B6E] transition-colors">
      <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 border-b border-[#FFADC9] bg-[#FFE8F1]">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              title={tool.label}
              aria-label={tool.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={tool.action}
              className="p-2 rounded-sm text-[#872249] hover:bg-[#FFCFE3] hover:text-[#4A0D25] transition-colors"
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}
      </div>

      <div className="relative">
        {isEmpty ? (
          <div className="pointer-events-none absolute top-4 left-5 text-sm text-[#D17097] font-sans">
            {placeholder}
          </div>
        ) : null}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Letter content editor"
          onInput={emitChange}
          onPaste={handlePaste}
          onBlur={handleBlur}
          className="min-h-[300px] max-h-[560px] overflow-y-auto px-5 py-4 text-[15px] leading-[1.85] text-[#4A0D25] focus:outline-none [&_p]:mb-4 [&_strong]:font-semibold [&_em]:italic"
        />
      </div>
    </div>
  );
}
