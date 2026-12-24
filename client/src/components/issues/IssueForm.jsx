import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { LocationPicker } from '../map/IssueMap.jsx';
import { Nearby } from './Extras.jsx';
import Icon from '../common/Icon.jsx';
import { CATEGORIES, DEFAULT_CENTER } from '../../utils/constants.js';

const areaFrom = (a = {}) => a.suburb || a.neighbourhood || a.city_district || a.village || a.town || a.city || '';
const shortName = (name = '') => name.split(',').slice(0, 4).join(',').trim();

export default function IssueForm({ onSubmit, submitting, serverErrors = {} }) {
  const [form, setForm] = useState({ title: '', description: '', category: '', location: '', area: '' });
  const [coords, setCoords] = useState(null);
  const [results, setResults] = useState(null); // null = no search yet, [] = nothing found
  const [searching, setSearching] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [errors, setErrors] = useState({});
  const autoFill = useRef(true); // true while the address text may be replaced by map actions

  const set = (k) => (e) => {
    if (k === 'location') {
      autoFill.current = false; // the person is typing their own address
      setResults(null);
    }
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: '' }));
  };

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  // Map click / drag / "my location": the pin is the truth, so look up the address for it
  const pick = async (c) => {
    setCoords(c);
    setResults(null);
    setErrors((er) => ({ ...er, coords: '' }));
    if (!autoFill.current) return;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${c.lat}&lon=${c.lng}`);
      const d = await res.json();
      setForm((f) => ({ ...f, location: shortName(d.display_name) || f.location, area: areaFrom(d.address) || f.area }));
    } catch {
      /* the address is optional help; ignore failures */
    }
  };

  // Typed address -> candidate places (OpenStreetMap Nominatim), biased towards the default map area
  const search = async () => {
    const q = form.location.trim();
    if (q.length < 3) return toast.error('Type an address with the city name, then press Find on map');
    setSearching(true);
    setResults(null);
    try {
      const [lat, lng] = DEFAULT_CENTER;
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(q)}&viewbox=${lng - 1},${lat + 1},${lng + 1},${lat - 1}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('search failed');
      setResults(await res.json());
    } catch {
      toast.error('Address search is not available right now. Click the map to place the pin instead.');
    } finally {
      setSearching(false);
    }
  };

  const choose = (r) => {
    autoFill.current = true; // from now on the pin keeps the address in sync
    setCoords({ lat: +Number(r.lat).toFixed(6), lng: +Number(r.lon).toFixed(6) });
    setForm((f) => ({ ...f, location: shortName(r.display_name), area: areaFrom(r.address) || f.area }));
    setErrors((er) => ({ ...er, location: '', coords: '' }));
    setResults(null);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return toast.error('Your browser does not support location access');
    navigator.geolocation.getCurrentPosition(
      (p) => pick({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }),
      () => toast.error('Could not read your location. Search the address or click the map instead.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const onFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) return setErrors((er) => ({ ...er, image: 'Choose an image file' }));
    if (f.size > 5 * 1024 * 1024) return setErrors((er) => ({ ...er, image: 'Image must be 5MB or smaller' }));
    setErrors((er) => ({ ...er, image: '' }));
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const validate = () => {
    const er = {};
    if (form.title.trim().length < 5 || form.title.trim().length > 100) er.title = 'Title must be 5-100 characters';
    if (form.description.trim().length < 10 || form.description.trim().length > 1000) er.description = 'Description must be 10-1000 characters';
    if (!form.category) er.category = 'Select a category';
    if (!form.location.trim()) er.location = 'Enter the address or landmark';
    if (!coords) er.coords = 'Pin the location on the map (search the address or click the map)';
    return er;
  };

  const submit = (e) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) return toast.error('Please fix the highlighted fields');
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v.trim()));
    fd.append('latitude', coords.lat);
    fd.append('longitude', coords.lng);
    if (file) fd.append('image', file);
    onSubmit(fd);
  };

  const err = (k) => errors[k] || serverErrors[k];
  const cls = (k) => `input ${err(k) ? 'input-error' : ''}`;

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2" noValidate>
      <div className="card space-y-4 p-6">
        <div>
          <label className="label" htmlFor="title">Title</label>
          <input id="title" className={cls('title')} placeholder="e.g. Deep pothole near the bus stop" value={form.title} onChange={set('title')} />
          {err('title') && <p className="field-error">{err('title')}</p>}
        </div>
        <div>
          <label className="label" htmlFor="category">Category</label>
          <select id="category" className={cls('category')} value={form.category} onChange={set('category')}>
            <option value="">Select a category</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          {err('category') && <p className="field-error">{err('category')}</p>}
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" rows={4} className={cls('description')} placeholder="What is wrong, how long has it been there, and is anyone at risk?" value={form.description} onChange={set('description')} />
          <div className="flex justify-between">{err('description') ? <p className="field-error">{err('description')}</p> : <span />}<span className="mt-1 text-xs text-slate-400">{form.description.length}/1000</span></div>
        </div>

        <div>
          <label className="label" htmlFor="location">Address or landmark</label>
          <div className="flex gap-2">
            <input
              id="location"
              className={cls('location')}
              placeholder="Street, area, city (e.g. Madhapur, Hyderabad)"
              value={form.location}
              onChange={set('location')}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } }}
            />
            <button type="button" className="btn-secondary flex-none" onClick={search} disabled={searching}>
              <Icon name="search" className="h-4 w-4" />{searching ? 'Searching...' : 'Find on map'}
            </button>
          </div>
          {err('location') && <p className="field-error">{err('location')}</p>}
          <p className="mt-1 text-xs text-slate-400">Include the city name, then press Enter or Find on map. You can drag the pin to fine-tune it.</p>

          {results && (
            <div className="mt-2 overflow-hidden rounded-lg border border-slate-200 bg-white" role="listbox" aria-label="Address matches">
              {results.length === 0 ? (
                <p className="p-3 text-sm text-slate-500">No match found. Add the city name, try a nearby landmark, or click the map.</p>
              ) : (
                <>
                  <p className="border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500">Choose the correct place</p>
                  {results.map((r) => (
                    <button type="button" key={r.place_id} role="option" onClick={() => choose(r)} className="flex w-full items-start gap-2 border-b border-slate-100 px-3 py-2 text-left text-sm last:border-0 hover:bg-brand-50">
                      <Icon name="pin" className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                      <span>{r.display_name}</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="label" htmlFor="area">Area / locality <span className="font-normal text-slate-400">(optional)</span></label>
          <input id="area" className="input" placeholder="e.g. Madhapur" value={form.area} onChange={set('area')} />
        </div>
        <div>
          <span className="label">Photo <span className="font-normal text-slate-400">(optional, up to 5MB)</span></span>
          <label className="flex cursor-pointer items-center gap-4 rounded-lg border border-dashed border-slate-300 p-3 hover:border-brand-500">
            {preview ? <img src={preview} alt="Selected" className="h-16 w-16 rounded-lg object-cover" /> : <span className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-100 text-slate-400"><Icon name="image" className="h-7 w-7" /></span>}
            <span className="text-sm text-slate-600">{file ? file.name : 'Choose a photo of the problem'}</span>
            <input type="file" accept="image/*" className="sr-only" onChange={onFile} />
          </label>
          {err('image') && <p className="field-error">{err('image')}</p>}
        </div>
      </div>

      <div className="card flex flex-col gap-4 p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="label mb-0">Location on map</p>
            <p className="text-xs text-slate-500">Search an address, click the map, or drag the pin.</p>
          </div>
          <button type="button" className="btn-secondary flex-none" onClick={useMyLocation}><Icon name="crosshair" className="h-4 w-4" />Use my location</button>
        </div>
        <LocationPicker value={coords} onChange={pick} height={340} />
        {coords && <p className="text-xs text-slate-500">Pinned at {coords.lat}, {coords.lng}</p>}
        {err('coords') && <p className="field-error">{err('coords')}</p>}
        <Nearby category={form.category} coords={coords} />
        <button className="btn-primary mt-auto" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit complaint'}</button>
      </div>
    </form>
  );
}