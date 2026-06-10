/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Search, ArrowUpDown, Download, CheckCircle2, AlertTriangle, 
  Clock, Filter, ExternalLink, Image as ImageIcon, Eye, User 
} from 'lucide-react';
import { Defect, DefectStatus } from '../types';

interface HistoryTableProps {
  defects: Defect[];
  onUpdateStatus: (refNo: string, newStatus: DefectStatus) => Promise<void>;
  loading: boolean;
}

type SortField = 'refNo' | 'date' | 'reportedBy' | 'level' | 'room' | 'defectType' | 'status';
type SortOrder = 'asc' | 'desc';

export function HistoryTable({ defects, onUpdateStatus, loading }: HistoryTableProps) {
  // Sort and filter states
  const [filterQuery, setFilterQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // Dynamic Status updates indicator
  const [updatingRef, setUpdatingRef] = useState<string | null>(null);

  // 1. Calculate dynamic status metrics
  const metrics = useMemo(() => {
    let total = defects.length;
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    
    defects.forEach(d => {
      if (d.status === 'Open') open++;
      else if (d.status === 'In Progress') inProgress++;
      else if (d.status === 'Resolved') resolved++;
    });

    return { total, open, inProgress, resolved };
  }, [defects]);

  // Handle Sort Toggle
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc'); // Default to descending
    }
  };

  // Status style helper
  const getStatusBadgeClass = (status: DefectStatus) => {
    switch (status) {
      case 'Resolved':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'In Progress':
        return 'bg-[#EF9F27]/10 text-[#EF9F27] border-[#EF9F27]/30';
      default:
        return 'bg-red-50 text-red-700 border-red-200';
    }
  };

  // Filter defects
  const filteredDefects = useMemo(() => {
    return defects.filter(d => {
      // Query search
      const q = filterQuery.toLowerCase();
      const matchQuery = 
        d.refNo.toLowerCase().includes(q) ||
        d.reportedBy.toLowerCase().includes(q) ||
        d.level.toLowerCase().includes(q) ||
        d.room.toLowerCase().includes(q) ||
        (d.area && d.area.toLowerCase().includes(q)) ||
        d.defectType.toLowerCase().includes(q) ||
        (d.remarks && d.remarks.toLowerCase().includes(q)) ||
        (d.defectDescription && d.defectDescription.toLowerCase().includes(q));

      // Status drop Filter
      const matchStatus = statusFilter === 'All' || d.status === statusFilter;

      return matchQuery && matchStatus;
    });
  }, [defects, filterQuery, statusFilter]);

  // Sort defects
  const sortedDefects = useMemo(() => {
    const list = [...filteredDefects];
    
    list.sort((a, b) => {
      let valA: string = '';
      let valB: string = '';

      if (sortField === 'date') {
        // combine date and time for absolute matching
        valA = `${a.date} ${a.time}`;
        valB = `${b.date} ${b.time}`;
      } else {
        valA = String(a[sortField] || '').toLowerCase();
        valB = String(b[sortField] || '').toLowerCase();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [filteredDefects, sortField, sortOrder]);

  // Parse CSV content row helper helper (takes care of trailing commas, newlines, etc.)
  const escapeCSV = (value: string) => {
    if (!value) return '';
    const formatted = value.replace(/"/g, '""');
    return formatted.includes(',') || formatted.includes('"') || formatted.includes('\n')
      ? `"${formatted}"`
      : formatted;
  };

  // Dynamic status alteration
  const handleStatusChange = async (refNo: string, newStatus: DefectStatus) => {
    setUpdatingRef(refNo);
    try {
      await onUpdateStatus(refNo, newStatus);
    } catch (e) {
      console.error(e);
      alert("Failed to sync status change online, modified in current cache.");
    } finally {
      setUpdatingRef(null);
    }
  };

  // Standard Excel/CSV Download
  const handleExportAll = () => {
    const headers = [
      'Ref No', 'Date', 'Time', 'Reported By', 'Contact No', 'Level', 'Room', 'Area', 'Defect Type', 'Description (Custom)', 'Remarks', 'Status', 'Last Updated'
    ];

    const rows = sortedDefects.map(d => [
      d.refNo,
      d.date,
      d.time,
      d.reportedBy,
      d.contactNo,
      d.level,
      d.room,
      d.area,
      d.defectType,
      d.defectDescription,
      d.remarks,
      d.status,
      d.lastUpdated
    ]);

    let csvContent = '\uFEFF' + headers.join(',') + '\n'; // Add UTF-8 BOM so Excel opens it with right encoding
    rows.forEach(r => {
      csvContent += r.map(cell => escapeCSV(String(cell))).join(',') + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Defects_Report_All_${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6" id="defectHistorySection">
      {/* 4. Statistics Widget - Bento Grid Accent */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Reported */}
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-200/60 flex flex-col justify-between min-h-[96px] transition-all">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block leading-none">Total Logs</span>
          <span className="text-3xl font-black text-[#0F6E56] mt-2 block leading-none">
            {String(metrics.total).padStart(2, '0')}
          </span>
        </div>

        {/* Open Cases */}
        <div className="bg-red-50 p-5 rounded-3xl border border-red-100/80 flex flex-col justify-between min-h-[96px] transition-all">
          <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest block leading-none">Open</span>
          <span className="text-3xl font-black text-red-600 mt-2 block leading-none">
            {String(metrics.open).padStart(2, '0')}
          </span>
        </div>

        {/* In Progress Cases */}
        <div className="bg-amber-50 p-5 rounded-3xl border border-amber-100/80 flex flex-col justify-between min-h-[96px] transition-all">
          <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest block leading-none">In Progress</span>
          <span className="text-3xl font-black text-[#EF9F27] mt-2 block leading-none">
            {String(metrics.inProgress).padStart(2, '0')}
          </span>
        </div>

        {/* Resolved Cases */}
        <div className="bg-emerald-50/60 p-5 rounded-3xl border border-emerald-100 flex flex-col justify-between min-h-[96px] transition-all">
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest block leading-none">Resolved</span>
          <span className="text-3xl font-black text-emerald-700 mt-2 block leading-none">
            {String(metrics.resolved).padStart(2, '0')}
          </span>
        </div>

      </div>

      {/* Main Logs Table card */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-gray-200 overflow-hidden">
        {/* Control Block */}
        <div className="p-6">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch justify-between mb-6">
          {/* SEARCH FIELD */}
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search table logs (Ref, Level, Room, Type, Remarks)..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-gray-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#0F6E56] text-sm"
            />
            <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
          </div>

          {/* DROP FILTERS */}
          <div className="flex flex-wrap gap-2.5 items-center">
            {/* Status filter */}
            <div className="flex items-center bg-gray-50 border border-gray-300 px-3 py-1.5 rounded-xl text-xs font-medium gap-1 text-gray-700">
              <span className="text-gray-400 font-normal">Status:</span>
              <select 
                value={statusFilter} 
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent font-semibold border-none focus:outline-hidden cursor-pointer"
              >
                <option value="All">All</option>
                <option value="Open">🔴 Open</option>
                <option value="In Progress">🟡 In Progress</option>
                <option value="Resolved">🟢 Resolved</option>
              </select>
            </div>

            {/* Export All */}
            <button
              onClick={handleExportAll}
              title="Export filtered records to CSV"
              className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 border border-gray-300 rounded-xl text-xs font-semibold text-gray-700 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
               <Download className="w-3.5 h-3.5 text-[#0F6E56]" />
               <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* 4. Table Frame */}
        <div className="overflow-x-auto border border-gray-200/80 rounded-xl max-w-full">
          {loading ? (
            <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-[#0F6E56] border-t-transparent animate-spin" />
              <p className="text-xs text-gray-500 font-medium font-sans">Connecting to Perennial Google Sheet cloud services...</p>
            </div>
          ) : sortedDefects.length === 0 ? (
            <div className="p-12 text-center text-gray-500 select-none">
              <p className="text-sm font-semibold">No defect logs found matching filters.</p>
              <p className="text-xs text-gray-400 mt-1">If sheets was empty, add a default defect at the submit form above to initiate.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs min-w-[1200px]" id="historyDataTable">
              <thead className="bg-[#0F6E56]/5 text-[#0F6E56] font-semibold border-b border-gray-200 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5 cursor-pointer hover:bg-[#0F6E56]/10" onClick={() => handleSort('refNo')}>
                    <div className="flex items-center gap-1">
                      Ref No <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th className="p-3.5 cursor-pointer hover:bg-[#0F6E56]/10" onClick={() => handleSort('date')}>
                    <div className="flex items-center gap-1">
                      Date & Time <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th className="p-3.5 cursor-pointer hover:bg-[#0F6E56]/10" onClick={() => handleSort('reportedBy')}>
                    <div className="flex items-center gap-1">
                      Reported By <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th className="p-3.5 cursor-pointer hover:bg-[#0F6E56]/10" onClick={() => handleSort('level')}>
                    <div className="flex items-center gap-1">
                      Level <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th className="p-3.5 cursor-pointer hover:bg-[#0F6E56]/10" onClick={() => handleSort('room')}>
                    <div className="flex items-center gap-1">
                      Location / Asset <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th className="p-3.5">Area</th>
                  <th className="p-3.5 cursor-pointer hover:bg-[#0F6E56]/10" onClick={() => handleSort('defectType')}>
                    <div className="flex items-center gap-1">
                      Defect Type <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                  <th className="p-3.5 text-center">Photo</th>
                  <th className="p-3.5">Remarks</th>
                  <th className="p-3.5 cursor-pointer hover:bg-[#0F6E56]/10" onClick={() => handleSort('status')}>
                    <div className="flex items-center gap-1">
                      Status <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200/80 bg-white text-gray-700">
                {sortedDefects.map((defect, idx) => (
                  <tr key={`${defect.refNo || 'no-ref'}-${idx}`} className="hover:bg-gray-50/70 transition-colors">
                    
                    {/* Ref No */}
                    <td className="p-3 font-mono font-bold text-gray-900 select-all tracking-tight whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span>{defect.refNo}</span>
                        {defect.synced === false ? (
                          <span className="inline-flex items-center px-1.5 py-0.5 bg-amber-500/10 text-amber-700 border border-amber-500/20 rounded-md text-[9px] font-black font-sans leading-none animate-pulse">
                            ● Local Only
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-1.5 py-0.5 bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 rounded-md text-[9px] font-black font-sans leading-none">
                            ✓ Synced
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Date Time */}
                    <td className="p-3 font-mono text-gray-500 whitespace-nowrap">
                      {defect.date} <span className="text-gray-400 font-light">|</span> {defect.time}
                    </td>

                    {/* Reported By */}
                    <td className="p-3 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="font-semibold text-gray-800">{defect.reportedBy}</span>
                        <span className="text-[10px] text-gray-400">{defect.contactNo}</span>
                      </div>
                    </td>

                    {/* Level */}
                    <td className="p-3 font-medium text-gray-950 whitespace-nowrap">
                      {defect.level}
                    </td>

                    {/* Room */}
                    <td className="p-3 whitespace-nowrap">
                      {defect.room}
                    </td>

                    {/* Area */}
                    <td className="p-3 text-gray-500 whitespace-nowrap">
                      {defect.area ? (
                        <span className="inline-block bg-amber-50 text-amber-800 px-2 py-0.5 rounded-sm font-semibold border border-amber-200/40 text-[10px]">
                          {defect.area}
                        </span>
                      ) : (
                        <span className="text-gray-300 italic text-[11px] select-none">-</span>
                      )}
                    </td>

                    {/* Defect Type / Custom Area Description */}
                    <td className="p-3 max-w-[180px] break-words">
                      <div className="font-medium text-gray-800">{defect.defectType}</div>
                      {defect.defectDescription && (
                        <span className="block mt-1 text-[10px] text-gray-500 italic border-l-2 border-emerald-600 pl-1.5">
                          {defect.defectDescription}
                        </span>
                      )}
                    </td>

                    {/* Photo Attachments links thumbnails */}
                    <td className="p-3 text-center whitespace-nowrap">
                      {defect.photos && defect.photos.length > 0 ? (
                        <div className="flex items-center justify-center gap-1">
                          {defect.photos.map((url, index) => (
                            <a
                              key={index}
                              href={url.startsWith('data:') ? '#' : url}
                              target={url.startsWith('data:') ? undefined : '_blank'}
                              rel="noreferrer"
                              onClick={(e) => {
                                if (url.startsWith('data:')) {
                                  // Open raw image in an standard dynamic print tab
                                  e.preventDefault();
                                  const imageWindow = window.open();
                                  if (imageWindow) {
                                    imageWindow.document.write(`<img src="${url}" style="max-width:100%; height:auto;" />`);
                                  } else {
                                    alert('Pop up blocked! Cannot open base64 image canvas directly.');
                                  }
                                }
                              }}
                              className="relative inline-block w-8 h-8 rounded border border-gray-300 overflow-hidden hover:scale-110 active:scale-95 transition-transform"
                              title={`View File Attachment ${index + 1}`}
                            >
                              <img 
                                src={url} 
                                alt="thumb" 
                                className="w-full h-full object-cover" 
                                referrerPolicy="no-referrer"
                              />
                            </a>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-300 italic font-mono">-</span>
                      )}
                    </td>

                    {/* Remarks */}
                    <td className="p-3 max-w-[150px] truncate" title={defect.remarks}>
                      {defect.remarks ? (
                        <span className="italic block max-w-full text-gray-600 truncate">{defect.remarks}</span>
                      ) : (
                        <span className="text-gray-300 italic">-</span>
                      )}
                    </td>

                    {/* Status Column with direct drop alter modification support */}
                    <td className="p-3 whitespace-nowrap text-center">
                      <div className="relative inline-block text-left">
                        {updatingRef === defect.refNo ? (
                          <div className="w-4 h-4 border-2 border-[#0F6E56] border-t-transparent animate-spin rounded-full inline-block mx-auto" />
                        ) : (
                          <select
                            value={defect.status}
                            onChange={(e) => handleStatusChange(defect.refNo, e.target.value as DefectStatus)}
                            className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer select-none focus:outline-hidden ${getStatusBadgeClass(defect.status)}`}
                          >
                            <option value="Open">🔴 Open</option>
                            <option value="In Progress">🟡 In Progress</option>
                            <option value="Resolved">🟢 Resolved</option>
                          </select>
                        )}
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Counter and Filter state summary */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-500 gap-2 select-none border-t border-gray-100 pt-3">
          <p>
            Showing <strong>{sortedDefects.length}</strong> of {defects.length} cataloged defects.
          </p>
          {(statusFilter !== 'All' || filterQuery !== '') && (
            <button
              onClick={() => {
                setStatusFilter('All');
                setFilterQuery('');
              }}
              className="text-[#0F6E56] hover:underline font-semibold cursor-pointer"
            >
              Clear current active filters
            </button>
          )}
        </div>
      </div>
    </div>
  </div>
  );
}
