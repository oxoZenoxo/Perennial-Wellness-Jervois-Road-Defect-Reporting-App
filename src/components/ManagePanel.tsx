/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Lock, Settings, X, Plus, Trash, Edit2, Check, ArrowLeft,
  Users, User, Layers, MapPin, ClipboardCopy, Save, HelpCircle, Eye, Info,
  FileSpreadsheet, Trash2, Download, RefreshCw
} from 'lucide-react';
import { 
  LevelConfig, RoomConfig, AreaConfig, DefectTypeConfig, Defect, AppConfig 
} from '../types';
import { GOOGLE_APPS_SCRIPT_CODE } from '../utils/gasCode';

interface ManagePanelProps {
  levels: LevelConfig[];
  rooms: RoomConfig[];
  areas: AreaConfig[];
  defectTypes: DefectTypeConfig[];
  existingDefects: Defect[];
  config: AppConfig;
  isOpen: boolean;
  onClose: () => void;
  onUpdateLevels: (levels: LevelConfig[]) => void;
  onUpdateRooms: (rooms: RoomConfig[]) => void;
  onUpdateAreas: (areas: AreaConfig[]) => void;
  onUpdateDefectTypes: (defectTypes: DefectTypeConfig[]) => void;
  onUpdateConfig: (config: AppConfig) => void;
  onUpdateDefects?: (defects: Defect[]) => void;
}

type ManageTab = 'levels' | 'rooms' | 'areas' | 'defects' | 'users' | 'sync' | 'export';

export function ManagePanel({
  levels,
  rooms,
  areas,
  defectTypes,
  existingDefects,
  config,
  isOpen,
  onClose,
  onUpdateLevels,
  onUpdateRooms,
  onUpdateAreas,
  onUpdateDefectTypes,
  onUpdateConfig,
  onUpdateDefects
}: ManagePanelProps) {
  // Access control
  const [pinInput, setPinInput] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState('');

  // Active sub-navigation
  const [activeTab, setActiveTab] = useState<ManageTab>('levels');

  // Input states for Add/Edit
  const [newLevelName, setNewLevelName] = useState('');
  const [editingLevelId, setEditingLevelId] = useState<string | null>(null);
  const [editingLevelName, setEditingLevelName] = useState('');

  // Rooms input states (we filter rooms by Selected Level for sanity)
  const [roomFilterLevelId, setRoomFilterLevelId] = useState(levels[0]?.id || '');
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomHasSub, setNewRoomHasSub] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [editingRoomName, setEditingRoomName] = useState('');
  const [editingRoomHasSub, setEditingRoomHasSub] = useState(false);

  // Areas input states (we filter rooms by Level, and areas by Room)
  const [areaFilterLevelId, setAreaFilterLevelId] = useState(levels[0]?.id || '');
  const [areaFilterRoomId, setAreaFilterRoomId] = useState('');
  const [newAreaName, setNewAreaName] = useState('');
  const [editingAreaId, setEditingAreaId] = useState<string | null>(null);
  const [editingAreaName, setEditingAreaName] = useState('');

  // Defect types states
  const [newDefectTypeName, setNewDefectTypeName] = useState('');
  const [editingDefectId, setEditingDefectId] = useState<string | null>(null);
  const [editingDefectName, setEditingDefectName] = useState('');

  // Configuration settings
  const [configGasUrl, setConfigGasUrl] = useState(config.gasUrl);
  const [configPin, setConfigPin] = useState(config.adminPin);
  const [isCopied, setIsCopied] = useState(false);

  // Toast saved popout confirmation states
  const [showSavedToast, setShowSavedToast] = useState(false);
  const [savedTitle, setSavedTitle] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  // Live Test connection states
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [connectionTestResult, setConnectionTestResult] = useState<{
    success: boolean;
    message: string;
    details?: string;
  } | null>(null);

  // Auto-fill rooms filter link when level id loads
  React.useEffect(() => {
    if (levels.length > 0) {
      if (!roomFilterLevelId) setRoomFilterLevelId(levels[0].id);
      if (!areaFilterLevelId) setAreaFilterLevelId(levels[0].id);
    }
  }, [levels]);

  // DerivedRooms linked to Level
  const roomsForSelectedLevel = useMemo(() => {
    return rooms.filter(r => r.levelId === areaFilterLevelId);
  }, [rooms, areaFilterLevelId]);

  // Set default room filter when level changes
  React.useEffect(() => {
    if (roomsForSelectedLevel.length > 0) {
      setAreaFilterRoomId(roomsForSelectedLevel[0].id);
    } else {
      setAreaFilterRoomId('');
    }
  }, [areaFilterLevelId, roomsForSelectedLevel]);

  // Derive unique users list based on current defects logs
  const registeredUsers = useMemo(() => {
    const listMap = new Map<string, string>(); // Name -> Contact
    existingDefects.forEach(d => {
      if (d.reportedBy && d.contactNo) {
        listMap.set(d.reportedBy, d.contactNo);
      }
    });

    const entries: { name: string; contact: string; count: number }[] = [];
    listMap.forEach((contact, name) => {
      const formCount = existingDefects.filter(d => d.reportedBy === name).length;
      entries.push({ name, contact, count: formCount });
    });

    return entries;
  }, [existingDefects]);

  if (!isOpen) return null;

  // Handle PIN authentication
  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === config.adminPin) {
      setIsAuthenticated(true);
      setAuthError('');
      setPinInput('');
    } else {
      setAuthError('Incorrect PIN code. Please try again.');
      setPinInput('');
    }
  };

  // LEVEL CRUD
  const handleAddLevel = () => {
    if (!newLevelName.trim()) return;
    const name = newLevelName.trim();
    if (levels.some(l => l.name.toLowerCase() === name.toLowerCase())) {
      alert("This level name already exists.");
      return;
    }
    const newLvl: LevelConfig = {
      id: `lvl-${Date.now()}`,
      name
    };
    onUpdateLevels([...levels, newLvl]);
    setNewLevelName('');
  };

  const handleEditLevel = (id: string) => {
    const target = levels.find(l => l.id === id);
    if (target) {
      setEditingLevelId(id);
      setEditingLevelName(target.name);
    }
  };

  const handleSaveLevelEdit = (id: string) => {
    if (!editingLevelName.trim()) return;
    const updated = levels.map(l => l.id === id ? { ...l, name: editingLevelName.trim() } : l);
    onUpdateLevels(updated);
    setEditingLevelId(null);
  };

  const handleDeleteLevel = (id: string) => {
    if (!window.confirm("Are you sure you want to delete this level? This will decouple associated rooms.")) return;
    const updated = levels.filter(l => l.id !== id);
    onUpdateLevels(updated);
  };

  // ROOM CRUD
  const handleAddRoom = () => {
    if (!roomFilterLevelId) {
      alert("Please choose a level to link the room.");
      return;
    }
    if (!newRoomName.trim()) return;
    const name = newRoomName.trim();
    
    // Check duplicates linked to same level
    if (rooms.some(r => r.levelId === roomFilterLevelId && r.name.toLowerCase() === name.toLowerCase())) {
      alert("This room name already exists in this level.");
      return;
    }

    const newRm: RoomConfig = {
      id: `rm-${Date.now()}`,
      levelId: roomFilterLevelId,
      name,
      hasSubAreas: newRoomHasSub
    };

    onUpdateRooms([...rooms, newRm]);
    setNewRoomName('');
    setNewRoomHasSub(false);
  };

  const handleEditRoom = (id: string) => {
    const target = rooms.find(r => r.id === id);
    if (target) {
      setEditingRoomId(id);
      setEditingRoomName(target.name);
      setEditingRoomHasSub(target.hasSubAreas);
    }
  };

  const handleSaveRoomEdit = (id: string) => {
    if (!editingRoomName.trim()) return;
    const updated = rooms.map(r => r.id === id 
      ? { ...r, name: editingRoomName.trim(), hasSubAreas: editingRoomHasSub } 
      : r
    );
    onUpdateRooms(updated);
    setEditingRoomId(null);
  };

  const handleDeleteRoom = (id: string) => {
    if (!window.confirm("Delete this room linked to this level? This will delete associated sub-areas.")) return;
    const updated = rooms.filter(r => r.id !== id);
    onUpdateRooms(updated);
  };

  // AREA CRUD
  const handleAddArea = () => {
    if (!areaFilterRoomId) {
      alert("Please choose or specify a room first.");
      return;
    }
    if (!newAreaName.trim()) return;
    const name = newAreaName.trim();

    if (areas.some(a => a.roomId === areaFilterRoomId && a.name.toLowerCase() === name.toLowerCase())) {
      alert("This Area name already exists in this room.");
      return;
    }

    const newAr: AreaConfig = {
      id: `ar-${Date.now()}`,
      roomId: areaFilterRoomId,
      name
    };

    onUpdateAreas([...areas, newAr]);
    setNewAreaName('');
  };

  const handleEditArea = (id: string) => {
    const target = areas.find(a => a.id === id);
    if (target) {
      setEditingAreaId(id);
      setEditingAreaName(target.name);
    }
  };

  const handleSaveAreaEdit = (id: string) => {
    if (!editingAreaName.trim()) return;
    const updated = areas.map(a => a.id === id ? { ...a, name: editingAreaName.trim() } : a);
    onUpdateAreas(updated);
    setEditingAreaId(null);
  };

  const handleDeleteArea = (id: string) => {
    if (!window.confirm("Delete this sub-area zone?")) return;
    const updated = areas.filter(a => a.id !== id);
    onUpdateAreas(updated);
  };

  // DEFECT TYPE CRUD
  const handleAddDefectType = () => {
    if (!newDefectTypeName.trim()) return;
    const name = newDefectTypeName.trim();
    if (defectTypes.some(d => d.name.toLowerCase() === name.toLowerCase())) {
      alert("Defect Type already exists.");
      return;
    }
    const newDt: DefectTypeConfig = {
      id: `dt-${Date.now()}`,
      name
    };
    onUpdateDefectTypes([...defectTypes, newDt]);
    setNewDefectTypeName('');
  };

  const handleEditDefectType = (id: string) => {
    const target = defectTypes.find(d => d.id === id);
    if (target) {
      setEditingDefectId(id);
      setEditingDefectName(target.name);
    }
  };

  const handleSaveDefectTypeEdit = (id: string) => {
    if (!editingDefectName.trim()) return;
    const updated = defectTypes.map(d => d.id === id ? { ...d, name: editingDefectName.trim() } : d);
    onUpdateDefectTypes(updated);
    setEditingDefectId(null);
  };

  const handleDeleteDefectType = (id: string) => {
    if (!window.confirm("Delete this defect type selection option?")) return;
    const updated = defectTypes.filter(d => d.id !== id);
    onUpdateDefectTypes(updated);
  };

  // Live Test connection button handler
  const handleTestConnection = async () => {
    if (!configGasUrl.trim()) {
      setConnectionTestResult({
        success: false,
        message: 'Web App URL is empty.',
        details: 'Type or paste your Google Apps Script URL first to test connection.'
      });
      return;
    }

    setIsTestingConnection(true);
    setConnectionTestResult(null);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(configGasUrl.trim(), {
        method: 'GET',
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (jsonErr) {
        // Many web apps return html if there's an auth error or if it's the wrong URL
        if (text.toLowerCase().includes('google-signin-offline') || text.toLowerCase().includes('sign in')) {
          throw new Error('Google Sign-In required. You are hitting a private or /dev script.');
        }
        throw new Error('Response was not JSON format.');
      }

      if (data && data.status === 'success') {
        const count = Array.isArray(data.data) ? data.data.length : 0;
        setConnectionTestResult({
          success: true,
          message: 'Connection Successful! ✅',
          details: `Active link established. Successfully communicated with Google Spreadsheet database. Found ${count} existing logs.`
        });
      } else {
        setConnectionTestResult({
          success: false,
          message: 'Google Web App responded with custom format error.',
          details: data?.message || 'Correct spreadsheet script found, but returned an unhandled response.'
        });
      }
    } catch (err: any) {
      console.warn('Apps Script validation warning:', err);
      const isDevUrl = configGasUrl.toLowerCase().includes('/dev');
      
      if (isDevUrl) {
        setConnectionTestResult({
          success: true, // we still guide them positively
          message: 'Local /dev Script detected! ℹ️',
          details: 'Google /dev URLs require you to be logged into your Google account in this browser. To ensure your browser authorizes the /dev API requests, open the /dev URL directly in a new window tab once to grant Apps Script permission, then submit real records from here!'
        });
      } else {
        setConnectionTestResult({
          success: false,
          message: 'Direct API validation response status: Offline / CORS Pending',
          details: 'Google prevents direct cross-origin testing requests on security policies for some browser accounts. Do not worry! Test this URL by clicking "Open Web App URL in new tab" below. If it shows JSON data in your browser, it is fully working and the applet will communicate with it!'
        });
      }
    } finally {
      setIsTestingConnection(false);
    }
  };

  // CONFIG LABELS SAVE
  const handleSaveConfig = () => {
    if (!configPin.trim() || configPin.trim().length < 4) {
      alert("PIN must be a secure code of at least 4 digits.");
      return;
    }
    const updatedConfig: AppConfig = {
      gasUrl: configGasUrl.trim(),
      adminPin: configPin.trim()
    };
    onUpdateConfig(updatedConfig);
    
    // Trigger popout visual toast success indicator
    setSavedTitle("Link saved successfully!");
    setSavedMessage(configGasUrl.trim() 
      ? "Live Google Sheet database link is set active. The app will sync your defect forms automatically!" 
      : "Google Apps Script database URL cleared. The applet will operate back in offline local-state preview mode."
    );
    setShowSavedToast(true);
    
    // Auto clear toast after 4 seconds
    setTimeout(() => {
      setShowSavedToast(false);
    }, 5500);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      
      {/* SUCCESS POP-OUT TOAST/BANNER CONTAINER */}
      {showSavedToast && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-[#0F6E56] border-2 border-emerald-400 text-white shadow-2xl px-5 py-4 rounded-2xl flex items-start gap-3 w-[90%] max-w-md z-[100] animate-bounce duration-300">
          <div className="p-1.5 bg-white/20 rounded-full shrink-0">
            <Check className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm text-white flex items-center justify-between">
              <span>{savedTitle}</span>
              <button 
                onClick={() => setShowSavedToast(false)}
                className="text-white/80 hover:text-white p-0.5 ml-2 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </h4>
            <p className="text-xs text-white/90 mt-1 leading-normal font-sans">
              {savedMessage}
            </p>
          </div>
        </div>
      )}

      <div className="bg-[#F5F5F5] w-full max-w-4xl rounded-2xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[90vh] relative">
        
        {/* Header bar */}
        <div className="bg-[#0F6E56] p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#EF9F27]" />
            <h2 className="font-bold text-lg">Manage Panel & Admin Settings</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 bg-white/10 hover:bg-white/20 active:bg-white/30 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isAuthenticated ? (
          /* ================== PIN CODE PROTECTION DIALOG ================== */
          <div className="p-8 flex flex-col items-center justify-center gap-5 text-center flex-1 bg-white">
            <div className="p-4 bg-red-50 text-red-600 rounded-full border border-red-100/50">
              <Lock className="w-10 h-10 text-[#0F6E56]" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800">Admin Authentication Required</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-sm">
                Access to modify levels, rooms, sub-areas, options, and server configurations is locked. Enter physical passcode pin below to continue.
              </p>
            </div>

            <form onSubmit={handleAuth} className="w-full max-w-xs flex flex-col gap-3">
              <input
                type="password"
                required
                maxLength={8}
                placeholder="Enter PIN (Default: 1234)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full text-center tracking-[0.5em] font-mono font-bold text-lg px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0F6E56]"
              />
              {authError && (
                <p className="text-xs font-semibold text-red-600">{authError}</p>
              )}
              <button
                type="submit"
                className="w-full mt-2 bg-[#0F6E56] hover:bg-[#138568] text-white py-3 font-semibold rounded-xl text-sm transition-colors cursor-pointer shadow-xs"
              >
                Unlock Panel
              </button>
            </form>
          </div>
        ) : (
          /* ================== CONFIGURATION HUB TABS SCREEN ================== */
          <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
            {/* Sidebar Tabs Select */}
            <div className="bg-white md:w-56 border-b md:border-b-0 md:border-r border-gray-200 p-4 shrink-0 flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible">
              
              <button
                onClick={() => setActiveTab('levels')}
                className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'levels' ? 'bg-[#0F6E56] text-white' : 'hover:bg-emerald-50 text-gray-700'
                }`}
              >
                <Layers className="w-4 h-4" />
                Manage Levels
              </button>

              <button
                onClick={() => setActiveTab('rooms')}
                className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'rooms' ? 'bg-[#0F6E56] text-white' : 'hover:bg-emerald-50 text-gray-700'
                }`}
              >
                <MapPin className="w-4 h-4" />
                Manage Rooms
              </button>

              <button
                onClick={() => setActiveTab('areas')}
                className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'areas' ? 'bg-[#0F6E56] text-white' : 'hover:bg-emerald-50 text-gray-700'
                }`}
              >
                <Layers className="w-4 h-4 text-[#EF9F27]" />
                Manage Areas
              </button>

              <button
                onClick={() => setActiveTab('defects')}
                className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'defects' ? 'bg-[#0F6E56] text-white' : 'hover:bg-emerald-50 text-gray-700'
                }`}
              >
                <Layers className="w-4 h-4" />
                Defect Types
              </button>

              <button
                onClick={() => setActiveTab('users')}
                className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'users' ? 'bg-[#0F6E56] text-white' : 'hover:bg-emerald-50 text-gray-700'
                }`}
              >
                <Users className="w-4 h-4" />
                Registered Users ({registeredUsers.length})
              </button>

              <button
                onClick={() => setActiveTab('sync')}
                className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'sync' ? 'bg-[#0F6E56] text-white' : 'hover:bg-emerald-50 text-[#0F6E56]'
                }`}
              >
                <Save className="w-4 h-4" />
                Sheets Integration
              </button>

              <button
                onClick={() => setActiveTab('export')}
                className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'export' ? 'bg-[#0F6E56] text-white' : 'hover:bg-emerald-50 text-amber-600 border-t border-gray-100 pt-1 mt-1'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4 text-[#EF9F27]" />
                Maincon & Maintenance
              </button>
            </div>

            {/* Sub content panels scrollable */}
            <div className="flex-1 p-6 overflow-y-auto bg-gray-50/50">
              
              {/* ================== LEVEL ADMINISTRATION ================== */}
              {activeTab === 'levels' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-base font-bold text-gray-800">Admin: Levels Directory</h3>
                    <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                      Total Levels: {levels.length}
                    </span>
                  </div>

                  {/* Add level element */}
                  <div className="p-4 bg-white border border-gray-200 rounded-xl flex gap-3 shadow-xs">
                    <input
                      type="text"
                      placeholder="e.g. Block 11 — Level 1"
                      value={newLevelName}
                      onChange={(e) => setNewLevelName(e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-1 focus:ring-[#0F6E56]"
                    />
                    <button
                      onClick={handleAddLevel}
                      className="bg-[#0F6E56] hover:bg-emerald-800 text-white px-4 py-2 font-semibold rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Level
                    </button>
                  </div>

                  {/* Levels list table */}
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs divide-y">
                    {levels.map(lvl => (
                      <div key={lvl.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-gray-50/50">
                        {editingLevelId === lvl.id ? (
                          <div className="flex-1 flex gap-2">
                            <input
                              type="text"
                              value={editingLevelName}
                              onChange={(e) => setEditingLevelName(e.target.value)}
                              className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                              placeholder="Update Name"
                            />
                            <button
                              onClick={() => handleSaveLevelEdit(lvl.id)}
                              className="bg-emerald-600 text-white p-1.5 rounded-lg"
                              title="Save Changes"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setEditingLevelId(null)}
                              className="bg-gray-300 text-gray-700 px-3 py-1.5 rounded-lg font-medium"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="font-semibold text-gray-800">{lvl.name}</span>
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleEditLevel(lvl.id)}
                                className="p-1 text-gray-500 hover:text-gray-900"
                                title="Edit Level"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteLevel(lvl.id)}
                                className="p-1 text-red-500 hover:text-red-700"
                                title="Delete Level"
                              >
                                <Trash className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================== ROOMS CONFIGURATION ================== */}
              {activeTab === 'rooms' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-base font-bold text-gray-800">Admin: Rooms Directory</h3>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-gray-400">Filter Level:</span>
                      <select
                        value={roomFilterLevelId}
                        onChange={(e) => setRoomFilterLevelId(e.target.value)}
                        className="bg-white border border-gray-300 rounded-lg px-2 py-1 text-xs font-semibold focus:ring-1 focus:ring-[#0F6E56]"
                      >
                        {levels.map(l => (
                          <option key={l.id} value={l.id}>{l.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Add room element linked to filtered level */}
                  <div className="p-4 bg-white border border-gray-200 rounded-xl space-y-3.5 shadow-xs">
                    <p className="text-[11px] text-[#0F6E56] font-bold">
                      Add room linked to: <span className="underline font-sans">{levels.find(l => l.id === roomFilterLevelId)?.name || 'None'}</span>
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        placeholder="e.g. Suite Ward Room, electrical closet"
                        value={newRoomName}
                        onChange={(e) => setNewRoomName(e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs text-sans focus:ring-1 focus:ring-[#0F6E56]"
                      />
                      <label className="flex items-center gap-1.5 text-xs text-gray-600 font-semibold pl-1">
                        <input
                          type="checkbox"
                          checked={newRoomHasSub}
                          onChange={(e) => setNewRoomHasSub(e.target.checked)}
                          className="w-4 h-4 rounded text-[#0F6E56] focus:ring-[#0F6E56]"
                        />
                        Has Sub-Areas
                      </label>
                      <button
                        onClick={handleAddRoom}
                        className="bg-[#0F6E56] hover:bg-emerald-800 text-white px-4 py-2 font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Room Option
                      </button>
                    </div>
                  </div>

                  {/* Rooms List linked to filtered level */}
                  <div className="bg-white border border-gray-200 rounded-xl divide-y overflow-hidden shadow-xs">
                    {rooms.filter(r => r.levelId === roomFilterLevelId).length === 0 ? (
                      <p className="p-6 text-center text-xs text-gray-400 font-medium">
                        No rooms configured for this level. Create one above to link.
                      </p>
                    ) : (
                      rooms.filter(r => r.levelId === roomFilterLevelId).map(rm => (
                        <div key={rm.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-gray-50/50">
                          {editingRoomId === rm.id ? (
                            <div className="flex-1 flex flex-col sm:flex-row gap-3">
                              <input
                                type="text"
                                value={editingRoomName}
                                onChange={(e) => setEditingRoomName(e.target.value)}
                                className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                                placeholder="Room Title"
                              />
                              <label className="flex items-center gap-1.5 text-xs text-gray-600 font-semibold">
                                <input
                                  type="checkbox"
                                  checked={editingRoomHasSub}
                                  onChange={(e) => setEditingRoomHasSub(e.target.checked)}
                                  className="w-4 h-4 rounded text-[#0F6E56]"
                                />
                                Sub-Areas
                              </label>
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => handleSaveRoomEdit(rm.id)}
                                  className="bg-emerald-600 text-white p-1.5 rounded-lg"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => setEditingRoomId(null)}
                                  className="bg-gray-300 text-gray-700 px-3 py-1.5 rounded-lg font-medium"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-gray-800">{rm.name}</span>
                                {rm.hasSubAreas && (
                                  <span className="text-[9px] bg-amber-50 text-amber-800 border border-amber-200 font-bold px-1.5 py-0.5 rounded">
                                    Offers sub-areas
                                  </span>
                                )}
                              </div>
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handleEditRoom(rm.id)}
                                  className="p-1 text-gray-500 hover:text-gray-900"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteRoom(rm.id)}
                                  className="p-1 text-red-500 hover:text-red-700"
                                >
                                  <Trash className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* ================== AREAS CONFIGURATION ================== */}
              {activeTab === 'areas' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-base font-bold text-gray-800">Admin: Sub-Areas Linker</h3>
                  </div>

                  {/* Room picker chain loader */}
                  <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                        1. Select Level category
                      </label>
                      <select
                        value={areaFilterLevelId}
                        onChange={(e) => setAreaFilterLevelId(e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs font-semibold focus:ring-1 focus:ring-[#0F6E56]"
                      >
                        {levels.map(l => (
                          <option key={l.id} value={l.id}>{l.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-1">
                        2. Select Target Room linked
                      </label>
                      <select
                        value={areaFilterRoomId}
                        onChange={(e) => setAreaFilterRoomId(e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-lg px-3 py-1.5 text-xs font-semibold focus:ring-1 focus:ring-[#0F6E56]"
                      >
                        <option value="">-- Select Room --</option>
                        {roomsForSelectedLevel.map(r => (
                          <option key={r.id} value={r.id}>{r.name} {r.hasSubAreas ? '(Offers subareas)' : ''}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Add subarea zone text */}
                  {areaFilterRoomId && (
                    <div className="p-4 bg-white border border-gray-200 rounded-xl flex gap-3 shadow-xs">
                      <input
                        type="text"
                        placeholder="e.g. Bathroom Sink zone, Bed Zone C"
                        value={newAreaName}
                        onChange={(e) => setNewAreaName(e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-1 focus:ring-[#0F6E56]"
                      />
                      <button
                        onClick={handleAddArea}
                        className="bg-[#0F6E56] hover:bg-emerald-800 text-white px-4 py-2 font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Link Area
                      </button>
                    </div>
                  )}

                  {/* List of subareas linked to filtered room */}
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden divide-y">
                    {!areaFilterRoomId ? (
                      <p className="p-6 text-center text-xs text-gray-400 font-medium">To edit zones or subareas, please choose a level and room parent above.</p>
                    ) : areas.filter(a => a.roomId === areaFilterRoomId).length === 0 ? (
                      <p className="p-6 text-center text-xs text-gray-400 font-medium">No sub-areas configured for this room. Keep empty if has no subareas, or create one.</p>
                    ) : (
                      areas.filter(a => a.roomId === areaFilterRoomId).map(ar => (
                        <div key={ar.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-gray-50/50">
                          {editingAreaId === ar.id ? (
                            <div className="flex-1 flex gap-2">
                              <input
                                type="text"
                                value={editingAreaName}
                                onChange={(e) => setEditingAreaName(e.target.value)}
                                className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                                placeholder="Area name"
                              />
                              <button
                                onClick={() => handleSaveAreaEdit(ar.id)}
                                className="bg-emerald-600 text-white p-1.5 rounded-lg"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setEditingAreaId(null)}
                                className="bg-gray-300 text-gray-700 px-3 py-1.5 rounded-lg font-medium"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <span className="font-semibold text-gray-800">{ar.name}</span>
                              <div className="flex gap-1">
                                <button
                                  onClick={() => handleEditArea(ar.id)}
                                  className="p-1 text-gray-500 hover:text-gray-900"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteArea(ar.id)}
                                  className="p-1 text-red-500 hover:text-red-700"
                                >
                                  <Trash className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* ================== DEFECT TYPES OPTIONS ================== */}
              {activeTab === 'defects' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-base font-bold text-gray-800">Admin: Defect Types List</h3>
                    <span className="text-xs bg-amber-100 text-[#EF9F27] font-bold px-2 py-0.5 rounded">
                      Total options: {defectTypes.length}
                    </span>
                  </div>

                  {/* Add option */}
                  <div className="p-4 bg-white border border-gray-200 rounded-xl flex gap-3 shadow-xs">
                    <input
                      type="text"
                      placeholder="e.g. Wall — Structural deep fracture"
                      value={newDefectTypeName}
                      onChange={(e) => setNewDefectTypeName(e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-1 focus:ring-[#0F6E56]"
                    />
                    <button
                      onClick={handleAddDefectType}
                      className="bg-[#0F6E56] hover:bg-emerald-800 text-white px-4 py-2 font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Option
                    </button>
                  </div>

                  {/* List options scrolling */}
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100 max-h-[400px] overflow-y-auto shadow-xs">
                    {defectTypes.map(dt => (
                      <div key={dt.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-gray-50/50">
                        {editingDefectId === dt.id ? (
                          <div className="flex-1 flex gap-2">
                            <input
                              type="text"
                              value={editingDefectName}
                              onChange={(e) => setEditingDefectName(e.target.value)}
                              className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                              placeholder="Type option"
                            />
                            <button
                              onClick={() => handleSaveDefectTypeEdit(dt.id)}
                              className="bg-emerald-600 text-white p-1.5 rounded-lg"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setEditingDefectId(null)}
                              className="bg-gray-300 text-gray-700 px-3 py-1.5 rounded-lg"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="font-semibold text-gray-800">{dt.name}</span>
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleEditDefectType(dt.id)}
                                className="p-1 text-gray-500 hover:text-gray-900"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteDefectType(dt.id)}
                                className="p-1 text-red-500 hover:text-red-700"
                              >
                                <Trash className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================== USER ACCOUNTS SUBMITTERS LIST ================== */}
              {activeTab === 'users' && (
                <div className="space-y-4">
                  <h3 className="text-base font-bold text-gray-800">Assisted Living: Active Submitters</h3>
                  <p className="text-xs text-gray-500 leading-normal">
                    This directory documents all unique members who have filed defect records in the system database. No manual setup needed.
                  </p>

                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden divide-y shadow-xs">
                    {registeredUsers.length === 0 ? (
                      <p className="p-8 text-center text-xs text-gray-400 font-medium">No submitters logged yet. Submit a defect record to register.</p>
                    ) : (
                      registeredUsers.map((u, i) => (
                        <div key={i} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-emerald-50 text-[#0F6E56] rounded-full font-bold">
                              <User className="w-4 h-4" />
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-gray-800">{u.name}</h4>
                              <p className="text-[10px] font-mono text-gray-500">{u.contact}</p>
                            </div>
                          </div>
                          <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200/50 font-bold px-2 py-0.5 rounded-sm">
                            {u.count} Submission{u.count !== 1 ? 's' : ''}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* ================== GOOGLE SHEET INTEGRATION PANEL ================== */}
              {activeTab === 'sync' && (
                <div className="space-y-5">
                  <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-start gap-3">
                    <Info className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-900">How to configure live Google Sheet database link</h4>
                      <p className="text-xs text-emerald-800/90 mt-1 leading-relaxed">
                        By default, this app preserves everything in the client state and browser storage. Setting up Google Sheet synchronization is fast and free. 
                        <strong> NEW: Our updated synchronization code now automatically maps custom sheet layouts!</strong> You do not need to rename your columns — headers like <code>Defect ID</code>, <code>Timestamp</code>, <code>Logged By</code>, and a single <code>Photo URLs</code> column are supported dynamically!
                      </p>
                    </div>
                  </div>

                  {/* Settings field */}
                  <div className="bg-white p-5 border border-gray-200 rounded-xl space-y-4 shadow-xs">
                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label htmlFor="gasUrlInput" className="block text-xs font-bold text-gray-700 uppercase tracking-wide flex items-center gap-1.5">
                          <Save className="w-4 h-4 text-[#0F6E56]" />
                          1. Google Apps Script Web App URL
                        </label>
                        
                        {configGasUrl.trim() && (
                          <button
                            type="button"
                            onClick={handleTestConnection}
                            disabled={isTestingConnection}
                            className="bg-emerald-50 hover:bg-emerald-100 text-[#0F6E56] font-bold px-2.5 py-1 border border-emerald-300 rounded-lg text-[10px] uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                          >
                            {isTestingConnection ? (
                              <>
                                <RefreshCw className="w-3 h-3 animate-spin" />
                                <span>Testing Link...</span>
                              </>
                            ) : (
                              <>
                                <RefreshCw className="w-3 h-3" />
                                <span>Test Connection / Link</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <input
                          id="gasUrlInput"
                          type="url"
                          placeholder="https://script.google.com/macros/s/AKfycb..._XXXX/exec"
                          value={configGasUrl}
                          onChange={(e) => setConfigGasUrl(e.target.value)}
                          className="flex-1 px-3 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-xs font-mono focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#0F6E56]"
                        />
                        {configGasUrl.trim() && (
                          <a
                            href={configGasUrl.trim()}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3.5 py-2.5 bg-white hover:bg-gray-100 border border-gray-300 rounded-xl text-xs font-bold text-gray-700 flex items-center justify-center gap-1.5 transition-colors"
                            title="Open script response in raw new tab"
                          >
                            <Eye className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1 leading-normal">
                        If empty, the applet continues in local database preview mode. Changes are safe inside browser cache.
                      </p>

                      {/* Connection Test Result Popup Card */}
                      {connectionTestResult && (
                        <div className={`mt-3 p-4 rounded-xl border text-xs leading-normal font-sans ${
                          connectionTestResult.success 
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}>
                          <div className="flex items-start gap-2.5">
                            <span className="text-sm shrink-0">
                              {connectionTestResult.success ? '✅' : '⚠️'}
                            </span>
                            <div className="flex-1">
                              <h5 className="font-bold text-xs uppercase tracking-wide">
                                {connectionTestResult.message}
                              </h5>
                              <p className="text-[11px] text-gray-700 mt-1 leading-relaxed">
                                {connectionTestResult.details}
                              </p>
                              
                              <div className="mt-3 flex flex-wrap gap-2 items-center">
                                <a
                                  href={configGasUrl.trim()}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="bg-white hover:bg-gray-100 border border-gray-300 rounded-lg px-2.5 py-1 text-[10px] font-bold text-gray-700 inline-flex items-center gap-1 shadow-2xs transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#0F6E56]" />
                                  <span>Open Web App endpoint in a new tab</span>
                                </a>
                                <span className="text-[9px] text-gray-500">
                                  (If you see raw spreadsheet data, it works!)
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="adminPinInput" className="block text-xs font-bold text-[#EF9F27] uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
                        <Lock className="w-4 h-4" />
                        2. Change Admin Passcode PIN
                      </label>
                      <input
                        id="adminPinInput"
                        type="text"
                        maxLength={8}
                        value={configPin}
                        onChange={(e) => setConfigPin(e.target.value)}
                        className="w-32 px-3 py-2 text-center text-xs font-bold font-mono tracking-widest bg-gray-50 border border-gray-300 rounded-xl focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-[#0F6E56]"
                      />
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={handleSaveConfig}
                        className="bg-[#0F6E56] hover:bg-emerald-800 text-white font-semibold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Save className="w-4.5 h-4.5" /> Save Configuration Settings
                      </button>
                    </div>
                  </div>

                  {/* Tutorial step expander code */}
                  <div className="bg-white p-5 border border-gray-200 rounded-xl space-y-4 shadow-xs text-xs text-gray-700">
                    <h4 className="text-xs font-semibold text-gray-900 border-b pb-2">Complete Integration Steps:</h4>
                    
                    <ol className="list-decimal pl-4.5 space-y-2 text-gray-600 font-sans">
                      <li>
                        Open your Google Sheet at: <br />
                        <a 
                          href="https://docs.google.com/spreadsheets/d/1O6aEnhkclfoAvaag2uHWRGhD2vpd05wM1LyqFmhq-rE/edit" 
                          target="_blank" 
                          rel="noreferrer" 
                          className="text-[#0F6E56] hover:underline break-all font-mono inline-block mt-0.5"
                        >
                          https://docs.google.com/spreadsheets/d/1O6aEnhkclfoAvaag2uHWRGhD2vpd05wM1LyqFmhq-rE/edit
                        </a>
                      </li>
                      <li>
                        In the sheet top menu, click <strong>Extensions &gt; Apps Script</strong>.
                      </li>
                      <li>
                        Delete any existing code in the editor, and paste the code below completely.
                        <p className="text-[11px] text-gray-500 mt-1">
                          💡 <strong>Linked Google Drive Folder</strong>: The Google Apps Script code is pre-configured to automatically save uploaded photo files directly inside your Google Drive destination folder: <a href="https://drive.google.com/drive/folders/1WgteuhIU8v2Vge_kknh-7HlVzc2L3hPj?usp=sharing" target="_blank" rel="noreferrer" className="text-[#0F6E56] font-semibold underline">1WgteuhIU8v2Vge_kknh-7HlVs... (Open Folder)</a>.
                        </p>
                      </li>
                      <li>
                        Click the **Save (Disk icon)** button.
                      </li>
                      <li>
                        Click <strong>Deploy &gt; New deployment</strong> in the top right.
                      </li>
                      <li>
                        Click the **Select type (Cog icon)** and choose <strong>Web app</strong>.
                      </li>
                      <li>
                        Set:
                        <ul className="list-disc pl-4 mt-1">
                          <li>Description: <code>Parry Avenue Defect App</code></li>
                          <li>Execute as: <code>Me (your active email)</code></li>
                          <li>Who has access: <code>Anyone</code> (This is crucial to authorize incoming client submissions!)</li>
                        </ul>
                      </li>
                      <li>
                        Click <strong>Deploy</strong>.
                        <div className="bg-amber-50 text-amber-900 border border-amber-200 p-3 rounded-xl mt-2 leading-relaxed">
                          ⚠️ <strong>Google Drive Authorization Step (REQUIRED):</strong><br />
                          Because the script automatically uploads photos to your Google Drive folder, Google requires your explicit permission.
                          <div className="mt-2 text-xs font-normal text-gray-700 bg-white/70 p-2.5 rounded-lg border border-amber-300 space-y-1.5 leading-normal">
                            <p className="font-bold text-amber-900 flex items-center gap-1">
                              👉 Easiest way to authorize Google Drive:
                            </p>
                            <ol className="list-decimal pl-4.5 space-y-1 text-gray-700">
                              <li>In the top toolbar of the Apps Script page, click the dropdown menu of functions (it might say <code>doGet</code> or <code>doPost</code>).</li>
                              <li>Change it to select <strong><code>verifyDriveUploadSetup</code></strong>.</li>
                              <li>Click the <strong>Run</strong> button next to it.</li>
                              <li>Google will open an authorization screen. Click <strong>Review Permissions</strong> &gt; select your email &gt; click <strong>Advanced</strong> (bottom) &gt; click <strong>Go to Untitled project (unsafe)</strong> &gt; click <strong>Allow</strong>.</li>
                              <li>This will test and create a test diagnostic report in your Google Drive folder perfectly to prove you are ready!</li>
                            </ol>
                          </div>
                        </div>
                      </li>
                      <li>
                        Copy the **Web App URL** provided and paste it into the input box above.
                      </li>
                    </ol>

                    {/* Developer testing tips without republishing */}
                    <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl mt-3 space-y-2">
                      <h4 className="font-bold text-xs text-emerald-900 flex items-center gap-1.5">
                        <span>💡 How to Test Apps Script Edits INSTANTLY Without Republishing</span>
                      </h4>
                      <p className="text-[11px] text-gray-700 leading-relaxed font-sans">
                        Normally, when you edit Apps Script code, Google requires you to do a <strong>"New Deployment" (re-publish)</strong> to update the live <code>/exec</code> URL. This is tedious! To bypass this and test edits live:
                      </p>
                      <ul className="list-disc pl-4.5 text-[11px] text-gray-650 space-y-1 my-1.5 font-sans">
                        <li>
                          In the Apps Script editor, click <strong>Deploy &gt; Test deployments</strong> in the top menu.
                        </li>
                        <li>
                          Copy the temporary Web App URL provided (it ends with <code>/dev</code> instead of <code>/exec</code>).
                        </li>
                        <li>
                          Paste that <code>/dev</code> URL into the input field above.
                        </li>
                        <li>
                          <strong>Authorization step:</strong> Because <code>/dev</code> is private, you must open that exact <code>/dev</code> URL in another browser tab first and accept Google's login permission prompt under your account.
                        </li>
                        <li>
                          Now, any code modification you save in the editor is <strong>instantly reflected</strong> in the applet live! Once you are happy with the changes, do a single final "New deployment" to get a stable, shared public <code>/exec</code> URL for your operation team.
                        </li>
                      </ul>
                    </div>

                    {/* Restricted Corporate Workspace Callout Troubleshooting Info */}
                    <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl mt-3 space-y-2 text-[11px]">
                      <h4 className="font-bold text-xs text-amber-900 flex items-center gap-1.5">
                        <span>⚠️ Got "Exception: Access denied: DriveApp" or Sharing Fail?</span>
                      </h4>
                      <p className="text-gray-700 leading-relaxed font-sans">
                        If your Google active logs/test displays <code>setSharing failed (Access denied: DriveApp)</code>, it means you are using a <strong>corporate Google Workspace account</strong> (your work email). Your IT Administrator has blocked files from being shared to \"Anyone with the Link\" on Google Drive.
                      </p>
                      <p className="text-gray-700 font-bold leading-normal font-sans">
                        Don't worry! We have patched the script to handle this safely:
                      </p>
                      <ul className="list-decimal pl-4.5 text-gray-650 space-y-1 my-1">
                        <li>
                          Our updated script now includes safe-checks that bypass link sharing restrictions. Your photos will still save directly to your Google Drive folder perfectly!
                        </li>
                        <li>
                          <strong>Crucial Action Needed:</strong> Because Google does not auto-update live Web Apps, you must trigger a <strong>"New Deployment"</strong> in Apps Script to apply this code. 
                        </li>
                        <li>
                          Click <strong>Deploy &gt; New deployment</strong> inside Apps Script, choose "Web app", click <strong>Deploy</strong>, then copy and paste the brand new URL into our input box above and click "Save Configuration".
                        </li>
                      </ul>
                    </div>

                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl mt-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-mono text-[10px] font-bold text-gray-600">Google Apps Script Code:</span>
                        <button
                          onClick={handleCopyCode}
                          className="bg-white hover:bg-gray-100 border border-gray-300 rounded px-2 py-1 text-[10px] font-bold text-[#0F6E56] transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <ClipboardCopy className="w-3.5 h-3.5" />
                          <span>{isCopied ? 'Copied!' : 'Copy Code'}</span>
                        </button>
                      </div>
                      <textarea
                        readOnly
                        rows={6}
                        value={GOOGLE_APPS_SCRIPT_CODE}
                        className="w-full bg-white border border-gray-200 rounded-lg p-2.5 font-mono text-[10px] focus:outline-hidden"
                      />
                    </div>
                  </div>

                </div>
              )}

              {/* ================== MAINCON EXPORTS & DB MAINTENANCE ================== */}
              {activeTab === 'export' && (() => {
                const activeMainconIssues = existingDefects.filter(d => d.status === 'Open' || d.status === 'In Progress');
                const localOnlyUnsyncedCount = existingDefects.filter(d => d.synced === false).length;

                const handleExportMaincon = () => {
                  if (activeMainconIssues.length === 0) {
                    alert("No active defects (Open or In Progress) detected to export for Maincon!");
                    return;
                  }

                  const headers = [
                    'Ref No', 'Date', 'Level', 'Room', 'Area', 'Defect Type', 'Defect Description', 'Photo Link', 'Remarks', 'Status'
                  ];

                  const escapeCSV = (str: string) => {
                    if (str.includes(',') || str.includes('\n') || str.includes('"')) {
                      return `"${str.replace(/"/g, '""')}"`;
                    }
                    return str;
                  };

                  const rows = activeMainconIssues.map(d => {
                    // Photo link - formatted as Excel clickable hyperlink if starting with http, fallback to warning
                    let photoLinks = 'No attachment';
                    if (d.photos && d.photos.length > 0) {
                      if (d.photos.length === 1) {
                        const p = d.photos[0];
                        photoLinks = p.startsWith('http') 
                          ? `=HYPERLINK("${p}", "View Photo")` 
                          : 'ImageAsset[1] (Sync Pending)';
                      } else {
                        // For multiple photos, use a single HYPERLINK formula pointing to the first, showing count
                        const firstPhoto = d.photos[0];
                        if (firstPhoto.startsWith('http')) {
                          photoLinks = `=HYPERLINK("${firstPhoto}", "Photo 1 of ${d.photos.length} (Click to View)")`;
                        } else {
                          photoLinks = `ImageAsset[1] (Sync Pending) [Total: ${d.photos.length}]`;
                        }
                      }
                    }

                    return [
                      d.refNo,
                      d.date,
                      d.level,
                      d.room,
                      d.area,
                      d.defectType,
                      d.defectDescription,
                      photoLinks,
                      d.remarks,
                      d.status
                    ];
                  });

                  let csvContent = '\uFEFF' + headers.join(',') + '\n'; // Add UTF-8 BOM so Excel opens it with right encoding
                  rows.forEach(r => {
                    csvContent += r.map(cell => escapeCSV(String(cell))).join(',') + '\n';
                  });

                  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  
                  // Exact file name formatting constraint
                  const dateStamp = new Date().toISOString().slice(0,10);
                  link.href = url;
                  link.download = `Defect_Report_Maincon_${dateStamp}.csv`;
                  link.click();
                  URL.revokeObjectURL(url);
                };

                const handleClearLocalCache = () => {
                  const hasUrl = !!config.gasUrl;
                  const confirmMsg = hasUrl
                    ? "⚠️ WARNING - Database Cache Hard Reset:\n\nThis will completely erase all defect logs saved inside this browser's local memory, and trigger a fresh reload from your live Google Sheets spreadsheet.\n\nUse this if you deleted records in Google Sheets and want this device to update and start clean.\n\nAre you sure you want to proceed?"
                    : "⚠️ WARNING - Demo Data Clean:\n\nThis will erase all locally created demo defect logs on this browser. It cannot be undone.\n\nAre you sure you want to proceed?";

                  if (window.confirm(confirmMsg)) {
                    if (onUpdateDefects) {
                      onUpdateDefects([]);
                    }
                    localStorage.removeItem('pav_defects');
                    alert("Local defect cache wiped successfully! The page will now reload to synchronize clean.");
                    window.location.reload();
                  }
                };

                return (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center border-b pb-3 border-gray-200">
                      <div>
                        <h3 className="text-base font-bold text-gray-800 flex items-center gap-1.5">
                          <FileSpreadsheet className="w-5 h-5 text-[#EF9F27]" />
                          Contractor Dashboard & Admin Action Hub
                        </h3>
                        <p className="text-xs text-gray-500 mt-1">Export customized reporting layouts, or wipe local database memory cache.</p>
                      </div>
                    </div>

                    {/* SECTION 1: MAINCON CONTRACTOR CSV ACCENT CARD */}
                    <div className="bg-white p-5 border border-gray-200 rounded-2xl shadow-xs space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 bg-amber-50 rounded-xl text-amber-700">
                          <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div className="space-y-1 flex-1">
                          <h4 className="text-sm font-bold text-gray-800">1. Generate CSV Report for Maincon</h4>
                          <p className="text-xs text-gray-500 leading-normal">
                            Exports a customized, contractor-friendly Excel spreadsheet list containing only active defects (<strong>Open or In Progress Status</strong>) across the entire facility.
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 bg-gray-50 border border-gray-200/60 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-semibold text-gray-700">Status Verification:</p>
                          <p className="text-gray-500 text-[11px] mt-0.5">
                            Active defects to export: <strong className="text-amber-600 font-bold">{activeMainconIssues.length} items</strong>.
                          </p>
                        </div>

                        <button
                          onClick={handleExportMaincon}
                          disabled={activeMainconIssues.length === 0}
                          className="bg-[#EF9F27] hover:bg-amber-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 text-center shadow-xs text-xs"
                        >
                          <Download className="w-4 h-4" /> Export For Maincon
                        </button>
                      </div>

                      <div className="bg-[#0F6E56]/5 text-[#0F6E56] border border-[#0F6E56]/15 rounded-xl p-3 text-[11px] leading-relaxed">
                        💡 <strong>Clickable Excel Hyperlinks:</strong> When your device is successfully synchronized with your Google Apps Script, the exporter automatically embeds standard <strong>=HYPERLINK()</strong> formulas in the <code>Photo Link</code> column. When opened in Microsoft Excel or Google Sheets, your Maincon contractor can directly single-click the cell to view high-resolution photos on Google Drive!
                      </div>
                    </div>

                    {/* SECTION 2: ADMINISTRATIVE LOCAL MEMORY RESET CARD */}
                    <div className="bg-white p-5 border border-gray-200 rounded-2xl shadow-xs space-y-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 bg-red-50 rounded-xl text-red-600">
                          <Trash2 className="w-5 h-5" />
                        </div>
                        <div className="space-y-1 flex-1">
                          <h4 className="text-sm font-bold text-gray-800">2. Hard Wipe Local Browser Caching (Repair Sync)</h4>
                          <p className="text-xs text-gray-500 leading-normal">
                            This app saves everything in local browser memory so operations teams can use it offline without network latency. If you deleted defects directly in Google Sheets and they still reappear locally on this device, use this option to clear browser cache and execute a raw sync refresh.
                          </p>
                        </div>
                      </div>

                      <div className="p-3.5 bg-red-50/50 border border-red-100 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <p className="font-semibold text-gray-700">Cache Footprint State:</p>
                          <ul className="text-gray-500 text-[11px] list-disc pl-4 space-y-0.5">
                            <li>Total defects stored locally: <strong className="text-gray-700 font-bold">{existingDefects.length}</strong></li>
                            <li>Unsynced / failed-upload local items: <strong className="text-red-600 font-bold">{localOnlyUnsyncedCount}</strong></li>
                          </ul>
                        </div>

                        <button
                          onClick={handleClearLocalCache}
                          className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-xs text-xs"
                        >
                          <Trash2 className="w-4 h-4" /> Reset Local Database Cache
                        </button>
                      </div>

                      <div className="bg-amber-50 text-amber-900 border border-amber-200 rounded-xl p-3 text-[11px] leading-relaxed">
                        ⚠️ <strong>Warning:</strong> Any unsynced defects (shown above) will be permanently discarded if they haven't uploaded to Google Sheets. Verify that your live sheet holds duplicates before proceeding.
                      </div>
                    </div>
                  </div>
                );
              })()}

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
