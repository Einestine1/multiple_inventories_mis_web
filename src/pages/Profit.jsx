import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, InputNumber, Space, Typography, Card, message, Popconfirm, Tag } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, MinusCircleOutlined } from '@ant-design/icons'
import { useAuth } from '../context/AuthContext.jsx'
import * as api from '../api/index.js'

const { Title, Text } = Typography

export default function Profit() {
  const [sheets, setSheets] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailSheet, setDetailSheet] = useState(null)
  const [editRecord, setEditRecord] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [form] = Form.useForm()
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const load = async () => {
    setLoading(true)
    const r = await api.getAllProfitSheets()
    if (r.success) setSheets(r.data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openAdd = () => { setEditRecord(null); form.resetFields(); form.setFieldsValue({ partners: 4, expenses: [] }); setModalOpen(true) }
  const openEdit = (rec) => { setEditRecord(rec); form.setFieldsValue(rec); setModalOpen(true) }
  const openDetail = async (id) => {
    const r = await api.getProfitSheet(id)
    if (r.success) { setDetailSheet(r.data); setDetailOpen(true) }
  }

  const handleSubmit = async (values) => {
    setSubmitting(true)
    const r = editRecord ? await api.updateProfitSheet(editRecord.id, values) : await api.createProfitSheet(values)
    if (r.success) { message.success(editRecord ? 'Updated' : 'Created'); setModalOpen(false); load() }
    else message.error(r.error)
    setSubmitting(false)
  }

  const handleDelete = async (id) => {
    const r = await api.deleteProfitSheet(id)
    if (r.success) { message.success('Deleted'); load() }
    else message.error(r.error)
  }

  const columns = [
    { title: 'Month', dataIndex: 'month', key: 'month', sorter: (a, b) => a.month.localeCompare(b.month) },
    { title: 'eBay PK Price', dataIndex: 'ebay_pk_price', key: 'ebay_pk_price', width: 130, align: 'right', render: v => `Rs. ${Number(v).toLocaleString()}` },
    { title: 'eBay US Price', dataIndex: 'ebay_us_price', key: 'ebay_us_price', width: 130, align: 'right', render: v => v ? `$ ${Number(v).toLocaleString()}` : <Text type="secondary">—</Text> },
    { title: 'Total Expenses', dataIndex: 'totalExpenses', key: 'totalExpenses', width: 130, align: 'right', render: v => `Rs. ${Number(v).toLocaleString()}` },
    { title: 'Net Profit', dataIndex: 'totalProfit', key: 'totalProfit', width: 130, align: 'right', render: v => <Text strong style={{ color: v >= 0 ? '#52c41a' : '#ff4d4f' }}>Rs. {Number(v).toLocaleString()}</Text> },
    { title: 'Per Person', dataIndex: 'perPerson', key: 'perPerson', width: 120, align: 'right', render: v => <Tag color="blue">Rs. {Number(v).toLocaleString()}</Tag> },
    {
      title: '', key: 'actions', width: 100,
      render: (_, rec) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} onClick={() => openDetail(rec.id)} />
          {isAdmin && <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(rec)} />}
          {isAdmin && <Popconfirm title="Delete this profit sheet?" onConfirm={() => handleDelete(rec.id)} okType="danger" okText="Delete"><Button size="small" danger icon={<DeleteOutlined />} /></Popconfirm>}
        </Space>
      ),
    },
  ]

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={4} style={{ margin: 0 }}>Profit Sheets</Title>
        {isAdmin && <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>Add Sheet</Button>}
      </div>
      <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        <Table dataSource={sheets} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 20, showTotal: t => `${t} sheets` }} size="middle" />
      </Card>

      <Modal title={editRecord ? 'Edit Profit Sheet' : 'Add Profit Sheet'} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} confirmLoading={submitting} destroyOnClose width={520}>
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 16 }}>
          <Form.Item name="month" label="Month (YYYY-MM)" rules={[{ required: true }]}><Input placeholder="2024-01" /></Form.Item>
          <Form.Item name="ebay_pk_price" label="eBay PK Price (Rs.)" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} prefix="Rs." /></Form.Item>
          <Form.Item name="ebay_us_price" label="eBay US Price ($)"><InputNumber min={0} style={{ width: '100%' }} prefix="$" /></Form.Item>
          <Form.Item name="dollar_rate" label="Dollar Rate"><InputNumber min={0} style={{ width: '100%' }} prefix="Rs." /></Form.Item>
          <Form.Item name="partners" label="Partners"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} /></Form.Item>
          <Title level={5} style={{ marginBottom: 8 }}>Expenses</Title>
          <Form.List name="expenses">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...rest }) => (
                  <Space key={key} align="baseline" style={{ display: 'flex', marginBottom: 8 }}>
                    <Form.Item {...rest} name={[name, 'label']} rules={[{ required: true }]}><Input placeholder="Label" style={{ width: 180 }} /></Form.Item>
                    <Form.Item {...rest} name={[name, 'amount']} rules={[{ required: true }]}><InputNumber min={0} prefix="Rs." placeholder="Amount" /></Form.Item>
                    <MinusCircleOutlined onClick={() => remove(name)} style={{ color: '#ff4d4f' }} />
                  </Space>
                ))}
                <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add()}>Add Expense</Button>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>

      {/* Detail */}
      <Modal title={`Profit Sheet — ${detailSheet?.month}`} open={detailOpen} onCancel={() => setDetailOpen(false)} footer={null} width={480}>
        {detailSheet && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><Text type="secondary">eBay PK Price</Text><Text strong>Rs. {Number(detailSheet.ebay_pk_price).toLocaleString()}</Text></div>
            {detailSheet.ebay_us_price && <div style={{ display: 'flex', justifyContent: 'space-between' }}><Text type="secondary">eBay US Price</Text><Text strong>$ {Number(detailSheet.ebay_us_price).toLocaleString()}</Text></div>}
            {detailSheet.expenses?.map((e, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
                <Text type="secondary">{e.label}</Text><Text>Rs. {Number(e.amount).toLocaleString()}</Text>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8 }}><Text strong>Total Expenses</Text><Text strong>Rs. {Number(detailSheet.totalExpenses).toLocaleString()}</Text></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><Text strong>Net Profit</Text><Text strong style={{ color: detailSheet.totalProfit >= 0 ? '#52c41a' : '#ff4d4f' }}>Rs. {Number(detailSheet.totalProfit).toLocaleString()}</Text></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><Text strong>Per Person ({detailSheet.partners})</Text><Tag color="blue" style={{ fontSize: 14 }}>Rs. {Number(detailSheet.perPerson).toLocaleString()}</Tag></div>
          </Space>
        )}
      </Modal>
    </Space>
  )
}
