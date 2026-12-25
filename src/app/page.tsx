'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';

const API_ORIGIN = 'https://itpc-smart.edu.cmu.ac.th';
const STAFF_API = '/api/staff';
const STORAGE_KEY = 'dailyduty-v1';
const MONTHS_TH = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const MONTHS_SHORT_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const WEEKDAYS_TH = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const WEEKDAY_DUTIES = [
  { id: 'gate', label: 'อาคาร 55 ปี ประตู 2' },
  { id: 'dropoff', label: 'ศูนย์สันติศึกษา (drop off)' },
  { id: 'walkin', label: 'ศูนย์สันติศึกษา (walk in)' }
];
const WEEKEND_DUTY = { id: 'holiday', label: 'เวรประจำวันหยุด' };

type Person = {
  id: string;
  name: string;
  email?: string;
  staffType?: string;
  source: 'api' | 'manual';
  leaves: Record<string, string[]>;
};

type DayRecord = {
  isWeekend?: boolean;
  assignments?: Record<string, string>;
  locks?: Record<string, boolean>;
  staffId?: string;
  locked?: boolean;
};

type DutyDay = {
  key: string;
  day: number;
  weekday: number;
  isWeekend: boolean;
  assignments: Record<string, string>;
  locks: Record<string, boolean>;
};

type PersistedState = {
  staff: Person[];
  months: Record<string, { days: Record<string, DayRecord> }>;
};

type StaffApiPage = {
  items: Array<{
    id: string;
    prefix?: string | null;
    first_name_th?: string | null;
    last_name_th?: string | null;
    email?: string | null;
    staff_type?: string | null;
  }>;
  total: number;
};

type Notice = { message: string; isError: boolean } | null;
type IconName = 'calendar' | 'check' | 'circle' | 'users' | 'lock' | 'unlock' | 'copy' | 'refresh' | 'sparkles' | 'clock' | 'database' | 'external' | 'download' | 'plus';

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M16 3v4M8 3v4M3.5 10h17" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    circle: <circle cx="12" cy="12" r="8" />,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
    unlock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 7.5-2M12 14v3" /></>,
    copy: <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h2" /></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3" /></>,
    sparkles: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14ZM5 3l.7 1.3L7 5l-1.3.7L5 7l-.7-1.3L3 5l1.3-.7L5 3Z" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    database: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
    external: <><path d="M14 3h7v7M10 14 21 3" /><path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" /></>,
    plus: <path d="M12 5v14M5 12h14" />
  };

  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function LoadingState({ message }: { message: string }) {
  return <div className="loading-state" role="status"><span className="loading-spinner" aria-hidden="true" />{message}</div>;
}

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = `\uFEFF${rows.map((row) => row.map((value) => `"${value.replace(/"/g, '""')}"`).join(',')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function monthParts(monthString: string) {
  const [year, month] = monthString.split('-').map(Number);
  return { year, month: month - 1 };
}

function dateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getDaysInMonth(monthString: string) {
  const { year, month } = monthParts(monthString);
  return new Date(year, month + 1, 0).getDate();
}

function makeDutyDay(monthString: string, day: number, record?: DayRecord): DutyDay {
  const { year, month } = monthParts(monthString);
  const key = dateKey(year, month, day);
  const weekday = new Date(year, month, day).getDay();
  const isWeekend = typeof record?.isWeekend === 'boolean' ? record.isWeekend : weekday === 0 || weekday === 6;
  const assignments = record?.assignments ? { ...record.assignments } : {};
  const locks = record?.locks ? { ...record.locks } : {};
  if (!Object.keys(assignments).length && 'staffId' in (record || {}) && record?.staffId) {
    const oldDuty = isWeekend ? WEEKEND_DUTY.id : WEEKDAY_DUTIES[0].id;
    assignments[oldDuty] = String(record.staffId);
    locks[oldDuty] = Boolean(record.locked);
  }
  return { key, day, weekday, isWeekend, assignments, locks };
}

function dutiesFor(day: DutyDay) {
  return day.isWeekend ? [WEEKEND_DUTY] : WEEKDAY_DUTIES;
}

function readSavedState(): PersistedState {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Partial<PersistedState>;
    return {
      staff: Array.isArray(saved.staff) ? saved.staff : [],
      months: saved.months && typeof saved.months === 'object' ? saved.months : {}
    };
  } catch (error) {
    console.error('Could not read saved duty schedule.', error);
    return { staff: [], months: {} };
  }
}

function renderDutyCell(
  day: DutyDay,
  duty: { id: string; label: string },
  active: boolean,
  staff: Person[],
  onAssign: (day: DutyDay, dutyId: string, staffId: string) => void,
  onLock: (day: DutyDay, dutyId: string) => void
): ReactNode {
  if (!active) return <td className="inactive-duty" key={duty.id}>—</td>;
  const selected = day.assignments[duty.id] && staff.some((person) => person.id === day.assignments[duty.id])
    ? day.assignments[duty.id] : '';
  const locked = Boolean(day.locks[duty.id]);
  return (
    <td key={duty.id}>
      <div className="assignment-cell">
        <select
          className={`assignee-select ${selected ? '' : 'unassigned'}`}
          value={selected}
          aria-label={`${duty.label} วันที่ ${day.day}`}
          onChange={(event) => onAssign(day, duty.id, event.target.value)}
        >
          <option value="">-- เลือกบุคลากร --</option>
          {staff.map((person) => <option value={person.id} key={person.id}>{person.name}</option>)}
        </select>
        <button
          className={`lock-button ${locked ? 'is-locked' : ''}`}
          type="button"
          aria-label={`${locked ? 'ปลดล็อก' : 'ล็อก'} ${duty.label} วันที่ ${day.day}`}
          title={locked ? 'ปลดล็อก' : 'ล็อกเวรนี้'}
          onClick={() => onLock(day, duty.id)}
        ><Icon name={locked ? 'lock' : 'unlock'} /></button>
      </div>
    </td>
  );
}

export default function Home() {
  const [data, setData] = useState<PersistedState>({ staff: [], months: {} });
  const [activeMonth, setActiveMonth] = useState(currentMonth);
  const [activeTab, setActiveTab] = useState('schedule');
  const [notice, setNotice] = useState<Notice>(null);
  const [hydrated, setHydrated] = useState(false);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [staffNameInput, setStaffNameInput] = useState('');
  const staffLoadStarted = useRef(false);

  useEffect(() => {
    setData(readSavedState());
    setActiveMonth(currentMonth());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Could not save duty schedule.', error);
      setNotice({ message: 'บันทึกข้อมูลในเบราว์เซอร์ไม่สำเร็จ กรุณาตรวจสอบพื้นที่จัดเก็บ', isError: true });
    }
  }, [data, hydrated]);

  const days = useMemo(() => {
    const records = data.months[activeMonth]?.days || {};
    const { year, month } = monthParts(activeMonth);
    return Array.from({ length: getDaysInMonth(activeMonth) }, (_, index) => makeDutyDay(activeMonth, index + 1, records[dateKey(year, month, index + 1)]));
  }, [activeMonth, data.months]);
  const staffById = useMemo(() => new Map(data.staff.map((person) => [person.id, person])), [data.staff]);
  const staffGroups = useMemo(() => {
    const teachers = data.staff.filter((person) => person.staffType === 'teacher');
    const support = data.staff.filter((person) => person.staffType === 'support');
    const other = data.staff.filter((person) => person.staffType !== 'teacher' && person.staffType !== 'support');
    return [
      { id: 'teacher', label: 'ครู', people: teachers },
      { id: 'support', label: 'ฝ่ายสนับสนุน', people: support },
      ...(other.length ? [{ id: 'other', label: 'อื่น ๆ / ไม่ระบุประเภท', people: other }] : [])
    ];
  }, [data.staff]);
  const monthName = useMemo(() => {
    const { year, month } = monthParts(activeMonth);
    return `${MONTHS_TH[month]} ${year + 543}`;
  }, [activeMonth]);
  const totalSlots = days.reduce((sum, day) => sum + dutiesFor(day).length, 0);
  const assignedCount = days.reduce((sum, day) => sum + dutiesFor(day).filter((duty) => day.assignments[duty.id]).length, 0);

  function saveDay(day: DutyDay, patch: DayRecord) {
    setData((previous) => {
      const currentMonthState = previous.months[activeMonth] || { days: {} };
      return {
        ...previous,
        months: {
          ...previous.months,
          [activeMonth]: {
            ...currentMonthState,
            days: { ...currentMonthState.days, [day.key]: { ...currentMonthState.days[day.key], ...patch } }
          }
        }
      };
    });
  }

  function assignStaff(day: DutyDay, dutyId: string, staffId: string) {
    saveDay(day, { assignments: { ...day.assignments, [dutyId]: staffId } });
  }

  function toggleLock(day: DutyDay, dutyId: string) {
    saveDay(day, { locks: { ...day.locks, [dutyId]: !day.locks[dutyId] } });
  }

  function toggleDayType(day: DutyDay) {
    saveDay(day, { isWeekend: !day.isWeekend });
  }

  function autoSchedule() {
    if (!data.staff.length) {
      setNotice({ message: 'เพิ่มหรือโหลดรายชื่อบุคลากรก่อนจัดตาราง', isError: true });
      return;
    }
    const counts = new Map(data.staff.map((person) => [person.id, { total: 0, weekday: 0, weekend: 0 }]));
    for (const day of days) {
      for (const duty of dutiesFor(day)) {
        const id = day.assignments[duty.id];
        if (!day.locks[duty.id] || !id || !counts.has(id)) continue;
        const tally = counts.get(id)!;
        tally.total += 1;
        tally[day.isWeekend ? 'weekend' : 'weekday'] += 1;
      }
    }
    const updated: Record<string, DayRecord> = {};
    let previousAssignees = new Set<string>();
    for (const day of days) {
      const assignments = { ...day.assignments };
      const usedToday = new Set(dutiesFor(day)
        .filter((duty) => day.locks[duty.id] && assignments[duty.id])
        .map((duty) => assignments[duty.id]));
      for (const duty of dutiesFor(day)) {
        if (day.locks[duty.id]) continue;
        const bucket = day.isWeekend ? 'weekend' : 'weekday';
        const candidates = data.staff.filter((person) => {
          const leaveDates = person.leaves?.[activeMonth] || [];
          return !leaveDates.includes(day.key) && !usedToday.has(person.id);
        });
        candidates.sort((left, right) => {
          const leftCount = counts.get(left.id)!;
          const rightCount = counts.get(right.id)!;
          return leftCount[bucket] - rightCount[bucket]
            || leftCount.total - rightCount.total
            || Number(previousAssignees.has(left.id)) - Number(previousAssignees.has(right.id))
            || left.name.localeCompare(right.name, 'th');
        });
        const selected = candidates.find((person) => !previousAssignees.has(person.id)) || candidates[0];
        assignments[duty.id] = selected?.id || '';
        if (!selected) continue;
        usedToday.add(selected.id);
        const tally = counts.get(selected.id)!;
        tally.total += 1;
        tally[bucket] += 1;
      }
      updated[day.key] = { ...data.months[activeMonth]?.days[day.key], isWeekend: day.isWeekend, assignments, locks: day.locks };
      previousAssignees = usedToday;
    }
    setData((previous) => ({
      ...previous,
      months: { ...previous.months, [activeMonth]: { ...previous.months[activeMonth], days: updated } }
    }));
    setNotice({ message: 'จัดตารางเวรอัตโนมัติเรียบร้อย', isError: false });
  }

  function setLeaveDays(personId: string, value: string) {
    const allowedDays = new Set(value.split(',').map((item) => Number(item.trim())).filter((day) => Number.isInteger(day) && day >= 1 && day <= getDaysInMonth(activeMonth)));
    const { year, month } = monthParts(activeMonth);
    const dates = [...allowedDays].map((day) => dateKey(year, month, day));
    setData((previous) => ({
      ...previous,
      staff: previous.staff.map((person) => person.id === personId
        ? { ...person, leaves: { ...person.leaves, [activeMonth]: dates } }
        : person)
    }));
  }

  function addStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = staffNameInput.trim();
    if (!name) return;
    if (data.staff.some((person) => person.name.toLocaleLowerCase('th') === name.toLocaleLowerCase('th'))) {
      setNotice({ message: 'มีรายชื่อนี้อยู่แล้ว', isError: true });
      return;
    }
    const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    setData((previous) => ({
      ...previous,
      staff: [...previous.staff, { id: `manual-${id}`, name, staffType: 'support', source: 'manual', leaves: {} }]
    }));
    setStaffNameInput('');
    setNotice({ message: 'เพิ่มรายชื่อบุคลากรแล้ว', isError: false });
  }

  const loadStaff = useCallback(async () => {
    setLoadingStaff(true);
    setNotice({ message: 'กำลังโหลดรายชื่อบุคลากรจาก ITPC…', isError: false });
    try {
      const incoming: StaffApiPage['items'] = [];
      let offset = 0;
      let total = Infinity;
      while (offset < total) {
        const url = new URL(STAFF_API, window.location.origin);
        url.searchParams.set('limit', '200');
        url.searchParams.set('offset', String(offset));
        const response = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
        if (response.status === 401 || response.status === 403) {
          throw new Error('เซสชันล็อกอินหมดอายุหรือไม่มีสิทธิ์ กรุณาเข้าสู่ระบบกลางอีกครั้ง');
        }
        if (!response.ok) throw new Error(`โหลดรายชื่อไม่สำเร็จ (รหัส ${response.status}) กรุณาลองใหม่`);
        const page = await response.json() as StaffApiPage;
        if (!Array.isArray(page.items)) throw new Error('รูปแบบข้อมูลจาก API ไม่ตรงตามเอกสาร');
        incoming.push(...page.items);
        total = Number(page.total);
        if (!Number.isFinite(total) || total < 0) throw new Error('จำนวนรายชื่อจาก API ไม่ถูกต้อง');
        offset += page.items.length;
        if (!page.items.length) break;
      }
      const validStaff = incoming.flatMap((teacher) => {
        const id = String(teacher.id || '');
        const name = [teacher.prefix, teacher.first_name_th, teacher.last_name_th].filter(Boolean).join(' ').trim();
        return id && name ? [{
          id,
          name,
          email: teacher.email?.trim() || undefined,
          staffType: teacher.staff_type?.trim().toLowerCase() || undefined
        }] : [];
      });
      const uniqueStaffById = new Map<string, (typeof validStaff)[number]>();
      for (const person of validStaff) {
        const existing = uniqueStaffById.get(person.id);
        uniqueStaffById.set(person.id, {
          ...existing,
          ...person,
          email: person.email ?? existing?.email,
          staffType: person.staffType ?? existing?.staffType
        });
      }
      const normalized = [...uniqueStaffById.values()];
      const duplicateCount = validStaff.length - normalized.length;
      const skippedCount = incoming.length - validStaff.length;
      setData((previous) => {
        const byId = new Map(previous.staff.map((person) => [person.id, person]));
        for (const person of normalized) {
          const existing = byId.get(person.id);
          byId.set(person.id, {
            id: person.id,
            name: person.name,
            email: person.email ?? existing?.email,
            staffType: person.staffType ?? existing?.staffType,
            source: 'api',
            leaves: existing?.leaves || {}
          });
        }
        return { ...previous, staff: [...byId.values()] };
      });
      setNotice(normalized.length
        ? {
            message: `โหลดบุคลากร ${normalized.length} คนจาก API ${total} รายการ${duplicateCount ? ` (รหัสซ้ำ ${duplicateCount} รายการนับเป็นคนเดียว)` : ''}${skippedCount ? ` · ข้าม ${skippedCount} รายการที่ไม่มีรหัสหรือชื่อ` : ''}`,
            isError: false
          }
        : { message: total ? `API รายงาน ${total} รายการ แต่ไม่พบข้อมูลที่มีทั้งรหัสและชื่อให้จัดเวร` : 'ITPC API ตอบกลับมาแต่ไม่พบรายชื่อบุคลากร', isError: true });
    } catch (error) {
      console.error('Could not load staff from ITPC Central API.', error);
      setNotice({ message: error instanceof Error ? error.message : 'เชื่อมต่อ ITPC Central API ไม่สำเร็จ', isError: true });
    } finally {
      setLoadingStaff(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated || staffLoadStarted.current) return;
    staffLoadStarted.current = true;
    void loadStaff();
  }, [hydrated, loadStaff]);

  async function copyText(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice({ message, isError: false });
    } catch (error) {
      console.error('Clipboard write failed.', error);
      setNotice({ message: 'คัดลอกไม่สำเร็จ กรุณาอนุญาตการเข้าถึงคลิปบอร์ด', isError: true });
    }
  }

  function formatDay(day: DutyDay) {
    const { year, month } = monthParts(activeMonth);
    const assignments = dutiesFor(day).map((duty) => `${duty.label}: ${staffById.get(day.assignments[duty.id] || '')?.name || 'ยังไม่ระบุ'}`);
    return `เวรประจำวัน ${day.day} ${MONTHS_TH[month]} ${year + 543} (${WEEKDAYS_TH[day.weekday]})\nเวลา 08:30–16:30 น.\n${assignments.join('\n')}`;
  }

  function exportCsv() {
    const { year, month } = monthParts(activeMonth);
    const rows: string[][] = [['วันที่', 'วัน', 'ประเภทวัน', ...WEEKDAY_DUTIES.map((duty) => duty.label), WEEKEND_DUTY.label]];
    for (const day of days) {
      rows.push([
        `${day.day} ${MONTHS_TH[month]} ${year + 543}`,
        `วัน${WEEKDAYS_TH[day.weekday]}`,
        day.isWeekend ? 'วันหยุด' : 'วันทำการ',
        ...WEEKDAY_DUTIES.map((duty) => day.isWeekend ? '' : staffById.get(day.assignments[duty.id] || '')?.name || ''),
        day.isWeekend ? staffById.get(day.assignments[WEEKEND_DUTY.id] || '')?.name || '' : ''
      ]);
    }
    downloadCsv(`ตารางเวร-${activeMonth}.csv`, rows);
    setNotice({ message: 'ส่งออกตารางเวรเป็นไฟล์ CSV แล้ว', isError: false });
  }

  function exportStaffListCsv(type: 'support' | 'teacher') {
    const people = data.staff
      .filter((person) => person.staffType === type)
      .sort((left, right) => left.name.localeCompare(right.name, 'th'));
    const label = type === 'teacher' ? 'ครู' : 'บุคลากร';
    if (!people.length) {
      setNotice({ message: `ไม่พบรายชื่อ${label}สำหรับส่งออก`, isError: true });
      return;
    }

    downloadCsv(`รายชื่อ${label}.csv`, [['ชื่อ', 'อีเมล'], ...people.map((person) => [person.name, person.email || ''])]);
    const missingEmailCount = people.filter((person) => !person.email).length;
    setNotice({
      message: `ส่งออกรายชื่อ${label} ${people.length} คนเป็น CSV แล้ว${missingEmailCount ? ` · ไม่มีอีเมล ${missingEmailCount} คน` : ''}`,
      isError: false
    });
  }

  function copyMonth() {
    const { year, month } = monthParts(activeMonth);
    const text = `ตารางเวรประจำเดือน ${MONTHS_TH[month]} ${year + 543}\n\n${days.map((day) => (
      `${day.day} ${WEEKDAYS_TH[day.weekday]}\n${dutiesFor(day).map((duty) => `• ${duty.label}: ${staffById.get(day.assignments[duty.id] || '')?.name || 'ยังไม่ระบุ'}`).join('\n')}`
    )).join('\n\n')}`;
    void copyText(text, 'คัดลอกข้อความสำหรับ Telegram แล้ว');
  }

  function renderSummary(person: Person) {
    const workdays = days.reduce((sum, day) => sum + (day.isWeekend ? 0 : WEEKDAY_DUTIES.filter((duty) => day.assignments[duty.id] === person.id).length), 0);
    const weekends = days.reduce((sum, day) => sum + (day.isWeekend && day.assignments[WEEKEND_DUTY.id] === person.id ? 1 : 0), 0);
    return <tr key={person.id}><td>{person.name}</td><td>{workdays}</td><td>{weekends}</td><td>{workdays + weekends}</td></tr>;
  }

  function renderScheduleDay(day: DutyDay) {
    const { month } = monthParts(activeMonth);
    return (
      <tr className={day.isWeekend ? 'weekend-row' : ''} key={day.key}>
        <td className="date-cell"><span className="date-main">{day.day} {MONTHS_SHORT_TH[month]} {Number(activeMonth.slice(0, 4)) % 100}</span><span className="date-weekday">{WEEKDAYS_TH[day.weekday]}</span></td>
        <td><button className={`day-kind ${day.isWeekend ? 'weekend' : 'weekday'}`} type="button" onClick={() => toggleDayType(day)}>{day.isWeekend ? 'วันหยุด' : 'วันทำการ'}</button></td>
        {WEEKDAY_DUTIES.map((duty) => renderDutyCell(day, duty, !day.isWeekend, data.staff, assignStaff, toggleLock))}
        {renderDutyCell(day, WEEKEND_DUTY, day.isWeekend, data.staff, assignStaff, toggleLock)}
        <td className="copy-column"><button className="copy-day-button" type="button" aria-label={`คัดลอกข้อความวันที่ ${day.day}`} title="คัดลอกข้อความเวรวันนี้" onClick={() => void copyText(formatDay(day), 'คัดลอกข้อความเวรวันนี้แล้ว')}><Icon name="copy" /></button></td>
      </tr>
    );
  }

  function renderStaff(person: Person) {
    const leaveDays = (person.leaves?.[activeMonth] || []).map((key) => Number(key.slice(8, 10))).sort((a, b) => a - b).join(', ');
    return (
      <tr key={person.id}>
        <td>{person.name}</td>
        <td><input className="leave-input" value={leaveDays} placeholder="เช่น 3, 12, 25" aria-label={`วันที่ลา ${person.name}`} onChange={(event: ChangeEvent<HTMLInputElement>) => setLeaveDays(person.id, event.target.value)} /></td>
        <td><span className={`source-tag ${person.source === 'api' ? '' : 'manual'}`}>{person.source === 'api' ? 'ITPC API' : 'เพิ่มเอง'}</span></td>
      </tr>
    );
  }

  if (!hydrated) {
    return <div className="app-shell"><main><LoadingState message="กำลังเตรียมตารางเวร..." /></main></div>;
  }

  return (
    <div className="app-shell">
      <main>
        <section className="page-heading">
          <div><p className="eyebrow">ITPC · DAILY DUTY</p><h1>จัดตารางเวรประจำเดือน</h1><p className="intro">ใช้จัดเวรประจำวัน ตรวจวันลา และดูสรุปจำนวนเวรของแต่ละคน</p></div>
          <label className="month-picker"><span>เดือนที่จัดเวร</span><input type="month" value={activeMonth} onChange={(event) => setActiveMonth(event.target.value)} /></label>
        </section>

        <section className="summary-grid" aria-label="สรุปตารางเวร">
          <article className="summary-card"><span className="summary-icon lavender"><Icon name="calendar" /></span><div><span className="summary-label">ช่องเวรทั้งหมด</span><strong>{totalSlots}</strong></div><small>ในเดือนนี้</small></article>
          <article className="summary-card"><span className="summary-icon mint"><Icon name="check" /></span><div><span className="summary-label">จัดแล้ว</span><strong>{assignedCount}</strong></div><small>จาก {totalSlots} ช่องเวร</small></article>
          <article className="summary-card"><span className="summary-icon peach"><Icon name="circle" /></span><div><span className="summary-label">ยังว่าง</span><strong>{totalSlots - assignedCount}</strong></div><small>ช่องที่ต้องจัดเวร</small></article>
          <article className="summary-card"><span className="summary-icon blue"><Icon name="users" /></span><div><span className="summary-label">บุคลากร</span><strong>{data.staff.length}</strong></div><small>พร้อมจัดเวร</small></article>
        </section>

        <section className="workspace">
          <div className="toolbar">
            <nav className="tabs" aria-label="มุมมองตารางเวร">
              {[['schedule', 'ตารางเวร'], ['summary', 'สรุปเวร'], ['staff', 'บุคลากรและวันลา'], ['settings', 'ตั้งค่า']].map(([id, label]) => <button className={`tab ${activeTab === id ? 'is-active' : ''}`} data-tab={id} type="button" key={id} onClick={() => setActiveTab(id)}>{label}</button>)}
            </nav>
            <div className="toolbar-actions">
              <button className="button button-secondary" type="button" onClick={exportCsv}><Icon name="download" />ส่งออก Excel (.csv)</button>
              <button className="button button-secondary" type="button" onClick={copyMonth}><Icon name="copy" />คัดลอกข้อความ</button>
              <button id="generate-button" className="button button-primary" type="button" onClick={autoSchedule}><Icon name="sparkles" />จัดตารางอัตโนมัติ</button>
            </div>
          </div>
          {notice && <div className={`notice ${notice.isError ? 'error' : ''}`} role={notice.isError ? 'alert' : 'status'}>{notice.message}</div>}

          {activeTab === 'schedule' && <section className="tab-panel">
            <div className="panel-heading"><div><h2>ตารางเวร {monthName}</h2><p>เลือกชื่อเพื่อแก้ไขเวร · กดล็อกเพื่อคงรายชื่อไว้เมื่อจัดตารางใหม่</p></div><div className="legend"><span><i className="legend-dot weekday" />วันทำการ</span><span><i className="legend-dot weekend" />วันหยุด</span></div></div>
            <div className="table-wrap">
              {loadingStaff && data.staff.length === 0 ? <LoadingState message="กำลังโหลดรายชื่อบุคลากร..." />
                : data.staff.length > 0 ? <table className="duty-table"><thead><tr><th className="date-column">วันที่</th><th>ประเภทวัน</th>{WEEKDAY_DUTIES.map((duty) => <th key={duty.id}>{duty.label}</th>)}<th>เวรประจำวันหยุด <span className="duty-hours">08:30–16:30 น.</span></th><th className="copy-column">ข้อความ</th></tr></thead><tbody>{days.map(renderScheduleDay)}</tbody></table>
                : <div className="empty-state"><span className="empty-icon"><Icon name="users" /></span><h3>เพิ่มรายชื่อบุคลากรก่อนจัดเวร</h3><p>โหลดรายชื่อจากระบบกลาง หรือเพิ่มรายชื่อเองในแท็บบุคลากร</p><button className="button button-primary" type="button" onClick={() => setActiveTab('staff')}>จัดการบุคลากร</button></div>}
            </div>
            <p className="table-footnote">วันทำการมี 3 จุดปฏิบัติงาน วันหยุดมี 1 จุด · การจัดอัตโนมัติจะกระจายเวรและข้ามวันลาที่บันทึกไว้ · กดล็อกเพื่อคงชื่อเมื่อจัดใหม่</p>
          </section>}

          {activeTab === 'summary' && <section className="tab-panel">
            <div className="panel-heading"><div><h2>สรุปเวรประจำเดือน</h2><p>ตรวจสอบจำนวนเวรของแต่ละคนในเดือนที่เลือก</p></div></div>
            <div className="table-wrap">{loadingStaff && data.staff.length === 0 ? <LoadingState message="กำลังโหลดรายชื่อบุคลากร..." /> : data.staff.length > 0 ? <table className="duty-table summary-table"><thead><tr><th>บุคลากร</th><th>เวรวันทำการ</th><th>เวรวันหยุด</th><th>รวมเวร</th></tr></thead><tbody>{data.staff.map(renderSummary)}</tbody></table> : <div className="empty-state compact"><h3>ยังไม่มีรายชื่อบุคลากร</h3><p>เพิ่มบุคลากรเพื่อดูสรุปเวร</p></div>}</div>
          </section>}

          {activeTab === 'staff' && <section className="tab-panel">
            <div className="panel-heading staff-heading">
              <div><h2>บุคลากรและวันลา</h2><p>จัดเวรให้รายชื่อที่โหลดจาก API หรือเพิ่มรายชื่อเอง</p></div>
              <div className="staff-actions">
                <button className="button button-secondary" type="button" onClick={loadStaff} disabled={loadingStaff}>{loadingStaff ? <span className="loading-spinner" aria-hidden="true" /> : <Icon name="refresh" />}{loadingStaff ? 'กำลังเชื่อมต่อ…' : 'โหลดรายชื่อจาก ITPC'}</button>
                <button className="button button-secondary" type="button" onClick={() => exportStaffListCsv('support')}>ส่งออกรายชื่อบุคลากร CSV</button>
                <button className="button button-secondary" type="button" onClick={() => exportStaffListCsv('teacher')}>ส่งออกรายชื่อครู CSV</button>
              </div>
            </div>
            <form className="add-staff-form" onSubmit={addStaff}><label className="field"><span>ชื่อบุคลากร</span><input value={staffNameInput} onChange={(event) => setStaffNameInput(event.target.value)} maxLength={100} placeholder="ชื่อ - นามสกุล" required /></label><button className="button button-primary" type="submit"><Icon name="plus" />เพิ่มรายชื่อ</button></form>
            {loadingStaff && data.staff.length === 0 ? <LoadingState message="กำลังโหลดรายชื่อบุคลากร..." />
              : data.staff.length > 0
              ? staffGroups.map((group) => (
                <section className="staff-group" key={group.id}>
                  <div className="staff-group-heading"><h3>{group.label}</h3><span>{group.people.length} คน</span></div>
                  <div className="table-wrap">
                    <table className="duty-table staff-table">
                      <thead><tr><th>บุคลากร</th><th>วันที่ลาในเดือนนี้</th><th>ที่มา</th></tr></thead>
                      <tbody>{group.people.length
                        ? group.people.map(renderStaff)
                        : <tr><td className="staff-empty-cell" colSpan={3}>ไม่มีรายชื่อในกลุ่มนี้</td></tr>}</tbody>
                    </table>
                  </div>
                </section>
              ))
              : <div className="table-wrap"><div className="empty-state compact"><h3>ยังไม่มีรายชื่อ</h3><p>โหลดจากระบบกลางหรือเพิ่มรายชื่อด้วยตนเอง</p></div></div>}
            <p className="table-footnote">ใส่วันที่ลาเป็นเลขวันที่ คั่นด้วยจุลภาค เช่น 3, 12, 25 · วันลามีผลเฉพาะเดือนที่เลือก</p>
          </section>}

          {activeTab === 'settings' && <section className="tab-panel">
            <div className="panel-heading"><div><h2>ตั้งค่าตารางเวร</h2><p>กำหนดวันหยุดและจัดการข้อมูลในเบราว์เซอร์นี้</p></div></div>
            <div className="settings-grid">
              <article className="settings-card"><span className="settings-icon"><Icon name="clock" /></span><div><h3>วันหยุด / งดเวร</h3><p>วันเสาร์–อาทิตย์ถูกตั้งเป็นวันหยุดอัตโนมัติ สามารถสลับประเภทวันได้จากตาราง</p></div></article>
              <article className="settings-card"><span className="settings-icon"><Icon name="database" /></span><div><h3>ข้อมูลและความเป็นส่วนตัว</h3><p>ตารางและวันลาบันทึกไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น ไม่มีการส่งข้อมูลตารางเวรขึ้นระบบกลาง</p></div></article>
              <article className="settings-card settings-warning"><span className="settings-icon"><Icon name="external" /></span><div><h3>การเชื่อมต่อระบบกลาง</h3><p>รับ token จากระบบกลางที่ <code>/auth</code> ตรวจสอบกับ <code>/v1/me</code> และเก็บใน HttpOnly cookie ก่อนเรียกรายชื่อผ่านเซิร์ฟเวอร์</p><a href={`${API_ORIGIN}/itpc-central-api/docs`} target="_blank" rel="noreferrer">ดูเอกสาร API <Icon name="external" /></a></div></article>
            </div>
          </section>}
        </section>
        <footer className="page-footer"><span>เวรประจำวัน <span aria-hidden="true">·</span> ระบบช่วยจัดตารางเวร</span><span>ข้อมูลตารางเก็บในอุปกรณ์นี้</span></footer>
      </main>
    </div>
  );
}
