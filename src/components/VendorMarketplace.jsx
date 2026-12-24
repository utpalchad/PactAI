import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, ImageOff, MapPin, Star, Users } from 'lucide-react';
import { Button, Dialog, EmptyState, ErrorState, Input, Select, Skeleton } from './ui/index.jsx';
import { EVENT_TYPES, SERVICE_META } from '../data/catalog.js';
import './vendor-marketplace.css';

export const matchesCity = (vendor, city) => Boolean(vendor.city?.trim() && vendor.city.trim().toLowerCase() === city.trim().toLowerCase());
const currency = vendor => /^[A-Z]{3}$/.test(String(vendor.currencyCode || '').toUpperCase()) ? vendor.currencyCode.toUpperCase() : 'INR';
const money = (amount, code) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: code, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
const price = vendor => money(vendor.listedPrice, currency(vendor));
const unit = vendor => vendor.pricingUnit || 'Pricing unit not specified';
const location = vendor => vendor.city || 'Location not listed';
const rating = vendor => Number.isFinite(vendor.rating) && vendor.rating >= 0 && vendor.rating <= 5 ? vendor.rating : null;
const serviceLabel = service => SERVICE_META[service]?.label || service;

function VendorPhoto({ vendor }) {
  const [failed, setFailed] = useState(false);
  return <div className="discovery-photo" data-logo={vendor.imageKind === 'logo'}>{vendor.image && !failed ? <img src={vendor.image} alt={`${vendor.name} listing image`} loading="lazy" decoding="async" onError={() => setFailed(true)} /> : <div className="discovery-photo-fallback"><ImageOff size={28} aria-hidden="true" /><span>Photo unavailable</span></div>}</div>;
}

function Location({ vendor, city }) {
  return <span className="discovery-location"><MapPin size={14} aria-hidden="true" />{location(vendor)}{vendor.city && !matchesCity(vendor, city) && <b>Outside your city</b>}</span>;
}

function VendorFacts({ vendor, city }) {
  return <><Location vendor={vendor} city={city} />{rating(vendor) !== null && <span className="discovery-rating"><Star size={15} aria-hidden="true" /> {rating(vendor).toFixed(1)} / 5 listed rating</span>}{vendor.capacity != null && <span className="discovery-location"><Users size={14} aria-hidden="true" /> Capacity: {vendor.capacity}</span>}</>;
}

function VendorCard({ vendor, city, selected, onSelect, onDetails, compared, onCompare, compareFull }) {
  return <article className="discovery-card" data-selected={selected}>
    <div className="discovery-card-visual"><VendorPhoto key={vendor.image} vendor={vendor} />{selected && <span className="discovery-selected"><Check size={14} aria-hidden="true" /> Selected</span>}</div>
    <div className="discovery-card-body"><h3>{vendor.name}</h3><p className="discovery-service-name">{vendor.serviceName}</p><div className="discovery-facts"><VendorFacts vendor={vendor} city={city} /></div>
      <p className="discovery-description">{vendor.blurb || 'Service description not supplied.'}</p><div className="discovery-price"><small>Listed starting price</small><strong>{price(vendor)}</strong><span>{unit(vendor)}</span></div>
      <div className="discovery-card-actions"><Button variant="secondary" onClick={onDetails} aria-haspopup="dialog" aria-label={`View details for ${vendor.name}`}>Details</Button><Button onClick={onSelect} aria-pressed={selected} aria-label={`Select ${vendor.name}, ${vendor.serviceName}`}>{selected ? 'Selected' : 'Select vendor'}{selected && <Check size={15} aria-hidden="true" />}</Button></div>
      <label className="discovery-compare-check"><input type="checkbox" aria-label={`Compare ${vendor.name}, ${vendor.serviceName}`} checked={compared} disabled={!compared && compareFull} onChange={onCompare} /> Compare this listing</label>
    </div>
  </article>;
}

function Comparison({ vendors, city, selected, onSelect }) {
  return <div className="discovery-comparison"><p>Compare public service listings. Prices and availability require vendor confirmation.</p><div className="discovery-table-scroll" tabIndex={0} role="region" aria-label="Vendor comparison table"><table><thead><tr><th scope="col">Listing</th>{vendors.map(v => <th key={v.id} scope="col"><VendorPhoto vendor={v} />{v.name}<small>{v.serviceName}</small></th>)}</tr></thead><tbody>{[
    ['Listed starting price', v => price(v)], ['Pricing unit', unit], ['Location', v => <Location vendor={v} city={city} />], ['Listed rating', v => rating(v) === null ? 'Not listed' : `${rating(v).toFixed(1)} / 5`], ['Capacity', v => v.capacity ?? 'Not listed'], ['Description', v => v.blurb || 'Not supplied']
  ].map(([label, render]) => <tr key={label}><th scope="row">{label}</th>{vendors.map(v => <td key={v.id}>{render(v)}</td>)}</tr>)}<tr><th scope="row">Your choice</th>{vendors.map(v => <td key={v.id}><Button aria-pressed={selected[v.service] === v.id} onClick={() => onSelect(v.service, v.id)}>{selected[v.service] === v.id ? 'Selected' : 'Select'}</Button></td>)}</tr></tbody></table></div></div>;
}

export default function VendorMarketplace({ vendors, selected, onSelect, config, dates, onBack, onContinue, onRetry, marketplaceMessage, marketplaceLoading, marketplaceError, icons }) {
  const [category, setCategory] = useState(config.services[0]);
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [sort, setSort] = useState('local');
  const [compared, setCompared] = useState([]);
  const [modal, setModal] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const activeCategory = config.services.includes(category) ? category : config.services[0];
  const chosen = config.services.map(service => vendors.find(v => v.service === service && v.id === selected[service])).filter(Boolean);
  const totals = chosen.reduce((acc, v) => ({ ...acc, [currency(v)]: (acc[currency(v)] || 0) + v.listedPrice }), {});
  const categoryVendors = vendors.filter(v => v.service === activeCategory);
  const options = categoryVendors.filter(v => {
    const text = [v.name, v.serviceName, v.blurb, v.city].join(' ').toLowerCase();
    return text.includes(query.trim().toLowerCase()) && (cityFilter === 'all' || (cityFilter === 'local' ? matchesCity(v, config.city) : Boolean(v.city && !matchesCity(v, config.city))));
  }).sort((a, b) => {
    if (sort === 'price-asc' || sort === 'price-desc') return currency(a).localeCompare(currency(b)) || (sort === 'price-asc' ? a.listedPrice - b.listedPrice : b.listedPrice - a.listedPrice);
    if (sort === 'name') return a.name.localeCompare(b.name);
    if (sort === 'rating') return (rating(b) ?? -1) - (rating(a) ?? -1);
    return Number(matchesCity(b, config.city)) - Number(matchesCity(a, config.city));
  });
  const comparison = categoryVendors.filter(v => compared.includes(v.id));
  const details = vendors.find(v => v.id === modal);
  const occasion = EVENT_TYPES.find(e => e.id === config.eventType)?.label || 'Your event';
  const date = dates.eventDate ? new Date(`${dates.eventDate}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Date to be set';
  const totalDisplay = Object.entries(totals).map(([code, amount]) => money(amount, code)).join(' + ');
  function changeCategory(service) { setCategory(service); setCompared([]); setModal(null); }
  function resetFilters() { setQuery(''); setCityFilter('all'); setSort('local'); }
  function toggleCompare(id) { setCompared(current => current.includes(id) ? current.filter(item => item !== id) : current.length < 3 ? [...current, id] : current); }
  return <div className="discovery-page"><div className="discovery-layout"><div className="discovery-content">
    <header className="discovery-intro"><span className="discovery-kicker">Your vendor circle</span><h1>Find your <em>people.</em></h1><p>Explore published services and choose the partners to include in your opening proposal.</p><div className="discovery-brief"><strong>{occasion}</strong><span><MapPin size={15} />{config.city}</span><span><CalendarDays size={15} />{date}</span><span><Users size={15} />{config.guestCount} guests</span></div></header>
    <section className="discovery-categories" aria-label="Selected service categories"><h2>Explore your services</h2><div className="discovery-category-list" role="group" aria-label="Service category">{config.services.map(service => {const Icon = icons[service]; const count = vendors.filter(v => v.service === service).length;return <button type="button" key={service} aria-pressed={activeCategory === service} onClick={() => changeCategory(service)}>{Icon && <Icon size={17} aria-hidden="true" />}<span>{serviceLabel(service)}</span><small>{count}</small>{chosen.some(v => v.service === service) && <Check size={14} aria-label="Vendor selected" />}</button>})}</div></section>
    <section className="discovery-results" aria-labelledby="discovery-results-title"><div className="discovery-result-heading"><div><h2 id="discovery-results-title">{serviceLabel(activeCategory || '') || 'Services'}</h2><p>{marketplaceLoading ? 'Finding published listings...' : `${options.length} of ${categoryVendors.length} listings`}</p></div><Button variant="secondary" disabled={comparison.length < 2} aria-haspopup="dialog" onClick={() => setModal('compare')}>Compare ({comparison.length}/3)</Button></div>
    <div className="discovery-filters"><Input label="Search listings" type="search" placeholder="Vendor, service or city" value={query} onChange={e => setQuery(e.target.value)} /><Select label="Location" value={cityFilter} onChange={e => setCityFilter(e.target.value)}><option value="all">All locations</option><option value="local">Your city</option><option value="outside">Outside your city</option></Select><Select label="Sort by" value={sort} onChange={e => setSort(e.target.value)}><option value="local">Local first</option><option value="price-asc">Price low to high (by currency)</option><option value="price-desc">Price high to low (by currency)</option><option value="rating">Listed rating</option><option value="name">Vendor name</option></Select></div>
    {marketplaceLoading ? <div className="discovery-grid" role="status" aria-label="Loading vendor listings">{[1,2,3].map(n => <div className="discovery-placeholder" key={n}><Skeleton /><Skeleton /><Skeleton /></div>)}</div> : marketplaceError ? <ErrorState title="Listings could not be loaded" action={<Button onClick={onRetry}>Try again</Button>}>{marketplaceMessage}</ErrorState> : <><p className="discovery-status" role="status">{marketplaceMessage}</p>{options.length ? <div className="discovery-grid">{options.map(v => <VendorCard key={v.id} vendor={v} city={config.city} selected={selected[v.service] === v.id} onSelect={() => onSelect(v.service, v.id)} onDetails={() => setModal(v.id)} compared={compared.includes(v.id)} onCompare={() => toggleCompare(v.id)} compareFull={compared.length >= 3} />)}</div> : <EmptyState title={categoryVendors.length ? 'No matching listings' : 'No published listings in this category'} action={categoryVendors.length ? <Button variant="secondary" onClick={resetFilters}>Clear filters</Button> : <Button variant="secondary" onClick={onRetry}>Refresh listings</Button>}>{categoryVendors.length ? 'Try a different search or location.' : 'Explore another service or return to your event brief to adjust your service circle.'}</EmptyState>}</>}
    </section></div>
    <aside className="discovery-summary" aria-label="Vendor selection summary"><div className="discovery-summary-heading"><span className="discovery-kicker">Your shortlist</span><h2>{chosen.length} of {config.services.length} services</h2><progress value={chosen.length} max={config.services.length || 1} aria-label="Vendor selection progress" /></div><div className="discovery-summary-details" id="discovery-summary-details" data-expanded={expanded}><ul>{config.services.map(service => {const v = chosen.find(item => item.service === service);return <li key={service}><button type="button" onClick={() => { changeCategory(service); setExpanded(false); document.getElementById('discovery-results-title')?.scrollIntoView({ block: 'start' }); }}><span>{serviceLabel(service)}</span><strong>{v?.name || 'Choose a vendor'}</strong>{v && <small>{price(v)}{!matchesCity(v, config.city) && v.city ? ` / ${v.city}` : ''}</small>}</button>{v && <Check size={16} aria-hidden="true" />}</li>})}</ul><div className="discovery-total"><small>Combined listed prices</small><strong>{totalDisplay || 'No selections yet'}</strong><p>Sum of starting prices only. Units, quantities and final quotes require confirmation. Selection does not book a vendor.</p></div></div><div className="discovery-summary-actions"><button type="button" className="discovery-mobile-toggle" aria-expanded={expanded} aria-controls="discovery-summary-details" onClick={() => setExpanded(v => !v)}><strong>{chosen.length}/{config.services.length} services</strong><small>{totalDisplay || 'Choose vendors'} <ChevronDown size={13} /></small></button><div className="discovery-nav-buttons"><Button variant="secondary" onClick={onBack}><ArrowLeft size={15} /> Back</Button><Button disabled={marketplaceLoading || marketplaceError || !config.services.length || chosen.length !== config.services.length} onClick={onContinue}>Continue <ArrowRight size={16} /></Button></div><p>Next: AI negotiation</p></div></aside></div>
    {modal && <Dialog open onDismiss={() => setModal(null)} title={modal === 'compare' ? `Compare ${serviceLabel(activeCategory)}` : details?.name || 'Vendor details'}>{modal === 'compare' ? <Comparison vendors={comparison} city={config.city} selected={selected} onSelect={onSelect} /> : details && <div className="discovery-detail"><VendorPhoto vendor={details} /><h3>{details.serviceName}</h3><VendorFacts vendor={details} city={config.city} /><p>{details.blurb || 'Service description not supplied.'}</p><div className="discovery-price"><small>Listed starting price</small><strong>{price(details)}</strong><span>{unit(details)}</span></div><p>Contact the vendor to confirm availability, scope and final price.</p><Button onClick={() => {onSelect(details.service, details.id);setModal(null)}}>{selected[details.service] === details.id ? 'Keep selection' : 'Select vendor'}</Button></div>}</Dialog>}
  </div>;
}
