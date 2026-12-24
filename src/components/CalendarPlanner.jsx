import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  addMonths, addDays, differenceInCalendarDays, format, isBefore, isValid, startOfMonth,
  endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, startOfDay, parseISO
} from 'date-fns';
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Info, MapPin, Users } from 'lucide-react';
import { Button, IconButton, Input, Select } from './ui/index.jsx';
import { EVENT_TYPES } from '../data/catalog.js';
import BryntumEventTimeline from './BryntumEventTimeline.jsx';
import './calendar-planner.css';

const ROLES = [
  { key: 'eventDate', label: 'Event day', detail: 'The celebration', kind: 'event', marker: 'Event' },
  { key: 'setupDate', label: 'Setup', detail: 'Vendor access & installation', kind: 'setup', marker: 'Setup' },
  { key: 'depositDate', label: 'Deposit', detail: 'Initial funding checkpoint', kind: 'payment', marker: '30%', percent: '30%' },
  { key: 'auditDate', label: 'Midway audit', detail: 'Progress sign-off', kind: 'payment', marker: '40%', percent: '40%' },
  { key: 'releaseDate', label: 'Final release', detail: 'Completion milestone', kind: 'payment', marker: '30%', percent: '30%' }
];

const dateOf = value => parseISO(`${value}T12:00:00`);
const isoDate = date => format(date, 'yyyy-MM-dd');
const validDate = value => Boolean(value && isValid(dateOf(value)));
const displayDate = (value, pattern = 'EEE, d MMM yyyy') => validDate(value) ? format(dateOf(value), pattern) : 'Choose a date';
const validTime = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || '');

function midpointDate(start, end) {
  const midpoint = (dateOf(start).getTime() + dateOf(end).getTime()) / 2;
  return isoDate(new Date(midpoint));
}

function scheduleIssues(dates, setupTime, today) {
  if (ROLES.some(role => !validDate(dates[role.key]))) return ['Choose a date for each checkpoint.'];
  const issues = [];
  if (dates.eventDate < today) issues.push('Choose an event day that is today or later.');
  if (dates.setupDate > dates.eventDate) issues.push('Setup must take place on or before the event day.');
  if (dates.depositDate > dates.auditDate || dates.auditDate > dates.eventDate) issues.push('Keep the deposit, midway audit and event day in chronological order.');
  if (dates.releaseDate < dates.eventDate) issues.push('Final release must take place on or after the event day.');
  if (!validTime(setupTime)) issues.push('Enter a valid setup access time.');
  return issues;
}

function availabilityFor(day) {
  if (day.getDay() === 0 || day.getDay() === 6) return 'tight';
  return day.getDate() % 4 === 0 ? 'limited' : 'open';
}

const AVAILABILITY = { open: 'Lower sample demand', limited: 'Moderate sample demand', tight: 'Higher sample demand' };

function MilestoneList({ dates, setupTime, onChoose }) {
  const sortedRoles = [...ROLES].sort((a, b) => dates[a.key].localeCompare(dates[b.key]));
  return <ol className="schedule-milestones">
    {sortedRoles.map(role => <li key={role.key} data-kind={role.kind}>
      <span className="schedule-milestone-dot" aria-hidden="true" />
      <button type="button" className="schedule-milestone" onClick={() => onChoose(role.key, true)} aria-label={`Edit ${role.label}, ${displayDate(dates[role.key])}`}>
        <span><strong>{role.label}</strong><small>{role.key === 'setupDate' && validTime(setupTime) ? `${setupTime} · ${role.detail}` : role.detail}</small></span>
        <span className="schedule-milestone-date"><time dateTime={dates[role.key]}>{displayDate(dates[role.key], 'd MMM yyyy')}</time>{role.percent && <b>{role.percent}</b>}</span>
      </button>
    </li>)}
  </ol>;
}

export default function CalendarPlanner({ dates, onChange, setupTime, onSetupTimeChange, config, onBack, onContinue, loading }) {
  const today = startOfDay(new Date());
  const todayKey = isoDate(today);
  const [activeRole, setActiveRole] = useState('eventDate');
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(validDate(dates.eventDate) ? dateOf(dates.eventDate) : today));
  const [focusedDate, setFocusedDate] = useState(dates.eventDate >= todayKey ? dates.eventDate : todayKey);
  const [expanded, setExpanded] = useState(false);
  const calendarRef = useRef(null);
  const pendingFocus = useRef(null);
  const active = ROLES.find(role => role.key === activeRole);
  const occasion = EVENT_TYPES.find(event => event.id === config.eventType)?.label || 'Your event';
  const allDatesSet = ROLES.every(role => validDate(dates[role.key]));
  const issues = scheduleIssues(dates, setupTime, todayKey);
  const duration = allDatesSet && dates.setupDate <= dates.eventDate ? differenceInCalendarDays(dateOf(dates.eventDate), dateOf(dates.setupDate)) + 1 : null;
  const days = useMemo(() => eachDayOfInterval({
    start: startOfWeek(startOfMonth(visibleMonth), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(visibleMonth), { weekStartsOn: 1 })
  }), [visibleMonth]);
  const tabbableDate = days.some(day => isoDate(day) === focusedDate && !isBefore(day, today)) ? focusedDate
    : isoDate(days.find(day => isSameMonth(day, visibleMonth) && !isBefore(day, today)) || days.find(day => !isBefore(day, today)) || days[0]);

  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    calendarRef.current?.querySelector(`[data-date="${pendingFocus.current}"]`)?.focus();
    pendingFocus.current = null;
  }, [visibleMonth, focusedDate, activeRole]);

  function showDate(day, focus = false) {
    const key = isoDate(day);
    setVisibleMonth(startOfMonth(day));
    setFocusedDate(key);
    if (focus) pendingFocus.current = key;
  }

  function chooseRole(key, fromTimeline = false) {
    setActiveRole(key);
    showDate(validDate(dates[key]) ? dateOf(dates[key]) : today);
    if (fromTimeline) {
      calendarRef.current?.scrollIntoView({ block: 'start' });
      const mobileSelector = calendarRef.current?.querySelector('.schedule-role-mobile select');
      const control = mobileSelector?.offsetParent ? mobileSelector : calendarRef.current?.querySelector(`[data-role="${key}"]`);
      control?.focus({ preventScroll: true });
    }
  }

  function selectDay(day) {
    const selected = startOfDay(day);
    if (isBefore(selected, today)) return;
    const selectedDate = isoDate(selected);
    const nextDates = { ...dates, [activeRole]: selectedDate };
    if (activeRole === 'eventDate') {
      nextDates.setupDate = isoDate(addDays(selected, -1));
      nextDates.releaseDate = isoDate(addDays(selected, 1));
      if (validDate(dates.depositDate)) nextDates.auditDate = midpointDate(dates.depositDate, selectedDate);
    }
    onChange(nextDates);
    if (!isSameMonth(day, visibleMonth)) showDate(day, true);
    else setFocusedDate(selectedDate);
  }

  function moveMonth(amount) {
    const month = addMonths(visibleMonth, amount);
    showDate(isSameMonth(month, today) ? today : month);
  }

  function onDateKey(event, day) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectDay(day);
      return;
    }
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let next;
    if (event.key in offsets) next = addDays(day, offsets[event.key]);
    else if (event.key === 'Home') next = startOfWeek(day, { weekStartsOn: 1 });
    else if (event.key === 'End') next = endOfWeek(day, { weekStartsOn: 1 });
    else if (event.key === 'PageUp') next = addMonths(day, event.shiftKey ? -12 : -1);
    else if (event.key === 'PageDown') next = addMonths(day, event.shiftKey ? 12 : 1);
    else return;
    event.preventDefault();
    showDate(isBefore(next, today) ? today : next, true);
  }

  return <div className="schedule-page">
    <div className="schedule-layout">
      <div className="schedule-content">
        <header className="schedule-intro">
          <span className="schedule-kicker"><CalendarDays size={15} aria-hidden="true" /> Dates & milestones</span>
          <h1>Make time for <em>the moments.</em></h1>
          <p>Set your event day, plan the setup and keep every payment checkpoint in sight.</p>
        </header>
        <section className="schedule-card schedule-calendar" ref={calendarRef} aria-labelledby="schedule-calendar-title">
          <div className="schedule-section-heading"><div><h2 id="schedule-calendar-title">Choose your dates</h2><p>Choose a milestone, then select its date in the calendar.</p></div><CalendarDays size={25} aria-hidden="true" /></div>
          <div className="schedule-role-grid" role="group" aria-label="Milestone to edit">
            {ROLES.map(role => <button key={role.key} type="button" data-role={role.key} data-kind={role.kind} className="schedule-role" aria-pressed={role.key === activeRole} onClick={() => chooseRole(role.key)}>
              <span><i aria-hidden="true" />{role.label}{role.key === activeRole && <Check size={14} aria-hidden="true" />}</span>
              <strong>{displayDate(dates[role.key], 'd MMM yyyy')}</strong><small>{role.percent ? `${role.percent} payment` : role.detail}</small>
            </button>)}
          </div>
          <div className="schedule-role-mobile"><Select label="Milestone to edit" value={activeRole} onChange={event => chooseRole(event.target.value)}>{ROLES.map(role => <option key={role.key} value={role.key}>{role.label} - {displayDate(dates[role.key], 'd MMM yyyy')}</option>)}</Select></div>
          <div className="schedule-month-bar">
            <h3 aria-live="polite">{format(visibleMonth, 'MMMM yyyy')}</h3>
            <div className="schedule-month-actions"><Button variant="secondary" className="schedule-today" onClick={() => showDate(today)}>Today</Button><IconButton label="Previous month" icon={ChevronLeft} onClick={() => moveMonth(-1)} /><IconButton label="Next month" icon={ChevronRight} onClick={() => moveMonth(1)} /></div>
          </div>
          <p className="schedule-active-role" aria-live="polite">Editing <strong>{active.label.toLowerCase()}</strong> · {activeRole === 'eventDate' ? 'Setup, audit and release follow this date.' : 'This checkpoint changes independently.'}</p>
          <div className="schedule-weekdays" aria-hidden="true">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <span key={day}>{day}</span>)}</div>
          <p id="schedule-keyboard-help" className="schedule-sr-only">Use the arrow keys to move between dates, Page Up or Page Down to change months, and Enter or Space to select.</p>
          <div className="schedule-date-grid" role="group" aria-describedby="schedule-keyboard-help" aria-label={`Dates in ${format(visibleMonth, 'MMMM yyyy')}`}>
            {days.map(day => {
              const key = isoDate(day);
              const past = key < todayKey;
              const roles = ROLES.filter(role => dates[role.key] === key);
              const selected = dates[activeRole] === key;
              const inRange = duration !== null && key >= dates.setupDate && key <= dates.eventDate;
              const availability = availabilityFor(day);
              return <button key={key} type="button" data-date={key} data-outside={!isSameMonth(day, visibleMonth)} data-range={inRange} data-marker={roles.find(role => role.key === activeRole)?.kind || roles[0]?.kind} className="schedule-date" disabled={past} tabIndex={!past && key === tabbableDate ? 0 : -1} aria-pressed={selected} aria-current={key === todayKey ? 'date' : undefined} aria-label={`${format(day, 'EEEE, d MMMM yyyy')}${roles.length ? `, ${roles.map(role => role.label).join(', ')}` : ''}${past ? ', past date' : `, illustrative: ${AVAILABILITY[availability]}`}`} onKeyDown={event => onDateKey(event, day)} onFocus={() => setFocusedDate(key)} onClick={() => selectDay(day)}>
                <span className="schedule-date-number">{format(day, 'd')}</span>
                <span className="schedule-date-markers" aria-hidden="true">{roles.map(role => <span key={role.key} data-kind={role.kind} title={role.label}>{role.marker}</span>)}</span>
                {!past && <i className="schedule-availability-dot" data-demand={availability} aria-hidden="true" />}
              </button>;
            })}
          </div>
          <div className="schedule-range-legend"><span><i className="schedule-range-swatch" /> Setup to event</span><span><i className="schedule-marker-swatch" data-kind="payment" /> Payment checkpoint</span><span><i className="schedule-marker-swatch" data-kind="event" /> Event day</span></div>
          <div className="schedule-availability-note"><Info size={19} aria-hidden="true" /><div><strong>Illustrative availability only</strong><p>Sample demand indicators do not use vendor availability data or reserve a date. Confirm availability directly with vendors.</p><div className="schedule-demand-legend">{Object.entries(AVAILABILITY).map(([key, label]) => <span key={key}><i className="schedule-availability-dot" data-demand={key} />{label}</span>)}</div></div></div>
          <div className="schedule-setup-controls">
            <div><h3>Setup access</h3><p>Plan when vendors can begin preparing your event.</p></div>
            <Input id="schedule-setup-time" label="Setup start time" type="time" value={setupTime} required onChange={event => onSetupTimeChange(event.target.value)} error={!validTime(setupTime) ? 'Choose a start time.' : undefined} />
          </div>
        </section>
        <section className="schedule-card schedule-timeline" aria-labelledby="schedule-timeline-title">
          <div className="schedule-section-heading"><div><h2 id="schedule-timeline-title">Your event timeline</h2><p>Follow each checkpoint from planning through completion.</p></div><Clock3 size={25} aria-hidden="true" /></div>
          {allDatesSet ? <MilestoneList dates={dates} setupTime={setupTime} onChoose={chooseRole} /> : <p className="schedule-empty">Choose all five dates to see your timeline.</p>}
          <div className="schedule-scheduler-heading"><div><h3>Illustrative service schedules</h3><p>Sample setup and service activities update with your dates. Vendor assignments and times require confirmation.</p></div><span className="schedule-sample-badge">Sample schedule</span></div>
          {allDatesSet && validTime(setupTime) ? <BryntumEventTimeline dates={dates} setupTime={setupTime} /> : <p className="schedule-empty">Complete your dates and setup time to preview the service schedule.</p>}
        </section>
      </div>
      <aside className="schedule-summary" aria-label="Scheduling summary">
        <div className="schedule-summary-heading"><span className="schedule-kicker">Your schedule</span><h2>{occasion}</h2><p><MapPin size={14} aria-hidden="true" /> {config.city} <span>·</span> <Users size={14} aria-hidden="true" /> {config.guestCount} guests</p></div>
        <div className="schedule-summary-details" id="schedule-summary-details" data-expanded={expanded}>
          <p className="schedule-mobile-context"><MapPin size={14} aria-hidden="true" /> {config.city} <span> / </span><Users size={14} aria-hidden="true" /> {config.guestCount} guests</p>
          <div className="schedule-summary-date"><CalendarDays size={24} aria-hidden="true" /><div><small>Event day</small><strong>{displayDate(dates.eventDate)}</strong><span>1 event day{duration !== null ? ` · ${duration} ${duration === 1 ? 'day' : 'days'} incl. setup` : ''}</span></div></div>
          <dl className="schedule-summary-list"><div><dt>Setup</dt><dd>{displayDate(dates.setupDate, 'd MMM yyyy')}{validTime(setupTime) && <small>{setupTime}</small>}</dd></div><div><dt>Deposit <b>30%</b></dt><dd>{displayDate(dates.depositDate, 'd MMM yyyy')}</dd></div><div><dt>Midway audit <b>40%</b></dt><dd>{displayDate(dates.auditDate, 'd MMM yyyy')}</dd></div><div><dt>Final release <b>30%</b></dt><dd>{displayDate(dates.releaseDate, 'd MMM yyyy')}</dd></div></dl>
          <p className="schedule-summary-note">{config.services.length} service {config.services.length === 1 ? 'category' : 'categories'} selected. Payment milestones are estimates.</p>
          {allDatesSet && dates.setupDate === dates.eventDate && <p className="schedule-summary-note">Setup and event share a date. Confirm sufficient preparation time with the venue.</p>}
        </div>
        {issues.length > 0 && <div className="schedule-conflicts" role="alert"><Info size={17} aria-hidden="true" /><div><strong>Review your schedule</strong><ul>{issues.map(issue => <li key={issue}>{issue}</li>)}</ul></div></div>}
        <div className="schedule-summary-actions">
          <button type="button" className="schedule-mobile-toggle" aria-expanded={expanded} aria-controls="schedule-summary-details" onClick={() => setExpanded(value => !value)}><strong>{displayDate(dates.eventDate, 'd MMM yyyy')}</strong><small>{occasion} · {duration !== null ? `${duration}d incl. setup` : 'Review dates'} <ChevronDown size={14} aria-hidden="true" /></small></button>
          <div className="schedule-action-buttons"><Button variant="secondary" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" /> Back</Button><Button disabled={issues.length > 0} busy={loading} onClick={onContinue}>{loading ? 'Loading…' : 'Continue'} <ArrowRight size={17} aria-hidden="true" /></Button></div>
          <p>Next: Vendor circle</p>
        </div>
      </aside>
    </div>
  </div>;
}
