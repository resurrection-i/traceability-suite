import { useEffect, useRef, useState } from 'react';
import { MapPin, X } from 'lucide-react';

const BAIDU_MAP_AK = import.meta.env.VITE_BAIDU_MAP_AK || '';

const loadBaiduMap = () =>
  new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('Browser environment is required'));
      return;
    }

    if (window.BMapGL) {
      resolve(window.BMapGL);
      return;
    }

    const callbackName = `onBMapPickerLoaded_${Date.now()}`;
    window[callbackName] = () => {
      resolve(window.BMapGL);
      delete window[callbackName];
    };

    const script = document.createElement('script');
    script.src = `https://api.map.baidu.com/api?v=1.0&type=webgl&ak=${BAIDU_MAP_AK}&callback=${callbackName}`;
    script.async = true;
    script.onerror = () => {
      reject(new Error('百度地图脚本加载失败'));
      delete window[callbackName];
    };
    document.body.appendChild(script);
  });

export default function BaiduMapPicker({ open, title, onClose, onPick }) {
  const mapRef = useRef(null);
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!open || !mapRef.current || !BAIDU_MAP_AK) {
      return undefined;
    }

    let marker = null;
    let disposed = false;
    let mapInstance = null;

    loadBaiduMap()
      .then((BMapGL) => {
        if (disposed || !mapRef.current) return;
        mapInstance = new BMapGL.Map(mapRef.current);
        const defaultPoint = new BMapGL.Point(113.9667, 34.75);
        mapInstance.centerAndZoom(defaultPoint, 9);
        mapInstance.enableScrollWheelZoom(true);
        mapInstance.addControl(new BMapGL.NavigationControl());
        const geocoder = new BMapGL.Geocoder();

        mapInstance.addEventListener('click', (event) => {
          const { lng, lat } = event.latlng;
          if (marker) {
            mapInstance.removeOverlay(marker);
          }
          marker = new BMapGL.Marker(new BMapGL.Point(lng, lat));
          mapInstance.addOverlay(marker);
          setStatus('正在解析地址...');
          geocoder.getLocation(new BMapGL.Point(lng, lat), (result) => {
            const address = result?.address || `${lng.toFixed(6)}, ${lat.toFixed(6)}`;
            setSelected({
              address,
              latitude: Number(lat.toFixed(6)),
              longitude: Number(lng.toFixed(6)),
            });
            setStatus('已选中地图位置');
          });
        });
      })
      .catch((error) => {
        setStatus(error.message);
      });

    return () => {
      disposed = true;
      if (mapInstance) {
        mapInstance.clearOverlays();
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4">
      <div className="w-full max-w-4xl rounded-[28px] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-500">Baidu Map Picker</p>
            <h3 className="text-2xl font-bold text-slate-900">{title || '地图选点'}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!BAIDU_MAP_AK ? (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            未配置百度地图浏览器端 AK，无法使用地图点选。
          </div>
        ) : null}

        <div className="mt-5 overflow-hidden rounded-3xl border border-slate-200">
          <div ref={mapRef} className="h-[420px] w-full bg-slate-100" />
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-[1fr_auto]">
          <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <MapPin className="h-4 w-4" />
              当前选点
            </div>
            <p className="mt-2 break-all">{selected?.address || '点击地图后自动回填地址'}</p>
            <p className="mt-2 text-xs text-slate-500">
              坐标：{selected ? `${selected.longitude}, ${selected.latitude}` : '-'}
            </p>
            {status ? <p className="mt-2 text-xs text-slate-500">{status}</p> : null}
          </div>

          <button
            type="button"
            disabled={!selected}
            onClick={() => selected && onPick(selected)}
            className="rounded-2xl bg-field-600 px-6 py-4 text-sm font-semibold text-white disabled:bg-slate-300"
          >
            使用该位置
          </button>
        </div>
      </div>
    </div>
  );
}
