import { createDefaultProject } from '../data/educationalDatasets';
import { BackupEntry, ClimateProject, DatasetMetadata } from '../types/climate';

const LS_PROJECTS_KEY = 'climatelab_local_projects_v1';

function readLocalStorageProjects(): ClimateProject[] {
  try {
    const raw = localStorage.getItem(LS_PROJECTS_KEY);
    if (!raw) {
      const seeded = [createDefaultProject()];
      localStorage.setItem(LS_PROJECTS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as ClimateProject[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [createDefaultProject()];
  } catch {
    return [createDefaultProject()];
  }
}

function writeLocalStorageProjects(projects: ClimateProject[]): void {
  try {
    localStorage.setItem(LS_PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore quota issues gracefully
  }
}

export async function listProjects(): Promise<{ projects: ClimateProject[]; storageSource: 'filesystem' | 'browser' }> {
  try {
    const res = await fetch('/api/projects');
    if (!res.ok) throw new Error('API unavailable');
    const data = (await res.json()) as { projects: ClimateProject[] };
    writeLocalStorageProjects(data.projects);
    return { projects: data.projects, storageSource: 'filesystem' };
  } catch {
    return { projects: readLocalStorageProjects(), storageSource: 'browser' };
  }
}

export async function saveProject(project: ClimateProject): Promise<ClimateProject> {
  const stamped: ClimateProject = { ...project, updatedAt: new Date().toISOString() };
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(stamped),
    });
    if (!res.ok) throw new Error('Failed to save project');
    const data = (await res.json()) as { project: ClimateProject };
    const existing = readLocalStorageProjects().filter((p) => p.id !== data.project.id);
    writeLocalStorageProjects([data.project, ...existing]);
    return data.project;
  } catch {
    const existing = readLocalStorageProjects().filter((p) => p.id !== stamped.id);
    writeLocalStorageProjects([stamped, ...existing]);
    return stamped;
  }
}

export async function createOrImportProject(project: Partial<ClimateProject>): Promise<ClimateProject> {
  try {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Invalid project file' }));
      throw new Error(err.error || 'Failed to create project');
    }
    const data = (await res.json()) as { project: ClimateProject };
    return data.project;
  } catch (err) {
    if ((err as Error).message.includes('Invalid') || (err as Error).message.includes('Project name')) {
      throw err;
    }
    const fallback = createDefaultProject(
      project.id || `proj-${Date.now()}`,
      project.name || 'Untitled Simulation Project'
    );
    const merged: ClimateProject = { ...fallback, ...project, id: fallback.id, name: fallback.name };
    const existing = readLocalStorageProjects().filter((p) => p.id !== merged.id);
    writeLocalStorageProjects([merged, ...existing]);
    return merged;
  }
}

export async function duplicateProject(id: string): Promise<ClimateProject> {
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(id)}/duplicate`, { method: 'POST' });
    if (!res.ok) throw new Error('Duplicate failed');
    const data = (await res.json()) as { project: ClimateProject };
    return data.project;
  } catch {
    const all = readLocalStorageProjects();
    const src = all.find((p) => p.id === id) || all[0];
    const copy: ClimateProject = {
      ...src,
      id: `proj-${Date.now()}`,
      name: `${src.name} (Copy)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    writeLocalStorageProjects([copy, ...all]);
    return copy;
  }
}

export async function renameProject(id: string, name: string): Promise<ClimateProject> {
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(id)}/rename`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) throw new Error('Rename failed');
    const data = (await res.json()) as { project: ClimateProject };
    return data.project;
  } catch {
    const all = readLocalStorageProjects();
    const updated = all.map((p) =>
      p.id === id ? { ...p, name, updatedAt: new Date().toISOString() } : p
    );
    writeLocalStorageProjects(updated);
    return updated.find((p) => p.id === id)!;
  }
}

export async function deleteProject(id: string): Promise<void> {
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
  } catch {
    // Fallback local removal
  }
  const remaining = readLocalStorageProjects().filter((p) => p.id !== id);
  writeLocalStorageProjects(remaining);
}

export async function listBackups(): Promise<BackupEntry[]> {
  try {
    const res = await fetch('/api/backups');
    if (!res.ok) return [];
    const data = (await res.json()) as { backups: BackupEntry[] };
    return data.backups || [];
  } catch {
    return [];
  }
}

export async function restoreBackup(filename: string): Promise<ClimateProject> {
  const res = await fetch(`/api/backups/${encodeURIComponent(filename)}/restore`, { method: 'POST' });
  if (!res.ok) throw new Error('Could not restore backup snapshot.');
  const data = (await res.json()) as { project: ClimateProject };
  return data.project;
}

export async function listDatasets(): Promise<DatasetMetadata[]> {
  try {
    const res = await fetch('/api/datasets');
    if (!res.ok) return [];
    const data = (await res.json()) as { datasets: DatasetMetadata[] };
    return data.datasets || [];
  } catch {
    return [];
  }
}

export async function fetchDataset(name: string): Promise<{
  name: string;
  isSynthetic: boolean;
  sourceLabel: string;
  headers: string[];
  rows: Record<string, string | number>[];
}> {
  const res = await fetch(`/api/datasets/${encodeURIComponent(name)}`);
  if (!res.ok) throw new Error('Failed to load dataset');
  return res.json();
}

export async function uploadDatasetCsv(
  name: string,
  csvText: string
): Promise<{ name: string; headers: string[]; rows: Record<string, string | number>[] }> {
  const res = await fetch('/api/datasets/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, csvText }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'CSV upload failed' }));
    throw new Error(err.error || 'CSV upload failed');
  }
  return res.json();
}

export function computeProjectChangedSections(
  previous: ClimateProject,
  current: ClimateProject
): string[] {
  const sections: Array<keyof ClimateProject> = [
    'name',
    'description',
    'activeScenarioId',
    'scenarios',
    'greenhouse',
    'carbon',
    'ocean',
    'precipitation',
    'deforestation',
    'renewables',
    'biodiversity',
    'risk',
    'notes',
  ];
  return sections.filter((key) => JSON.stringify(previous[key]) !== JSON.stringify(current[key]));
}

export function filterDatasetsByQuery(
  datasets: DatasetMetadata[],
  query: string
): DatasetMetadata[] {
  const q = query.trim().toLowerCase();
  if (!q) return datasets;
  return datasets.filter(
    (d) =>
      d.name.toLowerCase().includes(q) ||
      d.title.toLowerCase().includes(q) ||
      d.sourceLabel.toLowerCase().includes(q) ||
      d.columns.some((c) => c.toLowerCase().includes(q))
  );
}

import { migrateProjectSchema } from '../data/educationalDatasets';

export function validateAndMigrateProjectJson(rawJsonText: string): {
  valid: boolean;
  project?: ClimateProject;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJsonText) as Partial<ClimateProject>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.name !== 'string' || parsed.name.trim().length < 2) {
      return { valid: false, error: 'Project JSON must include a valid name (>= 2 chars).' };
    }
    return { valid: true, project: migrateProjectSchema(parsed) };
  } catch (err) {
    return { valid: false, error: (err as Error).message };
  }
}
