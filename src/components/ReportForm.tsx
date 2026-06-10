/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import { 
  Search, Camera, Image, Check, AlertTriangle, RefreshCw, 
  MapPin, Clipboard, FileText, Calendar, Clock, Edit2, ChevronDown, Trash2 
} from 'lucide-react';
import { 
  LevelConfig, RoomConfig, AreaConfig, DefectTypeConfig, 
  Defect, DefectStatus 
} from '../types';
import { generateReferenceNumber } from '../utils/reference';

interface ReportFormProps {
  reportedBy: string;
  contactNo: string;
  levels: LevelConfig[];
  rooms: RoomConfig[];
  areas: AreaConfig[];
  defectTypes: DefectTypeConfig[];
  existingDefects: Defect[];
  onSaveDefect: (defect: Defect) => Promise<string>;
}

export function ReportForm({
  reportedBy,
  contactNo,
  levels,
  rooms,
  areas,
  defectTypes,
  existingDefects,
  onSaveDefect
}: ReportFormProps) {
  // Filter search
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [selectedLevelId, setSelectedLevelId] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [selectedAreaName, setSelectedAreaName] = useState('');
  const [selectedDefectTypeId, setSelectedDefectTypeId] = useState('');
  const [customDefectDescription, setCustomDefectDescription] = useState('');
  const [remarks, setRemarks] = useState('');
  const [photos, setPhotos] = useState<string[]>([]); // Base64 data urls

  // Mode states: 'edit' | 'preview'
  const [formMode, setFormMode] = useState<'edit' | 'preview'>('edit');
  const [isSaving, setIsSaving] = useState(false);
  const [savedRefNo, setSavedRefNo] = useState<string | null>(null);

  // File Input References
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Helper to match level or room names with synonym expansion
  const matchNameWithSynonyms = (name: string, query: string): boolean => {
    const lowerName = name.toLowerCase();
    const qClean = query.toLowerCase().trim();
    if (lowerName.includes(qClean)) return true;

    // Define keyword groupings for smart drawings search
    const synonyms: Record<string, string[]> = {
      carpark: ['jervois road', 'jervois lane', 'tanglin road', 'site boundary', 'outdoor deck', 'outdoor landscape area', 'ramp', 'gate', 'parking', 'driveway', 'external walkway'],
      garden: ['outdoor landscape area', 'outdoor deck', 'landscape', 'deck'],
      pump: ['acmv area', 'fcu', 'accu', 'mv equipment alcove', 'roof m&e area'],
      ic: ['ic 1', 'ic 2', 'ic 3', 'ic 4', 'ic 5', 'ic 6', 'ic 7', 'ic 8', 'ic 9', 'ic 10', 'inspection chamber', 'external inspection chamber'],
      toilet: ['toilet', 'closet', 'wc', 'hcp', 'ambulant', 'bathroom', 'basin'],
      water: ['water dispenser', 'water closet', 'beverage machine', 'tap', 'common sink', 'pantry sink', 'plumbing', 'shower'],
      sink: ['common sink', 'pantry sink area', 'wash basin', 'sink', 'vanity'],
      db: ['db area', 'power', 'electrical', 'wiring', 'switch', 'socket'],
      fap: ['fap area', 'fire alarm panel', 'manual call point', 'hose', 'extinguisher', 'emergency'],
      pipe: ['pipe', 'waste', 'soil', 'vent', 'cleaning eye', 'floor trap', 'plumbing', 'sanitary'],
      drain: ['floor trap', 'floor waste', 'drain', 'roof gutter', 'rainwater outlet', 'inspection chamber', 'manhole'],
      'staff pantry': ['staff pantry', 'pantry', 'pantry sink'],
      consult: ['consult', 'clinic', 'proposed consult'],
      treatment: ['treatment', 'clinic', 'proposed treatment', 'therapy'],
      gym: ['gym', 'gymtonic', 'trainer', 'training', 'press', 'flexor', 'abductor', 'abdominal back'],
      cafe: ['proposed cafe', 'lounge'],
      acmv: ['acmv', 'fcu', 'accu', 'air con', 'fan coil', 'condensate', 'cooling']
    };

    for (const [key, patterns] of Object.entries(synonyms)) {
      if (key.includes(qClean) || qClean.includes(key)) {
        if (patterns.some(p => lowerName.includes(p))) {
          return true;
        }
      }
    }
    return false;
  };

  // 1. Filter levels and rooms based on case-insensitive search
  const searchFilteredLevels = useMemo(() => {
    if (!searchQuery.trim()) return levels;
    
    // Check if the level name matches, or if any rooms/sub-areas for that level match
    return levels.filter(lvl => {
      const lvlMatch = matchNameWithSynonyms(lvl.name, searchQuery);
      const roomsForLvl = rooms.filter(rm => rm.levelId === lvl.id);
      const roomMatch = roomsForLvl.some(rm => {
        const isRoomMatch = matchNameWithSynonyms(rm.name, searchQuery);
        const roomAreas = areas.filter(a => a.roomId === rm.id);
        const isAreaMatch = roomAreas.some(a => matchNameWithSynonyms(a.name, searchQuery));
        return isRoomMatch || isAreaMatch;
      });
      return lvlMatch || roomMatch;
    });
  }, [searchQuery, levels, rooms, areas]);

  const searchFilteredRooms = useMemo(() => {
    // Rooms shown are filtered by the currently chosen level
    const lvlRooms = rooms.filter(rm => rm.levelId === selectedLevelId);
    if (!searchQuery.trim()) return lvlRooms;

    return lvlRooms.filter(rm => {
      const isRoomMatch = matchNameWithSynonyms(rm.name, searchQuery);
      const roomAreas = areas.filter(a => a.roomId === rm.id);
      const isAreaMatch = roomAreas.some(a => matchNameWithSynonyms(a.name, searchQuery));
      return isRoomMatch || isAreaMatch;
    });
  }, [searchQuery, rooms, selectedLevelId, areas]);

  // Quick suggestions based on search text (e.g. types T, show matching combos)
  const quickSearchMatches = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 1) return [];
    
    const matches: { level: LevelConfig; room: RoomConfig; matchedArea?: AreaConfig }[] = [];
    
    // Find up to 5 matching Level-Room-Area combinations
    for (const lvl of levels) {
      const isLvlMatch = matchNameWithSynonyms(lvl.name, searchQuery);
      const lvlRooms = rooms.filter(r => r.levelId === lvl.id);

      for (const r of lvlRooms) {
        const isRoomMatch = matchNameWithSynonyms(r.name, searchQuery);
        const roomAreas = areas.filter(a => a.roomId === r.id);
        const matchedArea = roomAreas.find(a => matchNameWithSynonyms(a.name, searchQuery));

        if (isLvlMatch || isRoomMatch || matchedArea) {
          matches.push({ level: lvl, room: r, matchedArea });
          if (matches.length >= 6) return matches;
        }
      }
    }
    return matches;
  }, [searchQuery, levels, rooms, areas]);

  // Selected details
  const currentLevel = useMemo(() => levels.find(l => l.id === selectedLevelId), [levels, selectedLevelId]);
  const currentRoom = useMemo(() => rooms.find(r => r.id === selectedRoomId), [rooms, selectedRoomId]);
  const currentDefectType = useMemo(() => defectTypes.find(dt => dt.id === selectedDefectTypeId), [defectTypes, selectedDefectTypeId]);

  // Check if room has sub-areas
  const selectableAreas = useMemo(() => {
    if (!selectedRoomId) return [];
    return areas.filter(a => a.roomId === selectedRoomId);
  }, [areas, selectedRoomId]);

  const hasSubAreas = selectableAreas.length > 0;

  // Handle quick selection link
  const handleQuickSelect = (lvl: LevelConfig, rm: RoomConfig, matArea?: AreaConfig) => {
    setSelectedLevelId(lvl.id);
    setSelectedRoomId(rm.id);
    setSelectedAreaName(matArea ? matArea.name : '');
    setSearchQuery(''); // clear query on pinpoint
  };

  // Helper to compress and downscale high-resolution images safely across iOS and Android
  const compressImage = (file: File, maxWidth = 800, maxHeight = 800, quality = 0.5): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          // Proportionally downscale if exceeding limits
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(e.target?.result as string || '');
            return;
          }

          // Use smooth rendering settings
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'medium';
          ctx.drawImage(img, 0, 0, width, height);

          // Render as compact, compressed jpeg
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        };
        img.onerror = () => {
          reject(new Error('Failed to load image into element'));
        };
        img.src = e.target?.result as string;
      };
      reader.onerror = () => {
        reject(new Error('Failed to read image file'));
      };
      reader.readAsDataURL(file);
    });
  };

  // Convert File to Base64 with compression
  const processFiles = async (fileList: FileList | null) => {
    if (!fileList) return;
    
    const maxAllowed = 5 - photos.length;
    if (maxAllowed <= 0) {
      alert("Maximum 5 photos per defect submission.");
      return;
    }

    const filesToProcess = Array.from(fileList).slice(0, maxAllowed);

    for (const file of filesToProcess) {
      try {
        // Highly optimized compression (800x800 resolution at 0.5 quality is incredibly lightweight, safe, and visually perfect)
        const compressedBase64 = await compressImage(file, 800, 800, 0.5);
        if (compressedBase64) {
          setPhotos(prev => [...prev, compressedBase64]);
        }
      } catch (err) {
        console.error("Image compression failed, falling back to raw reader:", err);
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result && typeof reader.result === 'string') {
            setPhotos(prev => [...prev, reader.result as string]);
          }
        };
        reader.readAsDataURL(file);
      }
    }

    // Reset standard input elements' value so consecutive uploads of same file triggers onChange
    if (cameraInputRef.current) {
      cameraInputRef.current.value = '';
    }
    if (galleryInputRef.current) {
      galleryInputRef.current.value = '';
    }
  };

  const removePhoto = (indexToRemove: number) => {
    setPhotos(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleLevelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedLevelId(e.target.value);
    setSelectedRoomId('');
    setSelectedAreaName('');
  };

  const handleRoomChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedRoomId(e.target.value);
    setSelectedAreaName('');
  };

  const handleDefectTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedDefectTypeId(e.target.value);
    if (e.target.value !== 'dt65') { // dt65 is "Other"
      setCustomDefectDescription('');
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLevelId) {
      alert("Please select a Block/Level.");
      return;
    }
    // Rooms are optional only for common areas that has no room lists
    // Check if the current level has rooms. If so, a room must be chosen.
    const roomsExistForLvl = rooms.some(rm => rm.levelId === selectedLevelId);
    if (roomsExistForLvl && !selectedRoomId) {
      alert("Please select a Location / Asset.");
      return;
    }
    if (hasSubAreas && !selectedAreaName) {
      alert("Please select a specific Area.");
      return;
    }
    if (!selectedDefectTypeId) {
      alert("Please select a Defect Type.");
      return;
    }
    if (selectedDefectTypeId === 'dt65' && !customDefectDescription.trim()) {
      alert("Please describe the custom defect.");
      return;
    }

    // Put into review/preview screen
    setFormMode('preview');
  };

  const handleSaveDefect = async () => {
    setIsSaving(true);
    try {
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10); // YYYY-MM-DD
      const timeStr = now.toTimeString().slice(0, 5); // HH:MM

      // Auto generate reference PAV-YYYYMMDD-XXXX
      const refNo = generateReferenceNumber(existingDefects, dateStr);

      const defectTypeLabel = currentDefectType?.name || 'Other';
      const detailDescription = selectedDefectTypeId === 'dt65' ? customDefectDescription.trim() : '';

      const newDefect: Defect = {
        refNo,
        date: dateStr,
        time: timeStr,
        reportedBy,
        contactNo,
        level: currentLevel?.name || '',
        room: currentRoom?.name || 'General Area',
        area: hasSubAreas ? selectedAreaName : '',
        defectType: defectTypeLabel,
        defectDescription: detailDescription,
        photos,
        remarks: remarks.trim(),
        status: 'Open',
        lastUpdated: now.toISOString().slice(0, 19).replace('T', ' ')
      };

      const resultRef = await onSaveDefect(newDefect);
      setSavedRefNo(resultRef);

      // Reset form on success
      setSelectedLevelId('');
      setSelectedRoomId('');
      setSelectedAreaName('');
      setSelectedDefectTypeId('');
      setCustomDefectDescription('');
      setRemarks('');
      setPhotos([]);
      setSearchQuery('');
      setFormMode('edit');
    } catch (err) {
      console.error(err);
      alert("Error saving defect to database. Preserving data in local history pool.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-[2rem] shadow-sm border border-gray-200 overflow-hidden" id="defectFormSection">
      {/* Title */}
      <div className="bg-[#0F6E56] text-white p-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Clipboard className="w-5 h-5 text-[#EF9F27]" />
          <h2 className="font-bold tracking-tight text-lg">
            {formMode === 'edit' ? 'New Report' : 'Review & Confirm'}
          </h2>
        </div>
        <div className="text-[10px] bg-white/10 px-3 py-1 rounded-full text-white font-medium uppercase tracking-wider border border-white/25">
          Rep: {reportedBy}
        </div>
      </div>

      <div className="p-6">
        {savedRefNo && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex flex-col gap-1 items-start shadow-xs relative">
            <button 
              onClick={() => setSavedRefNo(null)} 
              className="absolute top-3 right-3 text-emerald-500 hover:text-emerald-800 font-bold"
            >
              ×
            </button>
            <div className="flex items-center gap-2 font-bold text-base">
              <Check className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Defect saved successfully.</span>
            </div>
            <p className="text-sm font-semibold mt-1">
              Reference No: <span id="autoGenRef" className="font-mono bg-emerald-100 px-2 py-0.5 rounded text-emerald-900 border border-emerald-300">{savedRefNo}</span>
            </p>
            <p className="text-xs text-emerald-700/80 mt-1">
              Synchronized securely. It is now documented in the main log below.
            </p>
          </div>
        )}

        {formMode === 'edit' ? (
          /* ================== EDIT FORM MODE ================== */
          <form onSubmit={handleFormSubmit} className="space-y-4">
            
            {/* 3A. Search Bar */}
            <div className="p-4 bg-[#F5F5F5] rounded-2xl border border-gray-200">
              <label htmlFor="searchQuery" className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5 ml-1">
                <Search className="w-3.5 h-3.5 text-[#0F6E56]" />
                Pinpoint Position (Search Level or Room)
              </label>
              <div className="relative">
                <input
                  id="searchQuery"
                  type="text"
                  placeholder="Type to filter e.g. T, Block 2, Ward Room..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0F6E56]/20 transition-all"
                />
                <Search className="absolute left-3.5 top-3 w-4.5 h-4.5 text-gray-400" />
              </div>

              {/* Quick Matches Suggestion list */}
              {quickSearchMatches.length > 0 && (
                <div className="mt-3 bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden animate-fade-in">
                  <p className="text-[9px] text-gray-400 uppercase bg-gray-50 px-3 py-1.5 font-bold border-b border-gray-100">
                    Suggested Matches (Tap to fill)
                  </p>
                  <div className="max-h-40 overflow-y-auto divide-y divide-gray-100">
                    {quickSearchMatches.map((m, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleQuickSelect(m.level, m.room, m.matchedArea)}
                        className="w-full px-3 py-2 text-left hover:bg-emerald-50/50 text-xs transition-colors flex items-center justify-between animate-fade-in"
                      >
                        <span className="font-semibold text-gray-700">
                          {m.level.name}
                        </span>
                        <span className="text-[#0F6E56] font-bold flex flex-col items-end gap-0.5">
                          <span className="flex items-center gap-1">
                            <Check className="w-3.5 h-3.5 text-[#EF9F27]" />
                            {m.room.name}
                          </span>
                          {m.matchedArea && (
                            <span className="text-[10px] text-[#EF9F27] bg-amber-50/80 px-1.5 py-0.5 rounded-md font-semibold font-mono border border-amber-200/50">
                              → {m.matchedArea.name}
                            </span>
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Grid for Location selectors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* 3B. Level Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#0F6E56]" />
                  Select Level <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    id="levelSelect"
                    required
                    value={selectedLevelId}
                    onChange={handleLevelChange}
                    className="w-full pl-3 pr-8 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-[#0F6E56] text-sm bg-white appearance-none cursor-pointer"
                  >
                    <option value="">-- Choose Level --</option>
                    {searchFilteredLevels.map(lvl => (
                      <option key={lvl.id} value={lvl.id}>
                        {lvl.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-3.5 w-4 h-4 text-gray-500 pointer-events-none" />
                </div>
              </div>

              {/* 3C. Room/Location Selection (Linked to Level) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#0F6E56]" />
                  Select Location / Asset {rooms.some(rm => rm.levelId === selectedLevelId) && <span className="text-red-500">*</span>}
                </label>
                <div className="relative">
                  <select
                    id="roomSelect"
                    disabled={!selectedLevelId}
                    value={selectedRoomId}
                    onChange={handleRoomChange}
                    className="w-full pl-3 pr-8 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-[#0F6E56] text-sm bg-white appearance-none cursor-pointer disabled:bg-gray-100 disabled:text-gray-400"
                  >
                    <option value="">{selectedLevelId ? '-- Choose Location / Asset --' : 'Choose Level First'}</option>
                    {searchFilteredRooms.map(rm => (
                      <option key={rm.id} value={rm.id}>
                        {rm.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-3.5 w-4 h-4 text-gray-500 pointer-events-none" />
                </div>
              </div>

            </div>

            {/* 3D. Area Selection (Only if selected Room has sub-areas) */}
            {hasSubAreas && (
              <div className="animate-fade-in p-4 bg-amber-50/50 rounded-xl border border-amber-200/50">
                <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#EF9F27]" />
                  Select Specific Spot / Equipment <span className="text-red-500">*</span>
                </label>
                {selectableAreas.length <= 6 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {selectableAreas.map(ar => (
                      <button
                        key={ar.id}
                        type="button"
                        onClick={() => setSelectedAreaName(ar.name)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium border text-center transition-all cursor-pointer ${
                          selectedAreaName === ar.name
                            ? 'bg-[#0F6E56] border-[#0F6E56] text-white shadow-xs'
                            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {ar.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="relative">
                    <select
                      value={selectedAreaName}
                      onChange={(e) => setSelectedAreaName(e.target.value)}
                      className="w-full pl-3 pr-8 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-[#0F6E56] text-sm bg-white appearance-none cursor-pointer"
                    >
                      <option value="">-- Choose Spot / Asset (e.g. FCU, Basin, Rack) --</option>
                      {selectableAreas.map(ar => (
                        <option key={ar.id} value={ar.name}>
                          {ar.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-3.5 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>
                )}
              </div>
            )}

            {/* 3F. Defect Type Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#0F6E56]" />
                Select Defect Type <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  id="defectTypeSelect"
                  required
                  value={selectedDefectTypeId}
                  onChange={handleDefectTypeChange}
                  className="w-full pl-3 pr-8 py-2.5 rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-[#0F6E56] text-sm bg-white appearance-none cursor-pointer"
                >
                  <option value="">-- Choose Defect Type --</option>
                  {defectTypes.map(dt => (
                    <option key={dt.id} value={dt.id}>
                      {dt.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-3.5 w-4 h-4 text-gray-500 pointer-events-none" />
              </div>

              {/* Custom Defect Description Textbox (Shown if "Other" is selected) */}
              {selectedDefectTypeId === 'dt65' && (
                <div className="mt-2.5">
                  <label htmlFor="customDefectDesc" className="block text-xs font-semibold text-gray-600 mb-1">
                    Please describe the defect <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="customDefectDesc"
                    type="text"
                    required
                    placeholder="Provide description of custom defect (e.g. Scuffed light cover, broken sill)"
                    value={customDefectDescription}
                    onChange={(e) => setCustomDefectDescription(e.target.value)}
                    className="w-full pl-3 pr-3 py-2 rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-[#0F6E56] text-sm"
                  />
                </div>
              )}
            </div>

            {/* 3E. Photo Upload Controls */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2.5 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-[#0F6E56]" />
                Photo Upload (Optional, up to 5 photos)
              </label>
              
              <div className="flex flex-wrap gap-2 mb-3">
                {/* Take Photo Mobile */}
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-4 py-2.5 rounded-xl text-xs transition duration-150 cursor-pointer border border-gray-200"
                >
                  <Camera className="w-4 h-4 text-[#0F6E56]" />
                  Take Photo (Mobile)
                </button>

                {/* Choose from Gallery */}
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-4 py-2.5 rounded-xl text-xs transition duration-150 cursor-pointer border border-gray-200"
                >
                  <Image className="w-4 h-4 text-[#EF9F27]" />
                  Choose from Gallery
                </button>

                {/* Hidden File Inputs */}
                <input
                  type="file"
                  ref={cameraInputRef}
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => processFiles(e.target.files)}
                  className="hidden"
                />
                <input
                  type="file"
                  ref={galleryInputRef}
                  accept="image/*"
                  multiple
                  onChange={(e) => processFiles(e.target.files)}
                  className="hidden"
                />
              </div>

              {/* Photo Thumbnail Previews */}
              {photos.length > 0 && (
                <div className="bg-gray-50 border border-gray-100 p-3 rounded-xl">
                  <div className="flex flex-wrap gap-3">
                    {photos.map((src, idx) => (
                      <div key={idx} className="relative w-16 h-16 bg-white rounded-lg border border-gray-300 overflow-hidden shadow-xs group">
                        <img 
                          src={src} 
                          alt="Thumbnail" 
                          className="w-full h-full object-cover" 
                          referrerPolicy="no-referrer"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(idx)}
                          className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full p-0.5 shadow-md hover:bg-red-800 transition-colors cursor-pointer"
                          title="Remove Photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <div className="absolute bottom-0 text-[8px] w-full bg-black/60 text-white text-center py-0.5">
                          {idx + 1}/5
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-gray-500 mt-2 font-medium">
                    {photos.length} visual asset(s) ready for cloud synchronization.
                  </p>
                </div>
              )}
            </div>

            {/* 3H. Additional Remarks */}
            <div>
              <label htmlFor="remarksField" className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
                Remarks (Optional)
              </label>
              <textarea
                id="remarksField"
                rows={3}
                placeholder="Suggest directions, specify location benchmarks, or describe further..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full pl-3 pr-3 py-2 rounded-xl border border-gray-300 focus:outline-hidden focus:ring-2 focus:ring-[#0F6E56] text-sm bg-[#F5F5F5]/40"
              />
            </div>

            {/* Submit Stage Trigger Button */}
            <div className="pt-4 border-t border-gray-150">
              <button
                type="submit"
                id="previewBtn"
                className="w-full py-4 bg-[#0F6E56] hover:bg-[#138568] text-white font-bold rounded-2xl shadow-md hover:shadow-lg shadow-[#0F6E56]/20 transition-all cursor-pointer flex items-center justify-center gap-2 text-sm uppercase tracking-wider"
              >
                Proceed to Review
              </button>
            </div>
          </form>
        ) : (
          /* ================== PREVIEW / CONFIRM MODE ================== */
          <div className="space-y-6">
            <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl">
              <p className="text-xs text-amber-800 font-semibold leading-relaxed">
                ⚠️ Double check all specifications before saving. Submitting is synchronized straight with Google Sheets and Drive databases.
              </p>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 divide-y divide-gray-200/60 space-y-3.5 select-none text-sm">
              <div className="flex justify-between items-center pb-2">
                <span className="font-bold text-gray-400 text-[10px] uppercase tracking-wider">Location</span>
                <span className="font-bold text-gray-800 text-right">
                  {currentLevel?.name} 
                  {currentRoom ? ` > ${currentRoom.name}` : ''}
                  {hasSubAreas ? ` (${selectedAreaName})` : ''}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2.5 pb-2">
                <span className="font-bold text-gray-400 text-[10px] uppercase tracking-wider">Defect Type</span>
                <span className="font-bold text-gray-800 text-right">
                  {selectedDefectTypeId === 'dt65' ? `Other: ${customDefectDescription}` : currentDefectType?.name}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2.5 pb-2">
                <span className="font-bold text-gray-400 text-[10px] uppercase tracking-wider">Reporter</span>
                <span className="font-bold text-gray-800 text-right">
                  {reportedBy} ({contactNo})
                </span>
              </div>
              {remarks.trim() && (
                <div className="pt-2.5 pb-2 flex flex-col gap-1.5">
                  <span className="font-bold text-gray-400 text-[10px] uppercase tracking-wider">Remarks</span>
                  <p className="text-gray-700 italic text-xs bg-white p-3 rounded-xl border border-gray-200 font-sans leading-relaxed">
                    {remarks}
                  </p>
                </div>
              )}
              {photos.length > 0 && (
                <div className="pt-3">
                  <span className="font-bold text-gray-400 text-[10px] uppercase tracking-wider block mb-2">Assets Ready ({photos.length})</span>
                  <div className="flex gap-2">
                    {photos.map((ph, idx) => (
                      <img 
                        key={idx} 
                        src={ph} 
                        alt="Preview Thumbnail" 
                        className="w-12 h-12 rounded-xl border border-gray-200 object-cover shadow-sm" 
                        referrerPolicy="no-referrer"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 3I. Save or Edit buttons styled exactly like Design HTML */}
            <div className="grid grid-cols-2 gap-4 pt-2">
              <button
                type="button"
                id="editAgainBtn"
                disabled={isSaving}
                onClick={() => setFormMode('edit')}
                className="py-4 bg-[#F5F5F5] hover:bg-gray-200 text-gray-600 font-bold rounded-2xl border border-gray-200 transition-all cursor-pointer text-center text-sm uppercase tracking-wider"
              >
                Edit Again
              </button>

              <button
                type="button"
                id="saveDefectBtn"
                disabled={isSaving}
                onClick={handleSaveDefect}
                className="py-4 bg-[#0F6E56] hover:bg-[#138568] text-white font-bold rounded-2xl shadow-lg shadow-[#0F6E56]/30 transition-all cursor-pointer text-center text-sm uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Defect</span>
                )}
              </button>
            </div>
            
          </div>
        )}
      </div>
    </div>
  );
}
