import { useEffect, useState } from 'react'
import { Table, Input, Space, Typography, Card, Tag, Tabs, Button, Modal, Form, Select, InputNumber, DatePicker, App, Tooltip, Image } from 'antd'
import { Popconfirm } from 'antd'
import { SearchOutlined, ArrowDownOutlined, ArrowUpOutlined, EditOutlined, DeleteOutlined, SaveOutlined, CloseOutlined, WarningOutlined, ToolOutlined, ImportOutlined } from '@ant-design/icons'
import ExcelImportModal from '../components/ExcelImportModal.jsx'
import dayjs from 'dayjs'
import { useAuth } from '../context/AuthContext.jsx'
import { useAppConfig } from '../context/AppConfigContext.jsx'
import * as api from '../api/index.js'

const { Title, Text } = Typography

export default function GlobalStock() {
  const [movements, setMovements] = useState([])
  const [stock, setStock] = useState([])
  const [items, setItems] = useState([])
  const [filtered, setFiltered] = useState([])
  const [modalType, setModalType] = useState('in')
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [search, setSearch] = useState('')
  const [lastInPrice, setLastInPrice] = useState(null)
  const [editRecord, setEditRecord] = useState(null)
  const [editingMinStock, setEditingMinStock] = useState(null)
  const [selectedItemId, setSelectedItemId] = useState(null)
  const [categories, setCategories] = useState([])
  const [importOpen, setImportOpen] = useState(false)
  const [stockSearch, setStockSearch] = useState('')
  const [form] = Form.useForm()
  const { user } = useAuth()
  const { message } = App.useApp()
  const { globalStockLabel } = useAppConfig()
  const isAdmin = user?.role === 'admin' || user?.role === 'inventory_admin'
  const isDataEntry = user?.role === 'data_entry'

  const loadData = async () => {
    setLoading(true)
    const [mr, sr, ir, cr] = await Promise.all([api.getGlobalStockMovements(), api.getGlobalStock(), api.getItems(), api.getCategories()])
    if (mr.success) { setMovements(mr.data); setFiltered(mr.data) }
    if (sr.success) setStock(sr.data)
    if (ir.success) setItems(ir.data)
    if (cr.success) setCategories(cr.data)
    setLoading(false)
  }

  useEffect(() => { loadData() }, [])

  useEffect(() => {
    if (!search) { setFiltered(movements); return }
    const q = search.toLowerCase()
    setFiltered(movements.filter(m => m.item_name?.toLowerCase().includes(q) || m.sku?.toLowerCase().includes(q)))
  }, [search, movements])

  const getLastInPrice = (itemId, movs) => movs.find(m => m.item_id === itemId && m.type === 'in' && m.final_price != null)?.final_price ?? null

  const openModal = (type) => {
    setEditRecord(null); setModalType(type); setLastInPrice(null); setSelectedItemId(null)
    form.resetFields(); form.setFieldsValue({ type, date: dayjs(), quantity: 1 }); setModalOpen(true)
  }

  const openEdit = (rec) => {
    setEditRecord(rec); setModalType(rec.type); setSelectedItemId(rec.item_id)
    setLastInPrice(rec.type === 'out' ? getLastInPrice(rec.item_id, movements) : null)
    form.setFieldsValue({
      item_id: rec.item_id,
      type: rec.type,
      quantity: rec.quantity,
      final_price: rec.final_price ?? undefined,
      sale_price: rec.sale_price ?? undefined,
      platform: rec.platform ?? undefined,
      date: dayjs(rec.date),
      notes: rec.notes,
      adjustment_reason: rec.adjustment_reason ?? undefined,
    })
    setModalOpen(true)
  }

  const handleDelete = async (id) => {
    const r = await api.deleteGlobalStockMovement(id)
    if (r.success) { message.success('Entry deleted'); loadData() }
    else message.error(r.error || 'Cannot delete entry')
  }

  const handleItemChange = (itemId) => {
    setSelectedItemId(itemId)
    form.validateFields(['quantity'])
    if (form.getFieldValue('type') === 'out') setLastInPrice(getLastInPrice(itemId, movements))
  }

  const handleSubmit = async (values) => {
    setSubmitting(true)
    const payload = {
      item_id: values.item_id,
      type: values.type,
      quantity: values.quantity,
      final_price: values.type === 'out' ? (lastInPrice || 0) : (values.final_price || 0),
      sale_price: values.type === 'adjustment' ? null : (values.sale_price ?? null),
      platform: values.type === 'adjustment' ? null : (values.platform || null),
      date: values.date.format('YYYY-MM-DD'),
      notes: values.notes || '',
      adjustment_reason: values.adjustment_reason || null,
    }
    const r = editRecord
      ? await api.updateGlobalStockMovement(editRecord.id, payload)
      : await api.createGlobalStockMovement(payload)
    if (r.success) {
      message.success(editRecord ? 'Entry updated'
        : values.type === 'adjustment' ? 'Stock adjustment saved'
        : `Global stock ${values.type === 'in' ? 'in' : 'out'} recorded`)
      setModalOpen(false)
      loadData()
    } else {
      message.error(r.error || 'Operation failed')
    }
    setSubmitting(false)
  }

  const saveMinStock = async (itemId) => {
    const r = await api.updateItemGlobalMinStock(itemId, editingMinStock.value)
    if (r.success) { message.success('Min stock updated'); setEditingMinStock(null); loadData() }
    else message.error(r.error || 'Update failed')
  }

  const movColumns = [
    {
      title: 'Item', key: 'item', minWidth: 180,
      render: (_, rec) => <div><Text strong>{rec.item_name}</Text><div><Text type="secondary" style={{ fontSize: 11 }}>#{rec.sku}</Text></div></div>,
      sorter: (a, b) => a.item_name.localeCompare(b.item_name),
    },
    {
      title: 'Type', dataIndex: 'type', key: 'type', width: 130,
      render: (t, rec) => (
        <Space direction="vertical" size={2}>
          {t === 'in' ? <Tag icon={<ArrowDownOutlined />} color="success">In</Tag>
            : t === 'out' ? <Tag icon={<ArrowUpOutlined />} color="error">Out</Tag>
            : <Tag icon={<ToolOutlined />} color="purple">Adjustment</Tag>}
          {t === 'adjustment' && rec.adjustment_reason && <Text type="secondary" style={{ fontSize: 11 }}>{rec.adjustment_reason}</Text>}
        </Space>
      ),
      filters: [{ text: 'In', value: 'in' }, { text: 'Out', value: 'out' }, { text: 'Adjustment', value: 'adjustment' }],
      onFilter: (v, r) => r.type === v,
    },
    {
      title: 'Platform', dataIndex: 'platform', key: 'platform', width: 100,
      render: v => v ? <Tag color={v === 'eBay' ? 'blue' : 'orange'}>{v}</Tag> : <Text type="secondary">—</Text>,
      filters: [{ text: 'eBay', value: 'eBay' }, { text: 'Amazon', value: 'Amazon' }],
      onFilter: (v, r) => r.platform === v,
    },
    { title: 'Qty', dataIndex: 'quantity', key: 'quantity', width: 80, align: 'right' },
    ...(!isDataEntry ? [
      { title: 'Price (Rs.)', dataIndex: 'final_price', key: 'final_price', width: 120, align: 'right', render: v => (v != null && v !== 0) ? <Text strong style={{ color: '#52c41a' }}>Rs. {Number(v).toLocaleString()}</Text> : <Text type="secondary">—</Text> },
      {
        title: 'Price USD (Est.)', key: 'price_usd', width: 130, align: 'right',
        render: (_, rec) => {
          if (!rec.final_price || !rec.exchange_rate) return <Text type="secondary">—</Text>
          const usd = rec.final_price / rec.exchange_rate
          return <Tooltip title={`Rate: Rs. ${Number(rec.exchange_rate).toLocaleString()} / $`}><Text style={{ color: '#722ed1' }}>$ {usd.toFixed(2)}</Text></Tooltip>
        },
      },
      { title: 'Sale Price', dataIndex: 'sale_price', key: 'sale_price', width: 110, align: 'right', render: (v, rec) => rec.type !== 'out' ? null : v ? <Text strong style={{ color: '#fa8c16' }}>$ {Number(v).toLocaleString()}</Text> : <Text type="secondary">—</Text> },
      { title: 'Grand Total', key: 'grand_total', width: 130, align: 'right', render: (_, rec) => <Text strong style={{ color: '#1677ff' }}>Rs. {Number((rec.final_price || 0) * (rec.quantity || 0)).toLocaleString()}</Text> },
    ] : []),
    { title: 'Date', dataIndex: 'date', key: 'date', width: 110, sorter: (a, b) => a.date.localeCompare(b.date) },
    { title: 'Notes', dataIndex: 'notes', key: 'notes', ellipsis: true, render: v => v || <Text type="secondary">—</Text> },
    ...(isAdmin ? [{
      title: '', key: 'actions', width: 80, fixed: 'right',
      render: (_, rec) => <Space><Button size="small" icon={<EditOutlined />} onClick={() => openEdit(rec)} /><Popconfirm title="Delete this entry?" onConfirm={() => handleDelete(rec.id)} okType="danger" okText="Delete"><Button size="small" danger icon={<DeleteOutlined />} /></Popconfirm></Space>,
    }] : []),
  ]

  const stockColumns = [
    {
      title: '', key: 'image', width: 52,
      render: (_, rec) => rec.image_data
        ? <Image src={rec.image_data} width={36} height={36} style={{ objectFit: 'cover', borderRadius: 4, cursor: 'zoom-in' }} />
        : null,
    },
    { title: 'SKU', dataIndex: 'sku', key: 'sku', width: 100, render: v => <Text strong style={{ color: '#1677ff' }}>{v}</Text> },
    { title: 'Name', dataIndex: 'name', key: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
    { title: 'Unit', dataIndex: 'unit', key: 'unit', width: 80 },
    {
      title: 'Current Qty', dataIndex: 'quantity', key: 'quantity', width: 130, align: 'right',
      sorter: (a, b) => a.quantity - b.quantity,
      render: (v, rec) => {
        const low = rec.global_min_stock_level > 0 && v <= rec.global_min_stock_level
        return <Space size={4}><Text strong style={{ color: v === 0 ? '#ff4d4f' : low ? '#faad14' : '#52c41a', fontSize: 15 }}>{v}</Text>{low && <Tooltip title="Below global min stock level"><WarningOutlined style={{ color: '#faad14' }} /></Tooltip>}</Space>
      },
    },
    {
      title: 'Min Stock Level', dataIndex: 'global_min_stock_level', key: 'gms', width: 160, align: 'right',
      render: (v, rec) => {
        if (isAdmin && editingMinStock?.id === rec.id) {
          return <Space size={4}><InputNumber size="small" min={0} value={editingMinStock.value} onChange={val => setEditingMinStock({ id: rec.id, value: val ?? 0 })} style={{ width: 80 }} onPressEnter={() => saveMinStock(rec.id)} autoFocus /><Button size="small" type="primary" icon={<SaveOutlined />} onClick={() => saveMinStock(rec.id)} /><Button size="small" icon={<CloseOutlined />} onClick={() => setEditingMinStock(null)} /></Space>
        }
        return <Space size={4}><Text>{v ?? 0}</Text>{isAdmin && <Button size="small" type="text" icon={<EditOutlined />} onClick={() => setEditingMinStock({ id: rec.id, value: v ?? 0 })} />}</Space>
      },
    },
  ]

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>{globalStockLabel}</Title>
          <Text type="secondary">Stock received from local dispatch</Text>
        </div>
        {(isAdmin || isDataEntry) && (
          <Space>
            {isAdmin && <Button type="primary" icon={<ArrowDownOutlined />} onClick={() => openModal('in')} style={{ background: '#52c41a', borderColor: '#52c41a' }}>Stock In</Button>}
            <Button danger icon={<ArrowUpOutlined />} onClick={() => openModal('out')}>Stock Out</Button>
            {isAdmin && <>
              <Button icon={<ToolOutlined />} onClick={() => openModal('adjustment')} style={{ color: '#722ed1', borderColor: '#722ed1' }}>Adjust</Button>
              <Button icon={<ImportOutlined />} onClick={() => setImportOpen(true)}>Import Excel</Button>
            </>}
          </Space>
        )}
      </div>

      <Tabs defaultActiveKey="stock" items={[
        { key: 'stock', label: 'Current Stock', children: (
          <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
            <div style={{ marginBottom: 16 }}>
              <Input placeholder="Search by SKU or name..." prefix={<SearchOutlined style={{ color: '#bbb' }} />} value={stockSearch} onChange={e => setStockSearch(e.target.value)} style={{ width: 300 }} allowClear />
            </div>
            <Table dataSource={stock.filter(s => !stockSearch || s.name?.toLowerCase().includes(stockSearch.toLowerCase()) || s.sku?.toLowerCase().includes(stockSearch.toLowerCase()))} columns={stockColumns} rowKey="id" loading={loading} pagination={{ pageSize: 20, showSizeChanger: false, showTotal: t => `${t} items` }} size="middle" />
          </Card>
        )},
        { key: 'movements', label: 'Movement History', children: (
          <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
            <div style={{ marginBottom: 16 }}>
              <Input placeholder="Search by item name or SKU..." prefix={<SearchOutlined style={{ color: '#bbb' }} />} value={search} onChange={e => setSearch(e.target.value)} style={{ width: 300 }} allowClear />
            </div>
            <Table dataSource={filtered} columns={movColumns} rowKey="id" loading={loading} pagination={{ pageSize: 20, showSizeChanger: false, showTotal: t => `${t} entries` }} size="middle" scroll={{ x: 'max-content' }} />
          </Card>
        )},
      ]} />

      <ExcelImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onDone={() => { setImportOpen(false); loadData() }}
        stockType="global"
        existingItems={items}
        categories={categories}
      />

      <Modal
        title={
          <Space>
            {modalType === 'in' ? <ArrowDownOutlined style={{ color: '#52c41a' }} />
              : modalType === 'out' ? <ArrowUpOutlined style={{ color: '#ff4d4f' }} />
              : <ToolOutlined style={{ color: '#722ed1' }} />}
            {editRecord ? `Edit ${globalStockLabel} Entry`
              : modalType === 'in' ? `${globalStockLabel} In`
              : modalType === 'out' ? `${globalStockLabel} Out`
              : 'Stock Adjustment'}
          </Space>
        }
        open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()}
        okText={editRecord ? 'Update' : 'Save'} confirmLoading={submitting} destroyOnClose width={420}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 16 }}>
          <Form.Item name="type" hidden><Input /></Form.Item>

          <Form.Item name="item_id" label="Item" rules={[{ required: true, message: 'Select an item' }]}>
            <Select showSearch placeholder="Search by SKU or name..." filterOption={(i, o) => o.label?.toLowerCase().includes(i.toLowerCase())} options={items.map(i => ({ value: i.id, label: `#${i.sku} — ${i.name}` }))} onChange={handleItemChange} />
          </Form.Item>

          {modalType === 'adjustment' && (
            <Form.Item name="adjustment_reason" label="Reason" rules={[{ required: true, message: 'Select a reason' }]}>
              <Select placeholder="Select reason..." options={[
                { value: 'Opening Stock', label: 'Opening Stock' },
                { value: 'Recount', label: 'Recount' },
                { value: 'Damaged', label: 'Damaged' },
                { value: 'Lost/Missing', label: 'Lost/Missing' },
                { value: 'Expired', label: 'Expired' },
                { value: 'Other', label: 'Other' },
              ]} />
            </Form.Item>
          )}

          <Form.Item
            name="quantity"
            label={modalType === 'adjustment' ? 'Qty Change (+/−)' : 'Quantity'}
            rules={[
              { required: true },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (value == null || getFieldValue('type') !== 'out') return Promise.resolve()
                  const entry = stock.find(s => s.id === selectedItemId)
                  const available = entry?.quantity ?? 0
                  const original = editRecord?.type === 'out' ? (editRecord?.quantity ?? 0) : 0
                  return value <= available + original ? Promise.resolve() : Promise.reject(new Error(`Only ${available + original} in global stock`))
                },
              }),
            ]}
          >
            <InputNumber min={modalType === 'adjustment' ? undefined : 1} style={{ width: '100%' }} placeholder={modalType === 'adjustment' ? 'e.g. +10 or −3' : undefined} />
          </Form.Item>

          {(modalType === 'in' || modalType === 'adjustment') && <Form.Item name="final_price" label="Price (Rs.)"><InputNumber min={0} style={{ width: '100%' }} prefix="Rs." placeholder="0" /></Form.Item>}

          {modalType === 'out' && selectedItemId && (() => {
            const qty = stock.find(s => s.id === selectedItemId)?.quantity ?? 0
            return <div style={{ background: qty === 0 ? '#fff1f0' : '#f6ffed', border: `1px solid ${qty === 0 ? '#ffccc7' : '#b7eb8f'}`, borderRadius: 8, padding: '8px 14px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Text type="secondary">Global Stock Available</Text><Text strong style={{ color: qty === 0 ? '#ff4d4f' : '#52c41a' }}>{qty} units</Text></div>
          })()}

          {modalType === 'out' && (
            <>
              {!isDataEntry && lastInPrice != null && <div style={{ background: '#f0f5ff', border: '1px solid #adc6ff', borderRadius: 8, padding: '8px 14px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Text type="secondary">Last Stock Entry Price</Text><Text strong style={{ color: '#2f54eb' }}>Rs. {Number(lastInPrice).toLocaleString()}</Text></div>}
              {!isDataEntry && lastInPrice == null && selectedItemId && <div style={{ background: '#f5f5f5', border: '1px solid #d9d9d9', borderRadius: 8, padding: '8px 14px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Text type="secondary">Last Stock Entry Price</Text><Text type="secondary">N/A</Text></div>}
              <Form.Item name="sale_price" label="Sale Price (USD)"><InputNumber min={0} style={{ width: '100%' }} prefix="$" placeholder="0" /></Form.Item>
              <Form.Item name="platform" label="E-Commerce Platform">
                <Select placeholder="Select platform..." allowClear options={[{ value: 'eBay', label: 'eBay' }, { value: 'Amazon', label: 'Amazon' }]} />
              </Form.Item>
            </>
          )}

          <Form.Item name="date" label="Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input placeholder="Optional notes..." /></Form.Item>
        </Form>
      </Modal>
    </Space>
  )
}
