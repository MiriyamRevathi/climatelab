import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FolderOpen,
  History,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BackupEntry, ClimateProject } from '../types/climate';
import { ActionButton } from './ui/LabPrimitives';
import { exportObjectAsJson } from '../utils/exportHelpers';

interface ProjectManagerModalProps {
  open: boolean;
  onClose: () => void;
  projects: ClimateProject[];
  activeProjectId: string;
  storageSource: 'filesystem' | 'browser';
  backups: BackupEntry[];
  onRefreshBackups: () => void;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string, description: string) => Promise<void>;
  onDuplicateProject: (id: string) => Promise<void>;
  onRenameProject: (id: string, name: string) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onImportProjectJson: (project: Partial<ClimateProject>) => Promise<void>;
  onRestoreBackup: (filename: string) => Promise<ClimateProject>;
}

export function ProjectManagerModal({
  open,
  onClose,
  projects,
  activeProjectId,
  storageSource,
  backups,
  onRefreshBackups,
  onSelectProject,
  onCreateProject,
  onDuplicateProject,
  onRenameProject,
  onDeleteProject,
  onImportProjectJson,
  onRestoreBackup,
}: ProjectManagerModalProps) {
  const [tab, setTab] = useState<'projects' | 'new' | 'backups'>('projects');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'ok'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      onRefreshBackups();
      setFeedback(null);
    }
  }, [open]);

  if (!open) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Enter a project name of at least 2 characters.' });
      return;
    }
    try {
      await onCreateProject(newName.trim(), newDesc.trim());
      setNewName('');
      setNewDesc('');
      setTab('projects');
      setFeedback({ type: 'ok', text: 'New simulation project created and saved as JSON.' });
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<ClimateProject>;
      if (!parsed.name || typeof parsed.name !== 'string') {
        throw new Error('JSON file is missing a valid "name" field.');
      }
      await onImportProjectJson(parsed);
      setFeedback({ type: 'ok', text: `Imported "${parsed.name}" into local project storage.` });
    } catch (err) {
      setFeedback({ type: 'error', text: `Import error: ${(err as Error).message}` });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Project Manager"
    >
      <div className="w-full max-w-3xl bg-white dark:bg-[#171E1B] border border-[#DFD8EE] dark:border-[#2C3933] rounded-xl overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5DFF1] dark:border-[#26312C]">
          <div>
            <h2 className="text-lg font-semibold text-[#1C2320] dark:text-[#ECF2EE]">
              Local Project Manager
            </h2>
            <p className="text-xs text-[#5B6862] dark:text-[#96A69F] mt-0.5">
              File-based JSON persistence ({storageSource === 'filesystem' ? 'data/projects/*.json' : 'Browser LocalStorage'}) · Zero database
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project manager"
            className="p-2 rounded-lg text-[#5B6862] hover:bg-[#F3F0F8] dark:hover:bg-[#232D29] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-[#FAF9FC] dark:bg-[#131916] border-b border-[#E5DFF1] dark:border-[#26312C]">
          <div className="flex items-center gap-1 p-1 bg-[#EFEBF7] dark:bg-[#1E2723] rounded-lg">
            <button
              type="button"
              onClick={() => setTab('projects')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tab === 'projects'
                  ? 'bg-white dark:bg-[#2A3631] text-[#1B4332] dark:text-[#ECF2EE] shadow-xs'
                  : 'text-[#5B6862] dark:text-[#96A69F]'
              }`}
            >
              Projects ({projects.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('new')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tab === 'new'
                  ? 'bg-white dark:bg-[#2A3631] text-[#1B4332] dark:text-[#ECF2EE] shadow-xs'
                  : 'text-[#5B6862] dark:text-[#96A69F]'
              }`}
            >
              New Project
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('backups');
                onRefreshBackups();
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tab === 'backups'
                  ? 'bg-white dark:bg-[#2A3631] text-[#1B4332] dark:text-[#ECF2EE] shadow-xs'
                  : 'text-[#5B6862] dark:text-[#96A69F]'
              }`}
            >
              Backups & Recovery ({backups.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileImport}
            />
            <ActionButton variant="secondary" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-3.5 h-3.5" />
              Import JSON
            </ActionButton>
          </div>
        </div>

        <div className="p-5 max-h-[62vh] overflow-y-auto space-y-4">
          {feedback && (
            <div
              className={`px-3.5 py-2.5 rounded-lg text-xs border ${
                feedback.type === 'error'
                  ? 'bg-[#FDF2F2] text-[#991B1B] border-[#F3C5C5] dark:bg-[#2D1717] dark:text-[#FCA5A5] dark:border-[#5C2B2B]'
                  : 'bg-[#EEF6F1] text-[#1B4332] border-[#CBE0D4] dark:bg-[#162C22] dark:text-[#6EE7B7] dark:border-[#244D3B]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {tab === 'projects' && (
            <div className="divide-y divide-[#E5DFF1] dark:divide-[#26312C] border border-[#E5DFF1] dark:border-[#26312C] rounded-lg">
              {projects.map((p) => {
                const isActive = p.id === activeProjectId;
                return (
                  <div
                    key={p.id}
                    className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isActive ? 'bg-[#F2F7F4] dark:bg-[#192821]' : 'bg-white dark:bg-[#171E1B]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      {renamingId === p.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={renameText}
                            onChange={(e) => setRenameText(e.target.value)}
                            className="px-2.5 py-1 text-sm rounded-md border border-[#CFC5E6] dark:border-[#364740] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE] w-full max-w-xs"
                          />
                          <ActionButton
                            variant="primary"
                            onClick={async () => {
                              if (renameText.trim().length < 2) return;
                              await onRenameProject(p.id, renameText.trim());
                              setRenamingId(null);
                              setFeedback({ type: 'ok', text: 'Project renamed.' });
                            }}
                          >
                            Save
                          </ActionButton>
                          <ActionButton variant="subtle" onClick={() => setRenamingId(null)}>
                            Cancel
                          </ActionButton>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-[#1C2320] dark:text-[#ECF2EE] truncate">
                              {p.name}
                            </span>
                            {isActive && (
                              <span className="text-xs font-medium text-[#1B4332] dark:text-[#34D399]">
                                · Active
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#5B6862] dark:text-[#96A69F] truncate mt-0.5">
                            {p.description || 'No description'}
                          </div>
                          <div className="text-[11px] font-mono text-[#738079] dark:text-[#7E9088] mt-1">
                            {p.id}.json · {p.scenarios.length} scenarios · Updated{' '}
                            {new Date(p.updatedAt).toLocaleDateString()}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {!isActive && (
                        <ActionButton
                          variant="primary"
                          onClick={() => {
                            onSelectProject(p.id);
                            onClose();
                          }}
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          Open
                        </ActionButton>
                      )}
                      <ActionButton
                        variant="secondary"
                        onClick={() => {
                          setRenamingId(p.id);
                          setRenameText(p.name);
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Rename
                      </ActionButton>
                      <ActionButton
                        variant="secondary"
                        onClick={async () => {
                          await onDuplicateProject(p.id);
                          setFeedback({ type: 'ok', text: `Duplicated "${p.name}".` });
                        }}
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Duplicate
                      </ActionButton>
                      <ActionButton
                        variant="secondary"
                        onClick={() => exportObjectAsJson(`${p.id}.json`, p)}
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export
                      </ActionButton>
                      {projects.length > 1 && (
                        <ActionButton
                          variant="danger"
                          onClick={async () => {
                            await onDeleteProject(p.id);
                            setFeedback({
                              type: 'ok',
                              text: `Moved "${p.name}" to backup archive and removed from active projects.`,
                            });
                            onRefreshBackups();
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </ActionButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'new' && (
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  placeholder="e.g., Northern Hemisphere Decarbonization 2050"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2E3833] dark:text-[#D1DDD6] mb-1">
                  Research Objective / Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe the climate variables, regional focus, or policy hypothesis under investigation..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#DFD8EE] dark:border-[#314039] bg-white dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <ActionButton variant="secondary" onClick={() => setTab('projects')}>
                  Cancel
                </ActionButton>
                <ActionButton type="submit" variant="primary">
                  <Plus className="w-3.5 h-3.5" />
                  Create Project File
                </ActionButton>
              </div>
            </form>
          )}

          {tab === 'backups' && (
            <div className="space-y-3">
              <p className="text-xs text-[#5B6862] dark:text-[#96A69F]">
                Before every overwrite or deletion, ClimateLab saves an immutable JSON snapshot to{' '}
                <span className="font-mono">data/projects/backups/</span> for one-click recovery.
              </p>
              {backups.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#5B6862] dark:text-[#96A69F] border border-dashed border-[#DFD8EE] dark:border-[#2E3B35] rounded-lg">
                  <History className="w-5 h-5 mx-auto mb-2 opacity-60" />
                  No backup snapshots yet. Save or modify a project to create automatic recovery points.
                </div>
              ) : (
                <div className="divide-y divide-[#E5DFF1] dark:divide-[#26312C] border border-[#E5DFF1] dark:border-[#26312C] rounded-lg">
                  {backups.map((b) => (
                    <div
                      key={b.filename}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[#1C2320] dark:text-[#ECF2EE] truncate">
                          {b.filename}
                        </div>
                        <div className="text-[#627069] dark:text-[#8E9F98] mt-0.5">
                          Project: {b.projectId} · {(b.sizeBytes / 1024).toFixed(1)} KB ·{' '}
                          {new Date(b.timestamp).toLocaleString()}
                        </div>
                      </div>
                      <ActionButton
                        variant="secondary"
                        onClick={async () => {
                          try {
                            const restored = await onRestoreBackup(b.filename);
                            setFeedback({
                              type: 'ok',
                              text: `Restored "${restored.name}" from backup snapshot.`,
                            });
                          } catch (err) {
                            setFeedback({ type: 'error', text: (err as Error).message });
                          }
                        }}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restore
                      </ActionButton>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
