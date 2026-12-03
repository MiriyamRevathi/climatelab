import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CloudRain,
  Compass,
  FileText,
  Flame,
  FolderOpen,
  History,
  LayoutDashboard,
  Leaf,
  Menu,
  Moon,
  Save,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  Thermometer,
  Trees,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { createDefaultProject } from './data/educationalDatasets';
import { BackupEntry, ClimateProject, ModuleId } from './types/climate';
import {
  createOrImportProject,
  deleteProject,
  duplicateProject,
  listBackups,
  listProjects,
  renameProject,
  restoreBackup,
  saveProject,
} from './services/projectApi';
import { ProjectManagerModal } from './components/ProjectManagerModal';
import { DashboardModule } from './modules/DashboardModule';
import { TemperatureExplorerModule } from './modules/TemperatureExplorerModule';
import { GreenhouseSimulatorModule } from './modules/GreenhouseSimulatorModule';
import { CarbonCalculatorModule } from './modules/CarbonCalculatorModule';
import { OceanLabModule } from './modules/OceanLabModule';
import { PrecipitationLabModule } from './modules/PrecipitationLabModule';
import { WeatherPatternModule } from './modules/WeatherPatternModule';
import { DeforestationModule } from './modules/DeforestationModule';
import { RenewableEnergyModule } from './modules/RenewableEnergyModule';
import { ScenarioBuilderModule } from './modules/ScenarioBuilderModule';
import { BiodiversityExplorerModule } from './modules/BiodiversityExplorerModule';
import { ImpactAnalyticsModule } from './modules/ImpactAnalyticsModule';
import { HistoricalExplorerModule } from './modules/HistoricalExplorerModule';
import { RiskAssessmentModule } from './modules/RiskAssessmentModule';
import { ReportsStudioModule } from './modules/ReportsStudioModule';

interface NavGroup {
  group: string;
  items: { id: ModuleId; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    group: 'Core Studio',
    items: [
      { id: 'dashboard', label: 'Climate Dashboard', icon: LayoutDashboard },
      { id: 'scenarios', label: 'Scenario Builder', icon: SlidersHorizontal },
      { id: 'reports', label: 'Research & Reports', icon: FileText },
    ],
  },
  {
    group: 'Atmosphere & Climate',
    items: [
      { id: 'temperature', label: 'Global Temperature', icon: Thermometer },
      { id: 'greenhouse', label: 'Greenhouse Simulator', icon: Flame },
      { id: 'historical', label: 'Historical Explorer', icon: History },
      { id: 'weather', label: 'Weather Patterns', icon: Compass },
    ],
  },
  {
    group: 'Hydrosphere & Biosphere',
    items: [
      { id: 'ocean', label: 'Ocean & Sea-Level', icon: Waves },
      { id: 'precipitation', label: 'Rainfall & Drought', icon: CloudRain },
      { id: 'deforestation', label: 'Deforestation Lab', icon: Trees },
      { id: 'biodiversity', label: 'Biodiversity Explorer', icon: Leaf },
    ],
  },
  {
    group: 'Human Systems & Risk',
    items: [
      { id: 'carbon', label: 'Carbon Calculator', icon: Activity },
      { id: 'renewables', label: 'Renewable Energy', icon: Wind },
      { id: 'analytics', label: 'Impact Analytics', icon: BarChart3 },
      { id: 'risk', label: 'Risk Assessment', icon: ShieldAlert },
    ],
  },
];

const LS_THEME_KEY = 'climatelab_theme_v1';
const LS_ACTIVE_PROJECT_KEY = 'climatelab_active_project_id_v1';
const LS_ACTIVE_MODULE_KEY = 'climatelab_active_module_v1';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LS_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [activeModule, setActiveModule] = useState<ModuleId>(() => {
    try {
      const saved = localStorage.getItem(LS_ACTIVE_MODULE_KEY) as ModuleId | null;
      return saved || 'dashboard';
    } catch {
      return 'dashboard';
    }
  });

  const [projects, setProjects] = useState<ClimateProject[]>([createDefaultProject()]);
  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    try {
      return localStorage.getItem(LS_ACTIVE_PROJECT_KEY) || 'proj-global-baseline';
    } catch {
      return 'proj-global-baseline';
    }
  });
  const [storageSource, setStorageSource] = useState<'filesystem' | 'browser'>('filesystem');
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navFilter, setNavFilter] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(LS_THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_ACTIVE_MODULE_KEY, activeModule);
    } catch {
      // ignore
    }
  }, [activeModule]);

  // Load local JSON projects on mount
  const loadAllProjects = useCallback(async () => {
    const res = await listProjects();
    setProjects(res.projects);
    setStorageSource(res.storageSource);
    setActiveProjectId((prev) => {
      if (res.projects.some((p) => p.id === prev)) return prev;
      return res.projects[0]?.id || prev;
    });
  }, []);

  const refreshBackups = useCallback(async () => {
    const list = await listBackups();
    setBackups(list);
  }, []);

  useEffect(() => {
    loadAllProjects();
  }, [loadAllProjects]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const flashNotice = (text: string) => {
    setSaveNotice(text);
    window.setTimeout(() => {
      setSaveNotice((curr) => (curr === text ? null : curr));
    }, 2800);
  };

  const updateActiveProject = useCallback(
    (updater: (prev: ClimateProject) => ClimateProject) => {
      setProjects((prevList) =>
        prevList.map((p) => (p.id === activeProject.id ? updater(p) : p))
      );
      setDirty(true);
    },
    [activeProject.id]
  );

  const handleSaveActiveProject = useCallback(async () => {
    const saved = await saveProject(activeProject);
    setProjects((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
    setDirty(false);
    flashNotice('Saved to local JSON');
  }, [activeProject]);

  const handleSelectProject = (id: string) => {
    setActiveProjectId(id);
    setDirty(false);
    try {
      localStorage.setItem(LS_ACTIVE_PROJECT_KEY, id);
    } catch {
      // ignore
    }
  };

  const handleCreateProject = async (name: string, description: string) => {
    const fresh = createDefaultProject(`proj-${Date.now()}`, name);
    fresh.description = description || fresh.description;
    const saved = await createOrImportProject(fresh);
    setProjects((prev) => [saved, ...prev]);
    handleSelectProject(saved.id);
    flashNotice('Created project');
  };

  const handleDuplicateProject = async (id: string) => {
    const copy = await duplicateProject(id);
    setProjects((prev) => [copy, ...prev]);
    handleSelectProject(copy.id);
  };

  const handleRenameProject = async (id: string, name: string) => {
    const updated = await renameProject(id, name);
    setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
  };

  const handleDeleteProject = async (id: string) => {
    await deleteProject(id);
    setProjects((prev) => {
      const remaining = prev.filter((p) => p.id !== id);
      if (activeProjectId === id && remaining[0]) {
        handleSelectProject(remaining[0].id);
      }
      return remaining.length > 0 ? remaining : [createDefaultProject()];
    });
  };

  const handleImportProjectJson = async (payload: Partial<ClimateProject>) => {
    const imported = await createOrImportProject({
      ...payload,
      id: payload.id ? `${payload.id}-${Date.now().toString().slice(-4)}` : `proj-${Date.now()}`,
    });
    setProjects((prev) => [imported, ...prev]);
    handleSelectProject(imported.id);
  };

  const handleRestoreBackup = async (filename: string) => {
    const restored = await restoreBackup(filename);
    await loadAllProjects();
    handleSelectProject(restored.id);
    return restored;
  };

  const filteredNavGroups = useMemo(() => {
    const q = navFilter.trim().toLowerCase();
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((item) => item.label.toLowerCase().includes(q)),
    })).filter((g) => g.items.length > 0);
  }, [navFilter]);

  const activeModuleMeta = useMemo(() => {
    for (const g of NAV_GROUPS) {
      const found = g.items.find((i) => i.id === activeModule);
      if (found) return { group: g.group, label: found.label };
    }
    return { group: 'Core Studio', label: 'Climate Dashboard' };
  }, [activeModule]);

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return (
          <DashboardModule
            project={activeProject}
            projects={projects}
            onNavigate={setActiveModule}
            onSelectProject={handleSelectProject}
            onOpenProjectManager={() => setProjectModalOpen(true)}
            onSaveProject={handleSaveActiveProject}
          />
        );
      case 'temperature':
        return <TemperatureExplorerModule />;
      case 'greenhouse':
        return (
          <GreenhouseSimulatorModule
            params={activeProject.greenhouse}
            onChange={(greenhouse) => updateActiveProject((p) => ({ ...p, greenhouse }))}
          />
        );
      case 'carbon':
        return (
          <CarbonCalculatorModule
            state={activeProject.carbon}
            onChange={(carbon) => updateActiveProject((p) => ({ ...p, carbon }))}
          />
        );
      case 'ocean':
        return (
          <OceanLabModule
            params={activeProject.ocean}
            onChange={(ocean) => updateActiveProject((p) => ({ ...p, ocean }))}
          />
        );
      case 'precipitation':
        return (
          <PrecipitationLabModule
            params={activeProject.precipitation}
            onChange={(precipitation) => updateActiveProject((p) => ({ ...p, precipitation }))}
          />
        );
      case 'weather':
        return <WeatherPatternModule />;
      case 'deforestation':
        return (
          <DeforestationModule
            params={activeProject.deforestation}
            onChange={(deforestation) => updateActiveProject((p) => ({ ...p, deforestation }))}
          />
        );
      case 'renewables':
        return (
          <RenewableEnergyModule
            params={activeProject.renewables}
            onChange={(renewables) => updateActiveProject((p) => ({ ...p, renewables }))}
          />
        );
      case 'scenarios':
        return (
          <ScenarioBuilderModule
            scenarios={activeProject.scenarios}
            activeScenarioId={activeProject.activeScenarioId}
            onChangeScenarios={(scenarios, activeScenarioId) =>
              updateActiveProject((p) => ({ ...p, scenarios, activeScenarioId }))
            }
          />
        );
      case 'biodiversity':
        return (
          <BiodiversityExplorerModule
            params={activeProject.biodiversity}
            onChange={(biodiversity) => updateActiveProject((p) => ({ ...p, biodiversity }))}
          />
        );
      case 'analytics':
        return <ImpactAnalyticsModule project={activeProject} />;
      case 'historical':
        return <HistoricalExplorerModule />;
      case 'risk':
        return (
          <RiskAssessmentModule
            params={activeProject.risk}
            onChange={(risk) => updateActiveProject((p) => ({ ...p, risk }))}
          />
        );
      case 'reports':
        return (
          <ReportsStudioModule
            project={activeProject}
            onChangeNotes={(notes) => updateActiveProject((p) => ({ ...p, notes }))}
            onSaveProject={handleSaveActiveProject}
          />
        );
      default:
        return null;
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Wordmark */}
      <div className="px-5 h-14 flex items-center justify-between border-b border-[#E5DFF1] dark:border-[#242F2A] shrink-0">
        <button
          type="button"
          onClick={() => {
            setActiveModule('dashboard');
            setMobileMenuOpen(false);
          }}
          className="text-lg font-bold tracking-tight text-[#1B4332] dark:text-[#ECF2EE] whitespace-nowrap cursor-pointer"
        >
          ClimateLab
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close menu"
          className="lg:hidden p-1.5 rounded-md text-[#5B6862] hover:bg-[#EFEBF7] dark:hover:bg-[#222B27]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Sidebar Module Filter */}
      <div className="px-3.5 pt-3 pb-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#738079] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={navFilter}
            onChange={(e) => setNavFilter(e.target.value)}
            placeholder="Filter 15 modules..."
            aria-label="Filter modules"
            className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-[#F6F4FA] dark:bg-[#1C2420] border border-[#E5DFF1] dark:border-[#2A3631] text-[#1C2320] dark:text-[#ECF2EE] placeholder:text-[#738079] focus:outline-none focus:border-[#6D5B97]"
          />
        </div>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5" aria-label="ClimateLab modules">
        {filteredNavGroups.map((group) => (
          <div key={group.group} className="space-y-1">
            <div className="px-2.5 text-[11px] font-semibold text-[#6D5B97] dark:text-[#A99BD6]">
              {group.group}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveModule(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#E4EFE9] text-[#1B4332] dark:bg-[#1D352A] dark:text-[#6EE7B7]'
                      : 'text-[#3E4A44] dark:text-[#B5C4BC] hover:bg-[#F3F0F8] dark:hover:bg-[#1E2623]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 opacity-85" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Active Project Quick Footer */}
      <div className="p-3.5 border-t border-[#E5DFF1] dark:border-[#242F2A] shrink-0">
        <button
          type="button"
          onClick={() => {
            setProjectModalOpen(true);
            setMobileMenuOpen(false);
          }}
          className="w-full text-left px-3 py-2 rounded-lg bg-[#F6F4FA] dark:bg-[#1B231F] hover:bg-[#ECE6F6] dark:hover:bg-[#232E29] border border-[#E5DFF1] dark:border-[#2A3631] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#6D5B97] dark:text-[#B8A9E3]">
            <span>Active JSON Project</span>
            <FolderOpen className="w-3.5 h-3.5 shrink-0" />
          </div>
          <div className="text-xs font-semibold text-[#1C2320] dark:text-[#ECF2EE] truncate mt-0.5">
            {activeProject.name}
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF9FC] dark:bg-[#111614] text-[#1C2320] dark:text-[#ECF2EE]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[256px] lg:fixed lg:inset-y-0 bg-white dark:bg-[#151B18] border-r border-[#E5DFF1] dark:border-[#242F2A] z-30">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-[270px] max-w-[85vw] bg-white dark:bg-[#151B18] border-r border-[#E5DFF1] dark:border-[#242F2A] z-50">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-[256px] flex flex-col min-w-0">
        {/* Clean Single-Row Contextual Top Bar */}
        <header className="sticky top-0 z-20 h-14 bg-white/95 dark:bg-[#151B18]/95 backdrop-blur-xs border-b border-[#E5DFF1] dark:border-[#242F2A] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-1 rounded-lg text-[#3E4A44] dark:text-[#C4D1CA] hover:bg-[#F3F0F8] dark:hover:bg-[#222B27] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#5B6862] dark:text-[#96A69F] truncate">
              <span className="hidden sm:inline">{activeModuleMeta.group}</span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#1C2320] dark:text-[#ECF2EE] truncate">
                {activeModuleMeta.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {saveNotice && (
              <span className="hidden md:inline text-xs font-medium text-[#059669] dark:text-[#34D399] whitespace-nowrap">
                {saveNotice}
              </span>
            )}

            <button
              type="button"
              onClick={() => setProjectModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#DFD8EE] dark:border-[#303E38] bg-[#FAF9FC] dark:bg-[#1B231F] text-[#2E3833] dark:text-[#D1DDD6] hover:bg-[#F3F0F8] dark:hover:bg-[#242F2A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span className="max-w-[160px] truncate">{activeProject.name}</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle light and dark theme"
              className="p-2 rounded-lg border border-[#DFD8EE] dark:border-[#303E38] text-[#3E4A44] dark:text-[#D1DDD6] hover:bg-[#F3F0F8] dark:hover:bg-[#242F2A] transition-colors cursor-pointer shrink-0"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleSaveActiveProject}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#1B4332] hover:bg-[#133124] text-white dark:bg-[#10B981] dark:hover:bg-[#059669] dark:text-[#0B1712] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {dirty ? 'Save Changes' : 'Save Project'}
            </button>
          </div>
        </header>

        {/* Main Laboratory Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {renderModule()}
        </main>
      </div>

      {/* File-based Project Manager Modal */}
      <ProjectManagerModal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        projects={projects}
        activeProjectId={activeProject.id}
        storageSource={storageSource}
        backups={backups}
        onRefreshBackups={refreshBackups}
        onSelectProject={handleSelectProject}
        onCreateProject={handleCreateProject}
        onDuplicateProject={handleDuplicateProject}
        onRenameProject={handleRenameProject}
        onDeleteProject={handleDeleteProject}
        onImportProjectJson={handleImportProjectJson}
        onRestoreBackup={handleRestoreBackup}
      />
    </div>
  );
}
