import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock } from 'lucide-react';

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

function usePopoverClose(
  ref: React.RefObject<HTMLDivElement | null>,
  open: boolean,
  onClose: () => void,
) {
  useEffect(() => {
    if (!open) return;
    const handlePointer = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [ref, open, onClose]);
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
  const containerRef = useRef<HTMLDivElement>(null);
  usePopoverClose(containerRef, open, () => setOpen(false));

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
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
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

      {open && (
        <div
          className={`anim-pop absolute top-full mt-2 z-50 w-64 rounded-3xl liquid-popover p-4 space-y-3 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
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
        </div>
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
  const containerRef = useRef<HTMLDivElement>(null);
  usePopoverClose(containerRef, open, () => setOpen(false));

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
    <div ref={containerRef} className={`relative ${className}`}>
      <button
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

      {open && !disabled && (
        <div
          className={`anim-pop absolute top-full mt-2 z-50 w-72 rounded-3xl liquid-popover p-4 space-y-3 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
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
        </div>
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
  const containerRef = useRef<HTMLDivElement>(null);
  usePopoverClose(containerRef, open, () => setOpen(false));

  const [hh, mm] = useMemo(() => {
    const parts = (value || '08:00').split(':');
    return [pad2(Number(parts[0]) || 0), pad2(Number(parts[1]) || 0)];
  }, [value]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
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

      {open && !disabled && (
        <div
          className={`anim-pop absolute top-full mt-2 z-50 w-56 rounded-3xl liquid-popover p-3.5 space-y-2.5 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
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
        </div>
      )}
    </div>
  );
}
