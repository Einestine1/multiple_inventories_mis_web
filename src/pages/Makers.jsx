import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, Space, Typography, Card, message, Popconfirm } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { useAuth } from '../context/AuthContext.jsx'
import * as api from '../api/index.js'

const { Title, Text } = Typography

export default function Makers() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editRecord, setEditRecord] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [form] = Form.useForm()
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const load = async () => {
    setLoading(true)
    const r = await api.getMakers()
    if (r.success) setData(r.data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openAdd = () => { setEditRecord(null); form.resetFields(); setModalOpen(true) }
  const openEdit = (rec) => { setEditRecord(rec); form.setFieldsValue(rec); setModalOpen(true) }

  const handleSubmit = async (values) => {
    setSubmitting(true)
    const r = editRecord ? await api.updateMaker(editRecord.id, values) : await api.createMaker(values)
    if (r.success) { message.success(editRecord ? 'Updated' : 'Created'); setModalOpen(false); load() }
    else message.error(r.error)
    setSubmitting(false)
  }

  const handleDelete = async (id) => {
    const r = await api.deleteMaker(id)
    if (r.success) { message.success('Deleted'); load() }
    else message.error(r.error)
  }

  const columns = [
    { title: 'Name', dataIndex: 'name', key: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
    { title: 'Address', dataIndex: 'address', key: 'address', ellipsis: true, render: v => v || <Text type="secondary">—</Text> },
    { title: 'Mobile', dataIndex: 'mobile', key: 'mobile', width: 130, render: v => v || <Text type="secondary">—</Text> },
    { title: 'Email', dataIndex: 'email', key: 'email', width: 180, render: v => v || <Text type="secondary">—</Text> },
    ...(isAdmin ? [{
      title: '', key: 'actions', width: 80,
      render: (_, rec) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(rec)} />
          <Popconfirm title="Delete this maker?" onConfirm={() => handleDelete(rec.id)} okType="danger" okText="Delete">
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    }] : []),
  ]

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={4} style={{ margin: 0 }}>Makers</Title>
        {isAdmin && <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>Add Maker</Button>}
      </div>
      <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 20, showTotal: t => `${t} makers` }} size="middle" />
      </Card>
      <Modal title={editRecord ? 'Edit Maker' : 'Add Maker'} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} confirmLoading={submitting} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 16 }}>
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="address" label="Address"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="mobile" label="Mobile"><Input /></Form.Item>
          <Form.Item name="email" label="Email"><Input /></Form.Item>
        </Form>
      </Modal>
    </Space>
  )
}
