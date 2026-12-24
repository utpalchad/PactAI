import React, { useState } from 'react';
import { ArrowRight, Check, MapPin, Plus, Sparkles, Users, Wallet } from 'lucide-react';
import { Button, Input, Tabs } from './ui/index.jsx';
import { EVENT_TYPES, SERVICE_META, formatMoney } from '../data/catalog.js';
import './event-composer.css';

const GROUPS = [
  { id: 'Wedding & ceremonies', label: 'Weddings and ceremonies' },
  { id: 'Family & social', label: 'Family and social' },
  { id: 'Corporate & professional', label: 'Corporate and professional' }
];

function Photo({ src }) {
  const [failed, setFailed] = useState(false);
  const photoId = new URL(src).pathname.slice(1);
  const localPhoto = import.meta.env.BASE_URL + 'event-photos/' + photoId + '.jpg';
  return <span className="composer-photo" aria-hidden="true">
    {failed ? <Sparkles size={28} /> : <img src={localPhoto} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />}
  </span>;
}

function SectionHeading({ id, number, title, description }) {
  return <div className="composer-section-heading">
    <span className="composer-section-number">{number}</span>
    <div><h2 id={id}>{title}</h2><p>{description}</p></div>
  </div>;
}

export default function EventComposer({ config, setConfig, next, icons }) {
  const occasion = EVENT_TYPES.find(event => event.id === config.eventType);
  const [group, setGroup] = useState(occasion?.group || GROUPS[0].id);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const guests = Number(config.guestCount);
  const budget = Number(config.budget);
  const guestValid = Number.isInteger(guests) && guests >= 1 && guests <= 5000;
  const budgetValid = Number.isFinite(budget) && budget >= 100;
  const valid = Boolean(occasion && config.services.length && guestValid && config.city.trim() && budgetValid);
  const tier = config.services.length >= 3 ? 'Mega-bundle' : config.services.length === 2 ? 'Bundle bargain' : 'Standard';
  const update = (field, value) => setConfig(current => ({ ...current, [field]: value }));
  const toggle = service => setConfig(current => ({ ...current, services: current.services.includes(service)
    ? current.services.filter(item => item !== service) : [...current.services, service] }));
  const items = GROUPS.map(category => ({ ...category, content: <div className="composer-occasion-grid">
    {EVENT_TYPES.filter(event => event.group === category.id).map(event => <button key={event.id} type="button"
      className="composer-occasion" aria-pressed={config.eventType === event.id} onClick={() => update('eventType', event.id)}>
      <Photo src={event.photo} />
      <span className="composer-occasion-shade" />
      <span className="composer-choice-check" aria-hidden="true">{config.eventType === event.id && <Check size={16} />}</span>
      <span className="composer-occasion-copy"><strong>{event.label}</strong><small>{event.detail}</small></span>
    </button>)}
  </div> }));

  return <div className="composer">
    <div className="composer-layout">
      <div className="composer-content">
        <div className="composer-intro"><span className="composer-kicker"><Sparkles size={15} /> Your event begins here</span>
          <h1>Make it an <em>occasion.</em></h1>
          <p>Set the scene, choose your people and tell us what you have in mind. We’ll bring the details together.</p>
        </div>
        <section className="composer-section" aria-labelledby="composer-occasion-heading">
          <SectionHeading id="composer-occasion-heading" number="01" title="What are we celebrating?" description="Choose the occasion that feels right for your gathering." />
          <Tabs label="Occasion categories" items={items} value={group} onChange={setGroup} />
        </section>
        <section className="composer-section" aria-labelledby="composer-services-heading">
          <SectionHeading id="composer-services-heading" number="02" title="Curate your service circle" description="Select every service you need. Your bundle grows with each choice." />
          <div className="composer-service-grid">
            {Object.entries(SERVICE_META).map(([key, meta]) => {
              const Icon = icons[key] || Sparkles;
              const active = config.services.includes(key);
              return <button type="button" key={key} className="composer-service" aria-pressed={active} onClick={() => toggle(key)}>
                <Photo src={meta.photo} />
                <span className="composer-choice-check" aria-hidden="true">{active ? <Check size={16} /> : <Plus size={16} />}</span>
                <span className="composer-service-copy"><span className="composer-service-icon"><Icon size={19} aria-hidden="true" /></span><strong>{meta.label}</strong><small>{meta.short}</small></span>
              </button>;
            })}
          </div>
        </section>
        <section className="composer-section" aria-labelledby="composer-details-heading">
          <SectionHeading id="composer-details-heading" number="03" title="The finer details" description="A few essentials to help shape the right experience for your guests." />
          <div className="composer-fields">
            <Input label="Guest count" type="number" min="1" max="5000" required value={config.guestCount} onChange={e => update('guestCount', e.target.value)} error={!guestValid ? 'Enter a whole number from 1 to 5,000.' : undefined} />
            <Input label="City" required value={config.city} onChange={e => update('city', e.target.value)} error={!config.city.trim() ? 'Enter your event city.' : undefined} />
            <label className="composer-vision">Event vision<textarea rows="4" value={config.vision} onChange={e => update('vision', e.target.value)} placeholder="A candlelit garden celebration with thoughtful details…" /></label>
            <Input label="Maximum target budget (INR)" type="number" min="100" required value={config.budget} onChange={e => update('budget', e.target.value)} error={!budgetValid ? 'Enter a budget of at least ₹100.' : undefined} />
          </div>
        </section>
      </div>
      <aside className="composer-summary" aria-label="Event summary">
        <div className="composer-summary-heading"><span className="composer-kicker">Your event brief</span><h2>{occasion?.label || 'Your occasion'}</h2><span className="composer-tier"><Sparkles size={13} /> {tier}</span></div>
        <div className="composer-summary-details" id="composer-summary-details" data-expanded={mobileExpanded}>
          <dl><div><dt><Users size={16} /> Guests</dt><dd>{guestValid ? guests.toLocaleString('en-IN') : '—'}</dd></div>
            <div><dt><MapPin size={16} /> Location</dt><dd>{config.city.trim() || '—'}</dd></div>
            <div><dt><Wallet size={16} /> Budget</dt><dd>{budgetValid ? formatMoney(budget) : '—'}</dd></div></dl>
          <div className="composer-summary-services"><h3>Services <span>{config.services.length}</span></h3><ul>{config.services.map(key => <li key={key}><Check size={13} />{SERVICE_META[key].label}</li>)}</ul>{!config.services.length && <p>Choose at least one service.</p>}</div>
        </div>
        <div className="composer-summary-action">
          <button type="button" className="composer-mobile-toggle" aria-expanded={mobileExpanded} aria-controls="composer-summary-details" onClick={() => setMobileExpanded(current => !current)}><strong>{occasion?.label || 'Your occasion'}</strong><small>{config.services.length} services · {budgetValid ? formatMoney(budget) : 'Add budget'} {mobileExpanded ? '▴' : '▾'}</small></button>
          <Button disabled={!valid} className="composer-continue" onClick={next}>Continue <ArrowRight size={17} /></Button>
          <p className="composer-next-note">{valid ? 'Next: Dates & milestones' : 'Complete the required details and select a service.'}</p>
        </div>
      </aside>
    </div>
  </div>;
}
