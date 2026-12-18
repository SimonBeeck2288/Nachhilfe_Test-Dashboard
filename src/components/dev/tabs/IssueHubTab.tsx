import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus,
  Search,
  Download,
  Upload,
  FileText,
  Copy,
  Check,
  Trash2,
  Edit,
  AlertCircle,
  Bug,
  Sparkles,
  Palette,
  BookOpen,
  Zap,
  Maximize2,
  X,
  Layers,
  LayoutList,
  LayoutGrid,
} from 'lucide-react';
import type { DevNote, DevNoteCategory, DevNotePriority, DevNoteStatus } from '../../../types/dev';
import {
  getDevNotes,
  updateDevNote,
  deleteDevNote,
  exportDevDataJson,
  importDevDataJson,
} from '../../../utils/devStorage';
import {
  generateAntigravityPrompt,
  generateBatchMarkdownReport,
} from '../../../utils/devPromptGenerator';
import { getAllFeatureTestCases } from '../../../data/devFeatureTestCases';
import { DevNoteModal } from '../DevNoteModal';

const CATEGORIES: Array<{ id: 'all' | DevNoteCategory; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'all', label: 'All Categories', icon: Layers },
  { id: 'bug', label: '🐛 Bugs', icon: Bug },
  { id: 'ux', label: '🎨 UX / UI', icon: Palette },
  { id: 'question_content', label: '📖 Question Content', icon: BookOpen },
  { id: 'feature', label: '✨ Feature Ideas', icon: Sparkles },
  { id: 'performance', label: '⚡ Performance', icon: Zap },
  { id: 'general', label: '📝 General Notes', icon: FileText },
];

const PRIORITIES: Array<{ id: 'all' | DevNotePriority; label: string }> = [
  { id: 'all', label: 'All Priorities' },
  { id: 'critical', label: '🔥 Critical' },
  { id: 'high', label: '🔴 High' },
  { id: 'medium', label: '🟡 Medium' },
  { id: 'low', label: '🟢 Low' },
];

const STATUSES: Array<{ id: 'all' | DevNoteStatus; label: string }> = [
  { id: 'all', label: 'All Statuses' },
  { id: 'open', label: 'Open' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'archived', label: 'Archived' },
];

export const IssueHubTab: React.FC = () => {
  const [notes, setNotes] = useState<DevNote[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | DevNoteCategory>('all');
  const [selectedPriority, setSelectedPriority] = useState<'all' | DevNotePriority>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | DevNoteStatus>('all');
  const [selectedRoute, setSelectedRoute] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Modal states
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<DevNote | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const importFileRef = useRef<HTMLInputElement>(null);

  const loadNotes = () => {
    const loaded = getDevNotes();
    setNotes(loaded);
  };

  useEffect(() => {
    loadNotes();
  }, []);

  // Collect distinct routes from existing notes
  const distinctRoutes = useMemo(() => {
    const routes = new Set<string>();
    notes.forEach((n) => {
      if (n.route) routes.add(n.route);
    });
    return Array.from(routes);
  }, [notes]);

  // Filter notes
  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (selectedCategory !== 'all' && n.category !== selectedCategory) return false;
      if (selectedPriority !== 'all' && n.priority !== selectedPriority) return false;
      if (selectedStatus !== 'all' && n.status !== selectedStatus) return false;
      if (selectedRoute !== 'all' && n.route !== selectedRoute) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = n.title.toLowerCase().includes(q);
        const matchesDesc = n.description.toLowerCase().includes(q);
        const matchesId = n.id.toLowerCase().includes(q);
        const matchesComp = n.component ? n.component.toLowerCase().includes(q) : false;
        const matchesSelector = n.domSelector ? n.domSelector.toLowerCase().includes(q) : false;
        if (!matchesTitle && !matchesDesc && !matchesId && !matchesComp && !matchesSelector) {
          return false;
        }
      }
      return true;
    });
  }, [notes, selectedCategory, selectedPriority, selectedStatus, selectedRoute, searchQuery]);

  // Summary Metrics
  const totalNotes = notes.length;
  const openNotesCount = notes.filter((n) => n.status === 'open').length;
  const inProgressCount = notes.filter((n) => n.status === 'in_progress').length;
  const resolvedCount = notes.filter((n) => n.status === 'resolved').length;

  const handleStatusChange = (noteId: string, newStatus: DevNoteStatus) => {
    const updated = updateDevNote(noteId, { status: newStatus });
    if (updated) {
      setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
    }
  };

  const handleDeleteNote = (noteId: string) => {
    if (window.confirm('Are you sure you want to delete this developer note?')) {
      const success = deleteDevNote(noteId);
      if (success) {
        setNotes((prev) => prev.filter((n) => n.id !== noteId));
        setStatusMessage({ type: 'success', text: 'Note deleted successfully.' });
        setTimeout(() => setStatusMessage(null), 3000);
      }
    }
  };

  const handleCopyPrompt = (note: DevNote) => {
    const promptMarkdown = generateAntigravityPrompt(note);
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(promptMarkdown).then(() => {
        setCopiedNoteId(note.id);
        setTimeout(() => setCopiedNoteId(null), 2000);
      }).catch(() => {
        setCopiedNoteId(note.id);
        setTimeout(() => setCopiedNoteId(null), 2000);
      });
    } else {
      setCopiedNoteId(note.id);
      setTimeout(() => setCopiedNoteId(null), 2000);
    }
  };

  const handleExportJson = () => {
    const jsonString = exportDevDataJson();
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nachhilfe-dev-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ type: 'success', text: 'JSON Backup exported successfully.' });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = importDevDataJson(content);
      if (res.success) {
        loadNotes();
        setStatusMessage({
          type: 'success',
          text: `Successfully imported ${res.notesCount} developer notes!`,
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: `Import failed: ${res.error || 'Invalid JSON format'}`,
        });
      }
      setTimeout(() => setStatusMessage(null), 4000);
      if (importFileRef.current) importFileRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleExportMarkdownReport = () => {
    const allTestCases = getAllFeatureTestCases();
    const reportMarkdown = generateBatchMarkdownReport(notes, allTestCases);
    const blob = new Blob([reportMarkdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nachhilfe-qa-report-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ type: 'success', text: 'Markdown QA Report exported successfully.' });
    setTimeout(() => setStatusMessage(null), 3000);
  };

  return (
    <div className="space-y-6" data-testid="issue-hub-tab">
      {/* Header & Stats Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold">📋</span>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight">
                Issue Hub & Visual Notes Tracker
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Search recorded feedback, view visual screenshots, and copy reproduction-ready Antigravity AI prompts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingNote(null);
                setIsNoteModalOpen(true);
              }}
              data-testid="create-new-note-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-200 transition-colors"
            >
              <Plus className="w-4 h-4" />
              + New Note
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              data-testid="export-json-backup-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
              title="Export JSON Backup"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>

            <label
              data-testid="import-json-backup-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              title="Import JSON Backup"
            >
              <Upload className="w-3.5 h-3.5" />
              Import JSON
              <input
                ref={importFileRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportJsonFile}
                className="hidden"
                data-testid="import-json-file-input"
              />
            </label>

            <button
              type="button"
              onClick={handleExportMarkdownReport}
              data-testid="export-markdown-report-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
              title="Export Markdown Report"
            >
              <FileText className="w-3.5 h-3.5" />
              Markdown Report
            </button>
          </div>
        </div>

        {/* Status Message Notification */}
        {statusMessage && (
          <div
            data-testid="issue-hub-status-alert"
            className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Quick Stats Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Notes</span>
            <p className="text-xl font-bold text-slate-800">{totalNotes}</p>
          </div>
          <div className="p-3 bg-rose-50/50 rounded-xl border border-rose-200">
            <span className="text-[11px] font-semibold text-rose-600 uppercase">🔴 Open</span>
            <p className="text-xl font-bold text-rose-700">{openNotesCount}</p>
          </div>
          <div className="p-3 bg-amber-50/50 rounded-xl border border-amber-200">
            <span className="text-[11px] font-semibold text-amber-600 uppercase">🟡 In Progress</span>
            <p className="text-xl font-bold text-amber-700">{inProgressCount}</p>
          </div>
          <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200">
            <span className="text-[11px] font-semibold text-emerald-600 uppercase">🟢 Resolved</span>
            <p className="text-xl font-bold text-emerald-700">{resolvedCount}</p>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search notes, components, selectors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="issue-search-input"
                className="pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as 'all' | DevNoteCategory)}
              data-testid="issue-category-filter"
              aria-label="Filter by category"
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value as 'all' | DevNotePriority)}
              data-testid="issue-priority-filter"
              aria-label="Filter by priority"
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {PRIORITIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as 'all' | DevNoteStatus)}
              data-testid="issue-status-filter"
              aria-label="Filter by status"
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>

            {distinctRoutes.length > 0 && (
              <select
                value={selectedRoute}
                onChange={(e) => setSelectedRoute(e.target.value)}
                data-testid="issue-route-filter"
                aria-label="Filter by route"
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="all">All Routes</option>
                {distinctRoutes.map((r) => (
                  <option key={r} value={r}>
                    Route: {r}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2 self-end md:self-center">
            <span className="text-xs text-slate-500 font-medium">
              Showing {filteredNotes.length} of {totalNotes} notes
            </span>
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                data-testid="view-cards-btn"
                className={`p-1 rounded-md transition-colors ${
                  viewMode === 'cards' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'
                }`}
                title="Cards View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                data-testid="view-table-btn"
                className={`p-1 rounded-md transition-colors ${
                  viewMode === 'table' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'
                }`}
                title="Table View"
              >
                <LayoutList className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Notes List / Cards Container */}
      <div data-testid="dev-notes-container">
        {filteredNotes.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 border border-slate-200 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
            <h3 className="text-base font-semibold text-slate-700">No developer notes found</h3>
            <p className="text-xs text-slate-400">
              Click "+ New Note" above or use the floating Dev Widget (Ctrl+Shift+D) on any page to record notes.
            </p>
          </div>
        ) : viewMode === 'table' ? (
          /* Table View */
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs" data-testid="notes-table">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Title & ID</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Route / Component</th>
                    <th className="py-3 px-4">Snapshot</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredNotes.map((note) => (
                    <tr
                      key={note.id}
                      data-testid={`note-row-${note.id}`}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4 font-medium">
                        <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-800 text-[11px]">
                          {note.category}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{note.title}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{note.id}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            note.priority === 'critical'
                              ? 'bg-rose-100 text-rose-800'
                              : note.priority === 'high'
                              ? 'bg-orange-100 text-orange-800'
                              : note.priority === 'medium'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {note.priority}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={note.status}
                          onChange={(e) =>
                            handleStatusChange(note.id, e.target.value as DevNoteStatus)
                          }
                          data-testid={`status-select-${note.id}`}
                          aria-label="Update note status"
                          className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                        >
                          <option value="open">🔴 Open</option>
                          <option value="in_progress">🟡 In Progress</option>
                          <option value="resolved">🟢 Resolved</option>
                          <option value="archived">⚪ Archived</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <div>{note.route}</div>
                        {note.component && <div className="text-slate-400">{note.component}</div>}
                      </td>
                      <td className="py-3 px-4">
                        {note.snapshotDataUrl ? (
                          <button
                            type="button"
                            onClick={() => setZoomedImage(note.snapshotDataUrl!)}
                            className="p-1 border rounded hover:border-indigo-400"
                            title="View snapshot"
                          >
                            <img
                              src={note.snapshotDataUrl}
                              alt="thumbnail"
                              className="w-8 h-6 object-cover rounded"
                            />
                          </button>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right space-x-1">
                        <button
                          type="button"
                          onClick={() => handleCopyPrompt(note)}
                          data-testid={`copy-prompt-btn-${note.id}`}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Copy Antigravity Prompt"
                        >
                          {copiedNoteId === note.id ? (
                            <Check className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNote(note);
                            setIsNoteModalOpen(true);
                          }}
                          data-testid={`edit-note-btn-${note.id}`}
                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Edit Note"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(note.id)}
                          data-testid={`delete-note-btn-${note.id}`}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete Note"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Cards View */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredNotes.map((note) => (
              <div
                key={note.id}
                data-testid={`note-card-${note.id}`}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between space-y-4 hover:border-slate-300 transition-all"
              >
                {/* Header */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 bg-slate-900 text-white rounded text-[10px] font-mono font-bold">
                        {note.id}
                      </span>
                      <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[11px] font-semibold border border-indigo-100">
                        {note.category}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          note.priority === 'critical'
                            ? 'bg-rose-100 text-rose-800'
                            : note.priority === 'high'
                            ? 'bg-orange-100 text-orange-800'
                            : note.priority === 'medium'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {note.priority}
                      </span>
                    </div>

                    <select
                      value={note.status}
                      onChange={(e) =>
                        handleStatusChange(note.id, e.target.value as DevNoteStatus)
                      }
                      data-testid={`card-status-select-${note.id}`}
                      aria-label="Update note status"
                      className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                    >
                      <option value="open">🔴 Open</option>
                      <option value="in_progress">🟡 In Progress</option>
                      <option value="resolved">🟢 Resolved</option>
                      <option value="archived">⚪ Archived</option>
                    </select>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    {note.title}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 whitespace-pre-line">
                    {note.description || <span className="italic text-slate-400">No description</span>}
                  </p>
                </div>

                {/* Metadata & Snapshot Preview */}
                <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono">
                    <span>Route: <code className="text-indigo-600 bg-indigo-50 px-1 py-0.5 rounded">{note.route}</code></span>
                    {note.component && <span>Comp: <code className="text-slate-700 bg-slate-100 px-1 py-0.5 rounded">{note.component}</code></span>}
                  </div>

                  {note.questionMetadata && (
                    <div className="bg-slate-50 p-2 rounded-xl text-[11px] text-slate-600 border border-slate-200 flex flex-wrap gap-2">
                      {note.questionMetadata.questionId && (
                        <span><strong>QID:</strong> {note.questionMetadata.questionId}</span>
                      )}
                      {note.questionMetadata.topic && (
                        <span><strong>Topic:</strong> {note.questionMetadata.topic}</span>
                      )}
                      {note.questionMetadata.level !== undefined && (
                        <span><strong>Lvl:</strong> {note.questionMetadata.level}</span>
                      )}
                    </div>
                  )}

                  {note.snapshotDataUrl && (
                    <div
                      className="relative group rounded-xl overflow-hidden border border-slate-200 cursor-pointer max-h-32 bg-slate-900"
                      onClick={() => setZoomedImage(note.snapshotDataUrl!)}
                      title="Click to zoom snapshot"
                    >
                      <img
                        src={note.snapshotDataUrl}
                        alt="Snapshot"
                        className="w-full h-28 object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1">
                        <Maximize2 className="w-4 h-4" />
                        Click to enlarge
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Actions Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-[10px] text-slate-400">
                    {new Date(note.createdAt).toLocaleDateString()}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyPrompt(note)}
                      data-testid={`card-copy-prompt-btn-${note.id}`}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                        copiedNoteId === note.id
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-600'
                      }`}
                    >
                      {copiedNoteId === note.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied! 📋</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Prompt</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingNote(note);
                        setIsNoteModalOpen(true);
                      }}
                      data-testid={`card-edit-btn-${note.id}`}
                      className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
                      title="Edit Note"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteNote(note.id)}
                      data-testid={`card-delete-btn-${note.id}`}
                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                      title="Delete Note"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Snapshot Zoom Modal Overlay */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in"
          onClick={() => setZoomedImage(null)}
          data-testid="snapshot-zoom-modal"
        >
          <div className="relative max-w-4xl max-h-[90vh] bg-slate-900 p-2 rounded-2xl border border-slate-700 shadow-2xl">
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              className="absolute top-4 right-4 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={zoomedImage}
              alt="Zoomed Screenshot"
              className="max-h-[85vh] max-w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      {/* DevNoteModal for Adding / Editing Notes */}
      <DevNoteModal
        isOpen={isNoteModalOpen}
        onClose={() => {
          setIsNoteModalOpen(false);
          setEditingNote(null);
        }}
        initialNote={editingNote}
        onSave={() => {
          loadNotes();
          setIsNoteModalOpen(false);
          setEditingNote(null);
        }}
      />
    </div>
  );
};

export default IssueHubTab;
