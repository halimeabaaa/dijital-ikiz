import React, { useState, useEffect } from 'react'
import { TowerScene } from './TowerScene'
import { triggerScenario, clearScenario } from './api'
import { ChartsPanel } from './ChartsPanel'
import { useStatus } from './hooks/useStatus'
import { MODEL_URL, ZONE_LABELS } from './constants'
import './App.css'

const LOCATIONS = [{ id: 'kiz_kulesi', name: 'İstanbul — Kız Kulesi' }]

function SidebarSkeleton() {
  return (
    <aside className="sidebar sidebar-loading">
      <div className="skeleton skeleton-text" style={{ width: '80%' }} />
      <div className="skeleton skeleton-block" style={{ height: 60 }} />
      <div className="skeleton skeleton-block" style={{ height: 80 }} />
      <div className="skeleton skeleton-block" style={{ height: 100 }} />
    </aside>
  )
}

export default function App() {
  const { status, error, isLive, revalidate } = useStatus()
  const [hasModel, setHasModel] = useState(false)
  const [locationId, setLocationId] = useState('kiz_kulesi')
  const [alertDismissed, setAlertDismissed] = useState(false)
  const [actionError, setActionError] = useState(null)

  useEffect(() => {
    fetch(MODEL_URL, { method: 'HEAD' })
      .then((r) => setHasModel(r.ok))
      .catch(() => setHasModel(false))
  }, [])

  useEffect(() => {
    if (status?.risk === 'normal') setAlertDismissed(false)
  }, [status?.risk])

  const handleScenario = async (type) => {
    setActionError(null)
    try {
      await triggerScenario(type, 1, 15)
      revalidate()
    } catch (e) {
      setActionError(e.message)
    }
  }

  const handleClearScenario = async () => {
    setActionError(null)
    try {
      await clearScenario()
      revalidate()
    } catch (e) {
      setActionError(e.message)
    }
  }

  const zones = status?.zones ?? {}
  const risk = status?.risk ?? 'normal'
  const advice = status?.advice ?? []
  const scenario = status?.scenario
  const sensors = status?.sensors ?? []
  const events = status?.events ?? []
  const showAlert = (risk === 'yuksek' || risk === 'kritik') && !alertDismissed

  return (
    <div className="app">
      <header className="header">
        <div className="header-main">
          <div className="header-title">
            <h1>Operasyon Merkezi</h1>
            <span className="subtitle">Kız Kulesi Dijital İkiz</span>
          </div>
          <span className="tech-badge">Yarının Teknolojisi</span>
        </div>
        <div className="header-kpi">
          <span className={`risk-badge risk-${risk}`}>
            {risk === 'normal' && 'Normal'}
            {risk === 'yuksek' && 'Yüksek Risk'}
            {risk === 'kritik' && 'Kritik'}
          </span>
          <span className="kpi-item">Sensör: {sensors.length}</span>
          {isLive && <span className="kpi-live" title="WebSocket canlı bağlantı">Canlı</span>}
          <label className="kpi-location">
            Lokasyon:
            <select value={locationId} onChange={(e) => setLocationId(e.target.value)}>
              {LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>{loc.name}</option>
              ))}
            </select>
          </label>
          {scenario && (
            <span className="scenario-badge">
              Senaryo: {scenario}
              <button type="button" className="btn-clear" onClick={handleClearScenario}>Kapat</button>
            </span>
          )}
        </div>
      </header>

      {showAlert && (
        <div className={`alert-banner risk-${risk}`}>
          <span>
            {risk === 'kritik' ? 'Kritik risk — acil önlem önerilir.' : 'Yüksek risk — ilgili bölgeleri kontrol edin.'}
          </span>
          <button type="button" className="alert-dismiss" onClick={() => setAlertDismissed(true)}>×</button>
        </div>
      )}

      <div className="content">
        <div className="canvas-wrap">
          <TowerScene zones={zones} hasModel={hasModel} scenario={scenario} now={status?.now} />
        </div>

        {!status && !error ? (
          <SidebarSkeleton />
        ) : (
        <aside className="sidebar">
          {(error || actionError) && (
            <div className="error">{error ? `Bağlantı: ${error}` : actionError}</div>
          )}

          <div className="panel panel-tech">
            <h3>Teknoloji altyapısı</h3>
            <ul className="tech-list">
              <li><span className="tech-dot" /> IoT sensörler → 5G/6G ile anlık veri</li>
              <li><span className="tech-dot" /> Edge / bulut analiz → tahmin + risk</li>
              <li><span className="tech-dot" /> Dijital ikiz → 3D görselleştirme</li>
              <li><span className="tech-dot" /> Karar destek → erken uyarı, öneri</li>
            </ul>
          </div>

          <div className="panel panel-sensors">
            <h3>Bağlı sensörler</h3>
            <ul className="sensor-list">
              {sensors.map((s) => (
                <li key={s.id}>
                  <span className={`sensor-status ${s.status}`} />
                  <span className="sensor-name">{s.name}</span>
                  <span className="sensor-value">{s.last_value}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel panel-status">
            <h3>Anlık / 15 dk tahmin</h3>
            {status && (
              <ChartsPanel now={status.now} forecast={status.forecast} />
            )}
          </div>

          <div className="panel panel-zones">
            <h3>Bölge riskleri</h3>
            <p className="zone-legend">Eşiğe göre: yeşil normal, turuncu yüksek, kırmızı kritik.</p>
            <ul className="zone-list">
              <li><span className={`zone-dot ${zones.Temel_Sualti || 'normal'}`} /> {ZONE_LABELS.Temel_Sualti}: <strong className={`risk-${zones.Temel_Sualti || 'normal'}`}>{zones.Temel_Sualti || 'normal'}</strong></li>
              <li><span className={`zone-dot ${zones.Zemin_Giris || 'normal'}`} /> {ZONE_LABELS.Zemin_Giris}: <strong className={`risk-${zones.Zemin_Giris || 'normal'}`}>{zones.Zemin_Giris || 'normal'}</strong></li>
              <li><span className={`zone-dot ${zones.Balkon_Seyir || 'normal'}`} /> {ZONE_LABELS.Balkon_Seyir}: <strong className={`risk-${zones.Balkon_Seyir || 'normal'}`}>{zones.Balkon_Seyir || 'normal'}</strong></li>
              <li><span className={`zone-dot ${zones.Deniz || 'normal'}`} /> {ZONE_LABELS.Deniz}: <strong className={`risk-${zones.Deniz || 'normal'}`}>{zones.Deniz || 'normal'}</strong></li>
            </ul>
          </div>

          <div className="panel panel-events">
            <h3>Son olaylar</h3>
            <ul className="event-list">
              {events.length === 0 && <li className="event-empty">Henüz olay yok</li>}
              {events.slice(0, 8).map((ev, i) => (
                <li key={i} className={`event event-${ev.level}`}>
                  <span className="event-msg">{ev.message}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel panel-advice">
            <h3>Karar destek önerileri</h3>
            <ul>
              {advice.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </div>

          <div className="panel panel-scenario">
            <h3>Senaryo simülasyonu</h3>
            <p className="hint">“Olay oldu varsay” — sistem alarm + 15 dk sonra etki tahmini üretir.</p>
            <div className="scenario-buttons">
              <button type="button" className="btn btn-deprem" onClick={() => handleScenario('deprem')}>Deprem</button>
              <button type="button" className="btn btn-firtina" onClick={() => handleScenario('firtina')}>Fırtına</button>
              <button type="button" className="btn btn-turist" onClick={() => handleScenario('turist_akini')}>Turist akını</button>
            </div>
          </div>
        </aside>
        )}
      </div>
    </div>
  )
}
