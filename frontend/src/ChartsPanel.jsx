import React, { useRef, useEffect } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Line } from 'react-chartjs-2'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
)

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#e2e8f0', font: { size: 11 } } },
  },
  scales: {
    x: { ticks: { color: '#94a3b8', maxTicksLimit: 5 } },
    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
  },
}

export function ChartsPanel({ now, forecast }) {
  const dataTurist = {
    labels: ['Şimdi', '15 dk sonra'],
    datasets: [
      {
        label: 'Turist yoğunluk (%)',
        data: [now?.turist_yogunluk ?? 0, forecast?.turist_yogunluk ?? 0],
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.2)',
        fill: true,
        tension: 0.3,
      },
    ],
  }

  const dataTitresim = {
    labels: ['Şimdi', '15 dk sonra'],
    datasets: [
      {
        label: 'Titreşim (g)',
        data: [now?.titresim ?? 0, forecast?.titresim ?? 0],
        borderColor: '#f97316',
        backgroundColor: 'rgba(249, 115, 22, 0.2)',
        fill: true,
        tension: 0.3,
      },
    ],
  }

  const dataDeniz = {
    labels: ['Şimdi', '15 dk sonra'],
    datasets: [
      {
        label: 'Deniz seviyesi (m)',
        data: [now?.deniz_seviyesi ?? 0, forecast?.deniz_seviyesi ?? 0],
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
        fill: true,
        tension: 0.3,
      },
    ],
  }

  return (
    <div className="charts-panel">
      <div className="chart-wrap">
        <Line data={dataTurist} options={chartOptions} />
      </div>
      <div className="chart-wrap">
        <Line data={dataTitresim} options={chartOptions} />
      </div>
      <div className="chart-wrap">
        <Line data={dataDeniz} options={chartOptions} />
      </div>
    </div>
  )
}
