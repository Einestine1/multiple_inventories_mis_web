import { useState } from 'react'
import { Modal, Upload, Table, Tag, Space, Typography, DatePicker, Select, Alert, Progress, App } from 'antd'
import { InboxOutlined, CheckCircleOutlined, PlusCircleOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'
import * as api from '../api/index.js'

const { Text } = Typography
const { Dragger } = Upload

const ADJUST_REASONS = ['Opening Stock', 'Recount', 'Damaged', 'Lost/Missing', 'Expired', 'Other']

function detectColumns(headers) {
  const h = headers.map(v => String(v ?? '').toLowerCase().trim())
  const find = (...keys) => h.findIndex(v => keys.some(k => v.includes(k)))
  return {
    skuCol:      find('model', 'sku', 'code', 'item code'),
    nameCol:     find('name', 'item name', 'description', 'title'),
    qtyCol:      find('qty', 'quantity', 'stock', 'count'),
    minLocalCol: find('min local', 'local min', 'min stock', 'min_stock'),
    minGlobalCol:find('min global', 'global min', 'min_global'),
    categoryCol: find('category', 'cat', 'group', 'type'),
  }
}

function parseExcel(file, existingItems, categories) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' })
        if (rows.length < 2) { reject(new Error('Sheet has no data rows')); return }

        const cols = detectColumns(rows[0])
        if (cols.skuCol === -1) { reject(new Error('Could not find SKU/Model column. Header must contain "Model", "SKU", or "Code"')); return }
        if (cols.qtyCol  === -1) { reject(new Error('Could not find Quantity column. Header must contain "Qty" or "Quantity"')); return }

        const skuMap = {}
        existingItems.forEach(i => { skuMap[String(i.sku).toLowerCase().trim()] = i })

        const catMap = {}
        categories.forEach(c => { catMap[c.name.toLowerCase().trim()] = c })

        const parsed = []
        for (let i = 1; i < rows.length; i++) {
          const row = rows[i]
          const sku      = String(row[cols.skuCol]  ?? '').trim()
          const name     = cols.nameCol     !== -1 ? String(row[cols.nameCol]     ?? '').trim() : ''
          const qty      = parseInt(row[cols.qtyCol]) || 0
          const minLocal = cols.minLocalCol  !== -1 ? parseInt(row[cols.minLocalCol])  || 0 : 0
          const minGlobal= cols.minGlobalCol !== -1 ? parseInt(row[cols.minGlobalCol]) || 0 : 0
          const catName  = cols.categoryCol  !== -1 ? String(row[cols.categoryCol] ?? '').trim() : ''
          if (!sku || qty === 0) continue

          const existing = skuMap[sku.toLowerCase()]
          const catMatch = catName ? catMap[catName.toLowerCase()] : null
          parsed.push({
            key: i, sku, name: name || sku, qty, minLocal, minGlobal,
            catName, catId: catMatch?.id ?? null, newCat: catName && !catMatch,
            existing: existing || null, isNew: !existing,
          })
        }
        resolve(parsed)
      } catch (err) {
        reject(new Error('Failed to parse file: ' + err.message))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsArrayBuffer(file)
  })
}

export default function ExcelImportModal({ open, onClose, onDone, stockType, existingItems, categories = [] }) {
  const [rows, setRows] = useState([])
  const [date, setDate] = useState(dayjs())
  const [reason, setReason] = useState('Opening Stock')
  const [step, setStep] = useState('upload')
  const [progress, setProgress] = useState(0)
  const [errors, setErrors] = useState([])
  const [parseError, setParseError] = useState(null)
  const { message } = App.useApp()

  const reset = () => { setRows([]); setDate(dayjs()); setReason('Opening Stock'); setStep('upload'); setProgress(0); setErrors([]); setParseError(null) }
  const handleClose = () => { reset(); onClose() }

  const handleFile = async (file) => {
    setParseError(null)
    try {
      const parsed = await parseExcel(file, existingItems, categories)
      if (!parsed.length) { setParseError('No valid rows found. Make sure SKU and Quantity columns have data.'); return false }
      setRows(parsed)
      setStep('preview')
    } catch (err) {
      setParseError(err.message)
    }
    return false
  }

  const handleImport = async () => {
    setStep('importing')
    setProgress(0)
    const errs = []
    const dateStr = date.format('YYYY-MM-DD')

    // Build a local category cache so we only create each new category once
    const catCache = {}
    categories.forEach(c => { catCache[c.name.toLowerCase().trim()] = c.id })

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      try {
        // Resolve category id — create if new
        let categoryId = row.catId
        if (row.newCat && row.catName) {
          const key = row.catName.toLowerCase().trim()
          if (catCache[key]) {
            categoryId = catCache[key]
          } else {
            const cr = await api.createCategory({ name: row.catName })
            if (!cr.success) throw new Error(`Category "${row.catName}": ${cr.error}`)
            categoryId = cr.data?.id ?? cr.data
            catCache[key] = categoryId
          }
        }

        let itemId = row.existing?.id
        if (!itemId) {
          const r = await api.createItem({
            sku: row.sku, name: row.name,
            min_stock_level: row.minLocal,
            global_min_stock_level: row.minGlobal,
            category_id: categoryId || null,
          })
          if (!r.success) throw new Error(r.error || 'Failed to create item')
          itemId = r.data?.id ?? r.data
          if (!itemId) throw new Error('Item created but no ID returned')
        }

        if (stockType === 'global') {
          const r = await api.createGlobalStockMovement({
            item_id: itemId, type: 'adjustment', quantity: row.qty,
            adjustment_reason: reason, date: dateStr, notes: 'Excel Import',
          })
          if (!r.success) throw new Error(r.error || 'Failed to create movement')
        } else {
          const r = await api.createStockMovement({
            item_id: itemId, type: 'adjustment', quantity: row.qty,
            purchase_price: 0, adjustment_reason: reason, date: dateStr, notes: 'Excel Import',
          })
          if (!r.success) throw new Error(r.error || 'Failed to create movement')
        }
      } catch (err) {
        errs.push({ sku: row.sku, error: err.message })
      }
      setProgress(Math.round(((i + 1) / rows.length) * 100))
    }

    setErrors(errs)
    setStep('done')
    if (!errs.length) message.success(`Imported ${rows.length} items successfully`)
    onDone()
  }

  const newItemCount = rows.filter(r => r.isNew).length
  const newCatCount  = [...new Set(rows.filter(r => r.newCat).map(r => r.catName))].length

  const previewColumns = [
    { title: 'SKU / Model', dataIndex: 'sku', key: 'sku', width: 130, render: v => <Text strong style={{ color: '#1677ff', fontFamily: 'monospace' }}>{v}</Text> },
    { title: 'Name', dataIndex: 'name', key: 'name' },
    { title: 'Qty', dataIndex: 'qty', key: 'qty', width: 65, align: 'right', render: v => <Text strong>{v}</Text> },
    { title: 'Min Local', dataIndex: 'minLocal', key: 'minLocal', width: 85, align: 'right', render: v => <Text type={v ? undefined : 'secondary'}>{v}</Text> },
    { title: 'Min Global', dataIndex: 'minGlobal', key: 'minGlobal', width: 90, align: 'right', render: v => <Text type={v ? undefined : 'secondary'}>{v}</Text> },
    {
      title: 'Category', dataIndex: 'catName', key: 'catName', width: 130,
      render: (v, r) => !v ? <Text type="secondary">—</Text>
        : r.newCat ? <Tag color="orange"><PlusCircleOutlined /> {v}</Tag>
        : <Tag color="blue">{v}</Tag>,
    },
    {
      title: 'Item', key: 'status', width: 100,
      render: (_, r) => r.isNew
        ? <Tag icon={<PlusCircleOutlined />} color="blue">New</Tag>
        : <Tag icon={<CheckCircleOutlined />} color="success">Existing</Tag>,
    },
  ]

  const footer = step === 'preview' ? [
    { key: 'back', label: 'Back', onClick: reset },
    { key: 'import', label: `Import ${rows.length} rows`, type: 'primary', onClick: handleImport },
  ] : step === 'done' ? [
    { key: 'close', label: 'Close', type: 'primary', onClick: handleClose },
  ] : null

  return (
    <Modal
      title={`Import from Excel — ${stockType === 'global' ? 'Global Stock' : 'Local Stock'}`}
      open={open} onCancel={handleClose} width={780} destroyOnClose
      footer={footer?.map(btn => (
        <button key={btn.key} onClick={btn.onClick} style={{ padding: '6px 16px', borderRadius: 6, cursor: 'pointer', fontWeight: 500, fontSize: 14, background: btn.type === 'primary' ? '#1677ff' : '#fff', color: btn.type === 'primary' ? '#fff' : '#333', border: btn.type === 'primary' ? '1px solid #1677ff' : '1px solid #d9d9d9', marginLeft: 8 }}>{btn.label}</button>
      ))}
    >
      {step === 'upload' && (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          {parseError && <Alert type="error" message={parseError} showIcon />}
          <Dragger beforeUpload={handleFile} accept=".xlsx,.xls,.csv" showUploadList={false} style={{ padding: '8px 0' }}>
            <p style={{ fontSize: 32, color: '#1677ff', margin: '8px 0' }}><InboxOutlined /></p>
            <p style={{ fontWeight: 600, marginBottom: 4 }}>Click or drag an Excel / CSV file here</p>
            <p style={{ color: '#888', fontSize: 12 }}>Columns: <strong>Model</strong> (SKU), <strong>Name</strong>, <strong>Quantity</strong>, <strong>Min Local</strong>, <strong>Min Global</strong>, <strong>Category</strong></p>
          </Dragger>
        </Space>
      )}

      {step === 'preview' && (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Space wrap>
            <Tag color="blue">{newItemCount} new items</Tag>
            {newCatCount > 0 && <Tag color="orange">{newCatCount} new categories</Tag>}
            <Tag color="success">{rows.length - newItemCount} existing items</Tag>
            <Tag>{rows.length} total rows</Tag>
          </Space>
          <Space wrap align="center">
            <Text type="secondary">Date:</Text>
            <DatePicker value={date} onChange={v => v && setDate(v)} allowClear={false} />
            <Text type="secondary" style={{ marginLeft: 12 }}>Adjustment Reason:</Text>
            <Select value={reason} onChange={setReason} style={{ width: 160 }} options={ADJUST_REASONS.map(r => ({ value: r, label: r }))} />
          </Space>
          <Table dataSource={rows} columns={previewColumns} size="small" pagination={{ pageSize: 10, showTotal: t => `${t} rows` }} scroll={{ y: 280, x: 'max-content' }} />
        </Space>
      )}

      {step === 'importing' && (
        <Space direction="vertical" size={16} style={{ width: '100%', padding: '16px 0' }}>
          <Text>Importing {rows.length} rows...</Text>
          <Progress percent={progress} status="active" />
        </Space>
      )}

      {step === 'done' && (
        <Space direction="vertical" size={16} style={{ width: '100%', padding: '8px 0' }}>
          <Alert type={errors.length ? 'warning' : 'success'} message={errors.length ? `Done with ${errors.length} error(s)` : `Successfully imported ${rows.length} rows`} showIcon />
          {errors.length > 0 && (
            <Table
              dataSource={errors.map((e, i) => ({ ...e, key: i }))}
              columns={[{ title: 'SKU', dataIndex: 'sku', key: 'sku', width: 140 }, { title: 'Error', dataIndex: 'error', key: 'error', render: v => <Text type="danger">{v}</Text> }]}
              size="small" pagination={false}
            />
          )}
        </Space>
      )}
    </Modal>
  )
}
