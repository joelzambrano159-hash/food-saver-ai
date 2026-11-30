import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Sparkles, Upload, Link2, RotateCcw, Search, Loader2, RefreshCw } from 'lucide-react';
import { FoundPhoto, ImageSuggestion, fileToDataUrl, searchProductPhotos } from '../Utils/productImage';

interface ProductImagePickerProps {
  /** Nombre que se está escribiendo: con él se busca la foto en internet. */
  name: string;
  /** Avisa qué foto encontrada quedó elegida (null = ninguna, se usa el ícono). */
  onAutoChange: (src: string | null) => void;
  /** Sugerencia automática según el nombre y la categoría que se están escribiendo. */
  suggestion: ImageSuggestion;
  /** Imagen que ya tenía el producto si es un lote adicional de uno existente. */
  inheritedSrc?: string | null;
  /** Foto propia elegida por el usuario (URL o archivo). null = usar la automática. */
  custom: string | null;
  onChange: (custom: string | null) => void;
}

// Imagen del producto: se completa sola a partir del nombre. Subir una foto o pegar
// una URL queda como opción para productos muy específicos.
export const ProductImagePicker: React.FC<ProductImagePickerProps> = ({
  name,
  onAutoChange,
  suggestion,
  inheritedSrc,
  custom,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [urlText, setUrlText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Búsqueda inteligente de la foto por el nombre (con pausa al escribir).
  const [photos, setPhotos] = useState<FoundPhoto[]>([]);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [searching, setSearching] = useState(false);
  const [useIcon, setUseIcon] = useState(false);
  const skip = !!custom || !!inheritedSrc;
  const label = suggestion.recognized ? suggestion.label : null;

  useEffect(() => {
    setPhotos([]);
    setPhotoIdx(0);
    setUseIcon(false);
    if (skip || name.trim().length < 3) {
      setSearching(false);
      return;
    }
    setSearching(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const found = await searchProductPhotos(name, label, ctrl.signal);
        if (!ctrl.signal.aborted) setPhotos(found);
      } catch {
        /* sin internet o bloqueado: se queda el ícono */
      } finally {
        if (!ctrl.signal.aborted) setSearching(false);
      }
    }, 600);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [name, label, skip]);

  const photo = !skip && !useIcon ? photos[photoIdx] ?? null : null;

  useEffect(() => {
    onAutoChange(photo ? photo.src : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo?.src]);

  const shown = custom ?? inheritedSrc ?? photo?.src ?? suggestion.src;
  const badge = custom
    ? { icon: <ImagePlus className="w-3 h-3" />, text: 'Foto propia', cls: 'bg-blue-50 text-blue-700' }
    : inheritedSrc
    ? { icon: <Sparkles className="w-3 h-3" />, text: 'Misma imagen del producto existente', cls: 'bg-emerald-50 text-emerald-700' }
    : searching
    ? { icon: <Loader2 className="w-3 h-3 animate-spin" />, text: 'Buscando la imagen…', cls: 'bg-slate-100 text-slate-600' }
    : photo
    ? { icon: <Search className="w-3 h-3" />, text: `Foto encontrada · ${photo.title}`, cls: 'bg-emerald-50 text-emerald-700' }
    : {
        icon: <Sparkles className="w-3 h-3" />,
        text: suggestion.recognized ? `Imagen automática · ${suggestion.label}` : `Imagen según la categoría · ${suggestion.label}`,
        cls: 'bg-emerald-50 text-emerald-700',
      };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      setError(null);
      onChange(await fileToDataUrl(f));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la imagen.');
    }
  };

  const applyUrl = () => {
    const u = urlText.trim();
    if (!/^https?:\/\/\S+$/i.test(u)) {
      setError('Pega una dirección que empiece con http:// o https://');
      return;
    }
    setError(null);
    onChange(u);
    setUrlText('');
  };

  return (
    <div>
      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">Imagen del producto</label>
      <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-3">
        <img
          src={shown}
          alt="Vista previa del producto"
          className="w-16 h-16 rounded-xl object-cover bg-white border border-slate-100 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${badge.cls}`}>
            {badge.icon}
            <span className="truncate">{badge.text}</span>
          </span>
          <p className="text-[11px] text-slate-400 mt-1 leading-snug">
            {photo
              ? 'Buscada automáticamente por el nombre. Si no es la correcta, prueba otra o usa tu propia foto.'
              : 'Se completa sola según el nombre que escribes. Cámbiala solo si es un producto muy específico.'}
          </p>
          <div className="flex items-center gap-3 mt-1.5">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="text-[11px] font-semibold text-green-700 hover:text-green-800 cursor-pointer"
            >
              {open ? 'Ocultar opciones' : 'Usar mi propia foto'}
            </button>
            {photo && photos.length > 1 && (
              <button
                type="button"
                onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Otra imagen
              </button>
            )}
            {photo && (
              <button
                type="button"
                onClick={() => setUseIcon(true)}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                Usar ícono
              </button>
            )}
            {custom && (
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Volver a la automática
              </button>
            )}
          </div>
        </div>
      </div>

      {open && (
        <div className="mt-2 space-y-2 bg-white border border-slate-200 rounded-2xl p-3">
          <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Subir una foto desde el equipo
          </button>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={urlText}
                onChange={(e) => setUrlText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    applyUrl();
                  }
                }}
                placeholder="o pega la dirección (URL) de una imagen"
                className="w-full bg-slate-50 pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:border-green-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={applyUrl}
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-700 cursor-pointer"
            >
              Usar
            </button>
          </div>
          {error && <p className="text-[11px] text-red-600">{error}</p>}
        </div>
      )}
    </div>
  );
};
