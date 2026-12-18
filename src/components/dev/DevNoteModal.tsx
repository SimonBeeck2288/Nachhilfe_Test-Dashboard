import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Camera,
  Copy,
  Check,
  Save,
  Trash2,
  Bug,
  Sparkles,
  Palette,
  BookOpen,
  Zap,
  FileText,
  AlertCircle,
  Eye,
  Edit3,
} from 'lucide-react';
import type {
  DevNote,
  DevNoteCategory,
  DevNotePriority,
  DevQuestionMetadata,
  DevClientContext,
} from '../../types/dev';
import { saveDevNote } from '../../utils/devStorage';
import { generateAntigravityPrompt } from '../../utils/devPromptGenerator';
import { captureScreenSnapshot, extractImageFromClipboard, collectDomContext } from '../../utils/devSnapshot';

export interface DevNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialNote?: Partial<DevNote> | null;
  onSave?: (savedNote: DevNote) => void;
}

const CATEGORIES: Array<{ id: DevNoteCategory; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'bug', label: 'Bug / Defect', icon: Bug },
  { id: 'ux', label: 'UX / UI Issue', icon: Palette },
  { id: 'question_content', label: 'Question Content', icon: BookOpen },
  { id: 'feature', label: 'Feature Idea', icon: Sparkles },
  { id: 'performance', label: 'Performance', icon: Zap },
  { id: 'general', label: 'General Note', icon: FileText },
];

const PRIORITIES: Array<{ id: DevNotePriority; label: string; color: string }> = [
  { id: 'low', label: 'Low', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  { id: 'medium', label: 'Medium', color: 'bg-amber-100 text-amber-800 border-amber-300' },
  { id: 'high', label: 'High', color: 'bg-orange-100 text-orange-800 border-orange-300' },
  { id: 'critical', label: 'Critical', color: 'bg-rose-100 text-rose-800 border-rose-300' },
];

/**
 * Lightweight safe Markdown renderer for description live preview.
 */
export const MarkdownPreview: React.FC<{ content: string }> = ({ content }) => {
  if (!content.trim()) {
    return <p className="text-gray-400 italic text-sm">No description provided yet...</p>;
  }

  const lines = content.split('\n');

  return (
    <div className="prose prose-sm max-w-none text-gray-800 space-y-2 text-sm leading-relaxed">
      {lines.map((line, idx) => {
        if (line.startsWith('### ')) {
          return <h4 key={idx} className="font-bold text-gray-900 text-base mt-2">{line.slice(4)}</h4>;
        }
        if (line.startsWith('## ')) {
          return <h3 key={idx} className="font-bold text-gray-900 text-lg mt-3">{line.slice(3)}</h3>;
        }
        if (line.startsWith('# ')) {
          return <h2 key={idx} className="font-bold text-gray-900 text-xl mt-3">{line.slice(2)}</h2>;
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <li key={idx} className="ml-4 list-disc text-gray-700">
              {renderFormattedText(line.slice(2))}
            </li>
          );
        }
        if (line.startsWith('> ')) {
          return (
            <blockquote key={idx} className="border-l-4 border-indigo-400 pl-3 italic text-gray-600 my-1">
              {renderFormattedText(line.slice(2))}
            </blockquote>
          );
        }
        if (line.trim() === '') {
          return <div key={idx} className="h-2" />;
        }
        return <p key={idx}>{renderFormattedText(line)}</p>;
      })}
    </div>
  );
};

function renderFormattedText(text: string): React.ReactNode {
  // Simple bold and inline code formatter
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    // Bold **text**
    const boldMatch = remaining.match(/\*\*(.*?)\*\*/);
    // Code `text`
    const codeMatch = remaining.match(/`(.*?)`/);

    let firstMatchIndex = -1;
    let matchType = '';
    let matchText = '';
    let matchLen = 0;

    if (boldMatch && (codeMatch === null || (boldMatch.index !== undefined && codeMatch.index !== undefined && boldMatch.index < codeMatch.index))) {
      firstMatchIndex = boldMatch.index ?? -1;
      matchType = 'bold';
      matchText = boldMatch[1];
      matchLen = boldMatch[0].length;
    } else if (codeMatch) {
      firstMatchIndex = codeMatch.index ?? -1;
      matchType = 'code';
      matchText = codeMatch[1];
      matchLen = codeMatch[0].length;
    }

    if (firstMatchIndex !== -1 && firstMatchIndex >= 0) {
      if (firstMatchIndex > 0) {
        parts.push(remaining.slice(0, firstMatchIndex));
      }
      if (matchType === 'bold') {
        parts.push(<strong key={key++} className="font-semibold text-gray-900">{matchText}</strong>);
      } else if (matchType === 'code') {
        parts.push(<code key={key++} className="bg-gray-100 text-indigo-700 px-1 py-0.5 rounded text-xs font-mono">{matchText}</code>);
      }
      remaining = remaining.slice(firstMatchIndex + matchLen);
    } else {
      parts.push(remaining);
      break;
    }
  }

  return parts;
}

export const DevNoteModal: React.FC<DevNoteModalProps> = ({
  isOpen,
  onClose,
  initialNote,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<DevNoteCategory>('bug');
  const [priority, setPriority] = useState<DevNotePriority>('medium');
  const [route, setRoute] = useState('');
  const [component, setComponent] = useState('');
  const [domSelector, setDomSelector] = useState('');
  const [snapshotDataUrl, setSnapshotDataUrl] = useState<string | undefined>(undefined);
  const [questionMetadata, setQuestionMetadata] = useState<DevQuestionMetadata | undefined>(undefined);
  const [clientContext, setClientContext] = useState<DevClientContext | undefined>(undefined);

  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [showMetadataAccordion, setShowMetadataAccordion] = useState(false);
  const [isCapturingScreen, setIsCapturingScreen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Initialize or update fields when modal opens
  useEffect(() => {
    if (!isOpen) {
      setErrorMsg(null);
      setIsCopied(false);
      return;
    }

    const autoContext = collectDomContext();

    if (initialNote) {
      setTitle(initialNote.title || '');
      setDescription(initialNote.description || '');
      setCategory(initialNote.category || 'bug');
      setPriority(initialNote.priority || 'medium');
      setRoute(initialNote.route || autoContext.route || '/');
      setComponent(initialNote.component || '');
      setDomSelector(initialNote.domSelector || '');
      setSnapshotDataUrl(initialNote.snapshotDataUrl);
      setQuestionMetadata(initialNote.questionMetadata || autoContext.questionMetadata);
      setClientContext(initialNote.context || autoContext.context);
    } else {
      setTitle('');
      setDescription('');
      setCategory('bug');
      setPriority('medium');
      setRoute(autoContext.route || '/');
      setComponent('');
      setDomSelector('');
      setSnapshotDataUrl(undefined);
      setQuestionMetadata(autoContext.questionMetadata);
      setClientContext(autoContext.context);
    }

    if (autoContext.questionMetadata && Object.keys(autoContext.questionMetadata).length > 0) {
      setShowMetadataAccordion(true);
    }

    setTimeout(() => {
      titleInputRef.current?.focus();
    }, 50);
  }, [isOpen, initialNote]);

  // Handle global key events (Escape to close, Paste to capture image)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    const handlePaste = async (e: ClipboardEvent) => {
      const activeElement = document.activeElement;
      // If user is pasting text into an input or textarea, let default paste happen unless it contains an image
      const hasImage = e.clipboardData?.types?.includes('Files') ||
        Array.from(e.clipboardData?.items || []).some(item => item.type.startsWith('image/'));

      if (hasImage) {
        e.preventDefault();
        const imageUrl = await extractImageFromClipboard(e);
        if (imageUrl) {
          setSnapshotDataUrl(imageUrl);
        }
      } else if (activeElement?.tagName !== 'INPUT' && activeElement?.tagName !== 'TEXTAREA') {
        const imageUrl = await extractImageFromClipboard(e);
        if (imageUrl) {
          setSnapshotDataUrl(imageUrl);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('paste', handlePaste);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('paste', handlePaste);
    };
  }, [isOpen, onClose]);

  const handleCaptureScreen = async () => {
    setIsCapturingScreen(true);
    setErrorMsg(null);
    try {
      const dataUrl = await captureScreenSnapshot(1280, 0.7);
      if (dataUrl) {
        setSnapshotDataUrl(dataUrl);
      }
    } catch {
      setErrorMsg('Screen capture was cancelled or denied.');
    } finally {
      setIsCapturingScreen(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      const dataUrl = await extractImageFromClipboard(file);
      if (dataUrl) {
        setSnapshotDataUrl(dataUrl);
      }
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const dataUrl = await extractImageFromClipboard(e);
    if (dataUrl) {
      setSnapshotDataUrl(dataUrl);
    }
  };

  const handleSave = (copyPrompt: boolean = false) => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMsg('Please enter a note title.');
      titleInputRef.current?.focus();
      return;
    }

    const notePayload: Omit<DevNote, 'id' | 'createdAt' | 'updatedAt'> & { id?: string } = {
      ...(initialNote?.id ? { id: initialNote.id } : {}),
      title: trimmedTitle,
      description: description.trim(),
      category,
      priority,
      status: initialNote?.status || 'open',
      route: route.trim() || '/',
      component: component.trim() || undefined,
      domSelector: domSelector.trim() || undefined,
      snapshotDataUrl: snapshotDataUrl || undefined,
      questionMetadata: questionMetadata && Object.keys(questionMetadata).length > 0 ? questionMetadata : undefined,
      context: clientContext,
    };

    const saved = saveDevNote(notePayload);
    if (onSave) {
      onSave(saved);
    }

    if (copyPrompt) {
      const promptMarkdown = generateAntigravityPrompt(saved);
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(promptMarkdown).then(() => {
          setIsCopied(true);
          setTimeout(() => {
            onClose();
          }, 800);
        }).catch(() => {
          setIsCopied(true);
          setTimeout(() => {
            onClose();
          }, 800);
        });
      } else {
        setIsCopied(true);
        setTimeout(() => {
          onClose();
        }, 800);
      }
    } else {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-note-modal-title"
      data-testid="dev-note-modal"
      data-dev-ignore="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-900 to-indigo-950 text-white">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-indigo-500/20 text-indigo-300 rounded-lg border border-indigo-400/30">
              🛠️
            </span>
            <div>
              <h2 id="dev-note-modal-title" className="text-lg font-bold tracking-tight">
                {initialNote?.id ? 'Edit Developer Note' : 'Log Developer Note & Snapshot'}
              </h2>
              <p className="text-xs text-indigo-200/80">
                Record issues, inspect UI components, and generate Antigravity AI prompts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            data-testid="dev-note-close-btn"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Title Field */}
          <div>
            <label htmlFor="dev-note-title" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="dev-note-title"
              ref={titleInputRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fraction pie canvas clipping on mobile viewport"
              data-testid="dev-note-title-input"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all font-medium"
            />
          </div>

          {/* Category & Priority Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DevNoteCategory)}
                data-testid="dev-note-category-select"
                aria-label="Select note category"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as DevNotePriority)}
                data-testid="dev-note-priority-select"
                aria-label="Select note priority"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Markdown Description with Write / Preview Tabs */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="dev-note-description" className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Description (Markdown)
              </label>
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('write')}
                  data-testid="dev-note-tab-write"
                  className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-medium transition-colors ${
                    activeTab === 'write'
                      ? 'bg-white text-indigo-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  data-testid="dev-note-tab-preview"
                  className={`px-2.5 py-1 rounded-md flex items-center gap-1 font-medium transition-colors ${
                    activeTab === 'preview'
                      ? 'bg-white text-indigo-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>
              </div>
            </div>

            {activeTab === 'write' ? (
              <textarea
                id="dev-note-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Observed behavior, steps to reproduce, or notes... (Markdown supported)"
                data-testid="dev-note-description-input"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white font-mono transition-all resize-y"
              />
            ) : (
              <div
                data-testid="dev-note-markdown-preview"
                className="min-h-[104px] p-3.5 bg-slate-50 border border-slate-200 rounded-xl max-h-56 overflow-y-auto"
              >
                <MarkdownPreview content={description} />
              </div>
            )}
          </div>

          {/* Visual Snapshot & Clipboard Paste Section */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Visual Snapshot / Screenshot
            </label>
            {snapshotDataUrl ? (
              <div className="relative rounded-xl border border-indigo-200 bg-indigo-50/50 p-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3 overflow-hidden">
                  <img
                    src={snapshotDataUrl}
                    alt="Captured snapshot preview"
                    data-testid="dev-note-snapshot-thumbnail"
                    className="w-16 h-12 object-cover rounded-lg border border-indigo-200 shadow-sm"
                  />
                  <div className="text-xs truncate">
                    <p className="font-semibold text-slate-800">Snapshot attached</p>
                    <p className="text-slate-500 truncate">
                      {Math.round(snapshotDataUrl.length / 1024)} KB image payload
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSnapshotDataUrl(undefined)}
                  data-testid="dev-note-clear-snapshot-btn"
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="Remove snapshot"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                data-testid="dev-note-snapshot-dropzone"
                className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-xl p-3 text-center bg-slate-50/50 hover:bg-indigo-50/20 transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <div className="flex items-center gap-2 text-slate-600 font-medium text-xs">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCaptureScreen();
                    }}
                    disabled={isCapturingScreen}
                    data-testid="dev-note-capture-screen-btn"
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow-sm transition-colors text-xs disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {isCapturingScreen ? 'Capturing...' : 'Capture Screen'}
                  </button>
                  <span>or paste screenshot (Ctrl+V) / drop image here</span>
                </div>
              </div>
            )}
          </div>

          {/* Route & DOM Details (Collapsible / Compact) */}
          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowMetadataAccordion(!showMetadataAccordion)}
              data-testid="dev-note-toggle-metadata-btn"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 mb-2"
            >
              {showMetadataAccordion ? '▼ Hide' : '▶ Show'} Route & DOM Inspector Details
            </button>

            {showMetadataAccordion && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <div>
                  <label className="block text-slate-500 font-medium mb-0.5">Route</label>
                  <input
                    type="text"
                    value={route}
                    onChange={(e) => setRoute(e.target.value)}
                    placeholder="/"
                    data-testid="dev-note-route-input"
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded font-mono text-xs text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-medium mb-0.5">Component</label>
                  <input
                    type="text"
                    value={component}
                    onChange={(e) => setComponent(e.target.value)}
                    placeholder="e.g. QuestionRenderer"
                    data-testid="dev-note-component-input"
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded font-mono text-xs text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-medium mb-0.5">DOM Selector</label>
                  <input
                    type="text"
                    value={domSelector}
                    onChange={(e) => setDomSelector(e.target.value)}
                    placeholder="#btn or .class"
                    data-testid="dev-note-selector-input"
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded font-mono text-xs text-slate-700"
                  />
                </div>

                {questionMetadata && (
                  <div className="col-span-1 sm:grid-cols-3 sm:col-span-3 pt-2 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-600">
                    <div>
                      <span className="font-semibold text-slate-500">QID:</span> {questionMetadata.questionId || 'N/A'}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Topic:</span> {questionMetadata.topic || 'N/A'}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Level:</span> {questionMetadata.level ?? 'N/A'}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Subject:</span> {questionMetadata.subject || 'N/A'}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            data-testid="dev-note-cancel-btn"
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-xl transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSave(true)}
              data-testid="dev-note-save-and-copy-btn"
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                isCopied
                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                  : 'bg-white border-indigo-200 text-indigo-700 hover:bg-indigo-50 shadow-sm'
              }`}
            >
              {isCopied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Prompt Copied! 📋</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Save & Copy Antigravity Prompt</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSave(false)}
              data-testid="dev-note-save-btn"
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-indigo-200 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Save Note</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DevNoteModal;
