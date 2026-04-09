import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Select, InputNumber, Input, Space, Typography, Card, App, Tag, DatePicker, Tabs, Tooltip } from 'antd'
import { Popconfirm } from 'antd'
import { ArrowUpOutlined, ArrowDownOutlined, EditOutlined, DeleteOutlined, WarningOutlined, ImportOutlined } from '@ant-design/icons'
import ExcelImportModal from '../components/ExcelImportModal.jsx'
import dayjs from 'dayjs'
import { useAuth } from '../context/AuthContext.jsx'
import { useAppConfig } from '../context/AppConfigContext.jsx'
import * as api from '../api/index.js'

const { Title, Text } = Typography

export default function Stock() {
  const [stock, setStock] = useState([])
  const [movements, setMovements] = useState([])
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalType, setModalType] = useState('in')
  const [editRecord, setEditRecord] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [categories, setCategories] = useState([])
  const [importOpen, setImportOpen] = useState(false)
  const [form] = Form.useForm()
  const { user } = useAuth()
  const { message } = App.useApp()
  const { localStockLabel } = useAppConfig()
  const isAdmin = user?.role === 'admin'

  const load = async () => {
    setLoading(true)
    const [sr, mr, ir, cr] = await Promise.all([api.getStock(), api.getStockMovements(), api.getItems(), api.getCategories()])
    if (sr.success) setStock(sr.data)
    if (mr.success) setMovements(mr.data)
    if (ir.success) setItems(ir.data)
    if (cr.success) setCategories(cr.data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openModal = (type) => {
    setEditRecord(null); setModalType(type)
    form.resetFields()
    form.setFieldsValue({ type, date: dayjs(), quantity: 1 })
    setModalOpen(true)
  }

  const openEdit = (rec) => {
    setEditRecord(rec); setModalType(rec.type)
    form.setFieldsValue({ ...rec, date: dayjs(rec.date) })
    setModalOpen(true)
  }

  const handleSubmit = async (values) => {
    setSubmitting(true)
    const payload = { ...values, date: values.date.format('YYYY-MM-DD') }
    const r = editRecord
      ? await api.updateStockMovement(editRecord.id, payload)
      : await api.createStockMovement(payload)
    if (r.success) { message.success(editRecord ? 'Updated' : 'Recorded'); setModalOpen(false); load() }
    else message.error(r.error)
    setSubmitting(false)
  }

  const handleDelete = async (id) => {
    const r = await api.deleteStockMovement(id)
    if (r.success) { message.success('Deleted'); load() }
    else message.error(r.error)
  }

  const stockColumns = [
    { title: 'SKU', dataIndex: 'sku', key: 'sku', width: 100, render: v => <Text strong style={{ color: '#1677ff' }}>{v}</Text> },
    { title: 'Name', dataIndex: 'name', key: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
    { title: 'Unit', dataIndex: 'unit', key: 'unit', width: 70 },
    {
      title: 'Available Qty', dataIndex: 'quantity', key: 'quantity', width: 130, align: 'right',
      sorter: (a, b) => a.quantity - b.quantity,
      render: (v, rec) => {
        const low = rec.min_stock_level > 0 && v <= rec.min_stock_level
        return <Space size={4}><Text strong style={{ color: v === 0 ? '#ff4d4f' : low ? '#faad14' : '#52c41a', fontSize: 15 }}>{v}</Text>{low && <Tooltip title="Below min stock"><WarningOutlined style={{ color: '#faad14' }} /></Tooltip>}</Space>
      },
    },
    { title: 'Per Piece Price', dataIndex: 'last_maker_price', key: 'last_maker_price', width: 130, align: 'right', render: v => v != null ? `Rs. ${Number(v).toLocaleString()}` : <Text type="secondary">NA</Text> },
    { title: 'Total Value', key: 'value', width: 120, align: 'right', render: (_, rec) => rec.quantity && rec.last_maker_price ? <Text strong>Rs. {(rec.quantity * rec.last_maker_price).toLocaleString()}</Text> : <Text type="secondary">—</Text> },
  ]

  const movColumns = [
    { title: 'Item', key: 'item', render: (_, r) => <div><Text strong>{r.item_name}</Text><div><Text type="secondary" style={{ fontSize: 11 }}>#{r.sku}</Text></div></div> },
    { title: 'Type', dataIndex: 'type', key: 'type', width: 90, render: t => t === 'in' ? <Tag icon={<ArrowDownOutlined />} color="success">In</Tag> : <Tag icon={<ArrowUpOutlined />} color="error">Out</Tag>, filters: [{ text: 'In', value: 'in' }, { text: 'Out', value: 'out' }], onFilter: (v, r) => r.type === v },
    { title: 'Qty', dataIndex: 'quantity', key: 'quantity', width: 80, align: 'right' },
    { title: 'Maker Price', dataIndex: 'purchase_price', key: 'purchase_price', width: 120, align: 'right', render: v => v != null ? `Rs. ${Number(v).toLocaleString()}` : <Text type="secondary">—</Text> },
    { title: 'Final Price', key: 'final_price', width: 120, align: 'right', render: (_, r) => { const t = ((r.purchase_price||0)+(r.stamps||0)+(r.packing||0)+(r.shipping||0)+(r.box_cost||0))*r.quantity; return t ? <Text strong style={{ color: '#52c41a' }}>Rs. {Number(t).toLocaleString()}</Text> : <Text type="secondary">—</Text> } },
    { title: 'Date', dataIndex: 'date', key: 'date', width: 110, sorter: (a, b) => a.date.localeCompare(b.date) },
    { title: 'By', dataIndex: 'created_by_name', key: 'created_by_name', width: 100 },
    { title: 'Notes', dataIndex: 'notes', key: 'notes', ellipsis: true, render: v => v || <Text type="secondary">—</Text> },
    ...(isAdmin ? [{
      title: '', key: 'actions', width: 80, fixed: 'right',
      render: (_, rec) => <Space><Button size="small" icon={<EditOutlined />} onClick={() => openEdit(rec)} /><Popconfirm title="Delete?" onConfirm={() => handleDelete(rec.id)} okType="danger" okText="Delete"><Button size="small" danger icon={<DeleteOutlined />} /></Popconfirm></Space>,
    }] : []),
  ]

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>{localStockLabel}</Title>
          <Text type="secondary">Manage stock in and out</Text>
        </div>
        {isAdmin && (
          <Space>
            <Button type="primary" icon={<ArrowDownOutlined />} onClick={() => openModal('in')} style={{ background: '#52c41a', borderColor: '#52c41a' }}>Stock In</Button>
            <Button danger icon={<ArrowUpOutlined />} onClick={() => openModal('out')}>Stock Out</Button>
            <Button icon={<ImportOutlined />} onClick={() => setImportOpen(true)}>Import Excel</Button>
          </Space>
        )}
      </div>

      <Tabs defaultActiveKey="stock" items={[
        { key: 'stock', label: 'Current Stock', children: (
          <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
            <Table dataSource={stock} columns={stockColumns} rowKey="id" loading={loading} pagination={{ pageSize: 20, showTotal: t => `${t} items` }} size="middle" />
          </Card>
        )},
        { key: 'movements', label: 'Movement History', children: (
          <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
            <Table dataSource={movements} columns={movColumns} rowKey="id" loading={loading} pagination={{ pageSize: 20, showTotal: t => `${t} entries` }} size="middle" scroll={{ x: 'max-content' }} />
          </Card>
        )},
      ]} />

      <ExcelImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onDone={() => { setImportOpen(false); load() }}
        stockType="local"
        existingItems={items}
        categories={categories}
      />

      <Modal
        title={<Space>{modalType === 'in' ? <ArrowDownOutlined style={{ color: '#52c41a' }} /> : <ArrowUpOutlined style={{ color: '#ff4d4f' }} />}{editRecord ? 'Edit Stock Entry' : modalType === 'in' ? 'Stock In' : 'Stock Out'}</Space>}
        open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} confirmLoading={submitting} destroyOnClose width={420}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 16 }}>
          <Form.Item name="type" hidden><Input /></Form.Item>
          <Form.Item name="item_id" label="Item" rules={[{ required: true }]}>
            <Select showSearch placeholder="Search by SKU or name..." filterOption={(i, o) => o.label?.toLowerCase().includes(i.toLowerCase())} options={items.map(i => ({ value: i.id, label: `#${i.sku} — ${i.name}` }))} />
          </Form.Item>
          <Form.Item name="quantity" label="Quantity" rules={[{ required: true }]}><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="purchase_price" label="Maker Price (Rs.)"><InputNumber min={0} style={{ width: '100%' }} prefix="Rs." /></Form.Item>
          <Form.Item name="stamps" label="Stamps (Rs.)"><InputNumber min={0} style={{ width: '100%' }} prefix="Rs." /></Form.Item>
          <Form.Item name="packing" label="Packing (Rs.)"><InputNumber min={0} style={{ width: '100%' }} prefix="Rs." /></Form.Item>
          <Form.Item name="shipping" label="Shipping (Rs.)"><InputNumber min={0} style={{ width: '100%' }} prefix="Rs." /></Form.Item>
          <Form.Item name="box_cost" label="Box Cost (Rs.)"><InputNumber min={0} style={{ width: '100%' }} prefix="Rs." /></Form.Item>
          <Form.Item name="date" label="Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input /></Form.Item>
        </Form>
      </Modal>
    </Space>
  )
}
