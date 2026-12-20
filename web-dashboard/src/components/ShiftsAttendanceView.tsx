import { useCallback, useEffect, useState } from 'react';
import { Calendar, Clock, Loader2, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { formatTime } from '../lib/format';
import { Shift, User, UserRole } from '../lib/types';

interface ShiftsAttendanceViewProps {
  role: UserRole;
}

export function ShiftsAttendanceView({ role }: ShiftsAttendanceViewProps) {
  const canManage = role === 'owner' || role === 'manager';

  const [month, setMonth] = useState(() =>
    new Date().toISOString().slice(0, 7),
  );
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [type, setType] = useState<'pagi' | 'malam'>('pagi');
  const [slotCount, setSlotCount] = useState('2');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('16:00');
  const [assignUserMap, setAssignUserMap] = useState<Record<string, string>>(
    {},
  );
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [shiftList, userList] = await Promise.all([
        api.getShifts(month),
        canManage ? api.getUsers() : Promise.resolve([]),
      ]);
      setShifts(shiftList);
      setUsers(userList.filter((u) => u.active));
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

  const handleClockIn = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.clockIn();
      setMessage(`Clock-in berhasil pada ${formatTime(res.clockIn)}`);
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
            Absensi karyawan dan pengaturan jadwal shift pagi/malam (slot 1–4).
          </p>
        </div>

        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded-xl liquid-pill px-3 py-2 text-xs font-semibold text-zinc-950"
        />
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}
      {message && (
        <div className="p-3.5 rounded-2xl liquid-glass border border-black/15 text-xs font-semibold text-zinc-950">
          {message}
        </div>
      )}

      {/* Attendance Card */}
      <section className="liquid-glass rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl liquid-glass-dark text-white flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-zinc-950">
              Absensi Karyawan Hari Ini
            </h3>
            <p className="text-xs text-zinc-500">
              Catat jam masuk &amp; pulang shift Anda.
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
      </section>

      {/* Create Shift (Owner/Manager) */}
      {canManage && (
        <form
          onSubmit={handleCreateShift}
          className="liquid-glass rounded-3xl p-5 space-y-3"
        >
          <h3 className="font-bold text-sm text-zinc-950 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Buat Jadwal Shift
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
            />
            <select
              value={type}
              onChange={(e) => {
                const nextType = e.target.value as 'pagi' | 'malam';
                setType(nextType);
                if (nextType === 'pagi') {
                  setStartTime('08:00');
                  setEndTime('16:00');
                } else {
                  setStartTime('15:00');
                  setEndTime('23:00');
                }
              }}
              className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
            >
              <option value="pagi">Shift Pagi</option>
              <option value="malam">Shift Malam</option>
            </select>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
            />
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
            />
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
              className="liquid-glass rounded-3xl p-4 flex flex-wrap items-center justify-between gap-4"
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
                    <select
                      value={assignUserMap[shift.id] || users[0]?.id}
                      onChange={(e) =>
                        setAssignUserMap((prev) => ({
                          ...prev,
                          [shift.id]: e.target.value,
                        }))
                      }
                      className="rounded-xl bg-white/80 border border-black/10 px-2.5 py-1.5 text-xs text-zinc-950"
                    >
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                    </select>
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
