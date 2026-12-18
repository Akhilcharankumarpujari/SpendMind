import { formatCompactCurrency, formatCurrency } from '../format.js';

let cashflowChartInstance = null;
let donutChartInstance = null;

export function destroyDashboardCharts() {
  if (cashflowChartInstance) {
    cashflowChartInstance.destroy();
    cashflowChartInstance = null;
  }
  if (donutChartInstance) {
    donutChartInstance.destroy();
    donutChartInstance = null;
  }
}

export function renderCashflowChart(canvas, dailyCashflow, currencyCode) {
  if (cashflowChartInstance) {
    cashflowChartInstance.destroy();
    cashflowChartInstance = null;
  }
  if (!canvas || typeof window.Chart !== 'function') return;

  const labels = dailyCashflow.map((d) => String(d.day));
  const incomeData = dailyCashflow.map((d) => d.income);
  const expenseData = dailyCashflow.map((d) => d.expense);

  cashflowChartInstance = new window.Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Income',
          data: incomeData,
          backgroundColor: '#059669',
          borderRadius: 4,
          barPercentage: 0.78,
          categoryPercentage: 0.72,
        },
        {
          label: 'Expense',
          data: expenseData,
          backgroundColor: '#E11D48',
          borderRadius: 4,
          barPercentage: 0.78,
          categoryPercentage: 0.72,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            color: '#64748B',
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            pointStyle: 'circle',
            font: { size: 12, weight: '600' },
          },
        },
        tooltip: {
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderWidth: 1,
          titleColor: '#0F172A',
          bodyColor: '#334155',
          padding: 10,
          callbacks: {
            title: (items) => (items[0] ? `Day ${items[0].label}` : ''),
            label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y, currencyCode)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#64748B',
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 10,
            font: { size: 11 },
          },
        },
        y: {
          beginAtZero: true,
          grid: { color: '#E2E8F0' },
          border: { display: false },
          ticks: {
            color: '#64748B',
            font: { size: 11 },
            callback: (val) => formatCompactCurrency(val, currencyCode),
          },
        },
      },
    },
  });
}

export function renderCategoryDonut(canvas, breakdown, currencyCode) {
  if (donutChartInstance) {
    donutChartInstance.destroy();
    donutChartInstance = null;
  }
  if (!canvas || typeof window.Chart !== 'function' || breakdown.length === 0) return;

  donutChartInstance = new window.Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: breakdown.map((b) => b.name),
      datasets: [
        {
          data: breakdown.map((b) => b.total),
          backgroundColor: breakdown.map((b) => b.color),
          borderColor: '#FFFFFF',
          borderWidth: 2.5,
          hoverOffset: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderWidth: 1,
          titleColor: '#0F172A',
          bodyColor: '#334155',
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const item = breakdown[ctx.dataIndex];
              return ` ${formatCurrency(item.total, currencyCode)} (${item.percent}%)`;
            },
          },
        },
      },
    },
  });
}
