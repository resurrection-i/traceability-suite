import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock3,
  Cpu,
  Database,
  Link2,
  LogOut,
  MapPin,
  PackageSearch,
  Radio,
  ScanSearch,
  Search,
  ShieldCheck,
  UserRound,
  Wallet,
  Wheat,
} from 'lucide-react';
import { queryTraceCode } from '../utils/api';
import { useToast } from '../components/Toast';

const BAIDU_MAP_AK = import.meta.env.VITE_BAIDU_MAP_AK || '';

const stageTypeLabel = {
  planting: '种植',
  harvest: '收割',
  processing: '加工',
  storage: '仓储',
  transport: '运输',
  inspection: '质检',
  sale: '销售',
};

const featureCards = [
  {
    icon: ShieldCheck,
    title: '链库验真',
    desc: '自动对比 MySQL 当前数据、数据库存档哈希和链上哈希，判断数据完整性。',
  },
  {
    icon: Radio,
    title: 'RFID 绑定',
    desc: '展示批次绑定的 UHF RFID 模拟标签，实现物理实体与数字身份关联。',
  },
  {
    icon: Cpu,
    title: '物联网模拟',
    desc: '展示种植和运输环节的传感器模拟采集结果，体现自动化上链思路。',
  },
];

const toPercent = (value, min, max) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return null;
  const percent = ((Number(value) - min) / (max - min)) * 100;
  return Math.min(94, Math.max(6, percent));
};

const sensorSummary = (sensorPayload) => {
  if (!sensorPayload) return '未采集';
  return Object.entries(sensorPayload)
    .filter(([key]) => !['deviceType', 'gatewayId', 'collectedAt'].includes(key))
    .map(([key, value]) => `${key}: ${value}`)
    .join(' · ');
};

function VerificationCard({ verification }) {
  const passed = verification?.allPassed;

  return (
    <div
      className={`rounded-[28px] border p-6 shadow-sm ${
        passed ? 'border-emerald-200 bg-emerald-50/80' : 'border-amber-200 bg-amber-50/85'
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
            passed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
          }`}
        >
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">完整性验证</p>
          <h3 className="text-xl font-bold text-slate-900">{passed ? '链库数据一致' : '检测到校验异常'}</h3>
        </div>
      </div>

      <div className="mt-5 grid gap-3">
        <div className="rounded-2xl bg-white/85 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">MySQL 当前哈希</p>
          <p className="mt-2 break-all text-xs text-slate-700">{verification?.currentDbHash || '-'}</p>
          <p className={`mt-2 text-xs font-medium ${verification?.mysqlMatchesStoredHash ? 'text-emerald-700' : 'text-amber-700'}`}>
            {verification?.mysqlMatchesStoredHash ? '与数据库存档哈希一致' : '与数据库存档哈希不一致'}
          </p>
        </div>

        <div className="rounded-2xl bg-white/85 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">区块链登记哈希</p>
          <p className="mt-2 break-all text-xs text-slate-700">
            {verification?.chainHash || verification?.storedChainHash || '-'}
          </p>
          <p className={`mt-2 text-xs font-medium ${verification?.chainMatchesMysql ? 'text-emerald-700' : 'text-amber-700'}`}>
            {verification?.chainMatchesMysql ? '与 MySQL 哈希一致' : '与 MySQL 哈希不一致'}
          </p>
        </div>
      </div>

      {verification?.chainError ? (
        <p className="mt-4 text-xs leading-6 text-amber-700">链上读取提示：{verification.chainError}</p>
      ) : null}
    </div>
  );
}

function TraceTimeline({ stages }) {
  return (
    <section className="rounded-[28px] border border-white/60 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-wheat-50 text-wheat-700">
          <Clock3 className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Timeline</p>
          <h2 className="text-2xl font-bold text-slate-900">全环节时间轴</h2>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {stages.map((stage, index) => (
          <div key={`${stage.stageType}-${stage.sortOrder}-${index}`} className="grid gap-4 md:grid-cols-[28px_1fr]">
            <div className="relative flex justify-center">
              <span className="mt-1 h-4 w-4 rounded-full border-4 border-white bg-wheat-500 shadow" />
              {index < stages.length - 1 ? <span className="absolute top-6 h-full w-px bg-wheat-200" /> : null}
            </div>
            <div className="rounded-2xl border border-wheat-100 bg-wheat-50/65 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-wheat-700">
                    {stageTypeLabel[stage.stageType] || stage.stageType || '流转节点'}
                  </p>
                  <h3 className="text-lg font-semibold text-slate-900">{stage.title || '未命名节点'}</h3>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600">
                  {stage.eventTime ? new Date(stage.eventTime).toLocaleString() : '未填写时间'}
                </span>
              </div>

              <div className="mt-3 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
                <p>执行方：{stage.operatorName || '-'}</p>
                <p>地点：{stage.locationName || '-'}</p>
                <p>数据来源：{stage.dataSource || 'manual'}</p>
                <p>传感器摘要：{sensorSummary(stage.sensorPayload)}</p>
              </div>

              {stage.notes ? <p className="mt-3 text-sm leading-6 text-slate-700">{stage.notes}</p> : null}

              {stage.sensorPayload ? (
                <div className="mt-3 rounded-2xl bg-white/80 p-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <Cpu className="h-4 w-4 text-field-700" />
                    物联网模拟采集详情
                  </div>
                  <pre className="mt-2 overflow-auto text-xs text-slate-600">
                    {JSON.stringify(stage.sensorPayload, null, 2)}
                  </pre>
                </div>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function TraceMap({ stages }) {
  const mapRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');

  const markers = useMemo(
    () =>
      stages
        .map((stage) => ({
          ...stage,
          left: toPercent(stage.longitude, 73, 135),
          top: 100 - toPercent(stage.latitude, 18, 54),
        }))
        .filter((stage) => stage.left !== null && stage.top !== null),
    [stages]
  );

  useEffect(() => {
    if (!BAIDU_MAP_AK || typeof window === 'undefined') return undefined;
    if (window.BMapGL) {
      setMapReady(true);
      return undefined;
    }

    const callbackName = `onBMapLoaded_${Date.now()}`;
    window[callbackName] = () => {
      setMapReady(true);
      delete window[callbackName];
    };

    const script = document.createElement('script');
    script.src = `https://api.map.baidu.com/api?v=1.0&type=webgl&ak=${BAIDU_MAP_AK}&callback=${callbackName}`;
    script.async = true;
    script.onerror = () => {
      setMapError('百度地图脚本加载失败');
      delete window[callbackName];
    };
    document.body.appendChild(script);

    return () => {
      delete window[callbackName];
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !window.BMapGL || markers.length === 0) return;

    const { BMapGL } = window;
    const map = new BMapGL.Map(mapRef.current);
    const points = markers.map((stage) => new BMapGL.Point(Number(stage.longitude), Number(stage.latitude)));

    map.centerAndZoom(points[0], 8);
    map.enableScrollWheelZoom(true);
    map.clearOverlays();
    if (points.length > 1) {
      map.setViewport(points);
    }

    const line = new BMapGL.Polyline(points, {
      strokeColor: '#d4a017',
      strokeWeight: 4,
      strokeOpacity: 0.75,
    });
    map.addOverlay(line);

    markers.forEach((stage) => {
      const color =
        stage.stageType === 'planting' ? '#16a34a' : stage.stageType === 'sale' ? '#dc2626' : '#d97706';
      const point = new BMapGL.Point(Number(stage.longitude), Number(stage.latitude));
      const icon = new BMapGL.Icon(
        `data:image/svg+xml;utf8,${encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
            <circle cx="14" cy="14" r="10" fill="${color}" stroke="white" stroke-width="4"/>
          </svg>`
        )}`,
        new BMapGL.Size(28, 28)
      );
      const marker = new BMapGL.Marker(point, { icon });
      const info = new BMapGL.InfoWindow(
        `
          <div style="min-width:240px;padding:4px 2px;">
            <div style="font-weight:700;color:#0f172a;margin-bottom:6px;">${stage.title || '流转节点'}</div>
            <div style="font-size:12px;color:#475569;line-height:1.8;">
              <div>节点类型：${stageTypeLabel[stage.stageType] || stage.stageType || '-'}</div>
              <div>地点：${stage.locationName || '-'}</div>
              <div>执行方：${stage.operatorName || '-'}</div>
              <div>时间：${stage.eventTime ? new Date(stage.eventTime).toLocaleString() : '-'}</div>
              <div>来源：${stage.dataSource || 'manual'}</div>
              <div>传感器：${sensorSummary(stage.sensorPayload)}</div>
            </div>
          </div>
        `,
        { width: 280, height: 0, title: '' }
      );

      marker.addEventListener('click', () => {
        map.openInfoWindow(info, point);
      });
      map.addOverlay(marker);
    });
  }, [mapReady, markers]);

  return (
    <section className="rounded-[28px] border border-white/60 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-field-100 text-field-700">
          <MapPin className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">Map View</p>
          <h2 className="text-2xl font-bold text-slate-900">流转地图</h2>
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-3xl border border-field-100 bg-[radial-gradient(circle_at_top,_rgba(134,239,172,0.35),_transparent_40%),linear-gradient(135deg,_#f8fafc,_#dcfce7)] p-5">
        {markers.length === 0 ? (
          <div className="flex h-[320px] items-center justify-center rounded-2xl border border-white/70 bg-white/40 text-sm text-slate-500">
            当前批次暂无经纬度信息，暂时无法生成地图标注。
          </div>
        ) : BAIDU_MAP_AK && !mapError ? (
          <div className="relative">
            <div className="absolute left-4 top-4 z-10 rounded-full bg-white/90 px-3 py-1 text-xs text-slate-600">
              种植地绿色 · 销售地红色
            </div>
            <div ref={mapRef} className="h-[320px] overflow-hidden rounded-2xl border border-white/70" />
          </div>
        ) : (
          <div className="relative h-[320px] rounded-2xl border border-white/70 bg-[linear-gradient(rgba(255,255,255,0.65)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.65)_1px,transparent_1px)] bg-[size:40px_40px]">
            <div className="absolute left-4 top-4 rounded-full bg-white/85 px-3 py-1 text-xs text-slate-600">
              百度地图未启用，显示示意坐标
            </div>
            {markers.map((stage, index) => (
              <div
                key={`${stage.stageType}-${index}`}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${stage.left}%`, top: `${stage.top}%` }}
              >
                <div className="flex flex-col items-center gap-2">
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-lg"
                    style={{
                      backgroundColor:
                        stage.stageType === 'planting'
                          ? '#16a34a'
                          : stage.stageType === 'sale'
                            ? '#dc2626'
                            : '#d97706',
                    }}
                  />
                  <div className="w-32 rounded-xl bg-white/90 p-2 text-center shadow">
                    <p className="text-xs font-semibold text-slate-800">{stage.title || `节点 ${index + 1}`}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{stage.locationName || '未填写地点'}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default function TraceLookup({ account, onLogout }) {
  const { addToast } = useToast();
  const [traceCode, setTraceCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSearch = async (event) => {
    event.preventDefault();
    if (!traceCode.trim()) {
      addToast({ type: 'warning', message: '请输入溯源码后再查询' });
      return;
    }

    try {
      setLoading(true);
      const data = await queryTraceCode(traceCode.trim());
      setResult(data);
      addToast({ type: 'success', message: '溯源信息查询成功' });
    } catch (error) {
      setResult(null);
      addToast({ type: 'error', message: error?.response?.data?.error || '查询失败，请稍后重试' });
    } finally {
      setLoading(false);
    }
  };

  const trace = result?.trace;
  const stages = result?.stages || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fff8e3] via-[#f6f2e7] to-[#eef7ee] px-4 py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="rounded-[28px] border border-white/60 bg-white/70 p-8 shadow-xl shadow-wheat-100/60 backdrop-blur md:p-10">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-wheat-400 to-field-500 text-white shadow-lg shadow-wheat-200">
              <Wheat className="h-8 w-8" />
            </div>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900">小麦溯源码查询</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
              输入批次溯源码，查看小麦从种植、加工、运输到销售的全流程可信信息，同时验证链上哈希与数据库哈希是否一致。
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-wheat-200 bg-wheat-50 px-4 py-3 text-sm font-semibold text-wheat-800">
                <UserRound className="h-4 w-4" />
                普通用户
              </div>
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
                <Wallet className="h-4 w-4" />
                {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : '未连接钱包'}
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-4 w-4" />
                退出登录
              </button>
            </div>

            <form onSubmit={handleSearch} className="mt-8 flex flex-col gap-3 md:flex-row">
              <div className="flex flex-1 items-center rounded-2xl border border-wheat-200 bg-white px-4 shadow-sm">
                <ScanSearch className="h-5 w-5 text-wheat-600" />
                <input
                  value={traceCode}
                  onChange={(event) => setTraceCode(event.target.value)}
                  placeholder="例如：WHEAT-2026-001"
                  className="w-full border-none bg-transparent px-3 py-4 text-base text-slate-800 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="rounded-2xl bg-wheat-600 px-6 py-4 text-sm font-semibold text-white transition hover:bg-wheat-700 disabled:cursor-not-allowed disabled:bg-wheat-300"
              >
                {loading ? '查询中...' : '立即查询'}
              </button>
            </form>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {featureCards.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-wheat-50 text-wheat-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-900">{title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-500">{desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[28px] border border-slate-200 bg-white p-8 shadow-2xl shadow-slate-200/60 md:p-10">
            <h2 className="text-2xl font-bold text-slate-900">查询说明</h2>
            <p className="mt-2 text-sm text-slate-500">
              系统会先从 MySQL 读取小麦批次详情，再比对链上哈希，同时把地址坐标映射到百度地图上，支持点击查看各流转节点信息。
            </p>

            <div className="mt-8 space-y-4">
              <div className="rounded-2xl bg-field-600 px-5 py-4 text-white">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                    <PackageSearch className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold">查询结果包含</p>
                    <p className="mt-1 text-xs text-field-100">基础信息、RFID 标签、物联网模拟数据、链库摘要、时间轴和地图标注</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-wheat-500 px-5 py-4 text-white">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold">自动验证逻辑</p>
                    <p className="mt-1 text-xs text-wheat-50">系统自动比对当前 MySQL 数据、数据库存档哈希和链上哈希是否一致</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-slate-800">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-200">
                    <Search className="h-5 w-5 text-slate-700" />
                  </div>
                  <div>
                    <p className="font-semibold">适合普通用户</p>
                    <p className="mt-1 text-xs text-slate-500">无需连接钱包，输入溯源码即可直接查看可视化的小麦流转信息</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {trace ? (
          <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-6">
              <section className="overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-sm">
                <div className="grid gap-0 md:grid-cols-[1fr_1.2fr]">
                  <div className="min-h-[260px] bg-slate-100">
                    {trace.coverImage ? (
                      <img src={trace.coverImage} alt={trace.batchName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-[linear-gradient(135deg,#fef3c7,#dcfce7)] text-sm font-medium text-slate-500">
                        暂无批次图片
                      </div>
                    )}
                  </div>

                  <div className="p-6">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-wheat-100 px-3 py-1 text-xs font-semibold text-wheat-700">{trace.traceCode}</span>
                      <span className="rounded-full bg-field-100 px-3 py-1 text-xs font-semibold text-field-700">{trace.variety || '未填写品种'}</span>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{trace.iotMode || 'simulated'}</span>
                    </div>

                    <h2 className="mt-4 text-3xl font-bold text-slate-900">{trace.batchName || '未命名小麦批次'}</h2>
                    <p className="mt-3 text-sm leading-6 text-slate-600">{trace.description || '暂无批次说明。'}</p>

                    <div className="mt-6 grid gap-4 text-sm text-slate-700 sm:grid-cols-2">
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">产地</p>
                        <p className="mt-2 text-base font-semibold text-slate-900">{trace.origin || '-'}</p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">种植 / 收割日期</p>
                        <p className="mt-2 text-base font-semibold text-slate-900">{trace.plantingDate || '-'} / {trace.harvestDate || '-'}</p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">RFID 标签</p>
                        <p className="mt-2 break-all text-sm font-semibold text-slate-900">{trace.rfidCode || '-'}</p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">链上记录 ID</p>
                        <p className="mt-2 text-base font-semibold text-slate-900">{trace.chainRecordId ?? '-'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <TraceTimeline stages={stages} />
            </div>

            <div className="space-y-6">
              <VerificationCard verification={result.verification} />

              <section className="rounded-[28px] border border-white/60 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                    <Database className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500">Sync Summary</p>
                    <h2 className="text-2xl font-bold text-slate-900">链库同步摘要</h2>
                  </div>
                </div>

                <div className="mt-5 space-y-4 text-sm text-slate-600">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="font-semibold text-slate-900">数据库存档哈希</p>
                    <p className="mt-2 break-all text-xs">{trace.dbDataHash || '-'}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="font-semibold text-slate-900">链上登记哈希</p>
                    <p className="mt-2 break-all text-xs">{trace.chainDataHash || '-'}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="font-semibold text-slate-900">交易哈希</p>
                    <p className="mt-2 break-all text-xs">{trace.txHash || '-'}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center gap-2">
                      <Link2 className="h-4 w-4 text-slate-500" />
                      <p className="font-semibold text-slate-900">管理端录入地址</p>
                    </div>
                    <p className="mt-2 break-all text-xs">{trace.adminAddress || '-'}</p>
                  </div>
                </div>
              </section>

              <TraceMap stages={stages} />
            </div>
          </div>
        ) : (
          <section className="rounded-[28px] border border-dashed border-slate-300 bg-white/80 p-10 text-center shadow-sm">
            <p className="text-lg font-semibold text-slate-900">还没有查询结果</p>
            <p className="mt-3 text-sm leading-6 text-slate-500">输入溯源码后，这里会展示小麦基础信息、RFID 标签、物联网模拟数据、链库哈希对比、时间轴和地图可视化。</p>
          </section>
        )}
      </div>
    </div>
  );
}
