import React, { useState, useMemo } from 'react';
import {
  Tag,
  Printer,
  Plus,
  Trash2,
  Sparkles,
  Sliders,
  RotateCcw,
  CheckCircle,
  AlertCircle,
  FileText,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { calculatePricing } from '../lib/calculations';
import { formatTagPrice, formatMoney } from '../lib/formatters';

interface BatchRow {
  id: number;
  code: string;
  price: string;
}

export const PriceTag: React.FC = () => {
  const { products, sellingRecords, masterDefaults } = useData();
  const { success, error } = useToast();

  // Multi-saree batch list
  const [batchRows, setBatchRows] = useState<BatchRow[]>([
    { id: 1, code: 'TRIS48', price: '1599' },
  ]);
  const [nextId, setNextId] = useState(2);

  // Calibration state with user's exact tested baseline coordinates
  // codeTop: 73.6%, priceTop: 80.7%, leftOffset: 23.3%, width: 54%
  const [showCalibration, setShowCalibration] = useState(false);
  const [codeTop, setCodeTop] = useState<number>(() => {
    return parseFloat(localStorage.getItem('trivena_tag_code_top') || '73.6');
  });
  const [priceTop, setPriceTop] = useState<number>(() => {
    return parseFloat(localStorage.getItem('trivena_tag_price_top') || '80.7');
  });
  const [leftOffset, setLeftOffset] = useState<number>(() => {
    return parseFloat(localStorage.getItem('trivena_tag_left') || '23.3');
  });
  const [textWidth, setTextWidth] = useState<number>(() => {
    return parseFloat(localStorage.getItem('trivena_tag_width') || '54.0');
  });
  const [fontSize, setFontSize] = useState<number>(() => {
    return parseFloat(localStorage.getItem('trivena_tag_font_size') || '15');
  });

  // Find product by code
  const findProduct = (code: string) => {
    const c = String(code || '').trim().toUpperCase();
    if (!c) return null;
    return products.find((p) => p.code.trim().toUpperCase() === c) || null;
  };

  // Find saved or suggested tag price for product
  const getSavedTagPrice = (code: string) => {
    const c = String(code || '').trim().toUpperCase();
    if (!c) return null;

    // Check selling records first
    const sale = sellingRecords.find((s) => s.code.trim().toUpperCase() === c);
    if (sale && Number(sale.tag_price) > 0) {
      return Number(sale.tag_price);
    }

    // Check inventory product calculated price
    const prod = products.find((p) => p.code.trim().toUpperCase() === c);
    if (prod) {
      const calc = calculatePricing(
        {
          purchase_price: prod.purchase_price,
          expense_snapshot: prod.expense_snapshot,
          margin_percent: masterDefaults.defaultMargin || 95,
          extra_expenses: 160,
        },
        masterDefaults.defaultMargin || 95,
        masterDefaults.defaultExpenses || 30
      );
      return calc.calculated_price;
    }

    return null;
  };

  // Duplicate code detection inside batch
  const isDuplicateCode = (row: BatchRow) => {
    const c = row.code.trim().toUpperCase();
    if (!c) return false;
    return batchRows.filter((r) => r.code.trim().toUpperCase() === c).length > 1;
  };

  // Add new saree row to batch
  const handleAddRow = () => {
    // Find next available product not yet in batch
    const existingCodes = new Set(batchRows.map((r) => r.code.trim().toUpperCase()));
    const nextProd = products.find((p) => !existingCodes.has(p.code.trim().toUpperCase()));

    const newCode = nextProd ? nextProd.code : '';
    let newPrice = '';
    if (newCode) {
      const saved = getSavedTagPrice(newCode);
      if (saved) newPrice = String(saved);
    }

    setBatchRows([...batchRows, { id: nextId, code: newCode, price: newPrice }]);
    setNextId(nextId + 1);
  };

  // Remove row
  const handleRemoveRow = (id: number) => {
    if (batchRows.length <= 1) {
      error('Keep at least one saree in the tag batch.');
      return;
    }
    setBatchRows(batchRows.filter((r) => r.id !== id));
  };

  // Change code in row
  const handleCodeChange = (id: number, val: string) => {
    const upper = val.trim().toUpperCase();
    setBatchRows(
      batchRows.map((r) => {
        if (r.id !== id) return r;
        const updated = { ...r, code: upper };
        const saved = getSavedTagPrice(upper);
        if (saved && !r.price) {
          updated.price = String(saved);
        }
        return updated;
      })
    );
  };

  // Change price in row
  const handlePriceChange = (id: number, val: string) => {
    setBatchRows(
      batchRows.map((r) => (r.id === id ? { ...r, price: val } : r))
    );
  };

  // Clear batch
  const handleClearBatch = () => {
    setBatchRows([{ id: nextId, code: '', price: '' }]);
    setNextId(nextId + 1);
  };

  // Calculate valid count
  const validBatchItems = useMemo(() => {
    return batchRows.filter((r) => {
      const code = r.code.trim().toUpperCase();
      const priceNum = parseFloat(r.price);
      const isDup = batchRows.filter((x) => x.code.trim().toUpperCase() === code).length > 1;
      return code.length > 0 && !isNaN(priceNum) && priceNum > 0 && !isDup;
    });
  }, [batchRows]);

  // Handle Print
  const handlePrint = () => {
    if (validBatchItems.length === 0) {
      error('Add at least one valid, unique product Code and Tag Price. Each saree Code can be printed only once.');
      return;
    }
    window.print();
  };

  // Calibration reset and save
  const resetCalibration = () => {
    setCodeTop(73.6);
    setPriceTop(80.7);
    setLeftOffset(23.3);
    setTextWidth(54.0);
    setFontSize(15);
    localStorage.removeItem('trivena_tag_code_top');
    localStorage.removeItem('trivena_tag_price_top');
    localStorage.removeItem('trivena_tag_left');
    localStorage.removeItem('trivena_tag_width');
    localStorage.removeItem('trivena_tag_font_size');
    success('Reset tag calibration to official V10 coordinates (73.6% / 80.7%).');
  };

  const saveCalibration = () => {
    localStorage.setItem('trivena_tag_code_top', String(codeTop));
    localStorage.setItem('trivena_tag_price_top', String(priceTop));
    localStorage.setItem('trivena_tag_left', String(leftOffset));
    localStorage.setItem('trivena_tag_width', String(textWidth));
    localStorage.setItem('trivena_tag_font_size', String(fontSize));
    success('Tag position calibration saved permanently.');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        eyebrow="Sales and finance"
        title="Price tag"
        description="Design and batch print standardized 60 × 90 mm Trivena barcode tags with authentic brand artwork and live layout rendering."
        actions={
          <button
            type="button"
            onClick={() => setShowCalibration(!showCalibration)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 bg-white text-[var(--trivena-text-primary)] border border-[var(--trivena-border)] hover:border-[var(--trivena-gold)] rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer"
          >
            <Sliders className="w-4 h-4 text-[var(--trivena-maroon)]" />
            <span>{showCalibration ? 'Hide calibration' : 'Fine-tune alignment'}</span>
          </button>
        }
      />

      {/* Datalist for autocomplete */}
      <datalist id="tagCodeOptions">
        {products.map((p) => (
          <option key={p.id} value={p.code}>
            {p.product_type} · {p.color} · {p.vendor}
          </option>
        ))}
      </datalist>

      {/* Calibration Drawer (Optional for fine-tuning) */}
      {showCalibration && (
        <div className="bg-[#fffdf9] border border-[#e5ddd1] rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#f0ebe3] pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[var(--trivena-gold)]" />
              <h4 className="text-sm font-bold text-[var(--trivena-burgundy)]">
                Live Baseline Alignment Calibration
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={resetCalibration}
                className="flex items-center gap-1 text-xs text-[#8b8176] hover:text-[var(--trivena-burgundy)] px-2 py-1 rounded-md border border-[#e5ddd1] transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset to Baseline</span>
              </button>
              <button
                onClick={saveCalibration}
                className="text-xs bg-[var(--trivena-burgundy)] text-white px-3 py-1 rounded-md font-semibold hover:bg-[var(--trivena-burgundy-dark)] transition cursor-pointer"
              >
                Save Calibration
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-xs">
            <div>
              <label className="font-bold text-[#8b8176] block mb-1">
                Code Top ({codeTop.toFixed(1)}%)
              </label>
              <input
                type="range"
                min="65"
                max="85"
                step="0.1"
                value={codeTop}
                onChange={(e) => setCodeTop(parseFloat(e.target.value))}
                className="w-full accent-[var(--trivena-burgundy)]"
              />
            </div>
            <div>
              <label className="font-bold text-[#8b8176] block mb-1">
                Price Top ({priceTop.toFixed(1)}%)
              </label>
              <input
                type="range"
                min="70"
                max="90"
                step="0.1"
                value={priceTop}
                onChange={(e) => setPriceTop(parseFloat(e.target.value))}
                className="w-full accent-[var(--trivena-burgundy)]"
              />
            </div>
            <div>
              <label className="font-bold text-[#8b8176] block mb-1">
                Left Margin ({leftOffset.toFixed(1)}%)
              </label>
              <input
                type="range"
                min="15"
                max="35"
                step="0.1"
                value={leftOffset}
                onChange={(e) => setLeftOffset(parseFloat(e.target.value))}
                className="w-full accent-[var(--trivena-burgundy)]"
              />
            </div>
            <div>
              <label className="font-bold text-[#8b8176] block mb-1">
                Text Width ({textWidth.toFixed(1)}%)
              </label>
              <input
                type="range"
                min="30"
                max="70"
                step="0.5"
                value={textWidth}
                onChange={(e) => setTextWidth(parseFloat(e.target.value))}
                className="w-full accent-[var(--trivena-burgundy)]"
              />
            </div>
            <div>
              <label className="font-bold text-[#8b8176] block mb-1">
                Font Size ({fontSize}px)
              </label>
              <input
                type="range"
                min="11"
                max="24"
                step="1"
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value))}
                className="w-full accent-[var(--trivena-burgundy)]"
              />
            </div>
          </div>
          <p className="text-[11px] text-[#8b8176] italic">
            Calibrated values align exactly with the pre-printed baseline lines on the 60 × 90 mm Trivena tag artwork (Code: 73.6%, Price: 80.7%, Left: 23.3%).
          </p>
        </div>
      )}

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: STEP 1 - Batch Editor */}
        <div className="lg:col-span-6 bg-white border border-[#e9e1d5] rounded-xl p-5 shadow-xs space-y-5">
          {/* Section Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#f0ebe3] pb-4">
            <div>
              <span className="text-[10px] font-black tracking-widest text-[#a47b3b] uppercase block">
                STEP 1
              </span>
              <h3 className="font-serif text-xl font-bold text-[var(--trivena-burgundy)]">
                Enter tag details
              </h3>
              <p className="text-xs text-[#8b8176]">
                Choose a saree Code and enter the price to print.
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 bg-[#e8f4ed] text-[#28734d] rounded-full">
              Tag Design V1.0
            </span>
          </div>

          {/* Saree Tag Rows */}
          <div className="space-y-3.5">
            {batchRows.map((row, index) => {
              const product = findProduct(row.code);
              const isDup = isDuplicateCode(row);
              const priceNum = parseFloat(row.price);
              const isValid = product && !isNaN(priceNum) && priceNum > 0 && !isDup;

              return (
                <div
                  key={row.id}
                  className="bg-[#fffdf9] border border-[#eadfce] rounded-xl p-3.5 space-y-3 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--trivena-burgundy)]">
                      Saree #{index + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          isDup
                            ? 'bg-[#fdeeed] text-[#c44e42]'
                            : product
                            ? 'bg-[#e8f4ed] text-[#28734d]'
                            : 'bg-[#f4eee2] text-[#8b765b]'
                        }`}
                      >
                        {isDup
                          ? 'Duplicate Code — use each Code once'
                          : product
                          ? 'Product found · verified'
                          : 'Enter product code'}
                      </span>
                      {batchRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.id)}
                          className="text-[#b3a89b] hover:text-[#c44e42] p-1 transition cursor-pointer"
                          title="Remove Saree"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-[#786447] block mb-1">
                        Saree Code *
                      </label>
                      <input
                        type="text"
                        list="tagCodeOptions"
                        value={row.code}
                        onChange={(e) => handleCodeChange(row.id, e.target.value)}
                        placeholder="e.g. TRIS48"
                        className="w-full bg-[#fdfbf7] border border-[#d9ccb8] focus:border-[var(--trivena-gold)] focus:outline-hidden rounded-lg px-3 py-2 text-xs font-bold text-[#30271f] uppercase"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[#786447] block mb-1">
                        Tag Price (₹) *
                      </label>
                      <input
                        type="number"
                        value={row.price}
                        onChange={(e) => handlePriceChange(row.id, e.target.value)}
                        placeholder="e.g. 1599"
                        className="w-full bg-[#fdfbf7] border border-[#d9ccb8] focus:border-[var(--trivena-gold)] focus:outline-hidden rounded-lg px-3 py-2 text-xs font-bold text-[#30271f]"
                      />
                    </div>
                  </div>

                  {product && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8b8176] pt-1 border-t border-[#f2ede6]">
                      <span>
                        <strong className="text-[#30271f]">{product.product_type}</strong>
                      </span>
                      <span>·</span>
                      <span>Pattern: {product.pattern || 'Standard'}</span>
                      <span>·</span>
                      <span>Color: {product.color || 'Standard'}</span>
                      <span>·</span>
                      <span>Vendor: {product.vendor}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add Another Saree Button */}
          <button
            type="button"
            onClick={handleAddRow}
            className="w-full py-2.5 bg-[#fbf8f2] hover:bg-[#f3ece0] text-[#67461e] border border-dashed border-[#d9ccb8] rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>＋ Add another saree</span>
          </button>

          {/* Summary Strip */}
          <div className="grid grid-cols-3 gap-2 bg-[#faf6ee] border border-[#efe4d2] rounded-xl p-3 text-center">
            <div>
              <span className="text-[10px] text-[#8b8176] block">Valid products</span>
              <strong className="text-base font-bold text-[var(--trivena-burgundy)]">
                {validBatchItems.length}
              </strong>
            </div>
            <div>
              <span className="text-[10px] text-[#8b8176] block">Unique saree tags</span>
              <strong className="text-base font-bold text-[var(--trivena-burgundy)]">
                {validBatchItems.length}
              </strong>
            </div>
            <div>
              <span className="text-[10px] text-[#8b8176] block">Tag size</span>
              <strong className="text-sm font-bold text-[var(--trivena-burgundy)]">60 × 90 mm</strong>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClearBatch}
              className="w-full sm:w-auto px-4 py-2 bg-[#f5eee2] text-[#67461e] border border-[#eadcc3] hover:bg-[#eae0d0] rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={validBatchItems.length === 0}
              className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-[#d4af37] via-[var(--trivena-gold)] to-[#a87c2b] text-white rounded-xl text-xs font-bold shadow-md hover:opacity-95 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>
                ⎙ Print {validBatchItems.length > 0 ? `${validBatchItems.length} unique tag(s)` : 'Tags'}
              </span>
            </button>
          </div>

          <p className="text-[11px] text-[#8b8176] leading-relaxed pt-2 border-t border-[#f0ebe3]">
            Live preview is already shown on the right and updates automatically. Check the tag, then print when ready.
          </p>
        </div>

        {/* RIGHT COLUMN: STEP 2 - Live Tag Preview (Sticky) */}
        <div className="lg:col-span-6 bg-white border border-[#e9e1d5] rounded-xl p-5 shadow-xs space-y-4 lg:sticky lg:top-24">
          <div className="flex items-start justify-between gap-3 border-b border-[#f0ebe3] pb-4">
            <div>
              <span className="text-[10px] font-black tracking-widest text-[#a47b3b] uppercase block">
                STEP 2
              </span>
              <h3 className="font-serif text-xl font-bold text-[var(--trivena-burgundy)]">
                Live tag preview
              </h3>
              <p className="text-xs text-[#8b8176]">
                Your entered Code and Price appear on the original Trivena artwork.
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 bg-[#f5eee2] text-[#8b765b] rounded-full">
              {validBatchItems.length} ready
            </span>
          </div>

          {/* Stage Area */}
          <div className="min-h-[520px] p-5 flex justify-center items-start bg-gradient-to-br from-[#faf7f0] to-[#f2eadb] border border-[#eee2cf] rounded-xl overflow-y-auto max-h-[680px]">
            {batchRows.length === 0 || !batchRows.some((r) => r.code.trim()) ? (
              <div className="flex flex-col items-center justify-center gap-3 my-auto text-center text-[#8b8176] py-16">
                <div className="w-14 h-14 rounded-2xl bg-white border border-[#eadcc3] flex items-center justify-center text-[#b98b43]">
                  <Tag className="w-7 h-7" />
                </div>
                <strong className="font-serif text-lg text-[var(--trivena-burgundy)]">
                  Your tag preview will appear here
                </strong>
                <span className="text-xs max-w-xs leading-relaxed">
                  Enter a valid product Code and Tag Price on the left to see the finished design.
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                {batchRows.map((row, index) => {
                  const product = findProduct(row.code);
                  const isDup = isDuplicateCode(row);
                  const priceNum = parseFloat(row.price);
                  const isValid = product && !isNaN(priceNum) && priceNum > 0 && !isDup;

                  return (
                    <div
                      key={row.id}
                      className="bg-white border border-[#e7dccb] rounded-xl p-2.5 shadow-md flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-[var(--trivena-burgundy)] mb-2 px-1">
                        <span>{row.code ? row.code : `Saree ${index + 1}`}</span>
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded-full ${
                            isValid
                              ? 'bg-[#e8f4ed] text-[#28734d]'
                              : 'bg-[#f4eee2] text-[#8b765b]'
                          }`}
                        >
                          {isValid ? '1 tag' : isDup ? 'Duplicate' : 'Incomplete'}
                        </span>
                      </div>

                      {/* Tag Card with Artwork and Calibrated Positioning */}
                      <div
                        className="relative w-full aspect-[2/3] overflow-hidden bg-white shadow-xs rounded-sm select-none"
                        style={{
                          backgroundImage: `url('/trivena-tag-artwork.jpg')`,
                          backgroundSize: '100% 100%',
                          backgroundRepeat: 'no-repeat',
                          backgroundPosition: 'center',
                        }}
                      >
                        {/* Saree Code text at exact baseline */}
                        <div
                          style={{
                            position: 'absolute',
                            left: `${leftOffset}%`,
                            top: `${codeTop}%`,
                            width: `${textWidth}%`,
                            textAlign: 'left',
                            color: '#080808',
                            fontFamily: 'Arial, Helvetica, sans-serif',
                            fontWeight: 800,
                            fontSize: `${fontSize}px`,
                            lineHeight: 1.1,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'clip',
                            letterSpacing: '0.01em',
                          }}
                        >
                          {row.code ? row.code : ''}
                        </div>

                        {/* Saree Price text at exact baseline */}
                        <div
                          style={{
                            position: 'absolute',
                            left: `${leftOffset}%`,
                            top: `${priceTop}%`,
                            width: `${textWidth}%`,
                            textAlign: 'left',
                            color: '#080808',
                            fontFamily: 'Arial, Helvetica, sans-serif',
                            fontWeight: 800,
                            fontSize: `${fontSize}px`,
                            lineHeight: 1.1,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'clip',
                          }}
                        >
                          {!isNaN(priceNum) && priceNum > 0
                            ? `₹. ${priceNum.toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}`
                            : ''}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#8b8176] pt-1">
            <span className="w-2 h-2 rounded-full bg-[#198754] animate-pulse"></span>
            <span>Preview updates automatically as you type</span>
          </div>
        </div>
      </div>

      {/* PRINT-ONLY AREA */}
      <div id="priceTagPrintArea" aria-hidden="true" style={{ display: 'none' }}>
        {validBatchItems.map((row) => {
          const priceNum = parseFloat(row.price);
          return (
            <div
              key={row.id}
              className="price-tag-print-item relative"
              style={{
                width: '60mm',
                height: '90mm',
                pageBreakAfter: 'always',
                breakAfter: 'page',
                backgroundImage: `url('/trivena-tag-artwork.jpg')`,
                backgroundSize: '100% 100%',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
                printColorAdjust: 'exact',
                WebkitPrintColorAdjust: 'exact',
              }}
            >
              {/* Code */}
              <div
                style={{
                  position: 'absolute',
                  left: `${leftOffset}%`,
                  top: `${codeTop}%`,
                  width: `${textWidth}%`,
                  textAlign: 'left',
                  color: '#080808',
                  fontFamily: 'Arial, Helvetica, sans-serif',
                  fontWeight: 800,
                  fontSize: `${fontSize + 1}px`,
                  lineHeight: 1.1,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'clip',
                }}
              >
                {row.code}
              </div>

              {/* Price */}
              <div
                style={{
                  position: 'absolute',
                  left: `${leftOffset}%`,
                  top: `${priceTop}%`,
                  width: `${textWidth}%`,
                  textAlign: 'left',
                  color: '#080808',
                  fontFamily: 'Arial, Helvetica, sans-serif',
                  fontWeight: 800,
                  fontSize: `${fontSize + 1}px`,
                  lineHeight: 1.1,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'clip',
                }}
              >
                {`₹. ${priceNum.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
