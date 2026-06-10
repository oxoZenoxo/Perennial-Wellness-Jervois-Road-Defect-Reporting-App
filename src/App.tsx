/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Building, LogOut, Settings, RefreshCw, ClipboardCheck, 
  HelpCircle, Clock, Check, Wifi, WifiOff, AlertTriangle 
} from 'lucide-react';

import { 
  Defect, LevelConfig, RoomConfig, AreaConfig, DefectTypeConfig, AppConfig, DefectStatus 
} from './types';
import { 
  INITIAL_LEVELS, getInitialRooms, getInitialAreas, INITIAL_DEFECT_TYPES 
} from './initialData';

import { LoginScreen } from './components/LoginScreen';
import { ReportForm } from './components/ReportForm';
import { HistoryTable } from './components/HistoryTable';
import { ManagePanel } from './components/ManagePanel';

export default function App() {
  // 1. Session Storage Login check
  const [currentUser, setCurrentUser] = useState<{ name: string; contact: string } | null>(() => {
    const saved = sessionStorage.getItem('pwj_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  // 2. Load configurations and master data lists from local storage with real-world fallbacks
  const MASTER_DATA_VERSION = 'v6_clean_locations';

  const [levels, setLevels] = useState<LevelConfig[]>(() => {
    try {
      const currentVersion = localStorage.getItem('pwj_master_version');
      if (currentVersion !== MASTER_DATA_VERSION) {
        localStorage.setItem('pwj_master_version', MASTER_DATA_VERSION);
        localStorage.setItem('pwj_levels', JSON.stringify(INITIAL_LEVELS));
        localStorage.setItem('pwj_rooms', JSON.stringify(getInitialRooms()));
        localStorage.setItem('pwj_areas', JSON.stringify(getInitialAreas()));
        localStorage.setItem('pwj_defect_types', JSON.stringify(INITIAL_DEFECT_TYPES));
        return INITIAL_LEVELS;
      }
      const saved = localStorage.getItem('pwj_levels');
      return saved ? JSON.parse(saved) : INITIAL_LEVELS;
    } catch {
      return INITIAL_LEVELS;
    }
  });

  const [rooms, setRooms] = useState<RoomConfig[]>(() => {
    try {
      const currentVersion = localStorage.getItem('pwj_master_version');
      if (currentVersion !== MASTER_DATA_VERSION) {
        return getInitialRooms();
      }
      const saved = localStorage.getItem('pwj_rooms');
      return saved ? JSON.parse(saved) : getInitialRooms();
    } catch {
      return getInitialRooms();
    }
  });

  const [areas, setAreas] = useState<AreaConfig[]>(() => {
    try {
      const currentVersion = localStorage.getItem('pwj_master_version');
      if (currentVersion !== MASTER_DATA_VERSION) {
        return getInitialAreas();
      }
      const saved = localStorage.getItem('pwj_areas');
      return saved ? JSON.parse(saved) : getInitialAreas();
    } catch {
      return getInitialAreas();
    }
  });

  const [defectTypes, setDefectTypes] = useState<DefectTypeConfig[]>(() => {
    try {
      const currentVersion = localStorage.getItem('pwj_master_version');
      if (currentVersion !== MASTER_DATA_VERSION) {
        return INITIAL_DEFECT_TYPES;
      }
      const saved = localStorage.getItem('pwj_defect_types');
      return saved ? JSON.parse(saved) : INITIAL_DEFECT_TYPES;
    } catch {
      return INITIAL_DEFECT_TYPES;
    }
  });

  const [config, setConfig] = useState<AppConfig>(() => {
    const DEFAULT_GAS_URL = '';
    try {
      const saved = localStorage.getItem('pwj_config');
      if (!saved) {
        return { gasUrl: DEFAULT_GAS_URL, adminPin: '1234' };
      }
      const parsed = JSON.parse(saved);
      if (!parsed.gasUrl) {
        parsed.gasUrl = DEFAULT_GAS_URL;
      }
      return parsed;
    } catch {
      return { gasUrl: DEFAULT_GAS_URL, adminPin: '1234' };
    }
  });

  // 3. Logged defects list
  const [defects, setDefects] = useState<Defect[]>(() => {
    try {
      const saved = localStorage.getItem('pwj_defects');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Dynamic UI Control
  const [loading, setLoading] = useState(false);
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [clockTime, setClockTime] = useState('');
  const [syncError, setSyncError] = useState<string | null>(null);

  // 4. Persistence Effect for custom lists
  useEffect(() => {
    try {
      localStorage.setItem('pwj_levels', JSON.stringify(levels));
    } catch (e) {
      console.warn('Failed to save levels to localStorage:', e);
    }
  }, [levels]);

  useEffect(() => {
    try {
      localStorage.setItem('pwj_rooms', JSON.stringify(rooms));
    } catch (e) {
      console.warn('Failed to save rooms to localStorage:', e);
    }
  }, [rooms]);

  useEffect(() => {
    try {
      localStorage.setItem('pwj_areas', JSON.stringify(areas));
    } catch (e) {
      console.warn('Failed to save areas to localStorage:', e);
    }
  }, [areas]);

  useEffect(() => {
    try {
      localStorage.setItem('pwj_defect_types', JSON.stringify(defectTypes));
    } catch (e) {
      console.warn('Failed to save defectTypes to localStorage:', e);
    }
  }, [defectTypes]);

  useEffect(() => {
    try {
      localStorage.setItem('pwj_config', JSON.stringify(config));
    } catch (e) {
      console.warn('Failed to save config to localStorage:', e);
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem('pwj_defects', JSON.stringify(defects));
    } catch (e) {
      console.warn('Failed to save defects to localStorage. Quota exceeded or permission denied.', e);
    }
  }, [defects]);

  // Clock ticking for footer operation
  useEffect(() => {
    const updateClock = () => {
      const d = new Date();
      setClockTime(d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // 5. Cloud fetch of Google Sheets records
  const syncWithGoogleSheets = async () => {
    if (!config.gasUrl) return;
    setLoading(true);
    try {
      const response = await fetch(config.gasUrl);
      const resData = await response.json();
      
      if (resData && resData.status === 'success' && Array.isArray(resData.data)) {
        setSyncError(null); // Clear errors on success!
        // Map sheet row structures back to our frontend interface. 
        // Use exact structural column headers:
        const mapped: Defect[] = resData.data.map((row: any) => {
          // compile potential Photo links
          const photoList: string[] = [];
          if (row['Photo 1 URL']) photoList.push(row['Photo 1 URL']);
          if (row['Photo 2 URL']) photoList.push(row['Photo 2 URL']);
          if (row['Photo 3 URL']) photoList.push(row['Photo 3 URL']);
          if (row['Photo 4 URL']) photoList.push(row['Photo 4 URL']);
          if (row['Photo 5 URL']) photoList.push(row['Photo 5 URL']);

          // Robust fallback for unified columns like "Photo URLs", "Photo Link" or "Photos"
          if (photoList.length === 0) {
            const joinedCol = row['Photo URLs'] || row['Photo Link'] || row['Photos'] || row['photoUrlsJoined'] || '';
            if (joinedCol && typeof joinedCol === 'string') {
              const urlParts = joinedCol.split(/[\s,;\n]+/).map(p => p.trim()).filter(p => p.startsWith('http') || p.startsWith('data:'));
              photoList.push(...urlParts);
            }
          }

          return {
            refNo: row['Ref No'] || '',
            date: row['Date'] || '',
            time: row['Time'] || '',
            reportedBy: row['Reported By'] || '',
            contactNo: row['Contact No'] || '',
            level: row['Block/Level'] || '',
            room: row['Room'] || '',
            area: row['Area'] || '',
            defectType: row['Defect Type'] || '',
            defectDescription: row['Defect Description'] || '',
            photos: photoList,
            remarks: row['Remarks'] || '',
            status: (row['Status'] || 'Open') as any,
            lastUpdated: row['Last Updated'] || '',
            synced: true // This is downloaded from sheets, so it is already synced!
          };
        });

        // Smart Merge Logic to preserve unsynced local defects so "refresh" NEVER wipes them out!
        setDefects(prev => {
          // Find any local defects that were NOT synced yet
          const unsyncedLocal = prev.filter(d => d.synced === false);
          // Only keep local unsynced items if their refNo does not exist in the cloud list
          const filteredUnsynced = unsyncedLocal.filter(
            ul => !mapped.some(m => m.refNo === ul.refNo)
          );
          return [...filteredUnsynced, ...mapped];
        });
      } else if (resData && resData.status === 'error') {
        setSyncError(`Backend Apps Script returned an error: "${resData.message}"`);
      } else {
        setSyncError('Google Web App returned an unexpected format. Please make sure the deployed script matches the setup tutorial.');
      }
    } catch (e) {
      console.warn('Network link interrupted or Google script unauthorized. Staying with localized logs copy.', e);
      setSyncError('Network request failed. This usually indicates Google Drive authorization requires manual approval, or the deployed permissions are not set to "Anyone"');
    } finally {
      setLoading(false);
    }
  };

  // Run sheet load when App enters & GAS is loaded
  useEffect(() => {
    if (config.gasUrl) {
      syncWithGoogleSheets();
    }
  }, [config.gasUrl]);

  // 6. Save defect logic
  const handleSaveDefect = async (newDefect: Defect): Promise<string> => {
    // By default, mark as unsynced
    const defectToSave = { ...newDefect, synced: false };

    // Add locally immediately first so there is ZERO waiting lag for operations team
    setDefects(prev => [defectToSave, ...prev]);

    if (config.gasUrl) {
      // Execute cloud synchronization as a background task to keep reporting instantly responsive
      fetch(config.gasUrl, {
        method: 'POST',
        mode: 'cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8' // avoids preflight blocking triggers on GAS
        },
        body: JSON.stringify(defectToSave)
      })
      .then(response => {
        if (!response.ok) {
          throw new Error(`Server returned HTTP status ${response.status}`);
        }
        return response.json();
      })
      .then(result => {
        if (result && result.status === 'success') {
          // Check for image upload warnings from Google Apps Script side
          const hasUploadErrors = result.uploadErrors && Array.isArray(result.uploadErrors) && result.uploadErrors.length > 0;
          if (hasUploadErrors) {
            console.warn("GAS image upload errors:", result.uploadErrors);
            const errorMsgList = result.uploadErrors.join("\n• ");
            alert(`⚠️ Record Synced to Sheet, but Photos Failed to Upload to Google Drive:\n\nReasons:\n• ${errorMsgList}\n\n👉 EASY SOLUTION (Folder Sharing Help):\nGoogle Drive security policies can restrict programmatically changing files sharing on both personal and corporate accounts.\n\nTo make all your uploaded photos visible:\n1. Open your Google Drive.\n2. Locate your defect folder ("Perennial Living Defect Photos" or similar).\n3. Right-click the folder > click "Share" > change General Access from "Restricted" to "Anyone with the link" as "Viewer".\n4. Close the share settings. Any new or old photos uploaded will work flawlessly!`);
            setSyncError(`Row saved, but image uploads failed details: ${result.uploadErrors.join(' | ')}`);
          } else {
            setSyncError(null); // completely sound success!
          }

          // If GAS returns actual uploaded visual URLs from Drive, map them!
          // We filter out any empty strings or invalid descriptors to avoid losing local photo previews.
          const returnedUrls = (result.urls && Array.isArray(result.urls))
            ? result.urls.filter((u: string) => u && u.trim() !== '')
            : [];
          
          // Only replace local photos with server URLs if we actually received non-empty uploads.
          // Otherwise, we keep local base64 preview photos so the operation team doesn't lose them on screen!
          const photoUrls = returnedUrls.length > 0 ? returnedUrls : defectToSave.photos;

          setDefects(prev => prev.map(d => d.refNo === defectToSave.refNo 
            ? { ...d, photos: photoUrls, synced: true }
            : d
          ));
        } else if (result && result.status === 'error') {
          console.error("Cloud sheet sync error:", result.message);
          setSyncError(`Save to Sheets failed: "${result.message}"`);
          alert(`⚠️ Cloud Sync Warning (Saved Locally):\n\nThe Google Sheets script failed with error:\n"${result.message}"\n\nYour reported defect was SAVED safely on this phone's browser, but did not upload.\n\n💡 HOW TO RESOLVE:\nIf you see "Access denied" or DriveApp errors, this is normal on consumer Google accounts due to strict Google safety policies, and can be resolved easily!\n\nPlease open your apps script editor, verify that you deployed "Execute as: Me" and "Who has access: Anyone", and manually share the Drive photo folder "Perennial Living Defect Photos" as "Anyone with the link can view".`);
        }
      })
      .catch(err => {
        console.error('Remote background save failed. Defect is cached offline inside this browser.', err);
        setSyncError('Synchronization failed. Record was saved locally on your browser. Please check Google Sheet connection.');
      });
    }

    return defectToSave.refNo;
  };

  // 7. Update status dropdown selection
  const handleUpdateStatus = async (refNo: string, newStatus: DefectStatus) => {
    // 1. Update local state
    setDefects(prev => prev.map(d => d.refNo === refNo 
      ? { ...d, status: newStatus, lastUpdated: new Date().toISOString().slice(0, 19).replace('T', ' ') } 
      : d
    ));

    // 2. Synchronize up to spreadsheet if live URL is available
    if (config.gasUrl) {
      const targetDefect = defects.find(d => d.refNo === refNo);
      if (targetDefect) {
        try {
          const updatedRecord = {
            ...targetDefect,
            status: newStatus,
            lastUpdated: new Date().toISOString().slice(0, 19).replace('T', ' ')
          };
          await fetch(config.gasUrl, {
            method: 'POST',
            mode: 'cors',
            headers: {
              'Content-Type': 'text/plain;charset=utf-8'
            },
            body: JSON.stringify(updatedRecord)
          });
        } catch (err) {
          console.error("Failed to propagate status change back to Google Sheet cloud.", err);
        }
      }
    }
  };

  const handleLogin = (name: string, contact: string) => {
    const user = { name, contact };
    setCurrentUser(user);
    sessionStorage.setItem('pwj_current_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    if (window.confirm("Log out of current reporting session?")) {
      setCurrentUser(null);
      sessionStorage.removeItem('pwj_current_user');
    }
  };

  // Render Login If User is not Set
  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex flex-col justify-between font-sans text-[#333333] selection:bg-[#0F6E56]/15">
      
      {/* 5. TOP NAVIGATION PORTAL BAR */}
      <header className="bg-[#0F6E56] text-white p-4 sticky top-0 z-40 select-none shadow-lg">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#EF9F27] rounded-xl flex items-center justify-center font-black text-white text-xl shadow-md border border-white/10">
              P
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-black tracking-tight leading-none">Perennial Wellness (Jervois Road)</h1>
              <span className="text-[9px] sm:text-[10px] opacity-80 uppercase tracking-widest font-mono">Defect Reporting System</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Direct Sync button */}
            {config.gasUrl && (
              <button
                onClick={syncWithGoogleSheets}
                disabled={loading}
                title="Synchronize history live with master Google Sheet"
                className="p-2 text-white/80 hover:text-white hover:bg-white/15 active:bg-white/30 rounded-xl transition-all cursor-pointer disabled:opacity-50 shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#EF9F27]' : ''}`} />
              </button>
            )}

            {/* Config Button */}
            <button
              onClick={() => setIsManageOpen(true)}
              title="Open Configurations and Master Lists Layout"
              className="p-2 text-white/80 hover:text-white hover:bg-white/15 active:bg-white/30 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold shrink-0"
            >
              <Settings className="w-4 h-4 text-[#EF9F27]" />
              <span className="hidden sm:inline">Settings</span>
            </button>

            {/* Dynamic User Pill from Design HTML */}
            <div className="flex items-center gap-3 bg-black/20 px-3 sm:px-4 py-1.5 rounded-full border border-white/10 text-xs shrink-0 select-none">
              <div className="hidden sm:flex flex-col items-end border-r border-white/20 pr-3 leading-tight">
                <span className="font-semibold text-white">{currentUser.name}</span>
                <span className="text-[10px] opacity-70 text-white/80 font-mono">{currentUser.contact}</span>
              </div>
              <button
                onClick={handleLogout}
                className="text-white hover:text-red-300 font-bold tracking-wide transition-colors cursor-pointer"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 py-6 w-full flex-grow space-y-6">
        
        {/* Connection status banner helper */}
        <div className="p-3.5 bg-white border border-gray-200 rounded-3xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs leading-none select-none">
          <div className="flex items-center gap-2">
            {config.gasUrl ? (
              <>
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="font-semibold text-gray-700">Database Status: Connected to Google Sheets Cloud</span>
              </>
            ) : (
              <>
                <span className="h-2.5 w-2.5 rounded-full bg-[#EF9F27]" />
                <span className="font-semibold text-gray-500">Database Status: Demo / Offline Simulation Mode</span>
              </>
            )}
          </div>
          <div className="text-[10px] font-mono font-bold text-[#0F6E56]/90 bg-[#0F6E56]/5 border border-[#0F6E56]/15 px-2.5 py-1 rounded-full">
            Active Session: {currentUser.name} ({currentUser.contact})
          </div>
        </div>

        {syncError && (
          <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-amber-900 rounded-2xl text-xs flex items-start gap-3 select-none leading-relaxed shadow-xs">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-amber-950">⚠️ Google Sheets Synchronization Error Detected</p>
              <p className="text-amber-800/90 text-[11px]">
                {syncError}.
              </p>
              <p className="text-amber-800/85 text-[10px] pt-1 border-t border-amber-500/10 mt-1">
                💡 <strong>How to fix:</strong> If your Excel sheet displays <code>UPLOAD_ERROR: Access denied: DriveApp</code>, open your Apps Script editor, click the <strong className="underline">Run</strong> button once, and select <strong>Allow</strong>. Also make sure to select <strong className="underline">Deploy &gt; New deployment</strong> and set access to <strong className="underline">Anyone</strong> when updating Apps Script code!
              </p>
            </div>
          </div>
        )}

        {/* 12-COLUMN STRUCTURAL RESPONSIVE GRID TO MATCH THE DESIGN HTML EXACTLY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT PANEL (5 cols): Dynamic Submission Section Form */}
          <div className="lg:col-span-5">
            <ReportForm
              reportedBy={currentUser.name}
              contactNo={currentUser.contact}
              levels={levels}
              rooms={rooms}
              areas={areas}
              defectTypes={defectTypes}
              existingDefects={defects}
              onSaveDefect={handleSaveDefect}
            />
          </div>

          {/* RIGHT PANEL (7 cols): Dynamic Logs Table View */}
          <div className="lg:col-span-7">
            <HistoryTable 
              defects={defects}
              onUpdateStatus={handleUpdateStatus}
              loading={loading && defects.length === 0}
            />
          </div>

        </div>

      </main>

      {/* FOOTER BLOCK WITH DESIGN QR AND SPECIFIED LABELS */}
      <footer className="bg-white border-t border-gray-200 text-gray-600 p-6 select-none mt-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          
          {/* Dynamic clock and branding */}
          <div className="text-center md:text-left space-y-1">
            <h3 className="font-bold text-gray-900 flex items-center justify-center md:justify-start gap-1.5 text-sm">
              <Building className="w-4 h-4 text-[#0F6E56]" />
              Perennial Wellness (Jervois Road)
            </h3>
            <div className="font-mono text-[10px] text-gray-500 flex items-center justify-center md:justify-start gap-1.5 pt-1">
              <Clock className="w-3.5 h-3.5 text-[#EF9F27]" />
              <span>Current Dispatch Time: <strong>{clockTime || 'Loading'}</strong></span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* PIN access settings direct trigger button */}
            <button
              onClick={() => setIsManageOpen(true)}
              className="flex items-center gap-2 text-xs font-bold text-[#0F6E56] bg-[#0F6E56]/10 px-5 py-2.5 rounded-full hover:bg-[#0F6E56]/20 transition-all cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4" />
              Manage Panel (PIN Required)
            </button>
          </div>

        </div>

        {/* Platform compliance footer */}
        <div className="max-w-7xl mx-auto text-[10px] text-gray-400 font-mono text-center pt-4 mt-4 border-t border-gray-100">
          &copy; 2026 Perennial Wellness (Jervois Road). All rights reserved. v1.2.0 • Standalone DLP Operations Suite.
        </div>
      </footer>

      {/* MANAGE MODAL PANEL CONTROLS */}
      <ManagePanel
        isOpen={isManageOpen}
        onClose={() => setIsManageOpen(false)}
        levels={levels}
        rooms={rooms}
        areas={areas}
        defectTypes={defectTypes}
        existingDefects={defects}
        config={config}
        onUpdateLevels={setLevels}
        onUpdateRooms={setRooms}
        onUpdateAreas={setAreas}
        onUpdateDefectTypes={setDefectTypes}
        onUpdateDefects={setDefects}
        onUpdateConfig={(conf) => {
          setConfig(conf);
          // Auto synchronize with sheet when they install a new URL
          if (conf.gasUrl) {
            syncWithGoogleSheets();
          }
        }}
      />

    </div>
  );
}
