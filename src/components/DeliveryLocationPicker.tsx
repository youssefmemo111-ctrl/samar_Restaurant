import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Crosshair, Loader2, MapPin, Search } from 'lucide-react';
import { TRANSLATIONS, type Language } from '../i18n';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

// Default center: Zamalek / Cairo SAMMAR Flagship
export const DEFAULT_DELIVERY_CENTER: LatLngPoint = {
  lat: 30.0609,
  lng: 31.2197,
};

interface DeliveryLocationPickerProps {
  lang: Language;
  position: LatLngPoint;
  onChangePosition: (next: LatLngPoint) => void;
  onSelectAddressText: (formattedAddress: string) => void;
}

interface InnerMapPickerProps extends DeliveryLocationPickerProps {}

function notifyIfQuotaExceeded(err: unknown) {
  const msg = String(err instanceof Error ? err.message : err);
  if (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429') ||
    msg.includes('Quota')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

function InnerMapPicker({
  lang,
  position,
  onChangePosition,
  onSelectAddressText,
}: InnerMapPickerProps) {
  const t = TRANSLATIONS[lang];
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const apiStatus = useApiLoadingStatus();

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  useEffect(() => {
    if (!placesLib || !searchQuery.trim()) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }
        setSearching(true);
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: searchQuery.trim(),
          sessionToken: sessionTokenRef.current,
          includedRegionCodes: ['eg'],
          language: lang,
        });
        if (!cancelled) {
          setSuggestions(res.suggestions || []);
        }
      } catch (err) {
        notifyIfQuotaExceeded(err);
        if (!cancelled) {
          setSuggestions([]);
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, searchQuery, lang]);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['formattedAddress', 'location'],
        });

        const loc = place.location;
        if (loc) {
          const next = { lat: loc.lat(), lng: loc.lng() };
          onChangePosition(next);
          map?.panTo(next);
          map?.setZoom(16);
        }

        const addr = place.formattedAddress || suggestion.placePrediction.text.text;
        if (addr) {
          onSelectAddressText(addr);
        }

        setSearchQuery('');
        setSuggestions([]);
        sessionTokenRef.current = null;
      } catch (err) {
        notifyIfQuotaExceeded(err);
      }
    },
    [placesLib, map, onChangePosition, onSelectAddressText]
  );

  const handleLocateMe = () => {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError(t.cart.gpsDenied);
      return;
    }

    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        onChangePosition(next);
        map?.panTo(next);
        map?.setZoom(16);
        setLocatingGps(false);
      },
      () => {
        setGpsError(t.cart.gpsDenied);
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="p-3 rounded-lg bg-[#FFFFFF] border border-[#E4DDD3] text-xs text-[#5C4D44] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span>{t.cart.gpsDenied}</span>
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locatingGps}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#231914] text-white text-[11px] font-semibold cursor-pointer shrink-0"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{locatingGps ? t.cart.locatingBtn : t.cart.locateMeBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {/* Place Autocomplete Search Input */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[#5C4D44] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.cart.searchAddressPlaceholder}
          className="w-full ps-9 pe-8 py-2 rounded-lg bg-[#FFFFFF] border border-[#E4DDD3] text-xs text-[#231914] focus:outline-none focus:border-[#9A5B25]"
        />
        {searching && (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A5B25] absolute end-3 top-1/2 -translate-y-1/2" />
        )}

        {suggestions.length > 0 && (
          <ul className="absolute z-20 inset-x-0 top-full mt-1 bg-[#FFFFFF] border border-[#E4DDD3] rounded-lg shadow-lg max-h-44 overflow-y-auto divide-y divide-[#E4DDD3]/60">
            {suggestions.map((sug, index) => (
              <li key={index}>
                <button
                  type="button"
                  onClick={() => void handleSelectSuggestion(sug)}
                  className="w-full text-start px-3 py-2 text-xs text-[#231914] hover:bg-[#FAF8F5] transition-colors flex items-start gap-2 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#9A5B25] shrink-0 mt-0.5" />
                  <span>{sug.placePrediction?.text.text}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Locate Me & Coordinates Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locatingGps}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#231914] text-white text-xs font-semibold hover:bg-[#9A5B25] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {locatingGps ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Crosshair className="w-3.5 h-3.5" />
          )}
          <span>{locatingGps ? t.cart.locatingBtn : t.cart.locateMeBtn}</span>
        </button>

        <span className="text-[11px] font-mono tabular-nums text-[#5C4D44]">
          {t.cart.coordsLabel} {position.lat.toFixed(4)}, {position.lng.toFixed(4)}
        </span>
      </div>

      {gpsError && <p className="text-[11px] text-red-700">{gpsError}</p>}

      {/* Interactive Google Map with explicit height & AdvancedMarker */}
      <div className="h-52 w-full rounded-lg overflow-hidden border border-[#E4DDD3] bg-[#F2EDE6]">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={position}
          defaultZoom={14}
          gestureHandling="greedy"
          disableDefaultUI={true}
          zoomControl={true}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          onClick={(ev) => {
            if (ev.detail.latLng) {
              onChangePosition({
                lat: Number(ev.detail.latLng.lat.toFixed(6)),
                lng: Number(ev.detail.latLng.lng.toFixed(6)),
              });
            }
          }}
          style={{ width: '100%', height: '100%' }}
        >
          <AdvancedMarker
            position={position}
            draggable={true}
            onDragEnd={(ev) => {
              if (ev.latLng) {
                onChangePosition({
                  lat: Number(ev.latLng.lat().toFixed(6)),
                  lng: Number(ev.latLng.lng().toFixed(6)),
                });
              }
            }}
          >
            <Pin background="#9A5B25" borderColor="#231914" glyphColor="#FAF8F5" />
          </AdvancedMarker>
        </GoogleMap>
      </div>

      <p className="text-[11px] text-[#5C4D44]">{t.cart.mapPinHint}</p>
    </div>
  );
}

export function DeliveryLocationPicker(props: DeliveryLocationPickerProps) {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';
  const t = TRANSLATIONS[props.lang];

  if (!apiKey) {
    return (
      <div className="p-3 rounded-lg bg-[#FFFFFF] border border-[#E4DDD3] text-xs text-[#5C4D44]">
        {t.cart.gpsDenied}
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey} language={props.lang} region="EG">
      <InnerMapPicker {...props} />
    </APIProvider>
  );
}
