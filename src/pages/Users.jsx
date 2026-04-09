import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, Select, Space, Typography, Card, message, Popconfirm, Tag } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, KeyOutlined } from '@ant-design/icons'
import * as api from '../api/index.js'

const { Title, Text } = Typography

export default function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [pwdModalOpen, setPwdModalOpen] = useState(false)
  const [editRecord, setEditRecord] = useState(null)
  const [pwdUser, setPwdUser] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [form] = Form.useForm()
  const [pwdForm] = Form.useForm()

  const load = async () => {
    setLoading(true)
    const r = await api.getUsers()
    if (r.success) setUsers(r.data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openAdd = () => { setEditRecord(null); form.resetFields(); setModalOpen(true) }
  const openEdit = (rec) => { setEditRecord(rec); form.setFieldsValue({ username: rec.username, role: rec.role, full_name: rec.full_name, email: rec.email, phone: rec.phone }); setModalOpen(true) }
  const openPwd = (rec) => { setPwdUser(rec); pwdForm.resetFields(); setPwdModalOpen(true) }

  const handleSubmit = async (values) => {
    setSubmitting(true)
    const r = editRecord ? await api.updateUser(editRecord.id, values) : await api.createUser(values)
    if (r.success) { message.success(editRecord ? 'Updated' : 'Created'); setModalOpen(false); load() }
    else message.error(r.error)
    setSubmitting(false)
  }

  const handlePwd = async ({ password }) => {
    setSubmitting(true)
    const r = await api.changePassword(pwdUser.id, password)
    if (r.success) { message.success('Password changed'); setPwdModalOpen(false) }
    else message.error(r.error)
    setSubmitting(false)
  }

  const handleDelete = async (id) => {
    const r = await api.deleteUser(id)
    if (r.success) { message.success('Deleted'); load() }
    else message.error(r.error)
  }

  const columns = [
    { title: 'Username', dataIndex: 'username', key: 'username', render: v => <Text strong>{v}</Text> },
    { title: 'Full Name', dataIndex: 'full_name', key: 'full_name', render: v => v || <Text type="secondary">—</Text> },
    { title: 'Role', dataIndex: 'role', key: 'role', width: 110, render: v => <Tag color={v === 'admin' ? 'gold' : v === 'data_entry' ? 'purple' : 'blue'}>{v}</Tag> },
    { title: 'Email', dataIndex: 'email', key: 'email', render: v => v || <Text type="secondary">—</Text> },
    { title: 'Phone', dataIndex: 'phone', key: 'phone', width: 130, render: v => v || <Text type="secondary">—</Text> },
    {
      title: '', key: 'actions', width: 110,
      render: (_, rec) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(rec)} />
          <Button size="small" icon={<KeyOutlined />} onClick={() => openPwd(rec)} />
          <Popconfirm title="Delete this user?" onConfirm={() => handleDelete(rec.id)} okType="danger" okText="Delete">
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={4} style={{ margin: 0 }}>Users</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>Add User</Button>
      </div>
      <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        <Table dataSource={users} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 20, showTotal: t => `${t} users` }} size="middle" />
      </Card>

      <Modal title={editRecord ? 'Edit User' : 'Add User'} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} confirmLoading={submitting} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 16 }}>
          <Form.Item name="username" label="Username" rules={[{ required: true }]}><Input /></Form.Item>
          {!editRecord && <Form.Item name="password" label="Password" rules={[{ required: true }]}><Input.Password /></Form.Item>}
          <Form.Item name="role" label="Role" rules={[{ required: true }]}><Select options={[{ value: 'admin', label: 'Admin' }, { value: 'staff', label: 'Staff' }, { value: 'data_entry', label: 'Data Entry' }]} /></Form.Item>
          <Form.Item name="full_name" label="Full Name"><Input /></Form.Item>
          <Form.Item name="email" label="Email"><Input /></Form.Item>
          <Form.Item name="phone" label="Phone"><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal title={`Change Password — ${pwdUser?.username}`} open={pwdModalOpen} onCancel={() => setPwdModalOpen(false)} onOk={() => pwdForm.submit()} confirmLoading={submitting} destroyOnClose>
        <Form form={pwdForm} layout="vertical" onFinish={handlePwd} style={{ marginTop: 16 }}>
          <Form.Item name="password" label="New Password" rules={[{ required: true, min: 4 }]}><Input.Password /></Form.Item>
        </Form>
      </Modal>
    </Space>
  )
}
