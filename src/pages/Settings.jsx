import { useState } from 'react'
import { Card, Form, Input, InputNumber, Button, Space, Divider, Typography, message, Table, Modal, DatePicker, Popconfirm } from 'antd'
import { AppstoreOutlined, SaveOutlined, SwapOutlined, PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { useAppConfig } from '../context/AppConfigContext.jsx'
import dayjs from 'dayjs'
import * as api from '../api/index.js'
import { useEffect } from 'react'

const { Title, Text } = Typography

export default function Settings() {
  const { appName, appSubtitle, localStockLabel, globalStockLabel, saveConfig } = useAppConfig()
  const [appForm] = Form.useForm()
  const [rates, setRates] = useState([])
  const [ratesLoading, setRatesLoading] = useState(false)
  const [rateModalOpen, setRateModalOpen] = useState(false)
  const [editRate, setEditRate] = useState(null)
  const [rateSubmitting, setRateSubmitting] = useState(false)
  const [rateForm] = Form.useForm()

  useEffect(() => {
    appForm.setFieldsValue({ appName, appSubtitle, localStockLabel, globalStockLabel })
    loadRates()
  }, [])

  const loadRates = async () => {
    setRatesLoading(true)
    const r = await api.getExchangeRates()
    if (r.success) setRates(r.data)
    setRatesLoading(false)
  }

  const handleSaveApp = (values) => {
    saveConfig(values)
    message.success('Settings saved')
  }

  const openAddRate = () => { setEditRate(null); rateForm.resetFields(); rateForm.setFieldsValue({ date: dayjs(), rate: 279 }); setRateModalOpen(true) }
  const openEditRate = (rec) => { setEditRate(rec); rateForm.setFieldsValue({ date: dayjs(rec.date), rate: rec.rate, notes: rec.notes }); setRateModalOpen(true) }

  const handleRateSubmit = async (values) => {
    setRateSubmitting(true)
    const r = await api.setExchangeRate({ ...values, date: values.date.format('YYYY-MM-DD') })
    if (r.success) { message.success(editRate ? 'Rate updated' : 'Rate saved'); setRateModalOpen(false); loadRates() }
    else message.error(r.error)
    setRateSubmitting(false)
  }

  const handleDeleteRate = async (id) => {
    const r = await api.deleteExchangeRate(id)
    if (r.success) { message.success('Deleted'); loadRates() }
    else message.error(r.error)
  }

  const rateColumns = [
    { title: 'Date', dataIndex: 'date', key: 'date', width: 130, render: v => <Text strong>{v}</Text> },
    { title: 'Rate (1 USD = PKR)', dataIndex: 'rate', key: 'rate', width: 180, align: 'right', render: v => <Text strong style={{ color: '#1677ff' }}>Rs. {Number(v).toLocaleString()}</Text> },
    { title: 'Notes', dataIndex: 'notes', key: 'notes', ellipsis: true, render: v => v || <Text type="secondary">—</Text> },
    {
      title: '', key: 'actions', width: 80,
      render: (_, rec) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditRate(rec)} />
          <Popconfirm title="Delete this rate?" onConfirm={() => handleDeleteRate(rec.id)} okType="danger" okText="Delete">
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '24px 0' }}>
      <Space align="center" style={{ marginBottom: 24 }}>
        <AppstoreOutlined style={{ fontSize: 24, color: '#1677ff' }} />
        <Title level={3} style={{ margin: 0 }}>Settings</Title>
      </Space>

      <Card>
        <Form form={appForm} layout="vertical" onFinish={handleSaveApp}>
          <Divider orientation="left">System Identity</Divider>
          <Form.Item name="appName" label="System Name" rules={[{ required: true }]}><Input maxLength={80} /></Form.Item>
          <Form.Item name="appSubtitle" label="Subtitle"><Input maxLength={80} /></Form.Item>
          <Form.Item name="localStockLabel" label="Local Stock Label"><Input maxLength={60} /></Form.Item>
          <Form.Item name="globalStockLabel" label="Global Stock Label"><Input maxLength={60} /></Form.Item>
          <Form.Item>
            <Button type="primary" icon={<SaveOutlined />} htmlType="submit">Save Settings</Button>
          </Form.Item>
        </Form>
      </Card>

      <Card style={{ marginTop: 24 }} bordered={false}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Space align="center">
            <SwapOutlined style={{ fontSize: 18, color: '#1677ff' }} />
            <Title level={5} style={{ margin: 0 }}>PKR / USD Exchange Rates</Title>
          </Space>
          <Button type="primary" icon={<PlusOutlined />} size="small" onClick={openAddRate}>Add Rate</Button>
        </div>
        <Table dataSource={rates} columns={rateColumns} rowKey="id" loading={ratesLoading} pagination={{ pageSize: 10, showTotal: t => `${t} rates` }} size="small" />
      </Card>

      <Modal title={editRate ? 'Edit Exchange Rate' : 'Add Exchange Rate'} open={rateModalOpen} onCancel={() => setRateModalOpen(false)} onOk={() => rateForm.submit()} confirmLoading={rateSubmitting} destroyOnClose width={360}>
        <Form form={rateForm} layout="vertical" onFinish={handleRateSubmit} style={{ marginTop: 16 }}>
          <Form.Item name="date" label="Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="rate" label="Rate (1 USD = ? PKR)" rules={[{ required: true }]}><InputNumber min={1} style={{ width: '100%' }} prefix="Rs." /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
