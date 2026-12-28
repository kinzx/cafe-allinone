import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CalendarCheck2,
  Clock,
  Loader2,
  Lock,
  LockOpen,
  Plus,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatTime } from '../lib/format';
import {
  AttendanceRecord,
  MonthlyShiftSummary,
  Shift,
  User,
  UserRole,
} from '../lib/types';
import {
  LiquidDatePicker,
  LiquidMonthPicker,
  LiquidSelect,
  LiquidTimePicker,
} from './LiquidGlassPickers';

interface ShiftsAttendanceViewProps {
  role: UserRole;
  currentUserId?: string;
}

function getNextMonthIso(): string {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getDefaultDateForMonth(monthIso: string): string {
  const today = getTodayIso();
  if (monthIso === today.slice(0, 7)) return today;
  return `${monthIso}-01`;
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ShiftsAttendanceView({
  role,
  currentUserId,
}: ShiftsAttendanceViewProps) {
  const canManage = role === 'owner' || role === 'manager';

  const [month, setMonth] = useState(() => getNextMonthIso());
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [summary, setSummary] = useState<MonthlyShiftSummary | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Schedule window control state (Owner/Manager)
  const [autoOpenAt, setAutoOpenAt] = useState('');
  const [autoCloseAt, setAutoCloseAt] = useState('');

  // Self-fill shift request state (Barista / Staff)
  const [reqDate, setReqDate] = useState(() =>
    getDefaultDateForMonth(getNextMonthIso()),
  );
  const [reqType, setReqType] = useState<'pagi' | 'malam' | 'libur'>('pagi');
  const [reqNote, setReqNote] = useState('');

  // Manual create shift state (Owner/Manager)
  const [date, setDate] = useState(() =>
    getDefaultDateForMonth(getNextMonthIso()),
  );
  const [type, setType] = useState<'pagi' | 'malam'>('pagi');
  const [slotCount, setSlotCount] = useState('1');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('16:00');
  const [assignUserMap, setAssignUserMap] = useState<Record<string, string>>(
    {},
  );
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [shiftList, summaryData, attendanceList, userList] =
        await Promise.all([
          api.getShifts(month),
          api.getMonthlyShiftSummary(month),
          api.getAttendance(month),
          canManage ? api.getUsers() : Promise.resolve([]),
        ]);
      setShifts(shiftList);
      setSummary(summaryData);
      setAttendance(attendanceList);
      setUsers(userList.filter((u) => u.active));
      setAutoOpenAt(toDatetimeLocalValue(summaryData.window.openAt));
      setAutoCloseAt(toDatetimeLocalValue(summaryData.window.closeAt));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat jadwal shift');
    } finally {
      setLoading(false);
    }
  }, [month, canManage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Keep form dates inside the currently selected month
  useEffect(() => {
    if (!reqDate.startsWith(month)) {
      setReqDate(getDefaultDateForMonth(month));
    }
    if (!date.startsWith(month)) {
      setDate(getDefaultDateForMonth(month));
    }
  }, [month, reqDate, date]);

  const handleWindowMode = async (mode: 'open' | 'closed' | 'auto') => {
    if (mode === 'auto' && !autoOpenAt) {
      setError('Isi waktu buka otomatis terlebih dahulu');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await api.updateShiftWindow({
        month,
        mode,
        openAt: autoOpenAt ? new Date(autoOpenAt).toISOString() : null,
        closeAt: autoCloseAt ? new Date(autoCloseAt).toISOString() : null,
      });
      setMessage(updated.reason);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memperbarui status buka',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitSelfSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.createShiftRequest({
        date: reqDate,
        shiftType: reqType,
        note: reqNote.trim() || undefined,
      });
      setReqNote('');
      setMessage(
        `Jadwal ${reqType.toUpperCase()} tanggal ${reqDate} berhasil disimpan & langsung masuk ke Shift.`,
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengisi jadwal');
    } finally {
      setBusy(false);
    }
  };

  const handleClockIn = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.clockIn();
      setMessage(`Clock-in berhasil pada ${formatTime(res.clockIn)}`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal clock-in');
    } finally {
      setBusy(false);
    }
  };

  const handleClockOut = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.clockOut();
      setMessage(`Clock-out berhasil pada ${formatTime(res.clockOut)}`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal clock-out');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.createShift({
        date,
        type,
        slotCount: Number(slotCount) || 2,
        startTime,
        endTime,
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat shift');
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async (shiftId: string) => {
    const userId = assignUserMap[shiftId] || users[0]?.id;
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      await api.assignShiftUser(shiftId, userId);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal assign karyawan');
    } finally {
      setBusy(false);
    }
  };

  const windowInfo = summary?.window;
  const participants = summary?.participants ?? [];
  const todayIso = getTodayIso();
  const currentMonthIso = todayIso.slice(0, 7);
  const isPastMonth = month < currentMonthIso;
  const isPastReqDate = reqDate < todayIso;
  const isReqDateOutsideMonth = !reqDate.startsWith(month);
  const canFillNow =
    !isPastMonth && (canManage || Boolean(windowInfo?.isOpen));

  // Slot occupancy for the selected reqDate (pagi = max 1, malam = max 2)
  const pagiShiftForReq = shifts.find(
    (s) => s.date === reqDate && s.type === 'pagi',
  );
  const malamShiftForReq = shifts.find(
    (s) => s.date === reqDate && s.type === 'malam',
  );
  const pagiOthers = (pagiShiftForReq?.assignments ?? []).filter(
    (a) => a.userId !== currentUserId,
  );
  const malamOthers = (malamShiftForReq?.assignments ?? []).filter(
    (a) => a.userId !== currentUserId,
  );
  const isPagiFull = pagiOthers.length >= 1;
  const isMalamFull = malamOthers.length >= 2;
  const isSelectedSlotFull =
    (reqType === 'pagi' && isPagiFull) || (reqType === 'malam' && isMalamFull);
  const disableSelfSubmit =
    !canFillNow ||
    busy ||
    isSelectedSlotFull ||
    (!canManage && (isPastReqDate || isReqDateOutsideMonth));

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat jadwal
        shift...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-950">
            Jadwal Shift &amp; Absensi
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Daftar pengisi jadwal bulan {month}, kontrol buka/tutup otomatis
            oleh owner, dan absensi karyawan.
          </p>
        </div>

        <LiquidMonthPicker value={month} onChange={setMonth} align="right" />
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs animate-fade-in">
          {error}
        </div>
      )}
      {message && (
        <div className="p-3.5 rounded-2xl liquid-glass border border-black/15 text-xs font-semibold text-zinc-950 animate-fade-in">
          {message}
        </div>
      )}

      {/* Window Status & Owner Control */}
      <section className="liquid-glass rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-white ${
                windowInfo?.isOpen ? 'bg-emerald-600' : 'liquid-glass-dark'
              }`}
            >
              {windowInfo?.isOpen ? (
                <LockOpen className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-zinc-950">
                  Status Pengisian Jadwal ({month})
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    windowInfo?.isOpen
                      ? 'bg-emerald-600 text-white'
                      : 'bg-zinc-200 text-zinc-700'
                  }`}
                >
                  {windowInfo?.isOpen ? 'Terbuka' : 'Ditutup'}
                </span>
              </div>
              <p className="text-xs text-zinc-600 mt-0.5">
                {windowInfo?.reason}
              </p>
            </div>
          </div>

          {canManage && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || isPastMonth}
                onClick={() => handleWindowMode('open')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-60"
              >
                Buka Bulan {month}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleWindowMode('closed')}
                className="px-3.5 py-2 rounded-xl liquid-pill text-zinc-900 text-xs font-semibold hover:bg-white disabled:opacity-60"
              >
                Tutup
              </button>
            </div>
          )}
        </div>

        {canManage && (
          <div className="pt-3 border-t border-black/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-zinc-600">
                Buka Otomatis (opsional)
              </span>
              <input
                type="datetime-local"
                value={autoOpenAt}
                onChange={(e) => setAutoOpenAt(e.target.value)}
                className="w-full rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-zinc-600">
                Tutup Otomatis (opsional)
              </span>
              <input
                type="datetime-local"
                value={autoCloseAt}
                onChange={(e) => setAutoCloseAt(e.target.value)}
                className="w-full rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
              />
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleWindowMode('auto')}
              className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60 h-[34px]"
            >
              Aktifkan Jadwal Otomatis
            </button>
          </div>
        )}
      </section>

      {/* Self-Fill Shift Schedule Form (Barista / Mobile) */}
      <form
        onSubmit={handleSubmitSelfSchedule}
        className="liquid-glass rounded-3xl p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm text-zinc-950 flex items-center gap-1.5">
              <CalendarCheck2 className="w-4 h-4" /> Isi Jadwal Saya ({month})
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Batas slot: <strong>Pagi maks 1 orang</strong> ·{' '}
              <strong>Malam maks 2 orang</strong>. Hanya bulan yang dibuka owner
              yang bisa diisi.
            </p>
          </div>
          {!canFillNow && (
            <span className="text-[11px] font-semibold text-zinc-500">
              {isPastMonth
                ? 'Bulan sudah lewat'
                : 'Menunggu owner membuka pengisian jadwal'}
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <LiquidDatePicker
            value={reqDate}
            onChange={setReqDate}
            disabled={!canFillNow || busy}
          />
          <LiquidSelect
            disabled={!canFillNow || busy}
            value={reqType}
            onChange={(val) =>
              setReqType(val as 'pagi' | 'malam' | 'libur')
            }
            options={[
              {
                value: 'pagi',
                disabled: isPagiFull,
                label: isPagiFull
                  ? `Shift Pagi — Penuh (${pagiOthers.map((o) => o.name).join(', ')})`
                  : 'Shift Pagi (08:00 - 16:00) · Maks 1',
              },
              {
                value: 'malam',
                disabled: isMalamFull,
                label: isMalamFull
                  ? `Shift Malam — Penuh (${malamOthers.map((o) => o.name).join(', ')})`
                  : `Shift Malam (15:00 - 23:00) · Sisa ${2 - malamOthers.length}/2`,
              },
              { value: 'libur', label: 'Libur' },
            ]}
            ariaLabel="Pilih shift"
          />
          <input
            type="text"
            disabled={!canFillNow || busy}
            value={reqNote}
            onChange={(e) => setReqNote(e.target.value)}
            placeholder="Catatan (opsional)"
            className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={disableSelfSubmit}
            className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-50"
          >
            {isSelectedSlotFull ? 'Slot Penuh' : 'Simpan Jadwal'}
          </button>
        </div>
        {!canManage && isPastReqDate && (
          <p className="text-[11px] text-zinc-600 font-medium">
            Tanggal {reqDate} sudah lewat — pilih tanggal hari ini atau bulan
            depan yang dibuka owner.
          </p>
        )}
        {!canManage && isReqDateOutsideMonth && (
          <p className="text-[11px] text-zinc-600 font-medium">
            Tanggal harus berada di dalam bulan {month}.
          </p>
        )}
      </form>

      {/* Ringkasan Karyawan yang Sudah Mengisi Bulan Ini */}
      <section className="liquid-glass rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-zinc-950 flex items-center gap-1.5">
            <Users className="w-4 h-4" /> Yang Sudah Mengisi Bulan {month} (
            {participants.length} orang)
          </h3>
        </div>

        {participants.length === 0 ? (
          <p className="text-xs text-zinc-500 py-4 text-center">
            Belum ada karyawan yang mengisi jadwal pada bulan {month}.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {participants.map((p) => (
              <div
                key={p.userId}
                className="rounded-2xl bg-white/75 border border-black/[0.08] p-4 space-y-2.5 transition-all duration-150 hover:shadow-md hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-zinc-950">{p.name}</p>
                    <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                      {p.role}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className="px-2 py-0.5 rounded-full bg-zinc-950 text-white">
                      Pagi {p.pagiCount}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-zinc-700 text-white">
                      Malam {p.malamCount}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-zinc-200 text-zinc-700">
                      Libur {p.liburCount}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600/15 text-emerald-800">
                      Absen {p.attendanceCount}
                    </span>
                  </div>
                </div>
                {p.entries.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {p.entries.map((entry) => (
                      <span
                        key={`${entry.date}-${entry.shiftType}`}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${
                          entry.shiftType === 'libur'
                            ? 'bg-zinc-100 border-zinc-300 text-zinc-600'
                            : 'bg-white border-black/10 text-zinc-900'
                        }`}
                      >
                        {entry.date.slice(8, 10)} · {entry.shiftType}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Attendance Card */}
      <section className="liquid-glass rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl liquid-glass-dark text-white flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-zinc-950">
                Absensi Karyawan Hari Ini
              </h3>
              <p className="text-xs text-zinc-500">
                Otomatis terhubung ke shift Anda hari ini saat Clock-In.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleClockIn}
              className="px-4 py-2.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
            >
              Clock-In Masuk
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleClockOut}
              className="px-4 py-2.5 rounded-xl liquid-pill text-zinc-950 text-xs font-semibold hover:bg-white disabled:opacity-60"
            >
              Clock-Out Pulang
            </button>
          </div>
        </div>

        {attendance.length > 0 && (
          <div className="overflow-x-auto border-t border-black/[0.08] pt-3">
            <table className="w-full text-left text-xs">
              <thead className="text-zinc-500 uppercase text-[10px]">
                <tr>
                  <th className="py-1.5 pr-3">Nama</th>
                  <th className="py-1.5 pr-3">Shift</th>
                  <th className="py-1.5 pr-3">Clock-In</th>
                  <th className="py-1.5">Clock-Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {attendance.map((rec) => (
                  <tr key={rec.id}>
                    <td className="py-2 pr-3 font-semibold text-zinc-950">
                      {rec.userName || '-'}
                    </td>
                    <td className="py-2 pr-3 text-zinc-600">
                      {rec.shiftDate
                        ? `${rec.shiftDate} (${rec.shiftType})`
                        : '-'}
                    </td>
                    <td className="py-2 pr-3 text-zinc-700">
                      {rec.clockIn ? formatTime(rec.clockIn) : '-'}
                    </td>
                    <td className="py-2 text-zinc-700">
                      {rec.clockOut ? formatTime(rec.clockOut) : 'Aktif'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create Shift (Owner/Manager) */}
      {canManage && (
        <form
          onSubmit={handleCreateShift}
          className="liquid-glass rounded-3xl p-5 space-y-3"
        >
          <h3 className="font-bold text-sm text-zinc-950 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Buat Jadwal Shift Manual
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <LiquidDatePicker value={date} onChange={setDate} />
            <LiquidSelect
              value={type}
              onChange={(val) => {
                const nextType = val as 'pagi' | 'malam';
                setType(nextType);
                if (nextType === 'pagi') {
                  setStartTime('08:00');
                  setEndTime('16:00');
                  setSlotCount('1');
                } else {
                  setStartTime('15:00');
                  setEndTime('23:00');
                  setSlotCount('2');
                }
              }}
              options={[
                { value: 'pagi', label: 'Shift Pagi' },
                { value: 'malam', label: 'Shift Malam' },
              ]}
              ariaLabel="Tipe shift"
            />
            <LiquidTimePicker value={startTime} onChange={setStartTime} />
            <LiquidTimePicker value={endTime} onChange={setEndTime} />
            <input
              type="number"
              min={1}
              max={4}
              value={slotCount}
              onChange={(e) => setSlotCount(e.target.value)}
              placeholder="Slot (1-4)"
              className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
          >
            Tambah Shift
          </button>
        </form>
      )}

      {/* Shifts List */}
      <div className="space-y-3">
        {shifts.length === 0 ? (
          <div className="liquid-glass rounded-3xl p-8 text-center text-xs text-zinc-500">
            Belum ada jadwal shift pada bulan {month}.
          </div>
        ) : (
          shifts.map((shift) => (
            <div
              key={shift.id}
              className="liquid-glass rounded-3xl p-4 flex flex-wrap items-center justify-between gap-4 transition-all duration-150 hover:shadow-md"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-zinc-700" />
                  <span className="font-bold text-sm text-zinc-950">
                    {shift.date}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-zinc-950 text-white text-[10px] font-semibold uppercase">
                    {shift.type}
                  </span>
                  <span className="text-xs text-zinc-500">
                    {shift.startTime.slice(0, 5)} – {shift.endTime.slice(0, 5)}
                  </span>
                </div>
                <p className="text-xs text-zinc-600">
                  Karyawan ({shift.assignments.length}/{shift.slotCount}):{' '}
                  {shift.assignments.length === 0
                    ? 'Belum ada'
                    : shift.assignments
                        .map((a) => `${a.name} (${a.role})`)
                        .join(', ')}
                </p>
              </div>

              {canManage &&
                users.length > 0 &&
                shift.assignments.length < shift.slotCount && (
                  <div className="flex items-center gap-2">
                    <LiquidSelect
                      value={assignUserMap[shift.id] || users[0]?.id}
                      onChange={(val) =>
                        setAssignUserMap((prev) => ({
                          ...prev,
                          [shift.id]: val,
                        }))
                      }
                      options={users.map((u) => ({
                        value: u.id,
                        label: `${u.name} (${u.role})`,
                      }))}
                      className="min-w-[160px]"
                      ariaLabel="Assign karyawan"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAssign(shift.id)}
                      className="px-3 py-1.5 rounded-xl liquid-glass-dark text-white text-xs font-semibold"
                    >
                      Assign
                    </button>
                  </div>
                )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
