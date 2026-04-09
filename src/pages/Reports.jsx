import { useState, useEffect } from 'react'
import { Typography, Card, Button, Space, Tag, Table, Empty, Spin, Row, Col, Statistic, DatePicker } from 'antd'
import { PrinterOutlined, AppstoreOutlined, FileTextOutlined, ClockCircleOutlined, BarChartOutlined, ShoppingCartOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useAppConfig } from '../context/AppConfigContext.jsx'
import * as api from '../api/index.js'

const { RangePicker } = DatePicker
const { Title, Text } = Typography

function openBrowserPreview(html) {
  const w = window.open('', '_blank')
  w.document.write(html)
  w.document.close()
}

// ─── Print template ────────────────────────────────────────────────────────────
function buildItemsListHtml(items, appName) {
  const now = dayjs().format('DD MMM YYYY, HH:mm')

  const rows = items.map((item, i) => {
    const img = item.image_data
      ? `<img src="${item.image_data}" style="width:44px;height:44px;object-fit:cover;border-radius:4px;border:1px solid #ddd;" />`
      : `<div style="width:44px;height:44px;border-radius:4px;border:1px dashed #ccc;background:#f9f9f9;display:flex;align-items:center;justify-content:center;font-size:9px;color:#bbb;">No Image</div>`
    return `<tr>
      <td style="text-align:center;width:36px;">${i + 1}</td>
      <td style="text-align:center;width:60px;">${img}</td>
      <td style="font-weight:600;color:#1677ff;font-family:monospace;width:120px;">${item.sku}</td>
      <td style="font-weight:500;">${item.name}</td>
      <td style="color:#555;width:140px;">${item.category_name || '—'}</td>
      <td style="text-align:center;width:70px;">${item.unit || '—'}</td>
    </tr>`
  }).join('')

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<title>Items List</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Arial,sans-serif;font-size:12px;color:#111;padding:0}
  .header{padding:18px 24px;border-bottom:3px solid #1677ff;display:flex;justify-content:space-between;align-items:center}
  .logo{width:36px;height:36px;background:linear-gradient(135deg,#1677ff,#003eb3);border-radius:7px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:16px;flex-shrink:0}
  .brand{display:flex;align-items:center;gap:10px}
  .brand-name{font-size:15px;font-weight:700;color:#1677ff}
  .brand-sub{font-size:10px;color:#999;margin-top:1px}
  .report-name{font-size:17px;font-weight:700}
  .report-date{font-size:10px;color:#888;margin-top:3px;text-align:right}
  .stats{display:flex;border-bottom:1px solid #eee;background:#f8faff}
  .stat{flex:1;padding:10px 18px;border-right:1px solid #eee}
  .stat:last-child{border-right:none}
  .stat-label{font-size:9px;text-transform:uppercase;color:#999;letter-spacing:.5px}
  .stat-value{font-size:18px;font-weight:700;color:#1677ff;margin-top:1px}
  .body{padding:16px 24px}
  table{width:100%;border-collapse:collapse}
  thead tr{background:#1677ff}
  thead th{color:#fff;font-size:10px;font-weight:700;padding:7px 8px;text-align:left;letter-spacing:.3px}
  tbody td{padding:6px 8px;border-bottom:1px solid #f0f0f0;vertical-align:middle}
  tbody tr:nth-child(even) td{background:#f7faff}
  .footer{padding:10px 24px;border-top:1px solid #eee;display:flex;justify-content:space-between;font-size:9px;color:#bbb;margin-top:8px}
  .no-print{padding:10px 24px;background:#fffbe6;border-bottom:1px solid #ffe58f;display:flex;align-items:center;gap:12px}
  @media print{.no-print{display:none}@page{margin:10mm;size:A4 portrait}}
</style>
</head><body>
<div class="no-print">
  <button onclick="window.print()" style="background:#1677ff;color:#fff;border:none;padding:6px 20px;border-radius:5px;font-size:12px;cursor:pointer;font-weight:600;">🖨&nbsp; Print / Save PDF</button>
  <span style="font-size:11px;color:#888;">Use browser Print dialog — choose "Save as PDF" to export</span>
</div>
<div class="header">
  <div class="brand">
    <div class="logo">R</div>
    <div>
      <div class="brand-name">${appName}</div>
      <div class="brand-sub">Inventory Management System</div>
    </div>
  </div>
  <div>
    <div class="report-name">Items List Report</div>
    <div class="report-date">Generated: ${now}</div>
  </div>
</div>
<div class="stats">
  <div class="stat"><div class="stat-label">Total Items</div><div class="stat-value">${items.length}</div></div>
  <div class="stat"><div class="stat-label">With Image</div><div class="stat-value">${items.filter(i => i.image_data).length}</div></div>
  <div class="stat"><div class="stat-label">Without Image</div><div class="stat-value">${items.filter(i => !i.image_data).length}</div></div>
  <div class="stat"><div class="stat-label">Categories</div><div class="stat-value">${new Set(items.map(i => i.category_name).filter(Boolean)).size}</div></div>
  <div class="stat"><div class="stat-label">Date</div><div class="stat-value" style="font-size:12px;color:#333;margin-top:4px">${dayjs().format('DD MMM YYYY')}</div></div>
</div>
<div class="body">
  <table>
    <thead><tr><th>#</th><th>Image</th><th>Item Code</th><th>Item Name</th><th>Category</th><th style="text-align:center">Unit</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</div>
<div class="footer">
  <span>© R Soft Solutions — Inventory Management System</span>
  <span>Items List Report &nbsp;|&nbsp; ${now}</span>
</div>
</body></html>`
}

// ─── Items List report component ───────────────────────────────────────────────
function ItemsListReport() {
  const { appName } = useAppConfig()
  const [items, setItems] = useState(null)
  const [loading, setLoading] = useState(false)
  const [generated, setGenerated] = useState(null)

  useEffect(() => { generate() }, [])

  const generate = async () => {
    setLoading(true)
    const r = await api.getItems()
    if (r?.success) {
      setItems(r.data)
      setGenerated(dayjs().format('DD MMM YYYY, HH:mm'))
    }
    setLoading(false)
  }

  const columns = [
    {
      title: '#', key: 'seq', width: 48, align: 'center',
      render: (_, __, i) => <Text type="secondary" style={{ fontSize: 12 }}>{i + 1}</Text>,
    },
    {
      title: 'Image', key: 'image', width: 68, align: 'center',
      render: (_, rec) => rec.image_data
        ? <img src={rec.image_data} style={{ width: 38, height: 38, objectFit: 'cover', borderRadius: 6, border: '1px solid #e0e0e0', display: 'block', margin: '0 auto' }} />
        : <div style={{ width: 38, height: 38, borderRadius: 6, border: '1px dashed #d9d9d9', background: '#fafafa', margin: '0 auto' }} />,
    },
    {
      title: 'Item Code', dataIndex: 'sku', key: 'sku', width: 130,
      render: v => <Text strong style={{ color: '#1677ff', fontFamily: 'monospace' }}>{v}</Text>,
      sorter: (a, b) => a.sku.localeCompare(b.sku),
    },
    {
      title: 'Item Name', dataIndex: 'name', key: 'name',
      render: v => <Text strong>{v}</Text>,
      sorter: (a, b) => a.name.localeCompare(b.name),
    },
    {
      title: 'Category', dataIndex: 'category_name', key: 'category_name', width: 150,
      render: v => v ? <Tag color="blue">{v}</Tag> : <Text type="secondary">—</Text>,
      filters: items ? [...new Set(items.map(i => i.category_name).filter(Boolean))].map(c => ({ text: c, value: c })) : [],
      onFilter: (val, rec) => rec.category_name === val,
    },
    {
      title: 'Unit', dataIndex: 'unit', key: 'unit', width: 80, align: 'center',
      render: v => v || <Text type="secondary">—</Text>,
    },
  ]

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Items List</Title>
          <Text type="secondary">All items with item code, name and image</Text>
        </div>
        <Space>
          <Button onClick={generate} loading={loading}>Refresh</Button>
          {items && (
            <Button type="primary" icon={<PrinterOutlined />} onClick={() => openBrowserPreview(buildItemsListHtml(items, appName))}>
              Print Report
            </Button>
          )}
        </Space>
      </div>

      {!items && !loading && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 320 }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <Space direction="vertical" size={2}>
                <Text style={{ fontSize: 14, fontWeight: 500 }}>Click Generate Report to load data</Text>
                <Text type="secondary">Report will show all items with their codes, names and images</Text>
              </Space>
            }
          >
            <Button type="primary" icon={<FileTextOutlined />} onClick={generate}>Generate Report</Button>
          </Empty>
        </div>
      )}

      {loading && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 320 }}>
          <Spin size="large" tip="Loading items..." />
        </div>
      )}

      {items && !loading && (
        <>
          <Row gutter={16}>
            {[
              { label: 'Total Items',     value: items.length,                            color: '#1677ff' },
              { label: 'With Image',      value: items.filter(i => i.image_data).length,  color: '#52c41a' },
              { label: 'Without Image',   value: items.filter(i => !i.image_data).length, color: items.some(i => !i.image_data) ? '#faad14' : '#52c41a' },
              { label: 'Categories',      value: new Set(items.map(i => i.category_name).filter(Boolean)).size },
            ].map((s, i) => (
              <Col span={6} key={i}>
                <Card bordered={false} style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.07)', borderRadius: 10 }}>
                  <Statistic title={s.label} value={s.value} valueStyle={s.color ? { color: s.color } : {}} />
                </Card>
              </Col>
            ))}
          </Row>

          <Card bordered={false} style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.07)', borderRadius: 10 }} styles={{ body: { padding: '16px 20px' } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                <ClockCircleOutlined style={{ marginRight: 5 }} />
                Generated {generated}
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>{items.length} items</Text>
            </div>
            <Table
              dataSource={items}
              columns={columns}
              rowKey="id"
              size="middle"
              scroll={{ x: 'max-content' }}
              pagination={{ pageSize: 20, showSizeChanger: true, pageSizeOptions: [20, 50, 100], showTotal: t => `${t} items` }}
            />
          </Card>
        </>
      )}
    </Space>
  )
}

// ─── Shared sales data fetcher hook ───────────────────────────────────────────
function useSalesData() {
  const defaultRange = [dayjs().startOf('month'), dayjs().endOf('month')]
  const [dateRange, setDateRange] = useState(defaultRange)
  const [rows, setRows] = useState(null)
  const [loading, setLoading] = useState(false)
  const [generated, setGenerated] = useState(null)

  useEffect(() => { generate(defaultRange) }, [])

  const generate = async (range) => {
    setLoading(true)
    const res = await api.getGlobalSalesReport(range[0].format('YYYY-MM-DD'), range[1].format('YYYY-MM-DD'))
    if (res?.success) { setRows(res.data); setGenerated(dayjs().format('DD MMM YYYY, HH:mm')) }
    setLoading(false)
  }

  const handleRangeChange = (val) => { if (!val) return; setDateRange(val); generate(val) }

  return { dateRange, rows, loading, generated, handleRangeChange }
}

// ─── PKR Sales Report print template ──────────────────────────────────────────
function buildPkrSalesHtml(rows, fromDate, toDate, appName) {
  const now = dayjs().format('DD MMM YYYY, HH:mm')
  const fmt = v => `PKR ${Number(v || 0).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const grandInQty  = rows.reduce((s, r) => s + (Number(r.in_quantity) || 0), 0)
  const grandInPkr  = rows.reduce((s, r) => s + (Number(r.total_in_pkr) || 0), 0)
  const grandOutQty = rows.reduce((s, r) => s + (Number(r.out_quantity) || 0), 0)
  const grandOutPkr = rows.reduce((s, r) => s + (Number(r.total_out_pkr) || 0), 0)
  const grandProfit = grandOutPkr - grandInPkr

  const tableRows = rows.map((r, i) => {
    const unitIn  = r.in_quantity  ? (r.total_in_pkr  || 0) / r.in_quantity  : 0
    const unitOut = r.out_quantity ? (r.total_out_pkr || 0) / r.out_quantity : 0
    const profit  = (r.total_out_pkr || 0) - (r.total_in_pkr || 0)
    return `<tr>
      <td style="text-align:center">${i + 1}</td>
      <td style="font-weight:600;color:#1677ff;font-family:monospace">${r.sku}</td>
      <td style="font-weight:500">${r.item_name}</td>
      <td style="text-align:center">${r.unit || '—'}</td>
      <td style="text-align:center">${r.in_quantity || 0}</td>
      <td style="text-align:right;color:#888">${fmt(unitIn)}</td>
      <td style="text-align:right;font-weight:600">${fmt(r.total_in_pkr)}</td>
      <td style="text-align:center">${r.out_quantity || 0}</td>
      <td style="text-align:right;color:#888">${fmt(unitOut)}</td>
      <td style="text-align:right;font-weight:600;color:#1677ff">${fmt(r.total_out_pkr)}</td>
      <td style="text-align:right;font-weight:700;color:${profit >= 0 ? '#389e0d' : '#cf1322'}">${fmt(profit)}</td>
    </tr>`
  }).join('')

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<title>Global Sales Report (PKR)</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Arial,sans-serif;font-size:11px;color:#111}
  .header{padding:18px 24px;border-bottom:3px solid #1677ff;display:flex;justify-content:space-between;align-items:center}
  .logo{width:36px;height:36px;background:linear-gradient(135deg,#1677ff,#003eb3);border-radius:7px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:16px;flex-shrink:0}
  .brand{display:flex;align-items:center;gap:10px}
  .brand-name{font-size:15px;font-weight:700;color:#1677ff}
  .brand-sub{font-size:10px;color:#999;margin-top:1px}
  .report-name{font-size:17px;font-weight:700}
  .report-date{font-size:10px;color:#888;margin-top:3px;text-align:right}
  .stats{display:flex;border-bottom:1px solid #eee;background:#f8faff}
  .stat{flex:1;padding:10px 18px;border-right:1px solid #eee}
  .stat:last-child{border-right:none}
  .stat-label{font-size:9px;text-transform:uppercase;color:#999;letter-spacing:.5px}
  .stat-value{font-size:13px;font-weight:700;color:#1677ff;margin-top:2px}
  .body{padding:16px 24px}
  table{width:100%;border-collapse:collapse}
  thead tr.group th{font-size:9px;font-weight:700;padding:5px 8px;text-align:center;letter-spacing:.3px}
  thead tr.cols th{color:#fff;font-size:10px;font-weight:700;padding:6px 8px;text-align:left;letter-spacing:.3px}
  th.in-group{background:#2f54eb}th.out-group{background:#096dd9}th.base{background:#1677ff}th.profit-group{background:#389e0d}
  thead th.r{text-align:right}thead th.c{text-align:center}
  tbody td{padding:6px 8px;border-bottom:1px solid #f0f0f0;vertical-align:middle}
  tbody tr:nth-child(even) td{background:#f7faff}
  tfoot td{padding:8px;border-top:2px solid #1677ff;font-weight:700;background:#e6f4ff}
  .footer{padding:10px 24px;border-top:1px solid #eee;display:flex;justify-content:space-between;font-size:9px;color:#bbb;margin-top:8px}
  .no-print{padding:10px 24px;background:#fffbe6;border-bottom:1px solid #ffe58f;display:flex;align-items:center;gap:12px}
  @media print{.no-print{display:none}@page{margin:8mm;size:A4 landscape}}
</style>
</head><body>
<div class="no-print">
  <button onclick="window.print()" style="background:#1677ff;color:#fff;border:none;padding:6px 20px;border-radius:5px;font-size:12px;cursor:pointer;font-weight:600;">🖨&nbsp; Print / Save PDF</button>
  <span style="font-size:11px;color:#888;">Use browser Print dialog — choose "Save as PDF" to export</span>
</div>
<div class="header">
  <div class="brand"><div class="logo">R</div><div><div class="brand-name">${appName}</div><div class="brand-sub">Inventory Management System</div></div></div>
  <div><div class="report-name">Global Sales — In &amp; Out Prices (PKR)</div><div class="report-date">Period: ${fromDate} — ${toDate}</div><div class="report-date">Generated: ${now}</div></div>
</div>
<div class="stats">
  <div class="stat"><div class="stat-label">Period</div><div class="stat-value" style="font-size:11px;color:#333">${fromDate} – ${toDate}</div></div>
  <div class="stat"><div class="stat-label">Items</div><div class="stat-value">${rows.length}</div></div>
  <div class="stat"><div class="stat-label">Total In Qty</div><div class="stat-value">${grandInQty}</div></div>
  <div class="stat"><div class="stat-label">Total In (PKR)</div><div class="stat-value">${fmt(grandInPkr)}</div></div>
  <div class="stat"><div class="stat-label">Total Out Qty</div><div class="stat-value">${grandOutQty}</div></div>
  <div class="stat"><div class="stat-label">Total Out (PKR)</div><div class="stat-value">${fmt(grandOutPkr)}</div></div>
  <div class="stat"><div class="stat-label">Est Profit (PKR)</div><div class="stat-value" style="color:${grandProfit >= 0 ? '#389e0d' : '#cf1322'}">${fmt(grandProfit)}</div></div>
</div>
<div class="body">
  <table>
    <thead>
      <tr class="group">
        <th class="base" rowspan="2" style="text-align:center">#</th>
        <th class="base" rowspan="2">Code</th>
        <th class="base" rowspan="2">Item</th>
        <th class="base" rowspan="2" style="text-align:center">Unit</th>
        <th class="in-group" colspan="3" style="color:#fff">In Stock (PKR)</th>
        <th class="out-group" colspan="3" style="color:#fff">Out Stock (Est PKR)</th>
        <th class="profit-group" rowspan="2" style="color:#fff;text-align:right">Est Profit (PKR)</th>
      </tr>
      <tr class="cols">
        <th class="in-group c">Qty</th><th class="in-group r">Price/Unit</th><th class="in-group r">Total</th>
        <th class="out-group c">Qty</th><th class="out-group r">Est Price/Unit</th><th class="out-group r">Est Total</th>
      </tr>
    </thead>
    <tbody>${tableRows}</tbody>
    <tfoot><tr>
      <td colspan="4" style="text-align:right;color:#666">Grand Total</td>
      <td style="text-align:center">${grandInQty}</td><td></td><td style="text-align:right">${fmt(grandInPkr)}</td>
      <td style="text-align:center">${grandOutQty}</td><td></td><td style="text-align:right;color:#1677ff">${fmt(grandOutPkr)}</td>
      <td style="text-align:right;color:${grandProfit >= 0 ? '#389e0d' : '#cf1322'}">${fmt(grandProfit)}</td>
    </tr></tfoot>
  </table>
</div>
<div class="footer"><span>© R Soft Solutions — Inventory Management System</span><span>Global Sales (PKR) &nbsp;|&nbsp; ${now}</span></div>
</body></html>`
}

// ─── USD Sales Report print template ──────────────────────────────────────────
function buildUsdSalesHtml(rows, fromDate, toDate, appName) {
  const now = dayjs().format('DD MMM YYYY, HH:mm')
  const fmt = v => `$ ${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const grandInQty  = rows.reduce((s, r) => s + (Number(r.in_quantity) || 0), 0)
  const grandInUsd  = rows.reduce((s, r) => s + (Number(r.total_in_usd) || 0), 0)
  const grandOutQty = rows.reduce((s, r) => s + (Number(r.out_quantity) || 0), 0)
  const grandOutUsd = rows.reduce((s, r) => s + (Number(r.total_sale_usd) || 0), 0)
  const grandProfit = grandOutUsd - grandInUsd

  const tableRows = rows.map((r, i) => {
    const unitIn  = r.in_quantity  ? (Number(r.total_in_usd)   || 0) / Number(r.in_quantity)  : 0
    const unitOut = r.out_quantity ? (Number(r.total_sale_usd) || 0) / Number(r.out_quantity) : 0
    const profit  = (Number(r.total_sale_usd) || 0) - (Number(r.total_in_usd) || 0)
    return `<tr>
      <td style="text-align:center">${i + 1}</td>
      <td style="font-weight:600;color:#1677ff;font-family:monospace">${r.sku}</td>
      <td style="font-weight:500">${r.item_name}</td>
      <td style="text-align:center">${r.unit || '—'}</td>
      <td style="text-align:center">${Number(r.in_quantity) || 0}</td>
      <td style="text-align:right;color:#888">${fmt(unitIn)}</td>
      <td style="text-align:right;font-weight:600">${fmt(r.total_in_usd)}</td>
      <td style="text-align:center">${Number(r.out_quantity) || 0}</td>
      <td style="text-align:right;color:#888">${fmt(unitOut)}</td>
      <td style="text-align:right;font-weight:600;color:#389e0d">${fmt(r.total_sale_usd)}</td>
      <td style="text-align:right;font-weight:700;color:${profit >= 0 ? '#389e0d' : '#cf1322'}">${fmt(profit)}</td>
    </tr>`
  }).join('')

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<title>Global Sales Report (USD)</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Arial,sans-serif;font-size:11px;color:#111}
  .header{padding:18px 24px;border-bottom:3px solid #389e0d;display:flex;justify-content:space-between;align-items:center}
  .logo{width:36px;height:36px;background:linear-gradient(135deg,#389e0d,#135200);border-radius:7px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:16px;flex-shrink:0}
  .brand{display:flex;align-items:center;gap:10px}
  .brand-name{font-size:15px;font-weight:700;color:#389e0d}
  .brand-sub{font-size:10px;color:#999;margin-top:1px}
  .report-name{font-size:17px;font-weight:700}
  .report-date{font-size:10px;color:#888;margin-top:3px;text-align:right}
  .stats{display:flex;border-bottom:1px solid #eee;background:#f6ffed}
  .stat{flex:1;padding:10px 18px;border-right:1px solid #eee}
  .stat:last-child{border-right:none}
  .stat-label{font-size:9px;text-transform:uppercase;color:#999;letter-spacing:.5px}
  .stat-value{font-size:13px;font-weight:700;color:#389e0d;margin-top:2px}
  .body{padding:16px 24px}
  table{width:100%;border-collapse:collapse}
  thead tr.group th{font-size:9px;font-weight:700;padding:5px 8px;text-align:center;letter-spacing:.3px}
  thead tr.cols th{color:#fff;font-size:10px;font-weight:700;padding:6px 8px;text-align:left;letter-spacing:.3px}
  th.in-group{background:#389e0d}th.out-group{background:#237804}th.base{background:#135200}th.profit-group{background:#092b00}
  thead th.r{text-align:right}thead th.c{text-align:center}
  tbody td{padding:6px 8px;border-bottom:1px solid #f0f0f0;vertical-align:middle}
  tbody tr:nth-child(even) td{background:#f6ffed}
  tfoot td{padding:8px;border-top:2px solid #389e0d;font-weight:700;background:#d9f7be}
  .footer{padding:10px 24px;border-top:1px solid #eee;display:flex;justify-content:space-between;font-size:9px;color:#bbb;margin-top:8px}
  .no-print{padding:10px 24px;background:#fffbe6;border-bottom:1px solid #ffe58f;display:flex;align-items:center;gap:12px}
  @media print{.no-print{display:none}@page{margin:8mm;size:A4 landscape}}
</style>
</head><body>
<div class="no-print">
  <button onclick="window.print()" style="background:#389e0d;color:#fff;border:none;padding:6px 20px;border-radius:5px;font-size:12px;cursor:pointer;font-weight:600;">🖨&nbsp; Print / Save PDF</button>
  <span style="font-size:11px;color:#888;">Use browser Print dialog — choose "Save as PDF" to export</span>
</div>
<div class="header">
  <div class="brand"><div class="logo">R</div><div><div class="brand-name">${appName}</div><div class="brand-sub">Inventory Management System</div></div></div>
  <div><div class="report-name">Global Sales — In &amp; Out Prices (USD)</div><div class="report-date">Period: ${fromDate} — ${toDate}</div><div class="report-date">Generated: ${now}</div></div>
</div>
<div class="stats">
  <div class="stat"><div class="stat-label">Period</div><div class="stat-value" style="font-size:11px;color:#333">${fromDate} – ${toDate}</div></div>
  <div class="stat"><div class="stat-label">Items</div><div class="stat-value">${rows.length}</div></div>
  <div class="stat"><div class="stat-label">Total In Qty</div><div class="stat-value">${grandInQty}</div></div>
  <div class="stat"><div class="stat-label">Est Total In (USD)</div><div class="stat-value">${fmt(grandInUsd)}</div></div>
  <div class="stat"><div class="stat-label">Total Out Qty</div><div class="stat-value">${grandOutQty}</div></div>
  <div class="stat"><div class="stat-label">Total Out (USD)</div><div class="stat-value">${fmt(grandOutUsd)}</div></div>
  <div class="stat"><div class="stat-label">Est Profit (USD)</div><div class="stat-value" style="color:${grandProfit >= 0 ? '#389e0d' : '#cf1322'}">${fmt(grandProfit)}</div></div>
</div>
<div class="body">
  <table>
    <thead>
      <tr class="group">
        <th class="base" rowspan="2" style="text-align:center">#</th>
        <th class="base" rowspan="2">Code</th>
        <th class="base" rowspan="2">Item</th>
        <th class="base" rowspan="2" style="text-align:center">Unit</th>
        <th class="in-group" colspan="3" style="color:#fff">Est In Stock (USD)</th>
        <th class="out-group" colspan="3" style="color:#fff">Out Stock (USD)</th>
        <th class="profit-group" rowspan="2" style="color:#fff;text-align:right">Est Profit (USD)</th>
      </tr>
      <tr class="cols">
        <th class="in-group c">Qty</th><th class="in-group r">Est Price/Unit</th><th class="in-group r">Est Total</th>
        <th class="out-group c">Qty</th><th class="out-group r">Price/Unit</th><th class="out-group r">Total</th>
      </tr>
    </thead>
    <tbody>${tableRows}</tbody>
    <tfoot><tr>
      <td colspan="4" style="text-align:right;color:#666">Grand Total</td>
      <td style="text-align:center">${grandInQty}</td><td></td><td style="text-align:right">${fmt(grandInUsd)}</td>
      <td style="text-align:center">${grandOutQty}</td><td></td><td style="text-align:right;color:#389e0d">${fmt(grandOutUsd)}</td>
      <td style="text-align:right;color:${grandProfit >= 0 ? '#389e0d' : '#cf1322'}">${fmt(grandProfit)}</td>
    </tr></tfoot>
  </table>
</div>
<div class="footer"><span>© R Soft Solutions — Inventory Management System</span><span>Global Sales (USD) &nbsp;|&nbsp; ${now}</span></div>
</body></html>`
}

// ─── Global Sales PKR Report ───────────────────────────────────────────────────
function GlobalSalesPkrReport() {
  const { appName } = useAppConfig()
  const { dateRange, rows, loading, generated, handleRangeChange } = useSalesData()

  const fmt = v => `PKR ${Number(v || 0).toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const grandInQty  = rows ? rows.reduce((s, r) => s + (Number(r.in_quantity)  || 0), 0) : 0
  const grandInPkr  = rows ? rows.reduce((s, r) => s + (Number(r.total_in_pkr)  || 0), 0) : 0
  const grandOutQty = rows ? rows.reduce((s, r) => s + (Number(r.out_quantity) || 0), 0) : 0
  const grandOutPkr = rows ? rows.reduce((s, r) => s + (Number(r.total_out_pkr) || 0), 0) : 0
  const grandProfit = grandOutPkr - grandInPkr

  const columns = [
    { title: '#', key: 'seq', width: 48, align: 'center', render: (_, __, i) => <Text type="secondary" style={{ fontSize: 12 }}>{i + 1}</Text> },
    { title: 'Item Code', dataIndex: 'sku', key: 'sku', width: 120, render: v => <Text strong style={{ color: '#1677ff', fontFamily: 'monospace' }}>{v}</Text>, sorter: (a, b) => a.sku.localeCompare(b.sku) },
    { title: 'Item Name', dataIndex: 'item_name', key: 'item_name', render: v => <Text strong>{v}</Text>, sorter: (a, b) => a.item_name.localeCompare(b.item_name) },
    { title: 'Unit', dataIndex: 'unit', key: 'unit', width: 70, align: 'center', render: v => v || <Text type="secondary">—</Text> },
    {
      title: <span style={{ color: '#2f54eb' }}>In Stock</span>,
      children: [
        { title: 'Qty', dataIndex: 'in_quantity', key: 'in_quantity', width: 70, align: 'center', render: v => <Text style={{ color: '#2f54eb' }}>{Number(v) || 0}</Text> },
        { title: 'Price / Unit (PKR)', key: 'in_unit', width: 160, align: 'right', render: (_, r) => <Text type="secondary">{fmt(r.in_quantity ? (r.total_in_pkr || 0) / r.in_quantity : 0)}</Text> },
        { title: 'Total In (PKR)', key: 'total_in', width: 150, align: 'right', render: (_, r) => <Text style={{ color: '#2f54eb' }}>{fmt(r.total_in_pkr)}</Text>, sorter: (a, b) => (a.total_in_pkr || 0) - (b.total_in_pkr || 0) },
      ],
    },
    {
      title: <span style={{ color: '#096dd9' }}>Out Stock (Est PKR)</span>,
      children: [
        { title: 'Qty', dataIndex: 'out_quantity', key: 'out_quantity', width: 70, align: 'center', render: v => <Text style={{ color: '#096dd9' }}>{Number(v) || 0}</Text> },
        { title: 'Est Price / Unit (PKR)', key: 'out_unit', width: 170, align: 'right', render: (_, r) => <Text type="secondary">{fmt(r.out_quantity ? (r.total_out_pkr || 0) / r.out_quantity : 0)}</Text> },
        { title: 'Est Total Out (PKR)', key: 'total_out', width: 160, align: 'right', render: (_, r) => <Text strong style={{ color: '#1677ff' }}>{fmt(r.total_out_pkr)}</Text>, sorter: (a, b) => (a.total_out_pkr || 0) - (b.total_out_pkr || 0) },
      ],
    },
    {
      title: 'Est Profit (PKR)', key: 'profit', width: 160, align: 'right',
      render: (_, r) => {
        const profit = (r.total_out_pkr || 0) - (r.total_in_pkr || 0)
        return <Text strong style={{ color: profit >= 0 ? '#52c41a' : '#ff4d4f' }}>{fmt(profit)}</Text>
      },
      sorter: (a, b) => ((a.total_out_pkr || 0) - (a.total_in_pkr || 0)) - ((b.total_out_pkr || 0) - (b.total_in_pkr || 0)),
    },
  ]

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Global Sales — In &amp; Out Prices (PKR)</Title>
          <Text type="secondary">In stock purchase price and out stock sale price (USD→PKR), grouped by item</Text>
        </div>
        <Space wrap>
          <RangePicker value={dateRange} onChange={handleRangeChange} format="DD MMM YYYY" allowClear={false} />
          {rows && (
            <Button type="primary" icon={<PrinterOutlined />}
              onClick={() => openBrowserPreview(buildPkrSalesHtml(rows, dateRange[0].format('DD MMM YYYY'), dateRange[1].format('DD MMM YYYY'), appName))}>
              Print Report
            </Button>
          )}
        </Space>
      </div>

      {loading && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 320 }}><Spin size="large" tip="Loading..." /></div>}

      {!loading && rows && (
        <>
          <Row gutter={12}>
            {[
              { label: 'Items', value: rows.length, color: '#1677ff' },
              { label: 'Total In Qty', value: grandInQty, color: '#2f54eb' },
              { label: 'Total In (PKR)', value: fmt(grandInPkr), color: '#2f54eb' },
              { label: 'Total Out Qty', value: grandOutQty, color: '#096dd9' },
              { label: 'Total Out (PKR)', value: fmt(grandOutPkr), color: '#1677ff' },
              { label: 'Est Profit (PKR)', value: fmt(grandProfit), color: grandProfit >= 0 ? '#52c41a' : '#ff4d4f' },
            ].map((s, i) => (
              <Col span={Math.floor(24 / 6)} key={i} style={{ minWidth: 0 }}>
                <Card bordered={false} style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.07)', borderRadius: 10 }}>
                  <Statistic title={s.label} value={s.value} valueStyle={{ color: s.color, fontSize: 14 }} />
                </Card>
              </Col>
            ))}
          </Row>

          {rows.length === 0 ? (
            <Empty description="No movements in selected period" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <Card bordered={false} style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.07)', borderRadius: 10 }} styles={{ body: { padding: '16px 20px' } }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <Text type="secondary" style={{ fontSize: 12 }}><ClockCircleOutlined style={{ marginRight: 5 }} />Generated {generated}</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>{rows.length} items</Text>
              </div>
              <Table
                dataSource={rows} columns={columns} rowKey="id" size="middle" scroll={{ x: 'max-content' }} bordered
                pagination={{ pageSize: 20, showSizeChanger: true, pageSizeOptions: [20, 50, 100], showTotal: t => `${t} items` }}
                summary={() => (
                  <Table.Summary fixed>
                    <Table.Summary.Row style={{ background: '#e6f4ff', fontWeight: 700 }}>
                      <Table.Summary.Cell index={0} colSpan={4} align="right"><Text strong>Grand Total</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={4} align="center"><Text strong style={{ color: '#2f54eb' }}>{grandInQty}</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={5} />
                      <Table.Summary.Cell index={6} align="right"><Text strong style={{ color: '#2f54eb' }}>{fmt(grandInPkr)}</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={7} align="center"><Text strong style={{ color: '#096dd9' }}>{grandOutQty}</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={8} />
                      <Table.Summary.Cell index={9} align="right"><Text strong style={{ color: '#1677ff' }}>{fmt(grandOutPkr)}</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={10} align="right"><Text strong style={{ color: grandProfit >= 0 ? '#52c41a' : '#ff4d4f' }}>{fmt(grandProfit)}</Text></Table.Summary.Cell>
                    </Table.Summary.Row>
                  </Table.Summary>
                )}
              />
            </Card>
          )}
        </>
      )}
    </Space>
  )
}

// ─── Global Sales USD Report ───────────────────────────────────────────────────
function GlobalSalesUsdReport() {
  const { appName } = useAppConfig()
  const { dateRange, rows, loading, generated, handleRangeChange } = useSalesData()

  const fmt = v => `$ ${Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const grandInQty  = rows ? rows.reduce((s, r) => s + (Number(r.in_quantity)   || 0), 0) : 0
  const grandInUsd  = rows ? rows.reduce((s, r) => s + (Number(r.total_in_usd)  || 0), 0) : 0
  const grandOutQty = rows ? rows.reduce((s, r) => s + (Number(r.out_quantity)  || 0), 0) : 0
  const grandOutUsd = rows ? rows.reduce((s, r) => s + (Number(r.total_sale_usd)|| 0), 0) : 0
  const grandProfit = grandOutUsd - grandInUsd

  const columns = [
    { title: '#', key: 'seq', width: 48, align: 'center', render: (_, __, i) => <Text type="secondary" style={{ fontSize: 12 }}>{i + 1}</Text> },
    { title: 'Item Code', dataIndex: 'sku', key: 'sku', width: 120, render: v => <Text strong style={{ color: '#1677ff', fontFamily: 'monospace' }}>{v}</Text>, sorter: (a, b) => a.sku.localeCompare(b.sku) },
    { title: 'Item Name', dataIndex: 'item_name', key: 'item_name', render: v => <Text strong>{v}</Text>, sorter: (a, b) => a.item_name.localeCompare(b.item_name) },
    { title: 'Unit', dataIndex: 'unit', key: 'unit', width: 70, align: 'center', render: v => v || <Text type="secondary">—</Text> },
    {
      title: <span style={{ color: '#389e0d' }}>Est In Stock (USD)</span>,
      children: [
        { title: 'Qty', dataIndex: 'in_quantity', key: 'in_quantity', width: 70, align: 'center', render: v => <Text style={{ color: '#389e0d' }}>{Number(v) || 0}</Text> },
        { title: 'Est Price / Unit', key: 'in_unit', width: 150, align: 'right', render: (_, r) => <Text type="secondary">{fmt(r.in_quantity ? (Number(r.total_in_usd) || 0) / Number(r.in_quantity) : 0)}</Text> },
        { title: 'Est Total In (USD)', key: 'total_in', width: 150, align: 'right', render: (_, r) => <Text style={{ color: '#389e0d' }}>{fmt(r.total_in_usd)}</Text>, sorter: (a, b) => (Number(a.total_in_usd) || 0) - (Number(b.total_in_usd) || 0) },
      ],
    },
    {
      title: <span style={{ color: '#237804' }}>Out Stock (USD)</span>,
      children: [
        { title: 'Qty', dataIndex: 'out_quantity', key: 'out_quantity', width: 70, align: 'center', render: v => <Text style={{ color: '#237804' }}>{Number(v) || 0}</Text> },
        { title: 'Price / Unit', key: 'out_unit', width: 130, align: 'right', render: (_, r) => <Text type="secondary">{fmt(r.out_quantity ? (Number(r.total_sale_usd) || 0) / Number(r.out_quantity) : 0)}</Text> },
        { title: 'Total Out (USD)', key: 'total_out', width: 140, align: 'right', render: (_, r) => <Text strong style={{ color: '#237804' }}>{fmt(r.total_sale_usd)}</Text>, sorter: (a, b) => (Number(a.total_sale_usd) || 0) - (Number(b.total_sale_usd) || 0) },
      ],
    },
    {
      title: 'Est Profit (USD)', key: 'profit', width: 150, align: 'right',
      render: (_, r) => {
        const profit = (Number(r.total_sale_usd) || 0) - (Number(r.total_in_usd) || 0)
        return <Text strong style={{ color: profit >= 0 ? '#52c41a' : '#ff4d4f' }}>{fmt(profit)}</Text>
      },
      sorter: (a, b) => ((Number(a.total_sale_usd) || 0) - (Number(a.total_in_usd) || 0)) - ((Number(b.total_sale_usd) || 0) - (Number(b.total_in_usd) || 0)),
    },
  ]

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Global Sales — In &amp; Out Prices (USD)</Title>
          <Text type="secondary">In stock purchase price (PKR→USD) and out stock sale price in USD, grouped by item</Text>
        </div>
        <Space wrap>
          <RangePicker value={dateRange} onChange={handleRangeChange} format="DD MMM YYYY" allowClear={false} />
          {rows && (
            <Button style={{ background: '#389e0d', borderColor: '#389e0d', color: 'white' }} icon={<PrinterOutlined />}
              onClick={() => openBrowserPreview(buildUsdSalesHtml(rows, dateRange[0].format('DD MMM YYYY'), dateRange[1].format('DD MMM YYYY'), appName))}>
              Print Report
            </Button>
          )}
        </Space>
      </div>

      {loading && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 320 }}><Spin size="large" tip="Loading..." /></div>}

      {!loading && rows && (
        <>
          <Row gutter={12}>
            {[
              { label: 'Items', value: rows.length, color: '#1677ff' },
              { label: 'Total In Qty', value: grandInQty, color: '#389e0d' },
              { label: 'Est Total In (USD)', value: fmt(grandInUsd), color: '#389e0d' },
              { label: 'Total Out Qty', value: grandOutQty, color: '#237804' },
              { label: 'Total Out (USD)', value: fmt(grandOutUsd), color: '#237804' },
              { label: 'Est Profit (USD)', value: fmt(grandProfit), color: grandProfit >= 0 ? '#52c41a' : '#ff4d4f' },
            ].map((s, i) => (
              <Col span={Math.floor(24 / 6)} key={i} style={{ minWidth: 0 }}>
                <Card bordered={false} style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.07)', borderRadius: 10 }}>
                  <Statistic title={s.label} value={s.value} valueStyle={{ color: s.color, fontSize: 14 }} />
                </Card>
              </Col>
            ))}
          </Row>

          {rows.length === 0 ? (
            <Empty description="No movements in selected period" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <Card bordered={false} style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.07)', borderRadius: 10 }} styles={{ body: { padding: '16px 20px' } }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <Text type="secondary" style={{ fontSize: 12 }}><ClockCircleOutlined style={{ marginRight: 5 }} />Generated {generated}</Text>
                <Text type="secondary" style={{ fontSize: 12 }}>{rows.length} items</Text>
              </div>
              <Table
                dataSource={rows} columns={columns} rowKey="id" size="middle" scroll={{ x: 'max-content' }} bordered
                pagination={{ pageSize: 20, showSizeChanger: true, pageSizeOptions: [20, 50, 100], showTotal: t => `${t} items` }}
                summary={() => (
                  <Table.Summary fixed>
                    <Table.Summary.Row style={{ background: '#f6ffed', fontWeight: 700 }}>
                      <Table.Summary.Cell index={0} colSpan={4} align="right"><Text strong>Grand Total</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={4} align="center"><Text strong style={{ color: '#389e0d' }}>{grandInQty}</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={5} />
                      <Table.Summary.Cell index={6} align="right"><Text strong style={{ color: '#389e0d' }}>{fmt(grandInUsd)}</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={7} align="center"><Text strong style={{ color: '#237804' }}>{grandOutQty}</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={8} />
                      <Table.Summary.Cell index={9} align="right"><Text strong style={{ color: '#237804' }}>{fmt(grandOutUsd)}</Text></Table.Summary.Cell>
                      <Table.Summary.Cell index={10} align="right"><Text strong style={{ color: grandProfit >= 0 ? '#52c41a' : '#ff4d4f' }}>{fmt(grandProfit)}</Text></Table.Summary.Cell>
                    </Table.Summary.Row>
                  </Table.Summary>
                )}
              />
            </Card>
          )}
        </>
      )}
    </Space>
  )
}

// ─── Report catalog ────────────────────────────────────────────────────────────
const CATALOG = [
  { key: 'items-list',       title: 'Items List',         icon: <AppstoreOutlined />,    Component: ItemsListReport },
  { key: 'global-sales-pkr', title: 'Global Sales (PKR)', icon: <ShoppingCartOutlined />, Component: GlobalSalesPkrReport },
  { key: 'global-sales-usd', title: 'Global Sales (USD)', icon: <ShoppingCartOutlined />, Component: GlobalSalesUsdReport },
]

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function Reports() {
  const [selected, setSelected] = useState(null)
  const report = CATALOG.find(r => r.key === selected)

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div>
        <Title level={4} style={{ margin: 0 }}>
          <BarChartOutlined style={{ marginRight: 8, color: '#1677ff' }} />
          Reports
        </Title>
        <Text type="secondary">Select a report to generate and print</Text>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {CATALOG.map(r => (
          <div
            key={r.key}
            onClick={() => setSelected(selected === r.key ? null : r.key)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 16px',
              borderRadius: 8,
              border: `2px solid ${selected === r.key ? '#1677ff' : '#e0e0e0'}`,
              background: selected === r.key ? '#e6f4ff' : 'white',
              cursor: 'pointer',
              boxShadow: selected === r.key ? '0 2px 8px rgba(22,119,255,0.15)' : '0 1px 3px rgba(0,0,0,0.06)',
              transition: 'all 0.18s',
              userSelect: 'none',
            }}
            onMouseEnter={e => { if (selected !== r.key) { e.currentTarget.style.borderColor = '#91caff'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)' } }}
            onMouseLeave={e => { if (selected !== r.key) { e.currentTarget.style.borderColor = '#e0e0e0'; e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.06)' } }}
          >
            <span style={{ fontSize: 16, color: selected === r.key ? '#1677ff' : '#8c8c8c' }}>{r.icon}</span>
            <span style={{ fontWeight: 600, fontSize: 13, color: selected === r.key ? '#1677ff' : '#222' }}>{r.title}</span>
          </div>
        ))}
      </div>

      {selected && report && <report.Component key={selected} />}
    </Space>
  )
}
