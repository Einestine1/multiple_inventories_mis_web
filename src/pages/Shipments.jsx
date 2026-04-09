import { useEffect, useState } from 'react'
import {
  Table, Button, Drawer, Form, Select, InputNumber, Input, Space, Typography,
  Card, App, Tag, DatePicker, Popconfirm, Row, Col, Divider,
} from 'antd'
import { PlusOutlined, DeleteOutlined, SendOutlined, MinusCircleOutlined, PrinterOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useAuth } from '../context/AuthContext.jsx'
import * as api from '../api/index.js'

const { Title, Text } = Typography

export default function Shipments() {
  const [shipments, setShipments] = useState([])
  const [loading, setLoading] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [allItems, setAllItems] = useState([])
  const [stockMap, setStockMap] = useState({})
  const [expandedItems, setExpandedItems] = useState({})
  const [rows, setRows] = useState([{ key: 0, item_id: null, quantity: 1, purchase_price: 0, stamps: 0, packing: 0, shipping: 0, box_cost: 0, notes: '' }])
  const [rowKey, setRowKey] = useState(1)
  const [form] = Form.useForm()
  const { user } = useAuth()
  const { message } = App.useApp()
  const isAdmin = user?.role === 'admin' || user?.role === 'inventory_admin'

  useEffect(() => { loadShipments() }, [])

  const loadShipments = async () => {
    setLoading(true)
    const r = await api.getShipments()
    if (r?.success) setShipments(r.data)
    setLoading(false)
  }

  const openDrawer = async () => {
    const [ir, sr] = await Promise.all([api.getItems(), api.getStock()])
    if (ir?.success) setAllItems(ir.data)
    if (sr?.success) {
      const map = {}
      sr.data.forEach(s => { map[s.id] = { quantity: s.quantity, last_maker_price: s.last_maker_price ?? 0 } })
      setStockMap(map)
    }
    form.resetFields()
    form.setFieldsValue({ date: dayjs() })
    setRows([{ key: 0, item_id: null, quantity: 1, purchase_price: 0, stamps: 0, packing: 0, shipping: 0, box_cost: 0, notes: '' }])
    setRowKey(1)
    setDrawerOpen(true)
  }

  const addRow = () => {
    setRows(prev => [...prev, { key: rowKey, item_id: null, quantity: 1, purchase_price: 0, stamps: 0, packing: 0, shipping: 0, box_cost: 0, notes: '' }])
    setRowKey(k => k + 1)
  }

  const removeRow = (key) => {
    if (rows.length === 1) return
    setRows(prev => prev.filter(r => r.key !== key))
  }

  const updateRow = (key, field, value) => {
    setRows(prev => prev.map(r => {
      if (r.key !== key) return r
      const updated = { ...r, [field]: value }
      if (field === 'item_id' && value) {
        updated.purchase_price = stockMap[value]?.last_maker_price ?? 0
      }
      return updated
    }))
  }

  const getRowFinalPrice = (row) => {
    return (row.purchase_price || 0) + (row.stamps || 0) + (row.packing || 0) + (row.shipping || 0) + (row.box_cost || 0)
  }

  const handleSubmit = async () => {
    let values
    try { values = await form.validateFields() } catch { return }

    for (const row of rows) {
      if (!row.item_id) { message.error('Select an item for every row'); return }
      if (!row.quantity || row.quantity < 1) { message.error('Quantity must be at least 1 for every row'); return }
      const available = stockMap[row.item_id]?.quantity ?? 0
      if (row.quantity > available) {
        const item = allItems.find(i => i.id === row.item_id)
        message.error(`Only ${available} in stock for "${item?.name || 'item'}"`)
        return
      }
    }

    setSubmitting(true)
    const payload = {
      reference: values.reference || '',
      date: values.date.format('YYYY-MM-DD'),
      notes: values.notes || '',
      created_by: user?.id ?? null,
      items: rows.map(r => ({
        item_id: r.item_id,
        quantity: r.quantity,
        purchase_price: r.purchase_price || 0,
        stamps: r.stamps || 0,
        packing: r.packing || 0,
        shipping: r.shipping || 0,
        box_cost: r.box_cost || 0,
        notes: r.notes || '',
      })),
    }
    const res = await api.createShipment(payload)
    if (res?.success) {
      message.success('Shipment created')
      setDrawerOpen(false)
      loadShipments()
    } else {
      message.error(res?.error || 'Failed to create shipment')
    }
    setSubmitting(false)
  }

  const handleDelete = async (id) => {
    const r = await api.deleteShipment(id)
    if (r?.success) { message.success('Shipment deleted'); loadShipments() }
    else message.error(r?.error || 'Cannot delete shipment')
  }

  const printInvoice = async (shipment) => {
    let items = expandedItems[shipment.id]
    if (!items) {
      const r = await api.getShipmentItems(shipment.id)
      if (!r?.success) { message.error('Failed to load shipment items'); return }
      items = r.data
    }

    const totalValue = items.reduce((s, i) => s + (i.final_price || 0) * (i.quantity || 0), 0)
    const totalQty = items.reduce((s, i) => s + (i.quantity || 0), 0)

    const tableRows = items.map(i => `
      <tr>
        <td>${i.sku}</td>
        <td>${i.item_name}</td>
        <td class="r">${i.quantity}</td>
        <td class="r">Rs. ${Number(i.final_price || 0).toLocaleString()}</td>
        <td class="r total">Rs. ${Number((i.final_price || 0) * (i.quantity || 0)).toLocaleString()}</td>
        <td>${i.notes || ''}</td>
      </tr>`).join('')

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
      <title>Invoice ${shipment.reference || shipment.id}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: Arial, sans-serif; font-size: 13px; color: #222; padding: 32px; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; border-bottom: 2px solid #1677ff; padding-bottom: 16px; }
        .company { font-size: 22px; font-weight: 700; color: #1677ff; }
        .invoice-meta { text-align: right; }
        .invoice-meta h2 { font-size: 18px; color: #333; margin-bottom: 4px; }
        .meta-grid { display: grid; grid-template-columns: auto auto; gap: 4px 16px; margin-bottom: 24px; }
        .meta-grid .label { color: #888; }
        .meta-grid .val { font-weight: 600; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th { background: #f0f5ff; color: #333; font-weight: 600; padding: 8px 10px; text-align: left; border-bottom: 2px solid #adc6ff; font-size: 12px; }
        td { padding: 7px 10px; border-bottom: 1px solid #f0f0f0; font-size: 12px; }
        .r { text-align: right; }
        .total { font-weight: 700; color: #1677ff; }
        .summary { margin-left: auto; width: 280px; border: 1px solid #e8e8e8; border-radius: 8px; padding: 14px 18px; }
        .summary-row { display: flex; justify-content: space-between; padding: 4px 0; }
        .summary-row.grand { border-top: 2px solid #1677ff; margin-top: 8px; padding-top: 10px; font-size: 15px; font-weight: 700; color: #1677ff; }
        .notes { margin-top: 24px; padding: 10px 14px; background: #fafafa; border-radius: 6px; border: 1px solid #e8e8e8; font-size: 12px; color: #555; }
        @media print { body { padding: 16px; } .no-print { display: none; } }
      </style></head><body>
      <div class="no-print" style="text-align:right;margin-bottom:16px;">
        <button onclick="window.print()" style="background:#1677ff;color:#fff;border:none;padding:8px 20px;border-radius:6px;font-size:13px;cursor:pointer;">Print</button>
      </div>
      <div class="header">
        <div class="company">RSoft IMIS</div>
        <div class="invoice-meta">
          <h2>SHIPMENT INVOICE</h2>
          <div style="color:#888;font-size:12px;">Generated: ${new Date().toLocaleDateString()}</div>
        </div>
      </div>
      <div class="meta-grid">
        <span class="label">Reference:</span><span class="val">${shipment.reference || '—'}</span>
        <span class="label">Date:</span><span class="val">${shipment.date}</span>
        <span class="label">Total Items:</span><span class="val">${items.length}</span>
        <span class="label">Total Qty:</span><span class="val">${totalQty}</span>
      </div>
      <table>
        <thead><tr>
          <th>SKU</th><th>Item</th><th class="r">Qty</th><th class="r">Unit Price</th>
          <th class="r">Total</th><th>Notes</th>
        </tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
      <div class="summary">
        <div class="summary-row"><span>Total Qty</span><span>${totalQty} units</span></div>
        <div class="summary-row grand"><span>Grand Total</span><span>Rs. ${Number(totalValue).toLocaleString()}</span></div>
      </div>
      ${shipment.notes ? `<div class="notes"><strong>Notes:</strong> ${shipment.notes}</div>` : ''}
    </body></html>`

    const w = window.open('', '_blank')
    w.document.write(html)
    w.document.close()
  }

  const loadExpandedItems = async (shipmentId) => {
    if (expandedItems[shipmentId]) return
    const r = await api.getShipmentItems(shipmentId)
    if (r?.success) setExpandedItems(prev => ({ ...prev, [shipmentId]: r.data }))
  }

  const shipmentColumns = [
    {
      title: 'Reference', dataIndex: 'reference', key: 'reference', width: 150,
      render: (v) => v ? <Text strong style={{ color: '#1677ff' }}>{v}</Text> : <Text type="secondary">—</Text>,
    },
    { title: 'Date', dataIndex: 'date', key: 'date', width: 110, sorter: (a, b) => a.date.localeCompare(b.date) },
    {
      title: 'Items', dataIndex: 'item_count', key: 'item_count', width: 80, align: 'right',
      render: (v) => <Tag>{v} item{v !== 1 ? 's' : ''}</Tag>,
    },
    { title: 'Total Qty', dataIndex: 'total_qty', key: 'total_qty', width: 100, align: 'right' },
    {
      title: 'Total Value', dataIndex: 'total_value', key: 'total_value', width: 140, align: 'right',
      render: (v) => v ? <Text strong>Rs. {Number(v).toLocaleString()}</Text> : <Text type="secondary">—</Text>,
    },
    {
      title: 'Created By', dataIndex: 'created_by_name', key: 'created_by_name', width: 120,
      render: (v) => v ? <Tag>{v}</Tag> : <Text type="secondary">—</Text>,
    },
    { title: 'Notes', dataIndex: 'notes', key: 'notes', ellipsis: true, render: (v) => v || <Text type="secondary">—</Text> },
    {
      title: '', key: 'actions', width: isAdmin ? 90 : 50, fixed: 'right',
      render: (_, rec) => (
        <Space>
          <Button size="small" icon={<PrinterOutlined />} onClick={() => printInvoice(rec)} />
          {isAdmin && (
            <Popconfirm
              title="Delete this shipment?"
              description="All stock movements and global stock entries will be reversed."
              onConfirm={() => handleDelete(rec.id)}
              okType="danger" okText="Delete"
            >
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ]

  const itemColumns = [
    { title: 'SKU', dataIndex: 'sku', key: 'sku', width: 100, render: (v) => <Text style={{ color: '#1677ff' }}>{v}</Text> },
    { title: 'Item', dataIndex: 'item_name', key: 'item_name' },
    { title: 'Qty', dataIndex: 'quantity', key: 'quantity', width: 70, align: 'right' },
    { title: 'Maker Price', dataIndex: 'purchase_price', key: 'purchase_price', width: 120, align: 'right',
      render: (v) => v ? `Rs. ${Number(v).toLocaleString()}` : <Text type="secondary">—</Text> },
    { title: 'Stamps', dataIndex: 'stamps', key: 'stamps', width: 90, align: 'right',
      render: (v) => v ? `Rs. ${Number(v).toLocaleString()}` : <Text type="secondary">—</Text> },
    { title: 'Packing', dataIndex: 'packing', key: 'packing', width: 90, align: 'right',
      render: (v) => v ? `Rs. ${Number(v).toLocaleString()}` : <Text type="secondary">—</Text> },
    { title: 'Shipping', dataIndex: 'shipping', key: 'shipping', width: 90, align: 'right',
      render: (v) => v ? `Rs. ${Number(v).toLocaleString()}` : <Text type="secondary">—</Text> },
    { title: 'Box Cost', dataIndex: 'box_cost', key: 'box_cost', width: 90, align: 'right',
      render: (v) => v ? `Rs. ${Number(v).toLocaleString()}` : <Text type="secondary">—</Text> },
    { title: 'Final Price', dataIndex: 'final_price', key: 'final_price', width: 120, align: 'right',
      render: (v) => <Text strong style={{ color: '#52c41a' }}>Rs. {Number(v).toLocaleString()}</Text> },
    { title: 'Notes', dataIndex: 'notes', key: 'notes', ellipsis: true, render: (v) => v || <Text type="secondary">—</Text> },
  ]

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={4} style={{ margin: 0 }}>Shipments</Title>
          <Text type="secondary">Local stock dispatches grouped by shipment</Text>
        </div>
        {isAdmin && (
          <Button type="primary" icon={<SendOutlined />} onClick={openDrawer}>New Shipment</Button>
        )}
      </div>

      <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderRadius: 12 }}>
        <Table
          dataSource={shipments} columns={shipmentColumns} rowKey="id" loading={loading}
          pagination={{ pageSize: 20, showSizeChanger: false, showTotal: (t) => `${t} shipments` }}
          size="middle"
          expandable={{
            expandedRowRender: (rec) => (
              <Table
                dataSource={expandedItems[rec.id] || []}
                columns={itemColumns}
                rowKey="id"
                size="small"
                pagination={false}
                style={{ margin: '8px 0' }}
              />
            ),
            onExpand: (expanded, rec) => { if (expanded) loadExpandedItems(rec.id) },
          }}
        />
      </Card>

      <Drawer
        title="New Shipment"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={1200}
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" loading={submitting} icon={<SendOutlined />} onClick={handleSubmit}>Create Shipment</Button>
          </div>
        }
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="reference" label="Reference / Tracking No.">
                <Input placeholder="e.g. SHP-001" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="date" label="Date" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="notes" label="Notes">
                <Input placeholder="Optional..." />
              </Form.Item>
            </Col>
          </Row>
        </Form>

        <Divider orientation="left">Items</Divider>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1100 }}>
            <thead>
              <tr style={{ background: '#fafafa', borderBottom: '1px solid #f0f0f0' }}>
                {['Item', 'Qty', 'Maker Price', 'Stamps', 'Packing', 'Shipping', 'Box Cost', 'Final Price', ''].map(h => (
                  <th key={h} style={{ padding: '8px 8px', textAlign: ['Final Price', 'Qty', 'Maker Price', 'Stamps', 'Packing', 'Shipping', 'Box Cost'].includes(h) ? 'right' : 'left', fontSize: 12, fontWeight: 600, color: '#666', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const available = row.item_id ? (stockMap[row.item_id]?.quantity ?? 0) : null
                const finalPrice = getRowFinalPrice(row)
                return (
                  <tr key={row.key} style={{ borderBottom: '1px solid #f5f5f5' }}>
                    <td style={{ padding: '6px 8px', minWidth: 280 }}>
                      <Select
                        showSearch
                        placeholder="Select item..."
                        style={{ width: '100%' }}
                        value={row.item_id}
                        onChange={(v) => updateRow(row.key, 'item_id', v)}
                        filterOption={(input, opt) => opt.label?.toLowerCase().includes(input.toLowerCase())}
                        options={allItems.map(i => ({ value: i.id, label: `#${i.sku} — ${i.name}` }))}
                      />
                      {available !== null && (
                        <div style={{ fontSize: 11, color: available === 0 ? '#ff4d4f' : '#52c41a', marginTop: 2 }}>
                          {available} available
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '6px 8px', width: 90 }}>
                      <InputNumber
                        min={1} max={available != null ? available : undefined} value={row.quantity}
                        onChange={(v) => updateRow(row.key, 'quantity', v)}
                        style={{ width: '100%' }}
                      />
                    </td>
                    {['purchase_price', 'stamps', 'packing', 'shipping', 'box_cost'].map(field => (
                      <td key={field} style={{ padding: '6px 8px', width: 130 }}>
                        <InputNumber
                          min={0} value={row[field]}
                          onChange={(v) => updateRow(row.key, field, v)}
                          style={{ width: '100%' }}
                          prefix="Rs."
                        />
                      </td>
                    ))}
                    <td style={{ padding: '6px 8px', width: 140, textAlign: 'right' }}>
                      <Text strong style={{ color: '#52c41a' }}>Rs. {Number(finalPrice * (row.quantity || 0)).toLocaleString()}</Text>
                    </td>
                    <td style={{ padding: '6px 8px', width: 40, textAlign: 'center' }}>
                      <Button
                        type="text" danger size="small" icon={<MinusCircleOutlined />}
                        onClick={() => removeRow(row.key)} disabled={rows.length === 1}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <Button icon={<PlusOutlined />} onClick={addRow} style={{ marginTop: 12 }}>Add Item</Button>

        <div style={{ marginTop: 16, padding: '12px 16px', background: '#f0f5ff', borderRadius: 8, display: 'flex', gap: 32 }}>
          <div>
            <Text type="secondary">Total Items: </Text>
            <Text strong>{rows.length}</Text>
          </div>
          <div>
            <Text type="secondary">Total Qty: </Text>
            <Text strong>{rows.reduce((s, r) => s + (r.quantity || 0), 0)}</Text>
          </div>
          <div>
            <Text type="secondary">Total Value: </Text>
            <Text strong style={{ color: '#1677ff' }}>
              Rs. {Number(rows.reduce((s, r) => s + getRowFinalPrice(r) * (r.quantity || 0), 0)).toLocaleString()}
            </Text>
          </div>
        </div>
      </Drawer>
    </Space>
  )
}
