import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { LocationPicker } from '../map/IssueMap.jsx';
import Icon from '../common/Icon.jsx';
import { CATEGORIES } from '../../utils/constants.js';

export default function IssueForm({ onSubmit, submitting, serverErrors = {} }) {
  const [form, setForm] = useState({ title: '', description: '', category: '', location: '', area: '' });
  const [coords, setCoords] = useState(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [errors, setErrors] = useState({});
  const autoFill = useRef(true); // true until the person types their own address

  const set = (k) => (e) => {
    if (k === 'location') autoFill.current = false;
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: '' }));
  };

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  // Best-effort address lookup from the pin (OpenStreetMap Nominatim). Failure is harmless.
  const pick = async (c) => {
    setCoords(c);
    setErrors((er) => ({ ...er, coords: '' }));
    if (!autoFill.current) return;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${c.lat}&lon=${c.lng}`);
      const d = await res.json();
      const a = d.address || {};
      const area = a.suburb || a.neighbourhood || a.city_district || a.village || a.town || a.city || '';
      setForm((f) => ({ ...f, location: (d.display_name || '').split(',').slice(0, 3).join(',').trim() || f.location, area: area || f.area }));
    } catch {
      /* ignore */
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return toast.error('Your browser does not support location access');
    navigator.geolocation.getCurrentPosition(
      (p) => pick({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }),
      () => toast.error('Could not read your location. Allow access or click the map instead.'),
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
    if (!coords) er.coords = 'Pin the location on the map';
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
          <input id="location" className={cls('location')} placeholder="Filled in when you pin the map; edit if needed" value={form.location} onChange={set('location')} />
          {err('location') && <p className="field-error">{err('location')}</p>}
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
        <div className="flex items-center justify-between">
          <div>
            <p className="label mb-0">Location on map</p>
            <p className="text-xs text-slate-500">Click the map to drop a pin on the exact spot.</p>
          </div>
          <button type="button" className="btn-secondary" onClick={useMyLocation}><Icon name="crosshair" className="h-4 w-4" />Use my location</button>
        </div>
        <LocationPicker value={coords} onChange={pick} height={340} />
        {coords && <p className="text-xs text-slate-500">Pinned at {coords.lat}, {coords.lng}</p>}
        {err('coords') && <p className="field-error">{err('coords')}</p>}
        <button className="btn-primary mt-auto" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit complaint'}</button>
      </div>
    </form>
  );
}
