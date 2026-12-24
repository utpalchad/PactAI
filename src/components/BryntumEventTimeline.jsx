import React, { useEffect, useMemo, useRef } from 'react';
import { addDays, addHours, format, isSameDay, parseISO } from 'date-fns';
import { CalendarDays } from 'lucide-react';
import { Button } from './ui/index.jsx';
import { BryntumScheduler } from '@bryntum/scheduler-react-community';
import '@bryntum/scheduler-community/scheduler.css';
import '@bryntum/scheduler-community/stockholm-light.css';
import '@bryntum/core-community/fontawesome/css/fontawesome.css';
import '@bryntum/core-community/fontawesome/css/solid.css';

const SAMPLE_RESOURCES = [
  { id: 'plan', name: 'Payment milestones' },
  { id: 'venue', name: 'Venue' },
  { id: 'catering', name: 'Catering' },
  { id: 'floral', name: 'Floral & decor' },
  { id: 'photo', name: 'Photo & video' },
  { id: 'sound', name: 'Sound & lighting' },
  { id: 'live', name: 'Live entertainment' },
  { id: 'security', name: 'Event security' },
  { id: 'rentals', name: 'Luxury rentals' }
];

const COLORS = { payment: '#A27B22', setup: '#67856B', event: '#143326' };
const dateAt = (value, time) => `${value}T${time}:00`;
const dateOf = value => parseISO(`${value}T12:00:00`);
const minDate = values => values.map(dateOf).sort((a, b) => a - b)[0];
const maxDate = values => values.map(dateOf).sort((a, b) => b - a)[0];

export default function BryntumEventTimeline({ dates, setupTime = '09:00' }) {
  const schedulerRef = useRef(null);
  const schedulerProps = useMemo(() => {
    const eventDate = dates.eventDate;
    const setupStart = dateAt(dates.setupDate, setupTime);
    // Keep the existing 18:00 sample end when possible. A later start needs a
    // positive-length preview bar, so show an illustrative one-hour slot.
    const setupEnd = setupTime < '18:00' ? dateAt(dates.setupDate, '18:00') : format(addHours(parseISO(setupStart), 1), "yyyy-MM-dd'T'HH:mm:ss");
    const milestones = [
      { id: 'milestone-deposit', resourceId: 'plan', name: 'Deposit · 30%', startDate: dateAt(dates.depositDate, '10:00'), endDate: dateAt(dates.depositDate, '13:00'), eventColor: COLORS.payment },
      { id: 'milestone-audit', resourceId: 'plan', name: 'Midway audit · 40%', startDate: dateAt(dates.auditDate, '11:00'), endDate: dateAt(dates.auditDate, '14:00'), eventColor: COLORS.payment },
      { id: 'setup-venue', resourceId: 'venue', name: 'Venue access & setup', startDate: setupStart, endDate: setupEnd, eventColor: COLORS.setup },
      { id: 'setup-floral', resourceId: 'floral', name: 'Floral installation', startDate: dateAt(dates.setupDate, '09:00'), endDate: dateAt(dates.setupDate, '17:00'), eventColor: COLORS.setup },
      { id: 'setup-av', resourceId: 'sound', name: 'Sound & lighting rig', startDate: dateAt(dates.setupDate, '08:00'), endDate: dateAt(dates.setupDate, '18:00'), eventColor: COLORS.setup },
      { id: 'setup-rentals', resourceId: 'rentals', name: 'Furniture & luxury rentals', startDate: dateAt(dates.setupDate, '10:00'), endDate: dateAt(dates.setupDate, '16:00'), eventColor: COLORS.setup },
      ...[
        ['venue', 'Venue handover'], ['catering', 'Catering service'], ['floral', 'Event styling'],
        ['photo', 'Photo & video coverage'], ['sound', 'Live production'], ['live', 'Live performances'],
        ['security', 'Guest & event security'], ['rentals', 'Rental operations']
      ].map(([resourceId, name]) => ({
        id: `event-${resourceId}`, resourceId, name,
        startDate: dateAt(eventDate, '10:00'), endDate: dateAt(eventDate, '23:00'),
        eventColor: COLORS.event
      })),
      { id: 'milestone-release', resourceId: 'plan', name: 'Final release · 30%', startDate: dateAt(dates.releaseDate, '10:00'), endDate: dateAt(dates.releaseDate, '13:00'), eventColor: COLORS.payment }
    ];
    return {
      resources: SAMPLE_RESOURCES,
      events: milestones,
      columns: [{ type: 'resourceInfo', text: 'Service / milestone', field: 'name', width: 194, showEventCount: false }],
      startDate: addDays(minDate(Object.values(dates)), -2),
      endDate: addDays(maxDate(Object.values(dates)), 2),
      viewPreset: 'dayAndWeek',
      rowHeight: 44,
      barMargin: 6,
      eventStyle: 'filled',
      readOnly: true,
      height: 490
    };
  }, [dates.depositDate, dates.auditDate, dates.setupDate, dates.eventDate, dates.releaseDate, setupTime]);

  useEffect(() => {
    // Position the initial preview at the selected occasion, with the earlier
    // milestones still reachable by scrolling the time axis.
    const frame = requestAnimationFrame(() => schedulerRef.current?.instance?.scrollToDate(dateOf(dates.eventDate), { block: 'center', animate: false }));
    return () => cancelAnimationFrame(frame);
  }, [dates.eventDate]);

  function jumpToEvent() {
    schedulerRef.current?.instance?.scrollToDate(dateOf(dates.eventDate), { block: 'center', animate: false });
  }

  return <div className="pactai-bryntum-timeline" aria-label="Sample service schedule">
    <div className="schedule-bryntum-toolbar"><div><strong>Resource timeline</strong><small>8 sample service tracks · {format(dateOf(dates.eventDate), 'd MMM yyyy')}</small></div><Button variant="secondary" onClick={jumpToEvent}><CalendarDays size={16} aria-hidden="true" /> Event day</Button></div>
    <div className="schedule-bryntum-legend"><span><i data-kind="payment" /> Payment</span><span><i data-kind="setup" /> Setup</span><span><i data-kind="event" /> Event service</span></div>
    <p className="schedule-scroll-hint">Scroll the timeline horizontally to explore dates and sample activity bars.</p>
    <div className="schedule-bryntum-scroll" role="region" aria-label="Scrollable resource timeline" tabIndex={0}>
      <div className="schedule-bryntum-inner"><BryntumScheduler ref={schedulerRef} {...schedulerProps} /></div>
    </div>
    <details className="schedule-service-details">
      <summary>View sample service activity times</summary>
      <ul>{schedulerProps.events.filter(event => event.resourceId !== 'plan').map(event => {
        const start = parseISO(event.startDate);
        const end = parseISO(event.endDate);
        return <li key={event.id}><strong>{event.name}</strong><span>{format(start, 'd MMM, HH:mm')} to {format(end, isSameDay(start, end) ? 'HH:mm' : 'd MMM, HH:mm')}</span></li>;
      })}</ul>
    </details>
  </div>;
}
