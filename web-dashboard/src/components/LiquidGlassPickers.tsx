import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, Clock } from 'lucide-react';

const MONTHS_FULL = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function getCurrentMonthIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

interface PopoverStyle {
  top: number;
  left: number;
  width?: number;
}

function usePortalPopover(
  triggerRef: React.RefObject<HTMLButtonElement | null>,
  popoverRef: React.RefObject<HTMLDivElement | null>,
  open: boolean,
  onClose: () => void,
  width: number,
  estimatedHeight: number,
  align: 'left' | 'right',
  matchTriggerWidth = false,
): PopoverStyle {
  const [pos, setPos] = useState<PopoverStyle>({ top: 0, left: 0 });

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 8;
    const margin = 12;
    const effectiveWidth = matchTriggerWidth
      ? Math.max(rect.width, width)
      : width;

    let left = align === 'right' ? rect.right - effectiveWidth : rect.left;
    if (left + effectiveWidth > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - effectiveWidth - margin);
    }
    if (left < margin) left = margin;

    let top = rect.bottom + gap;
    if (top + estimatedHeight > window.innerHeight - margin) {
      const aboveTop = rect.top - estimatedHeight - gap;
      if (aboveTop >= margin) {
        top = aboveTop;
      } else {
        top = Math.max(margin, window.innerHeight - estimatedHeight - margin);
      }
    }

    setPos({
      top,
      left,
      ...(matchTriggerWidth ? { width: Math.min(effectiveWidth, window.innerWidth - margin * 2) } : {}),
    });
  }, [triggerRef, width, estimatedHeight, align, matchTriggerWidth]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handlePointer = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition, triggerRef, popoverRef, onClose]);

  return pos;
}

interface LiquidMonthPickerProps {
  value: string; // YYYY-MM
  onChange: (value: string) => void;
  align?: 'left' | 'right';
  className?: string;
}

export function LiquidMonthPicker({
  value,
  onChange,
  align = 'right',
  className = '',
}: LiquidMonthPickerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const pos = usePortalPopover(triggerRef, popoverRef, open, close, 256, 290, align);

  const [parsedYear, parsedMonth] = useMemo(() => {
    const [y, m] = (value || getCurrentMonthIso()).split('-').map(Number);
    const now = new Date();
    return [
      Number.isFinite(y) ? y : now.getFullYear(),
      Number.isFinite(m) && m >= 1 && m <= 12 ? m - 1 : now.getMonth(),
    ];
  }, [value]);

  const [viewYear, setViewYear] = useState(parsedYear);
  useEffect(() => {
    if (open) setViewYear(parsedYear);
  }, [open, parsedYear]);

  const now = new Date();
  const thisYear = now.getFullYear();
  const thisMonth = now.getMonth();

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full inline-flex items-center justify-between gap-2 rounded-xl liquid-pill px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-white transition"
        aria-expanded={open}
        aria-label="Pilih bulan"
      >
        <span className="inline-flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 opacity-70" />
          <span>
            {MONTHS_FULL[parsedMonth]} {parsedYear}
          </span>
        </span>
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: pos.top, left: pos.left }}
            className="anim-pop fixed z-[9999] w-64 rounded-3xl liquid-popover p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setViewYear((y) => y - 1)}
                className="p-1.5 rounded-xl liquid-pill text-zinc-900 hover:bg-white"
                aria-label="Tahun sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-bold text-zinc-950 tabular-nums">
                {viewYear}
              </span>
              <button
                type="button"
                onClick={() => setViewYear((y) => y + 1)}
                className="p-1.5 rounded-xl liquid-pill text-zinc-900 hover:bg-white"
                aria-label="Tahun berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {MONTHS_SHORT.map((label, idx) => {
                const isSelected = viewYear === parsedYear && idx === parsedMonth;
                const isCurrent = viewYear === thisYear && idx === thisMonth;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      onChange(`${viewYear}-${pad2(idx + 1)}`);
                      setOpen(false);
                    }}
                    className={`py-2 rounded-xl text-xs font-semibold transition ${
                      isSelected
                        ? 'bg-zinc-950 text-white'
                        : isCurrent
                          ? 'bg-black/[0.06] text-zinc-950 ring-1 ring-zinc-500/40 hover:bg-black/10'
                          : 'text-zinc-700 hover:bg-black/[0.06]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-black/10 flex justify-between items-center">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-950"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(getCurrentMonthIso());
                  setOpen(false);
                }}
                className="text-[11px] font-bold text-zinc-950 hover:underline"
              >
                Bulan Ini
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

interface LiquidDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  disabled?: boolean;
  align?: 'left' | 'right';
  className?: string;
}

export function LiquidDatePicker({
  value,
  onChange,
  disabled = false,
  align = 'left',
  className = '',
}: LiquidDatePickerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const pos = usePortalPopover(triggerRef, popoverRef, open, close, 288, 340, align);

  const todayIso = getTodayIso();
  const [parsedYear, parsedMonth, parsedDay] = useMemo(() => {
    const [y, m, d] = (value || todayIso).split('-').map(Number);
    const now = new Date();
    return [
      Number.isFinite(y) ? y : now.getFullYear(),
      Number.isFinite(m) && m >= 1 && m <= 12 ? m - 1 : now.getMonth(),
      Number.isFinite(d) && d >= 1 && d <= 31 ? d : now.getDate(),
    ];
  }, [value, todayIso]);

  const [viewYear, setViewYear] = useState(parsedYear);
  const [viewMonth, setViewMonth] = useState(parsedMonth);

  useEffect(() => {
    if (open) {
      setViewYear(parsedYear);
      setViewMonth(parsedMonth);
    }
  }, [open, parsedYear, parsedMonth]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="w-full inline-flex items-center justify-between gap-2 rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-50 transition"
        aria-expanded={open}
        aria-label="Pilih tanggal"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <Calendar className="w-3.5 h-3.5 opacity-70 shrink-0" />
          <span className="tabular-nums">
            {parsedDay} {MONTHS_SHORT[parsedMonth]} {parsedYear}
          </span>
        </span>
      </button>

      {open &&
        !disabled &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: pos.top, left: pos.left }}
            className="anim-pop fixed z-[9999] w-72 rounded-3xl liquid-popover p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={prevMonth}
                className="p-1.5 rounded-xl liquid-pill text-zinc-900 hover:bg-white"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-zinc-950">
                {MONTHS_FULL[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1.5 rounded-xl liquid-pill text-zinc-900 hover:bg-white"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="text-[10px] font-semibold text-zinc-500 py-1"
                >
                  {day}
                </div>
              ))}
              {calendarCells.map((day, idx) => {
                if (day === null) return <div key={`empty-${idx}`} />;
                const iso = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
                const isSelected = iso === value;
                const isToday = iso === todayIso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                    className={`h-8 w-8 mx-auto rounded-xl text-xs font-semibold tabular-nums transition ${
                      isSelected
                        ? 'bg-zinc-950 text-white'
                        : isToday
                          ? 'bg-black/[0.06] text-zinc-950 ring-1 ring-zinc-500/40 hover:bg-black/10'
                          : 'text-zinc-700 hover:bg-black/[0.06]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-black/10 flex justify-between items-center">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-950"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(todayIso);
                  setOpen(false);
                }}
                className="text-[11px] font-bold text-zinc-950 hover:underline"
              >
                Hari Ini
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

interface LiquidTimePickerProps {
  value: string; // HH:mm
  onChange: (value: string) => void;
  disabled?: boolean;
  align?: 'left' | 'right';
  className?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => pad2(i));
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];
const PRESET_TIMES = ['08:00', '15:00', '16:00', '23:00'];

export function LiquidTimePicker({
  value,
  onChange,
  disabled = false,
  align = 'left',
  className = '',
}: LiquidTimePickerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const pos = usePortalPopover(triggerRef, popoverRef, open, close, 224, 270, align);

  const [hh, mm] = useMemo(() => {
    const parts = (value || '08:00').split(':');
    return [pad2(Number(parts[0]) || 0), pad2(Number(parts[1]) || 0)];
  }, [value]);

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="w-full inline-flex items-center justify-between gap-2 rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-50 transition"
        aria-expanded={open}
        aria-label="Pilih waktu"
      >
        <span className="inline-flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 opacity-70 shrink-0" />
          <span className="tabular-nums">
            {hh}:{mm}
          </span>
        </span>
      </button>

      {open &&
        !disabled &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: pos.top, left: pos.left }}
            className="anim-pop fixed z-[9999] w-56 rounded-3xl liquid-popover p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap gap-1">
              {PRESET_TIMES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    onChange(preset);
                    setOpen(false);
                  }}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold tabular-nums transition ${
                    value === preset
                      ? 'bg-zinc-950 text-white'
                      : 'bg-black/[0.05] text-zinc-700 hover:bg-black/10'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-black/10">
              <div>
                <p className="text-[10px] font-semibold text-zinc-500 uppercase text-center mb-1">
                  Jam
                </p>
                <div className="h-40 overflow-y-auto space-y-1 pr-0.5">
                  {HOURS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => onChange(`${h}:${mm}`)}
                      className={`w-full py-1.5 rounded-xl text-xs font-semibold tabular-nums transition ${
                        h === hh
                          ? 'bg-zinc-950 text-white'
                          : 'text-zinc-700 hover:bg-black/[0.06]'
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[10px] font-semibold text-zinc-500 uppercase text-center mb-1">
                  Menit
                </p>
                <div className="h-40 overflow-y-auto space-y-1 pr-0.5">
                  {MINUTES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        onChange(`${hh}:${m}`);
                        setOpen(false);
                      }}
                      className={`w-full py-1.5 rounded-xl text-xs font-semibold tabular-nums transition ${
                        m === mm
                          ? 'bg-zinc-950 text-white'
                          : 'text-zinc-700 hover:bg-black/[0.06]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export interface LiquidSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface LiquidSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: LiquidSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  align?: 'left' | 'right';
  variant?: 'default' | 'dark' | 'glass';
  size?: 'xs' | 'sm';
  className?: string;
  ariaLabel?: string;
}

export function LiquidSelect({
  value,
  onChange,
  options,
  placeholder = 'Pilih...',
  disabled = false,
  align = 'left',
  variant = 'default',
  size = 'xs',
  className = '',
  ariaLabel,
}: LiquidSelectProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const estimatedHeight = Math.min(options.length * 36 + 20, 260);
  const pos = usePortalPopover(
    triggerRef,
    popoverRef,
    open,
    close,
    180,
    estimatedHeight,
    align,
    true,
  );

  const selected = options.find((opt) => opt.value === value);

  const triggerVariantClass =
    variant === 'dark'
      ? 'bg-white/10 border border-white/15 text-white hover:bg-white/15 focus:ring-1 focus:ring-white/60'
      : variant === 'glass'
        ? 'liquid-glass text-zinc-950 font-semibold hover:bg-white/85 focus:ring-2 focus:ring-zinc-900'
        : 'bg-white/80 border border-black/10 text-zinc-950 hover:bg-white focus:ring-2 focus:ring-zinc-900';

  const sizeClass =
    size === 'sm' ? 'px-3.5 py-2.5 text-sm' : 'px-3 py-2 text-xs';

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        className={`w-full inline-flex items-center justify-between gap-2 rounded-xl focus:outline-none disabled:opacity-50 transition ${triggerVariantClass} ${sizeClass}`}
      >
        <span className="truncate text-left">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 opacity-70 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open &&
        !disabled &&
        createPortal(
          <div
            ref={popoverRef}
            role="listbox"
            style={{
              top: pos.top,
              left: pos.left,
              width: pos.width,
            }}
            className="anim-pop fixed z-[9999] rounded-2xl liquid-popover p-1.5 max-h-60 overflow-y-auto space-y-0.5"
          >
            {options.length === 0 ? (
              <div className="px-3 py-2 text-xs text-zinc-500 text-center">
                Tidak ada pilihan
              </div>
            ) : (
              options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onClick={() => {
                      if (opt.disabled) return;
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs font-medium transition disabled:opacity-45 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-zinc-950 text-white font-semibold'
                        : 'text-zinc-800 hover:bg-black/[0.06]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}

interface LiquidDateTimePickerProps {
  value: string; // YYYY-MM-DDTHH:mm or ''
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  align?: 'left' | 'right';
  className?: string;
}

export function LiquidDateTimePicker({
  value,
  onChange,
  placeholder = 'Pilih tanggal & waktu',
  disabled = false,
  align = 'left',
  className = '',
}: LiquidDateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const pos = usePortalPopover(triggerRef, popoverRef, open, close, 376, 360, align);

  const todayIso = getTodayIso();
  const [datePart, timePart] = useMemo(() => {
    if (!value || !value.includes('T')) return ['', ''];
    const [d, t] = value.split('T');
    return [d || '', (t || '08:00').slice(0, 5)];
  }, [value]);

  const effectiveDate = datePart || todayIso;
  const effectiveTime = timePart || '08:00';
  const [hh, mm] = effectiveTime.split(':').map((p) => pad2(Number(p) || 0));

  const [parsedYear, parsedMonth, parsedDay] = useMemo(() => {
    const [y, m, d] = effectiveDate.split('-').map(Number);
    const now = new Date();
    return [
      Number.isFinite(y) ? y : now.getFullYear(),
      Number.isFinite(m) && m >= 1 && m <= 12 ? m - 1 : now.getMonth(),
      Number.isFinite(d) && d >= 1 && d <= 31 ? d : now.getDate(),
    ];
  }, [effectiveDate]);

  const [viewYear, setViewYear] = useState(parsedYear);
  const [viewMonth, setViewMonth] = useState(parsedMonth);

  useEffect(() => {
    if (open) {
      setViewYear(parsedYear);
      setViewMonth(parsedMonth);
    }
  }, [open, parsedYear, parsedMonth]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const displayLabel = datePart
    ? `${parsedDay} ${MONTHS_SHORT[parsedMonth]} ${parsedYear} · ${hh}:${mm}`
    : placeholder;

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="w-full inline-flex items-center justify-between gap-2 rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-50 transition"
        aria-expanded={open}
        aria-label="Pilih tanggal dan waktu"
      >
        <span
          className={`inline-flex items-center gap-2 truncate tabular-nums ${
            datePart ? '' : 'text-zinc-500 font-medium'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 opacity-70 shrink-0" />
          <span className="truncate">{displayLabel}</span>
        </span>
      </button>

      {open &&
        !disabled &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: pos.top, left: pos.left }}
            className="anim-pop fixed z-[9999] w-[min(94vw,376px)] rounded-3xl liquid-popover p-4 space-y-3"
          >
            <div className="grid grid-cols-[1fr_108px] gap-3">
              {/* Calendar column */}
              <div className="space-y-2.5 min-w-0">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={prevMonth}
                    className="p-1.5 rounded-xl liquid-pill text-zinc-900 hover:bg-white"
                    aria-label="Bulan sebelumnya"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-bold text-zinc-950">
                    {MONTHS_SHORT[viewMonth]} {viewYear}
                  </span>
                  <button
                    type="button"
                    onClick={nextMonth}
                    className="p-1.5 rounded-xl liquid-pill text-zinc-900 hover:bg-white"
                    aria-label="Bulan berikutnya"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-0.5 text-center">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="text-[10px] font-semibold text-zinc-500 py-0.5"
                    >
                      {day}
                    </div>
                  ))}
                  {calendarCells.map((day, idx) => {
                    if (day === null) return <div key={`empty-${idx}`} />;
                    const iso = `${viewYear}-${pad2(viewMonth + 1)}-${pad2(day)}`;
                    const isSelected = iso === datePart;
                    const isToday = iso === todayIso;
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => onChange(`${iso}T${hh}:${mm}`)}
                        className={`h-7 w-7 mx-auto rounded-lg text-[11px] font-semibold tabular-nums transition ${
                          isSelected
                            ? 'bg-zinc-950 text-white'
                            : isToday
                              ? 'bg-black/[0.06] text-zinc-950 ring-1 ring-zinc-500/40 hover:bg-black/10'
                              : 'text-zinc-700 hover:bg-black/[0.06]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Time columns */}
              <div className="border-l border-black/10 pl-2.5 grid grid-cols-2 gap-1.5">
                <div>
                  <p className="text-[9px] font-semibold text-zinc-500 uppercase text-center mb-1">
                    Jam
                  </p>
                  <div className="h-[208px] overflow-y-auto space-y-0.5 pr-0.5">
                    {HOURS.map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => onChange(`${effectiveDate}T${h}:${mm}`)}
                        className={`w-full py-1 rounded-lg text-[11px] font-semibold tabular-nums transition ${
                          h === hh
                            ? 'bg-zinc-950 text-white'
                            : 'text-zinc-700 hover:bg-black/[0.06]'
                        }`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[9px] font-semibold text-zinc-500 uppercase text-center mb-1">
                    Mnt
                  </p>
                  <div className="h-[208px] overflow-y-auto space-y-0.5 pr-0.5">
                    {MINUTES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onChange(`${effectiveDate}T${hh}:${m}`)}
                        className={`w-full py-1 rounded-lg text-[11px] font-semibold tabular-nums transition ${
                          m === mm
                            ? 'bg-zinc-950 text-white'
                            : 'text-zinc-700 hover:bg-black/[0.06]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-black/10 flex justify-between items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-950"
              >
                Hapus
              </button>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    const roundedMin = Math.floor(now.getMinutes() / 5) * 5;
                    onChange(
                      `${getTodayIso()}T${pad2(now.getHours())}:${pad2(roundedMin)}`,
                    );
                  }}
                  className="text-[11px] font-semibold text-zinc-600 hover:text-zinc-950"
                >
                  Sekarang
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-3 py-1 rounded-lg bg-zinc-950 text-white text-[11px] font-bold"
                >
                  Selesai
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
