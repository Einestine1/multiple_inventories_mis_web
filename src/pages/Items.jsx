import { useEffect, useState, useRef } from 'react'
import { Table, Button, Modal, Form, Input, InputNumber, Select, Space, Typography, Card, message, Popconfirm, Tag, Image, Row, Col } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, PictureOutlined } from '@ant-design/icons'
import { useAuth } from '../context/AuthContext.jsx'
import * as api from '../api/index.js'

const { Title, Text } = Typography

export default function Items() {
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [makers, setMakers] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editRecord, setEditRecord] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [search, setSearch] = useState('')
  const [imageData, setImageData] = useState(null)
  const editIdRef = useRef(null)
  const imageDataRef = useRef(null)
  const [form] = Form.useForm()
  const fileInputRef = useRef(null)
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const load = async () => {
    setLoading(true)
    const [ir, cr, mr] = await Promise.all([api.getItems(), api.getCategories(), api.getMakers()])
    if (ir.success) setItems(ir.data)
    if (cr.success) setCategories(cr.data)
    if (mr.success) setMakers(mr.data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const filtered = search
    ? items.filter(i => i.name?.toLowerCase().includes(search.toLowerCase()) || i.sku?.toLowerCase().includes(search.toLowerCase()))
    : items

  const openAdd = () => {
    editIdRef.current = null
    imageDataRef.current = null
    setEditRecord(null)
    setImageData(null)
    form.resetFields()
    setModalOpen(true)
  }

  const openEdit = (rec) => {
    editIdRef.current = rec.id
    imageDataRef.current = rec.image_data || null
    setEditRecord(rec)
    setImageData(rec.image_data || null)
    form.setFieldsValue({
      sku: rec.sku,
      name: rec.name,
      description: rec.description,
      unit: rec.unit,
      weight_grams: rec.weight_grams || undefined,
      category_id: rec.category_id || undefined,
      maker_id: rec.maker_id || undefined,
      min_stock_level: rec.min_stock_level ?? 0,
      global_min_stock_level: rec.global_min_stock_level ?? 0,
    })
    setModalOpen(true)
  }

  const handleImageFile = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      imageDataRef.current = ev.target.result
      setImageData(ev.target.result)
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleOk = async () => {
    let values
    try { values = await form.validateFields() } catch { return }
    setSubmitting(true)
    const id = editIdRef.current
    const payload = { ...values, image_data: imageDataRef.current }
    const r = id ? await api.updateItem(id, payload) : await api.createItem(payload)
    if (r.success) { message.success(id ? 'Updated' : 'Created'); setModalOpen(false); load() }
    else message.error(r.error)
    setSubmitting(false)
  }

  const handleDelete = async (id) => {
    const r = await api.deleteItem(id)
    if (r.success) { message.success('Deleted'); load() }
    else message.error(r.error)
  }

  const columns = [
    {
      title: '', key: 'image', width: 52,
      render: (_, rec) => rec.image_data
        ? <Image src={rec.image_data} width={36} height={36} style={{ objectFit: 'cover', borderRadius: 4 }} preview={{ mask: false }} />
        : <div style={{ width: 36, height: 36, background: '#f0f0f0', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><PictureOutlined style={{ color: '#bbb' }} /></div>,
    },
    { title: 'SKU', dataIndex: 'sku', key: 'sku', width: 100, render: v => <Text strong style={{ color: '#1677ff' }}>{v}</Text> },
    { title: 'Name', dataIndex: 'name', key: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
    { title: 'Category', dataIndex: 'category_name', key: 'category_name', width: 130, render: v => v ? <Tag>{v}</Tag> : <Text type="secondary">—</Text> },
    { title: 'Maker', dataIndex: 'maker_name', key: 'maker_name', width: 130, render: v => v || <Text type="secondary">—</Text> },
    { title: 'Unit', dataIndex: 'unit', key: 'unit', width: 70 },
    { title: 'Weight', dataIndex: 'weight_grams', key: 'weight_grams', width: 90, align: 'right', render: v => v != null ? `${v} g` : <Text type="secondary">—</Text> },
    { title: 'Stock', dataIndex: 'quantity', key: 'quantity', width: 80, align: 'right', render: (v, rec) => <Text strong style={{ color: v === 0 ? '#ff4d4f' : rec.min_stock_level > 0 && v <= rec.min_stock_level ? '#faad14' : '#52c41a' }}>{v}</Text> },
    ...(isAdmin ? [{
      title: '', key: 'actions', width: 80,
      render: (_, rec) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(rec)} />
          <Popconfirm title="Delete this item?" onConfirm={() => handleDelete(rec.id)} okType="danger" okText="Delete">
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    }] : []),
  ]

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={4} style={{ margin: 0 }}>Items</Title>
        {isAdmin && <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>Add Item</Button>}
      </div>
      <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        <Input placeholder="Search by name or SKU..." prefix={<SearchOutlined style={{ color: '#bbb' }} />} value={search} onChange={e => setSearch(e.target.value)} style={{ width: 280, marginBottom: 16 }} allowClear />
        <Table dataSource={filtered} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 20, showTotal: t => `${t} items` }} size="middle" scroll={{ x: 'max-content' }} />
      </Card>

      <Modal
        title={editRecord ? 'Edit Item' : 'Add Item'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleOk}
        okText={editRecord ? 'Update' : 'Create'}
        confirmLoading={submitting}
        destroyOnClose
        width={520}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="sku" label="SKU" rules={[{ required: true }]}><Input /></Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="unit" label="Unit"><Input placeholder="pcs" /></Form.Item>
            </Col>
          </Row>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="description" label="Description"><Input.TextArea rows={2} /></Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="weight_grams" label="Weight (grams)">
                <InputNumber min={0} style={{ width: '100%' }} addonAfter="g" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="category_id" label="Category">
                <Select allowClear placeholder="Select category" options={categories.map(c => ({ value: c.id, label: c.name }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="maker_id" label="Maker">
                <Select allowClear placeholder="Select maker" options={makers.map(m => ({ value: m.id, label: m.name }))} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="min_stock_level" label="Min (Local)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="global_min_stock_level" label="Min (Global)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
            </Col>
          </Row>
          <Form.Item label="Picture">
            <Space align="start">
              {imageData
                ? <Image src={imageData} width={72} height={72} style={{ objectFit: 'cover', borderRadius: 6, border: '1px solid #d9d9d9' }} />
                : <div style={{ width: 72, height: 72, background: '#f5f5f5', borderRadius: 6, border: '1px solid #d9d9d9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><PictureOutlined style={{ fontSize: 24, color: '#bbb' }} /></div>
              }
              <Space direction="vertical" size={4}>
                <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageFile} />
                <Button icon={<PictureOutlined />} onClick={() => fileInputRef.current?.click()}>
                  {imageData ? 'Change' : 'Select Picture'}
                </Button>
                {imageData && <Button size="small" danger onClick={() => { imageDataRef.current = null; setImageData(null) }}>Remove</Button>}
              </Space>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  )
}
