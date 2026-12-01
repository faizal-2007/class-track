'use client';

import React from 'react';
import { ACADEMIC_YEAR_LEVELS, getSemestersForAcademicYearLevel } from '@/lib/semesterUtils';
import { GraduationCap, Layers, CalendarRange, Users } from 'lucide-react';

interface AcademicYearSemFilterProps {
  selectedYearLevel: 1 | 2 | 3 | 4;
  selectedSemester: number;
  onSelectYearLevel: (yearLevel: 1 | 2 | 3 | 4) => void;
  onSelectSemester: (sem: number) => void;
  selectedBatch: string;
  batchOptions: string[];
  onBatchChange: (batch: string) => void;
  selectedSection?: string;
  sectionOptions?: string[];
  onSectionChange?: (sec: string) => void;
  getYearCount?: (yearLevel: 1 | 2 | 3 | 4) => number;
  getSemCount?: (sem: number) => number;
  extraRightSlot?: React.ReactNode;
}

export default function AcademicYearSemFilter({
  selectedYearLevel,
  selectedSemester,
  onSelectYearLevel,
  onSelectSemester,
  selectedBatch,
  batchOptions,
  onBatchChange,
  selectedSection,
  sectionOptions,
  onSectionChange,
  getYearCount,
  getSemCount,
  extraRightSlot,
}: AcademicYearSemFilterProps) {
  const activePair = getSemestersForAcademicYearLevel(selectedYearLevel);

  return (
    <div className="bg-white p-4 rounded-xl border border-[var(--border-grey)] space-y-3 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* 4 Academic Years (2 Semesters each — never dumping all 8 at once) */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <span className="text-[11px] font-bold text-gray-500 whitespace-nowrap mr-0.5 flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 text-[#1e3a8a]" />
              <span>Year:</span>
            </span>
            {ACADEMIC_YEAR_LEVELS.map((cfg) => {
              const isSelected = selectedYearLevel === cfg.year;
              const yCount = getYearCount ? getYearCount(cfg.year) : undefined;
              return (
                <button
                  key={cfg.year}
                  type="button"
                  onClick={() => {
                    onSelectYearLevel(cfg.year);
                    if (!cfg.semesters.includes(selectedSemester)) {
                      onSelectSemester(cfg.semesters[0]);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#1e3a8a] text-white shadow-xs'
                      : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <span>{cfg.label}</span>
                  {yCount !== undefined && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isSelected ? 'bg-blue-800 text-white' : 'bg-gray-200/70 text-gray-600'
                      }`}
                    >
                      {yCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <span className="hidden sm:inline-block h-5 w-px bg-gray-200 mx-1" />

          {/* Strictly the 2 Semesters of the selected Academic Year */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-gray-500 whitespace-nowrap flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#0d9488]" />
              <span>Semester:</span>
            </span>
            {activePair.map((sem) => {
              const isSelected = selectedSemester === sem;
              const sCount = getSemCount ? getSemCount(sem) : undefined;
              return (
                <button
                  key={sem}
                  type="button"
                  onClick={() => onSelectSemester(sem)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#0d9488] text-white shadow-xs'
                      : 'bg-teal-50/50 text-teal-900 border border-teal-200 hover:bg-teal-100/70'
                  }`}
                >
                  <span>Sem {sem}</span>
                  {sCount !== undefined && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isSelected ? 'bg-teal-900/50 text-white' : 'bg-white text-teal-800'
                      }`}
                    >
                      {sCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Filter Dropdowns: Academic Year (Batch) & Section */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <CalendarRange className="w-3.5 h-3.5 text-[#1e3a8a]" />
            <select
              aria-label="Academic Year Batch"
              value={selectedBatch}
              onChange={(e) => onBatchChange(e.target.value)}
              className="text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-800 focus:outline-hidden focus:border-[#1e3a8a]"
            >
              <option value="all">All Academic Years</option>
              {batchOptions.map((ay) => (
                <option key={ay} value={ay}>
                  AY {ay}
                </option>
              ))}
            </select>
          </div>

          {sectionOptions && onSectionChange && selectedSection !== undefined && (
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#1e3a8a]" />
              <select
                aria-label="Section"
                value={selectedSection}
                onChange={(e) => onSectionChange(e.target.value)}
                className="text-xs font-semibold border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-800 focus:outline-hidden focus:border-[#1e3a8a]"
              >
                <option value="all">All Sections</option>
                {sectionOptions.map((secName) => (
                  <option key={secName} value={secName}>
                    {secName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {extraRightSlot}
        </div>
      </div>
    </div>
  );
}
