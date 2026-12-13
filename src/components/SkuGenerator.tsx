import React, { useRef, useState } from 'react';
import type * as XLSX from 'xlsx';
import {
  Upload,
  FileSpreadsheet,
  Sparkles,
  Download,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  readWorkbookFromFile,
  findDefaultInventorySheet,
  detectColumns,
  extractSelectedSheetRows,
  extractOtherSheetSkuRecords,
  readSkuMasterSheet,
  applyGeneratedSkusToWorkbook,
  exportWorkbook,
} from '../utils/excelSkuWorkbook';
import { processInventorySkus } from '../utils/skuGenerator';
import './SkuGenerator.css';

export const SkuGenerator: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string>('');
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');

  const [isGenerated, setIsGenerated] = useState(false);
  const [generatedCount, setGeneratedCount] = useState<number>(0);
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [warnings, setWarnings] = useState<string[]>([]);

  const resetGenerationState = () => {
    setIsGenerated(false);
    setGeneratedCount(0);
    setSuccessMessage('');
    setErrorMessage('');
    setWarnings([]);
  };

  const handleFileLoad = async (file: File) => {
    resetGenerationState();
    try {
      const wb = await readWorkbookFromFile(file);
      const names = wb.SheetNames;
      const defaultSheet = findDefaultInventorySheet(names);

      setWorkbook(wb);
      setFileName(file.name);
      setSheetNames(names);
      setSelectedSheet(defaultSheet);
    } catch (err) {
      setWorkbook(null);
      setFileName(file.name);
      setSheetNames([]);
      setSelectedSheet('');
      setErrorMessage(err instanceof Error ? err.message : 'Failed to load Excel file.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFileLoad(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileLoad(file);
    }
  };

  const handleSheetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedSheet(e.target.value);
    resetGenerationState();
  };

  const handleGenerateSkus = () => {
    if (!workbook || !selectedSheet) return;
    resetGenerationState();

    try {
      const sheet = workbook.Sheets[selectedSheet];
      if (!sheet) {
        throw new Error(`Worksheet "${selectedSheet}" not found.`);
      }

      const cols = detectColumns(sheet);
      const selectedSheetRows = extractSelectedSheetRows(sheet, cols);
      const otherSheetRecords = extractOtherSheetSkuRecords(workbook, selectedSheet);
      const { hasSkuMasterSheet, entries: existingSkuMaster } = readSkuMasterSheet(workbook);

      const result = processInventorySkus({
        selectedSheetRows,
        otherSheetRecords,
        existingSkuMaster,
        hasSkuMasterSheet,
      });

      applyGeneratedSkusToWorkbook({
        workbook,
        selectedSheetName: selectedSheet,
        skuCol: cols.skuCol,
        updatedRows: result.updatedRows,
        skuMasterEntries: result.skuMasterEntries,
      });

      setIsGenerated(true);
      setGeneratedCount(result.generatedCount);
      setWarnings(result.warnings);
      setSuccessMessage(
        result.generatedCount > 0
          ? `Successfully generated ${result.generatedCount} unique SKU${result.generatedCount === 1 ? '' : 's'} in "${selectedSheet}".`
          : `All inventory rows in "${selectedSheet}" already have valid SKUs. SKU Master has been verified.`
      );
    } catch (err) {
      setIsGenerated(false);
      setErrorMessage(err instanceof Error ? err.message : 'Failed to generate SKUs.');
    }
  };

  const handleExportExcel = () => {
    if (!workbook || !isGenerated || !fileName) return;
    try {
      exportWorkbook(workbook, fileName);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to export Excel workbook.');
    }
  };

  const canGenerate = Boolean(workbook && selectedSheet);
  const canExport = Boolean(workbook && isGenerated);

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="bg-white border border-[#ede4db] rounded-2xl p-5 shadow-xs">
        <h3 className="font-serif font-bold text-lg text-[var(--trivena-burgundy)]">
          SKU Generator
        </h3>
        <p className="text-xs text-[#8a7376] mt-0.5">
          Upload your inventory, assign unique product codes and export your updated Excel workbook.
        </p>
      </div>

      {/* Two Equal-Width Cards on Desktop, Stacked on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Card 1 — Upload Inventory */}
        <div className="bg-white border border-[#ede4db] rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#faf4f2] border border-[#ede4db] flex items-center justify-center text-[var(--trivena-burgundy)]">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-sm text-[var(--trivena-burgundy)]">
                  Upload Inventory
                </h4>
                <p className="text-[11px] text-[#8a7376]">
                  Select an .xlsx workbook containing your inventory sheet.
                </p>
              </div>
            </div>

            {/* Drag-and-Drop Area */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`sku-dropzone rounded-2xl p-6 text-center cursor-pointer flex flex-col items-center justify-center gap-2.5 ${
                isDragging ? 'sku-dropzone--active' : ''
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Choose Excel file"
              />
              <div className="w-11 h-11 rounded-full bg-[#faf4f2] border border-[var(--trivena-gold)]/40 flex items-center justify-center text-[var(--trivena-burgundy)]">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--trivena-burgundy)]">
                  Choose Excel file
                </p>
                <p className="text-[11px] text-[#8a7376] mt-0.5">
                  Drag and drop your .xlsx file here, or browse from your device
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="mt-1 px-4 py-1.5 rounded-xl bg-[var(--trivena-burgundy)] text-white text-xs font-semibold hover:bg-[var(--trivena-burgundy-dark)] transition cursor-pointer shadow-xs"
              >
                Browse files
              </button>
            </div>

            {/* Selected Filename */}
            {fileName && (
              <div className="flex items-center justify-between gap-2 bg-[#faf4f2] border border-[#ede4db] rounded-xl px-3.5 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <FileSpreadsheet className="w-4 h-4 text-[var(--trivena-gold-dark)] shrink-0" />
                  <span className="text-xs font-semibold text-[var(--trivena-burgundy)] truncate">
                    {fileName}
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#287447] bg-[#eaf4ed] px-2 py-0.5 rounded-full shrink-0">
                  .xlsx
                </span>
              </div>
            )}
          </div>

          {/* Inventory Worksheet Dropdown */}
          <div className="pt-1">
            <label
              htmlFor="sku-worksheet-select"
              className="block text-xs font-bold text-[#8a7376] mb-1.5"
            >
              Inventory Worksheet
            </label>
            <select
              id="sku-worksheet-select"
              value={selectedSheet}
              onChange={handleSheetChange}
              disabled={sheetNames.length === 0}
              className="w-full bg-[#fcfbf9] border border-[#ede4db] rounded-xl px-3 py-2 text-xs font-semibold text-[var(--trivena-burgundy)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sheetNames.length === 0 ? (
                <option value="">Upload a workbook to select a worksheet</option>
              ) : (
                sheetNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Card 2 — Generate SKUs */}
        <div className="bg-white border border-[#ede4db] rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#faf4f2] border border-[#ede4db] flex items-center justify-center text-[var(--trivena-burgundy)]">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-sm text-[var(--trivena-burgundy)]">
                  Generate SKUs
                </h4>
                <p className="text-[11px] text-[#8a7376]">
                  Assigns unique sequential SKUs to blank inventory rows.
                </p>
              </div>
            </div>

            {/* SKU Format Preview & Structure Explanation */}
            <div className="bg-[#faf4f2] border border-[#ede4db] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--trivena-burgundy)]">
                  SKU Format Preview
                </span>
                <span className="font-mono text-sm font-bold text-[var(--trivena-burgundy)] bg-white border border-[var(--trivena-gold)]/60 px-3 py-1 rounded-xl shadow-2xs">
                  TRISML11
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap text-center font-mono text-xs">
                <div className="rounded-xl border border-[var(--trivena-gold)]/60 bg-white px-2.5 py-1 shadow-2xs">
                  <b className="block text-xs text-[var(--trivena-burgundy)]">TRI</b>
                  <small className="text-[9px] text-[#8a7376] uppercase">Brand</small>
                </div>
                <span className="text-[var(--trivena-gold)] font-bold">+</span>
                <div className="rounded-xl border border-[var(--trivena-gold)]/60 bg-white px-2.5 py-1 shadow-2xs">
                  <b className="block text-xs text-[var(--trivena-burgundy)]">S</b>
                  <small className="text-[9px] text-[#8a7376] uppercase">Saree</small>
                </div>
                <span className="text-[var(--trivena-gold)] font-bold">+</span>
                <div className="rounded-xl border border-[var(--trivena-gold)]/60 bg-white px-2.5 py-1 shadow-2xs">
                  <b className="block text-xs text-[var(--trivena-burgundy)]">ML</b>
                  <small className="text-[9px] text-[#8a7376] uppercase">Type</small>
                </div>
                <span className="text-[var(--trivena-gold)] font-bold">+</span>
                <div className="rounded-xl border border-[var(--trivena-gold)]/60 bg-white px-2.5 py-1 shadow-2xs">
                  <b className="block text-xs text-[var(--trivena-burgundy)]">11</b>
                  <small className="text-[9px] text-[#8a7376] uppercase">Serial</small>
                </div>
              </div>

              <p className="text-[11px] text-[#8a7376] leading-relaxed">
                Format: <strong className="text-[var(--trivena-burgundy)]">Brand (TRI)</strong> +{' '}
                <strong className="text-[var(--trivena-burgundy)]">Product (S)</strong> +{' '}
                <strong className="text-[var(--trivena-burgundy)]">2-Letter Type Code</strong> +{' '}
                <strong className="text-[var(--trivena-burgundy)]">Sequential Serial</strong>.
              </p>
            </div>

            {/* Status Messages */}
            {errorMessage && (
              <div className="flex items-start gap-2 bg-[#fdf2f2] border border-[#f5c2c7] text-[#842029] rounded-xl p-3 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="flex items-start justify-between gap-2 bg-[#eaf4ed] border border-[#badbcc] text-[#287447] rounded-xl p-3 text-xs">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </div>
                <span className="font-bold bg-white/80 px-2 py-0.5 rounded-full shrink-0">
                  {generatedCount} generated
                </span>
              </div>
            )}

            {warnings.map((warn, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 bg-[#fff8e6] border border-[#f5dfa6] text-[#7a5a00] rounded-xl p-3 text-xs"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{warn}</span>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleGenerateSkus}
              disabled={!canGenerate}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--trivena-burgundy)] text-white text-xs font-semibold hover:bg-[var(--trivena-burgundy-dark)] transition cursor-pointer shadow-xs disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate SKU codes</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={!canExport}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--trivena-gold)] bg-[#faf4f2] text-[var(--trivena-burgundy)] text-xs font-semibold hover:bg-[#f3e7e2] transition cursor-pointer shadow-2xs disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              <span>Export Excel</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
